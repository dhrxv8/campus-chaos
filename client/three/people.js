import * as T from 'three'
import { chosen, preference } from './grading.js'
import { motion } from './motion.js'
import { wear, headwear, flattened, lighter } from './gear.js'
import { auraOutfits } from '../core/aura-rewards.js'
import { bodies } from '../core/bodies.js'
import { light, pars, glow } from './people-light.js'

// Skinned people from photo-textured scans (Microsoft Rocketbox, MIT). Each file in people/ holds
// one body: three levels of detail, its texture sheets and a mask saying which pixels are shirt,
// trousers, shoes, skin and hair. Bones rest with straight arms and identity rotations, so poses
// written for the simple rig (shoulder1, elbow1, hip1 ...) mean the same thing here.
const sources = {
  m04: () => import('./people/b_m04.js'), m01: () => import('./people/b_m01.js'), sm04: () => import('./people/b_sm04.js'), f12: () => import('./people/b_f12.js'),
  f05: () => import('./people/b_f05.js'), m17: () => import('./people/b_m17.js'), m03: () => import('./people/b_m03.js'), m06: () => import('./people/b_m06.js'),
  m09: () => import('./people/b_m09.js'), m10: () => import('./people/b_m10.js'), m12: () => import('./people/b_m12.js'), m16: () => import('./people/b_m16.js'),
  m18: () => import('./people/b_m18.js'), m20: () => import('./people/b_m20.js'), f01: () => import('./people/b_f01.js'), f03: () => import('./people/b_f03.js'),
  f06: () => import('./people/b_f06.js'), f08: () => import('./people/b_f08.js'), bf01: () => import('./people/b_bf01.js'), md01: () => import('./people/b_md01.js'),
  fp02: () => import('./people/b_fp02.js'), sf02: () => import('./people/b_sf02.js'), sec: () => import('./people/b_sec.js'),
}
// Wardrobe colours. Clothes keep their own cloth, folds and prints; only the dye changes.
const cloths = [
  0x4a1220, 0xd49b42, 0x206660, 0x504b65, 0x3e5877, 0xaf4230, 0x292932, 0xded7c7,
  ...auraOutfits.map((a) => Number.parseInt(a.color.slice(1), 16)),
]
const casual = [0x643240, 0xb29466, 0x435448, 0x716c7b, 0x3f5069]
// Other students wear the same bodies in jeans, chinos and greys of their own.
const trousers = [[1, 1, 1], [.55, .62, .85], [1.25, 1.05, .75], [.6, .6, .62], [.85, .7, .6], [.7, .85, .8], [1.2, 1.18, 1.1]]
const soles = [null, 0x931635, 0xc98d1c, 0x202228, 0x3f74a8]
const dyes = [null, 0x14100e, 0x2e1b12, 0x6e2a17, 0xa04d1f, 0xb58a45, 0x8f8b87, 0x452a4f]
// People further than this from the lens use lighter bodies and move at a lower rate.
export const lens = new T.Vector3(0, -1e4, 0)
const NEAR = 7, FAR = 22

function bytes(s) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s)
  const decoded = atob(s), out = new Uint8Array(decoded.length)
  for (let i = 0; i < out.length; i++) out[i] = decoded.charCodeAt(i)
  return out
}
async function image(url, srgb, limit = Infinity) {
  const img = new Image()
  img.src = url
  await img.decode()
  let source = img
  if (img.width > limit && typeof createImageBitmap === 'function') {
    // Shrink the sheet once, before upload, and keep the original where bitmaps cannot be resized.
    try {
      source = await createImageBitmap(img, { resizeWidth: limit, resizeHeight: Math.round((img.height * limit) / img.width), resizeQuality: 'high', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
    } catch {}
  }
  const map = new T.Texture(source)
  map.flipY = false
  map.anisotropy = 4
  if (srgb) map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}
const types = { pos: [Int16Array, 3, 1], nor: [Int8Array, 3, 1], uv: [Uint16Array, 2, 1], ji: [Uint8Array, 4, 0], jw: [Uint8Array, 4, 1], tint: [Uint8Array, 1, 0] }
const names = { pos: 'position', nor: 'normal', uv: 'uv', ji: 'skinIndex', jw: 'skinWeight', tint: 'tint' }
function geometry(raw, p) {
  const g = new T.BufferGeometry()
  for (const [k, [Type, size, norm]] of Object.entries(types)) {
    let array = new Type(raw, ...p[k])
    // Positions span two metres each way, stored as 16-bit fractions.
    if (k === 'pos') array = Float32Array.from(array, (v) => (v / 32767) * 2)
    g.setAttribute(names[k], new T.BufferAttribute(array, size, k !== 'pos' && !!norm))
  }
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw, ...p.ix), 1))
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7)
  if (p.morph) {
    g.morphTargetsRelative = true
    g.morphAttributes.position = Object.entries(p.morph).map(([name, m]) => {
      const ids = new Uint16Array(raw, ...m.ids), d = new Int8Array(raw, ...m.d), full = new Float32Array(p.count * 3)
      ids.forEach((v, i) => { for (let n = 0; n < 3; n++) full[v * 3 + n] = (d[i * 3 + n] / 127) * m.s })
      const a = new T.BufferAttribute(full, 3)
      a.name = name
      return a
    })
  }
  return g
}

// From the hip joint down to what someone sits on: the back of the thighs and the cloth there.
// Skirts and coats spread over a seat, so they count only so far.
function seatPad(bones, { attributes: { position, skinIndex } }) {
  const thighs = [1, -1].map((k) => bones.findIndex(([n]) => n === 'hip' + k)), [, , , , , , y, z] = bones[thighs[0]]
  let back = 0
  for (let i = 0; i < position.count; i++) {
    const below = y - position.getY(i)
    if (below > 0.03 && below < 0.3 && thighs.includes(skinIndex.getX(i))) back = Math.max(back, z - position.getZ(i))
  }
  return T.MathUtils.clamp(back + 0.038, 0.12, 0.155)
}
const models = [], waiting = []
async function read(i) {
  const { default: file } = await sources[bodies[i][0]]()
  const raw = bytes(file.bin).buffer, parts = {}
  // The middle and far bodies are lists of triangles over the near body's vertices, each with
  // normals of its own.
  for (const [k, p] of Object.entries(file.meta.parts)) {
    if (k === 'body') { parts[k] = geometry(raw, p); continue }
    parts[k] = lighter(parts.body, new T.BufferAttribute(new Uint16Array(raw, ...p.ix), 1), new T.BufferAttribute(new Int8Array(raw, ...p.nor), 3, true))
  }
  // The characters people play keep a sharp face; passers-by take half the memory below High.
  const quality = preference(), sheet = roomy() || (i < 7 && quality !== 'low') ? 2048 : quality === 'high' ? 1536 : 1024
  // A small colour sheet needs no finer map of which pixels are shirt and which are skin.
  const [color, normal, mask, cut] = await Promise.all([image(file.color, true, sheet), image(file.normal, false, sheet / 2), image(file.mask, false, sheet < 1536 ? sheet / 2 : Infinity), file.cut && image(file.cut, true)])
  return (models[i] = { ...file.meta, parts, color, normal, mask, cut, pad: seatPad(file.meta.bones, parts.body) })
}
const roomy = () => chosen() === 'high'
// A phone keeps this many passers-by; anyone else there wears one already here. Elsewhere all of them
// fit (about 7 MB each on Medium), because two strangers with one face give the crowd away.
const FEW = 9, passing = (i) => i > 6 && i < bodies.length - 1
const phone = () => !!globalThis.matchMedia?.('(pointer:coarse)').matches
function spare(i) {
  const sex = bodies[i][1], have = models.map((m, k) => m && k > 6 && bodies[k][1] === sex ? k : -1).filter((k) => k >= 0)
  return have.length ? have[i % have.length] : models.findIndex((m, k) => m && bodies[k][1] === sex)
}
// Bodies load one after another, the asked one first, so the first screen is not held up.
let queue = Promise.resolve()
export function load(i) {
  if (waiting[i]) return waiting[i]
  // The six characters, Sterling and security are never refused.
  if (passing(i) && !roomy() && phone() && waiting.filter((w, k) => w && passing(k)).length >= FEW && spare(i) >= 0) return Promise.resolve(models[spare(i)])
  return (waiting[i] = queue = queue.then(() => read(i)).catch((e) => { console.warn('Body ' + i + ' did not load', e) }))
}
// Brings a body's file in without unpacking it, which is most of its memory. It is worn a moment after it is asked for.
export const ahead = (i) => sources[bodies[i][0]]()
// Which body a person wears: security have their own, passers-by carry a number.
export const bodyOf = (p) => (p.kind === 'security' ? bodies.length - 1 : p.body ?? p.look ?? 0)
export const ready = (i) => !!models[i]
// The best body to show right now, or undefined when nothing has arrived.
export const standIn = (i) => (models[i] ? i : spare(i) >= 0 ? spare(i) : undefined)

// Vertex kinds: 0 eye, 1 body and head, 2 hair card. Everything else is read from the mask:
// red shirt, green trousers, yellow shoes, blue skin, magenta hair.
const softLight = T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `
  vec3 irradiance = dotNL * directLight.color;
  float bare = dot( geometryNormal, directLight.direction );
  // Light passes a little way into skin: a soft, warm edge to every shadow.
  irradiance = mix( irradiance, directLight.color * pow( vec3( saturate( ( bare + .3 ) / 1.3 ) ), vec3( 1.25, 1.65, 1.9 ) ), fleshy * .75 );`)
function dress(mat, own) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, light)
    s.vertexShader = 'attribute float tint;varying float slot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slot=tint;')
    s.fragmentShader = `uniform sampler2D mask;uniform sampler2D cut;uniform vec4 shirt;uniform vec4 legs;uniform vec4 soles;uniform vec4 dye;
uniform float prints;uniform vec3 baseShirt;uniform vec3 baseLegs;uniform vec3 baseSoles;uniform vec3 baseHair;
varying float slot;float fleshy=0.,eyeball=0.,rough=.88,gloss=1.;${pars}
float grey(vec3 c){return dot(c,vec3(.21,.72,.07));}
// New colour with the photo's own light and shade. Anything that is not the garment's colour is print.
vec3 recolour(vec3 c,vec3 base,vec4 to,float keep){
  float l=grey(c),b=max(grey(base),.004);
  // Print is another hue, or paler. A deeper shade of the cloth's own colour, as in a fold, is cloth.
  vec3 u=c/max(c.r+c.g+c.b,.001)-1./3.,v=base/max(base.r+base.g+base.b,.001)-1./3.;
  float ink=smoothstep(.09,.19,distance(u,v*max(1.,dot(u,v)/(dot(v,v)+.002))))*smoothstep(.02,.07,l)*keep;
  vec3 new_=to.rgb*clamp(pow((l+.004)/(b+.004),.65),.2,1.7);
  return mix(c,mix(new_,c,ink),to.a);
}
` + s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', softLight)
      .replace('#include <map_fragment>', `
  int kind=int(slot+.5);
  if(kind==2){
    diffuseColor=texture2D(cut,vMapUv);
    // Thin strands vanish from the small sheets: give them back some weight with distance.
    vec2 px=fwidth(vMapUv)*512.;
    float a=diffuseColor.a*(1.+.35*max(0.,log2(max(px.x,px.y))));
    if(a<.25)discard;
    // Soft edges come from the multisampled picture.
    diffuseColor.a=smoothstep(.22,.72,a);
    // Hair carries no print: its pale streaks take the dye with the rest.
    diffuseColor.rgb=recolour(diffuseColor.rgb,baseHair,dye,0.);
    rough=.75;gloss=.25;
  }else{
    diffuseColor=texture2D(map,vMapUv);
    vec3 raw=texture2D(mask,vMapUv).rgb,m=step(.5,raw);
    vec3 c=diffuseColor.rgb;
    if(kind==0){rough=.12;eyeball=1.;}
    else if(m.r*m.g>0.){c=recolour(c,baseSoles,soles,1.);rough=.6;}
    // Blue is skin or hair, which differ in red, so a feathered hairline takes a dye by degrees.
    else if(m.b>0.){
      vec3 dyed=recolour(c,baseHair,dye,0.);
      if(m.r>0.){rough=.75;gloss=.35;}
      // Fair skin blows out to a pale mask under the noon sun: take it down a shade, and leave teeth white.
      else{fleshy=1.;rough=.56;c*=mix(vec3(1.),vec3(.8,.73,.68),smoothstep(.22,.48,grey(c))*smoothstep(.3,.5,1.-c.b/max(c.r,.001)));}
      // Red as a share of blue stays whole where hair meets bare sheet, and drops out where a shirt meets skin.
      // A little dye in linear light barely shows, so the fade is weighted towards the dye.
      float share=saturate(raw.r/max(raw.b,.001))*smoothstep(1.02,1.15,raw.r+raw.b);
      c=mix(c,dyed,share*(2.-share));
    }
    else if(m.r>0.){c=recolour(c,baseShirt,shirt,prints);}
    else if(m.g>0.){c=recolour(c,baseLegs,legs,1.);}
    diffuseColor.rgb=c;
  }`)
      // Hair cards are lit as the head they lie on, from both sides, without the body's bumps.
      .replace('#include <normal_fragment_maps>', 'if(kind==2){normal*=faceDirection;}else{\n#include <normal_fragment_maps>\n}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;')
      // Strands scatter the sun: a dome of hair must not shine like a helmet.
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor*=gloss;material.specularF90*=gloss;')
      // At the very edge of an arm or a cheek the shine runs away and leaves white specks. Cap it.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n if(kind!=0)reflectedLight.directSpecular=min(reflectedLight.directSpecular,diffuseColor.rgb*.35+.04);')
      .replace('#include <opaque_fragment>', `
${glow('fleshy', 'eyeball')}
  // A wet eye catches the sky, close up only: from across the path the point would read as a glowing eye.
  if(kind==0){vec3 h=normalize(normalize(vViewPosition)+vec3(-.25,.45,.86));outgoingLight+=vec3(.45)*pow(saturate(dot(normal,h)),180.)*min(1.,grey(outgoingLight)*5.)*(1.-smoothstep(1.2,3.,length(vViewPosition)));}
#include <opaque_fragment>`)
  }
  mat.customProgramCacheKey = () => 'rocketbox'
  return mat
}
const slab = new T.BoxGeometry(0.012, 0.145, 0.07), glass = new T.MeshStandardMaterial({ color: 0x101216, roughness: 0.25, metalness: 0.4 })
const ankle = new T.Vector3()
const colour = (hex) => (hex == null ? new T.Vector4(0, 0, 0, 0) : new T.Vector4(...new T.Color(hex).toArray(), 1))

export function person(p) {
  const want = bodyOf(p), index = standIn(want), model = models[index], look = p.look ?? 0
  const root = new T.Group(), bones = [], inverse = [], m = new T.Matrix4()
  for (const [name, parent, x, y, z, px, py, pz, ...r] of model.bones) {
    const b = new T.Bone()
    b.name = name
    b.position.set(x, y, z)
    b.userData.rest = b.position.clone()
    ;(parent < 0 ? root : bones[parent]).add(b)
    bones.push(b)
    m.set(r[0], r[3], r[6], px, r[1], r[4], r[7], py, r[2], r[5], r[8], pz, 0, 0, 0, 1)
    inverse.push(m.clone().invert())
  }
  root.userData.bones = Object.fromEntries(bones.map((b) => [b.name, b]))
  const skeleton = new T.Skeleton(bones, inverse)
  // Passers-by mostly keep the clothes they were photographed in.
  const shirt = p.kind ? null : p.npc ? casual[p.outfit - 5] : cloths[p.outfit ?? look]
  const number = parseInt(String(p.id).slice(3)) || 0
  const leg = p.npc && !p.kind ? trousers[number % trousers.length] : trousers[0]
  const base = (k) => new T.Vector3(...model.base[k])
  const own = {
    mask: { value: model.mask }, cut: { value: model.cut },
    shirt: { value: colour(shirt) },
    legs: { value: new T.Vector4(...model.base.trousers.map((v, i) => v * leg[i]), leg === trousers[0] ? 0 : 1) },
    soles: { value: colour(soles[p.shoes || 0]) },
    // f06 shows no hair: her hair cards are the fringe of the headscarf, which a dye leaves alone.
    dye: { value: colour(model.name === 'f06' ? null : dyes[p.dye || 0]) },
    // Plain cloth takes the whole dye; elsewhere whatever is not the garment's colour stays as print.
    prints: { value: model.plain ? 0 : 1 },
    baseShirt: { value: base('shirt') }, baseLegs: { value: base('trousers') }, baseSoles: { value: base('shoes') }, baseHair: { value: base('hair') },
  }
  const skin = dress(new T.MeshStandardMaterial({ map: model.color, normalMap: model.normal, side: T.DoubleSide, alphaToCoverage: true }), own)
  // The sheets are unwrapped top down, so the normal map's green runs the other way.
  skin.normalScale.set(1, -1)
  const hat = headwear(p, model)
  const levels = ['body', 'mid', 'lod'].map((k) => {
    const mesh = new T.SkinnedMesh(hat ? flattened(model, k, hat) : model.parts[k], skin)
    mesh.bind(skeleton, new T.Matrix4())
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = mesh.geometry.boundingSphere
    mesh.visible = k === 'body'
    mesh.userData.level = k
    root.add(mesh)
    return mesh
  })
  const near = levels[0]
  near.userData.person = true
  // What they carry, twice: as it is up close, and in fewer triangles for the other two levels.
  const gear = [false, true].flatMap((far) => {
    const carried = wear(model, { ...p, shirt: shirt ?? 0x2b2f38 }, far)
    if (!carried) return []
    const mesh = new T.SkinnedMesh(carried.geometry, carried.material)
    mesh.bind(skeleton, new T.Matrix4())
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = carried.geometry.boundingSphere
    mesh.userData.baked = mesh.userData.gear = true
    mesh.userData.far = far
    mesh.userData.plain = carried.plain
    mesh.visible = !far
    root.add(mesh)
    return [mesh]
  })
  // A handset for the idle glance at it. It lives in the right hand and is hidden the rest of the time.
  const handset = new T.Mesh(slab, glass)
  handset.position.set(0.012, -0.085, 0.02)
  handset.visible = false
  root.userData.bones['wrist-1'].add(handset)
  root.userData.free = () => skin.dispose()
  root.userData.body = index
  const seed = Math.random() * 60, move = motion(root, { seed, pad: model.pad, cast: model.sex === 'f' ? 1 : 0, phone: !!p.npc && !p.kind })
  const state = { speed: 0, emote: 0, mode: 0, sitting: false, lift: 0, look: 0, style: look }, ground = [0, 0], slope = [0, 0], at = new T.Vector3()
  const face = near.morphTargetInfluences
  const eased = new T.Vector2()
  let last = 0, smile = 0, mouth = 0, brow = 0, level = 0, tick = Math.floor(seed)
  root.userData.animate = (t, speed, emote, mode, sitting = false, lift = 0, hands = '') => {
    root.getWorldPosition(at)
    const away = lens.y > -1e3 ? at.distanceTo(lens) : 0
    // A metre of slack each way, so nobody flickers between two levels.
    const next = away > FAR + (level < 2 ? 1 : -1) ? 2 : away > NEAR + (level < 1 ? 0.6 : -0.6) ? 1 : 0
    if (next !== level) {
      level = next
      levels.forEach((mesh, i) => (mesh.visible = i === level))
      // From across the lawn nobody sees a passer-by's spectacle frames, but they do see a hat and a bag.
      for (const mesh of gear) {
        const count = p.npc && level === 2 && !hat ? mesh.userData.plain : Infinity
        mesh.geometry.setDrawRange(0, count)
        mesh.visible = mesh.userData.far === level > 0 && count > 0
        // Past there a bag's shadow is inside its owner's, and every shadow is another draw.
        mesh.castShadow = level < 2
      }
    }
    const distant = level === 2 || away > 13
    if (distant && last && tick++ % (away > 38 ? 4 : 2) && !lift) return
    const dt = Math.min(0.1, Math.max(0, t - last))
    last = t
    state.passenger = !!p.ride
    // The view says how high the floor is, and what the head should turn towards.
    const own = root.parent?.userData, floor = root.userData.ground || own?.ground
    state.ground = floor && !level ? ground : null
    if (state.ground) [1, -1].forEach((k, i) => {
      ankle.setFromMatrixPosition(root.userData.bones['ankle' + k].matrixWorld)
      ground[i] = T.MathUtils.clamp(floor(ankle.x, ankle.z), -0.25, 0.25)
    })
    if (state.ground) {
      // The fall of the ground under the person, as the shoes should lie on it: ahead and across.
      const tilt = (dx, dz) => T.MathUtils.clamp((floor(at.x + dx, at.z + dz) - floor(at.x - dx, at.z - dz)) / 0.24, -0.35, 0.35)
      const gx = tilt(0.12, 0), gz = tilt(0, 0.12), e = root.matrixWorld.elements, s = Math.sin(Math.atan2(e[8], e[10])), c = Math.cos(Math.atan2(e[8], e[10]))
      slope[0] = gx * s + gz * c; slope[1] = gx * c - gz * s
    }
    state.slope = state.ground ? slope : null
    state.gaze = root.userData.gaze || own?.gaze
    state.talk = !!(root.userData.talking || own?.talking)
    state.phone = !!(root.userData.phone || own?.phone)
    Object.assign(state, { speed: speed * 1.6, emote, mode: mode || 0, sitting, lift, look, hands })
    move.update(t, state)
    handset.visible = !level && !speed && !emote && !mode && !hands && move.onPhone
    if (level) return
    const ease = 1 - Math.exp(-dt * 9), talk = state.talk
    // A quicker downstroke, slower recovery and slightly different cadence per actor.
    const beat = (t + seed) % (3.4 + 0.96 * Math.sin(seed))
    const b = beat < 0.063 ? T.MathUtils.smoothstep(beat, 0, 0.063) : 1 - T.MathUtils.smoothstep(beat, 0.063, 0.185)
    const glad = root.userData.glad || root.parent?.userData.glad
    const sour = emote === 5 || emote === 11
    smile += ((sour ? 0 : glad || emote ? 0.6 : 0.1 + 0.04 * Math.sin(t * 0.23 + seed)) - smile) * ease
    brow += ((sour || emote === 15 ? 0.8 : emote ? 0.45 : glad ? 0.25 : 0) - brow) * ease
    // Words come in phrases, with the lips together between them.
    mouth += ((talk ? (0.14 + 0.12 * Math.sin(t * 17 + seed) + 0.1 * Math.sin(t * 29)) * T.MathUtils.smoothstep(Math.sin(t * 5.5 + seed), -1, -0.65) : 0) - mouth) * (1 - Math.exp(-dt * 24))
    face[0] = b
    face[1] = T.MathUtils.clamp(mouth, 0, 0.4)
    face[2] = smile
    face[3] = brow
    // Hold each fixation briefly instead of sweeping continuously side to side.
    const fixation = Math.floor(t * 0.74 + seed + 0.15 * Math.sin(t * 1.8 + seed))
    const tracking = 1 - Math.exp(-dt * 29)
    const range = speed || mode ? 0.04 : 0.12
    eased.x += (Math.sin(fixation * 47.3 + seed) * range - eased.x) * tracking
    eased.y += ((hands === 'type' ? -0.25 : Math.cos(fixation * 18.4) * 0.04) - eased.y) * tracking
    face[4] = eased.x
    face[5] = eased.y
  }
  return root
}
