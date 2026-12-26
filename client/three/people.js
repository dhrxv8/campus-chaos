import * as T from 'three'
import { motion } from './motion.js'
import { wear } from './gear.js'

// Skinned people. Each file in people/ holds one body with quantised buffers and its texture
// sheets; hair is shared by all of them. Bones rest with straight arms and identity rotations,
// so poses written for the simple rig (shoulder1, elbow1, hip1 ...) mean the same thing here.
// Six students in the film style, then President Sterling.
const sources = [
  () => import('./people/t0.js'), () => import('./people/t1.js'), () => import('./people/t2.js'),
  () => import('./people/t3.js'), () => import('./people/t4.js'), () => import('./people/t5.js'), () => import('./people/t6.js'),
]
export const tones = [0xb5794f, 0x7f4f35, 0xd6a37e, 0x54331f, 0x9c6240, 0xe9b796, 0xe0aa86]
const hairs = [0x2c1f1a, 0x1b1614, 0x7a3420, 0x17120f, 0x16151a, 0xb8602c, 0xcf9a4a, 0x5d2f86, 0xd9d4cc]
const cloths = [0xa4143c, 0xf2ab2c, 0x1a887c, 0x7a5ab5, 0x2f5a90, 0xe65a3a, 0x25242f, 0xf4ead8]
// Other students wear the same bodies in jeans, chinos and greys of their own.
const trousers = [[1, 1, 1], [.55, .62, .85], [1.25, 1.05, .75], [.6, .6, .62], [.85, .7, .6], [.7, .85, .8], [1.2, 1.18, 1.1]].map((c) => new T.Color(...c))
const soles = [0xf6f1e6, 0x931635, 0xe8a828, 0x24262c, 0x3f74a8]
// People further than this from the lens use the light body and move at a lower rate.
export const lens = new T.Vector3(0, -1e4, 0)

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function image(url, srgb) {
  const img = new Image()
  img.src = url
  await img.decode()
  const map = new T.Texture(img)
  map.flipY = false
  map.anisotropy = 4
  if (srgb) map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}
const types = { pos: [Int16Array, 3, 1], nor: [Int8Array, 3, 1], uv: [Uint16Array, 2, 1], ji: [Uint8Array, 4, 0], jw: [Uint8Array, 4, 1], tint: [Uint8Array, 1, 0], shade: [Uint8Array, 1, 1], scalp: [Uint8Array, 1, 1] }
const names = { pos: 'position', nor: 'normal', uv: 'uv', ji: 'skinIndex', jw: 'skinWeight', tint: 'tint', shade: 'shade', scalp: 'scalp' }
function geometry(raw, p) {
  const g = new T.BufferGeometry()
  for (const [k, [Type, size, norm]] of Object.entries(types)) {
    if (!p[k]) continue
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
// Mouth and nose touch-up in metres: how far the mouth sits back, the nose comes forward and the lips rise, per
// character, for a softer profile. Teeth and lips move together, so expressions still fit.
const profile = [[.008, .004], [.013, .008, .011], [.005, .001], [.007, .006], [.006, .003], [.008, .005], [0, 0]]
function refine(g, eye, [back, nose, up = 0]) {
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i) - eye[1], z = a.getZ(i)
    if (y > 0 || y < -0.2 || z < 0.1) continue
    const front = T.MathUtils.smoothstep(z, 0.1, 0.18)
    const lips = front * Math.exp(-((x / 0.055) ** 2) - ((y + 0.105) / 0.03) ** 2)
    if (up) a.setY(i, a.getY(i) + up * lips)
    a.setZ(i, z + front * (nose * Math.exp(-((x / 0.018) ** 2) - ((y + 0.06) / 0.014) ** 2) - back * Math.exp(-((x / 0.055) ** 2) - ((y + 0.105) / 0.032) ** 2)))
  }
}
let wigs
const models = [], waiting = []
async function read(look) {
  wigs ??= import('./people/hair.js').then(async ({ default: f }) => {
    const raw = bytes(f.bin).buffer
    return { map: await image(f.cut, true), styles: f.meta.styles.map((s) => geometry(raw, s)) }
  })
  const [{ default: file }, hair] = await Promise.all([sources[look](), wigs])
  const raw = bytes(file.bin).buffer, parts = {}
  for (const p of file.meta.parts) parts[p.kind] = geometry(raw, p)
  for (const k of ['body', 'lod']) if (parts[k]) refine(parts[k], file.meta.head.eye, profile[look])
  const [color, normal] = await Promise.all([image(file.color, true), image(file.normal)])
  return (models[look] = { ...file.meta, parts, color, normal, hair, fitted: [] })
}
// Bodies load one after another, the asked one first, so the first screen is not held up.
let queue = Promise.resolve()
export function load(look) {
  return (waiting[look] ??= queue = queue.then(() => read(look)).catch((e) => { console.warn('Model ' + look + ' did not load', e) }))
}
export const ready = (look) => !!models[look]
// Shared hair is moved onto this skull once per body and style.
function fit(model, style) {
  return (model.fitted[style] ??= (() => {
    const g = model.hair.styles[style].clone(), a = g.attributes.position, m = model.fit
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i)
      a.setXYZ(i, m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11])
    }
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7)
    return g
  })())
}
// Tint slots: 0 eyes, 1 shirt, 2 skin, 3 shoes, 4 hair, 5 trousers, 6 trim.
function tinted(mat, own) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own)
    s.vertexShader = 'attribute float tint;attribute float scalp;varying float slot;varying float crown;varying vec3 still;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slot=tint;crown=scalp;still=position;')
    s.fragmentShader =
      'uniform vec3 tints[7];uniform vec4 brim;uniform float freckles;uniform vec3 nose;varying float slot;varying float crown;varying vec3 still;\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
  int kind=int(slot+.5);
  // Under a hat the hair stops at the brim.
  if(kind==4&&still.y>brim.x+brim.y*(still.z-brim.z)&&brim.w>.5)discard;
  float ink=kind==1?smoothstep(.06,.2,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b)):0.;
  diffuseColor.rgb=mix(diffuseColor.rgb*tints[kind],diffuseColor.rgb,ink);
  if(kind==2){
    if(freckles>.5){
      vec3 f=(still-nose)*vec3(1.,1.25,.6);float near=exp(-dot(f.xy,f.xy)*420.)*step(nose.z-.07,still.z);
      vec2 cell=still.xy*310.,id=floor(cell);float r=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5);
      vec2 at=fract(cell)-.5-vec2(r-.5,fract(r*17.)-.5)*.5;
      diffuseColor.rgb*=1.-near*step(.45,r)*smoothstep(.3,.12,length(at))*vec3(.3,.45,.5);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,tints[4]*.12,crown*.92);
  }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=kind==0?.14:kind==2?.5:kind==4?.5:kind==3?.6:roughnessFactor;')
        // Light bleeding through thin skin softens the shadow edge and warms it.
        .replace('#include <opaque_fragment>', 'if(kind==2)outgoingLight+=diffuseColor.rgb*vec3(.10,.03,.015)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => 'person'
  return mat
}
// The animated-film look for one character: painted skin that glows at the shadow edge, drawn eyes,
// a soft fuzz on cloth, a sheen along sculpted hair, and baked contact shade. Light, sky and
// grading stay with the campus; this only changes how the character answers them.
// Slots as above, plus 7 for teeth.
const softLight = T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += dotNL * directLight.color *').replace('vec3 irradiance = dotNL * directLight.color;', `
  vec3 irradiance = dotNL * directLight.color;
  float bare = dot( geometryNormal, directLight.direction );
  if(kind==2) irradiance = directLight.color * mix( vec3(saturate(bare)), pow( vec3(saturate((bare+.36)/1.36)), vec3(1.,1.4,1.6) ), .7 );
  else if(kind==4||kind==1||kind==5) irradiance = directLight.color * saturate((bare+.16)/1.16);`)
function filmed(mat, own) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own)
    s.vertexShader = 'attribute float tint;attribute float scalp;attribute float shade;varying float slot;varying float crown;varying float nook;varying vec3 still;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slot=tint;crown=scalp;nook=shade;still=position;')
    s.fragmentShader =
      'uniform vec3 tints[9];uniform vec4 brim;uniform float freckles;uniform vec3 nose;uniform vec3 eyes[2];uniform vec2 gaze;uniform vec3 iris;uniform float toecap;varying float slot;varying float crown;varying float nook;varying vec3 still;int kind;float gloss=0.;float grain=0.;\n' +
      s.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', softLight)
        .replace('#include <map_fragment>', `#include <map_fragment>
  kind=int(slot+.5);
  if(kind==4&&still.y>brim.x+brim.y*(still.z-brim.z)&&brim.w>.5)discard;
  float ink=kind==1?smoothstep(.06,.2,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b)):0.;
  diffuseColor.rgb=mix(diffuseColor.rgb*tints[kind],diffuseColor.rgb,ink);
  if(kind==0){
    vec3 d=normalize(still-(still.x>0.?eyes[0]:eyes[1]));
    vec2 q=d.xy/max(.2,d.z+.25)-gaze;float r=length(q),px=fwidth(r)+.012,an=atan(q.y,q.x);
    vec3 white=vec3(.93,.90,.87)*mix(vec3(1.),vec3(.95,.80,.76),smoothstep(.62,1.05,length(d.xy/max(.2,d.z+.25))));
    float fibre=.88+.12*sin(an*38.+sin(an*11.)*2.);
    vec3 ring=mix(iris*2.1,iris*.8,smoothstep(.16,.42,r))*fibre*mix(1.45,.55,smoothstep(-.3,.3,q.y));
    ring=mix(ring,iris*.12,smoothstep(.35,.43,r));
    ring=mix(vec3(.006),ring,smoothstep(.185-px,.185+px,r));
    vec3 e=mix(ring,white,smoothstep(.435-px,.435+px,r));
    e*=mix(1.,.42,smoothstep(.18,.62,d.y));
    vec2 k=q-vec2(-.14,.17);gloss=1.-smoothstep(.062-px,.062+px,length(k));
    gloss+=.35*(1.-smoothstep(.03-px,.03+px,length(q-vec2(.16,-.17))));
    diffuseColor.rgb=e;
  }
  if(kind==2){
    if(freckles>.5){
      vec3 f=(still-nose)*vec3(.8,1.3,.6);float near=exp(-dot(f.xy,f.xy)*520.)*step(nose.z-.07,still.z);
      vec2 cell=still.xy*170.,id=floor(cell);float r=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5);
      vec2 at=fract(cell)-.5-vec2(r-.5,fract(r*17.)-.5)*.5;
      diffuseColor.rgb*=1.-near*step(.5,r)*smoothstep(.26,.1,length(at))*vec3(.22,.36,.4);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,tints[4]*.25,crown*.9);
  }
  if(kind==4){ // fine strands inside each sculpted lock
    float f=vMapUv.x*2048.;float a=fract(sin(floor(f*.9)*12.9898)*43758.5),b=fract(sin(floor(f*.31)*78.233)*43758.5),wide=1.-smoothstep(.25,.9,fwidth(f)*.6);
    diffuseColor.rgb*=1.+((a-.5)*.7+(b-.5)*.6)*wide;grain=(a-.5)*.22*wide;
  }
  if(kind==3){
    // Canvas sneakers: white rubber sole and toe, coloured upper, pale sock.
    float up=still.y,toe=smoothstep(.0,.004,still.z-nose.y*0.-toecap)*step(up,.062);
    diffuseColor.rgb=mix(tints[3]*mix(.75,1.,smoothstep(.1,.7,sampledDiffuseColor.r)),vec3(.86,.83,.77),max(1.-smoothstep(.027,.030,up),max(toe,smoothstep(.098,.102,up))));
    diffuseColor.rgb*=1.-.35*smoothstep(.0022,.0008,abs(up-.029));
  }
  // Baked contact shade keeps some colour, so folds and creases never go grey.
  vec3 deep=kind==2?vec3(.62,.30,.24):vec3(.42,.36,.40);
  float hid=1.-smoothstep(.12,.82,nook);
  if(kind!=0)diffuseColor.rgb*=mix(vec3(1.),deep*mix(1.,.35,smoothstep(.25,.0,nook)),hid);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=kind==0?.12:kind==2?.52:kind==4?.46+grain:kind==3?.62:kind==7?.3:.92;')
        .replace('#include <opaque_fragment>', `float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),kind==2?3.:2.4);
  if(kind==2)outgoingLight+=diffuseColor.rgb*vec3(.20,.07,.035)*edge;
  if(kind==1||kind==5||kind==6)outgoingLight+=diffuseColor.rgb*edge*.38*nook;
  if(kind==4)outgoingLight+=(diffuseColor.rgb+.02)*edge*.5*nook;
  if(kind==0)outgoingLight+=vec3(1.05,1.,.92)*gloss;
#include <opaque_fragment>`)
  }
  mat.customProgramCacheKey = () => 'film'
  return mat
}
const linear = (hex, gain) => new T.Color(hex).multiplyScalar(gain)

export function person(p) {
  const model = models[p.look], i = p.look, look = p.look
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
  const skeleton = new T.Skeleton(bones, inverse), style = p.hair ?? i, tone = new T.Color(tones[p.skin ?? i]).multiply(model.toon ? new T.Color(1.06, 1.2, 1.42).lerp(new T.Color(.96, .93, .92), Math.min(1, Math.max(0, (new T.Color(tones[p.skin ?? i]).g - .12) / .3))) : new T.Color(1, 1, 1)), avg = model.skin
  const shirt = p.kind === 'security' ? 0x273a56 : cloths[p.outfit ?? i]
  const worn = wear(model, { ...p, shirt })
  const film = model.toon, dress = film ? filmed : tinted
  const own = {
    tints: { value: [linear('#ffffff', 1), linear(shirt, 1.6), new T.Color(tone.r / avg[0], tone.g / avg[1], tone.b / avg[2]), linear(soles[p.shoes || 0], 1.12), linear(hairs[style], 1.7), linear('#ffffff', 1), linear(look === 4 ? 0xe9e2d2 : 0xf2ead9, 1.35), new T.Color(1, 1, 1), new T.Color(...(film?.legs || [1, 1, 1])).multiply(p.npc ? trousers[(parseInt(String(p.id).slice(3)) || 0) % trousers.length] : trousers[0])] },
    ...(film && { eyes: { value: film.eyes.map((c) => new T.Vector3(...c)) }, gaze: { value: new T.Vector2() }, iris: { value: new T.Color(0x4a2a14) }, toecap: { value: film.toe } }),
    brim: { value: worn.brim },
    freckles: { value: p.features === 3 ? 1 : 0 },
    nose: { value: new T.Vector3(0, model.head.eye[1] - 0.026, model.head.front) },
  }
  const cloth = dress(new T.MeshStandardMaterial({ map: model.color, normalMap: model.normal, roughness: 0.88 }), own)
  const strands = dress(new T.MeshStandardMaterial({ map: model.hair.map, roughness: 0.55, alphaTest: 0.32, side: T.DoubleSide }), own)
  const put = (geo, mat, shadow = true) => {
    const mesh = new T.SkinnedMesh(geo, mat)
    mesh.bind(skeleton, new T.Matrix4())
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    mesh.boundingSphere = geo.boundingSphere
    root.add(mesh)
    return mesh
  }
  const near = put(model.parts.body, cloth), far = put(model.parts.lod, cloth), lids = model.parts.cut ? put(model.parts.cut, strands, false) : near
  const tuft = film && put(model.parts.brow, cloth, false)
  if (!film) put(fit(model, style), strands)
  for (const [geo, mat] of worn.parts) put(geo, mat).userData.baked = true
  near.userData.person = strands.userData.person = true
  far.visible = false
  root.userData.free = () => { cloth.dispose(); strands.dispose() }
  // Faces: rounder or narrower heads, blinking, talking and grinning.
  const { head } = root.userData.bones, wide = [1, 1.06, 0.95, 1][p.features || 0]
  if (!film) head.scale.set(1.05 * wide, 1.05, 1.05 * (wide > 1 ? 1.02 : 1))
  const seed = Math.random() * 60, move = motion(root, { seed, cast: look > 2 ? 0 : 1 })
  const state = { speed: 0, emote: 0, mode: 0, sitting: false, lift: 0, look: 0, style: look }, at = new T.Vector3()
  const face = near.morphTargetInfluences, lid = lids.morphTargetInfluences
  const eased = new T.Vector2()
  // Arms busy with something outside the emotes: carrying, reaching for it, or typing on it.
  const busy = { grip: 0, what: '', e: new T.Euler(), q: new T.Quaternion() }, arms = [-1, 1].map((k) => [k, root.userData.bones['shoulder' + k], root.userData.bones['elbow' + k]])
  let last = 0, smile = 0, mouth = 0, brow = 0, tick = Math.floor(seed)
  root.userData.animate = (t, speed, emote, mode, sitting = false, lift = 0, hands = '') => {
    root.getWorldPosition(at)
    const away = at.distanceTo(lens), distant = away > 13 && lens.y > -1e3
    near.visible = lids.visible = !distant
    if (tuft) tuft.visible = !distant
    far.visible = distant
    if (distant && tick++ % (away > 38 ? 4 : 2) && !lift) return
    state.passenger = !!p.ride
    Object.assign(state, { speed: speed * 1.6, emote, mode: mode || 0, sitting, lift, look })
    move.update(t, state)
    busy.grip += ((hands ? 1 : 0) - busy.grip) * 0.2
    if (hands) busy.what = hands
    if (busy.grip > 0.01) for (const [k, shoulder, elbow] of arms) {
      const type = busy.what === 'type'
      shoulder.quaternion.slerp(busy.q.setFromEuler(busy.e.set(type ? -0.72 + 0.05 * Math.sin(t * 19 + k) : busy.what === 'carry' ? -0.62 : -0.9, 0, k * (type ? -0.08 : 0.04))), busy.grip)
      elbow.quaternion.slerp(busy.q.setFromEuler(busy.e.set(type ? -0.95 : busy.what === 'carry' ? -0.9 : -0.25, 0, 0)), busy.grip)
    }
    if (distant) return
    const dt = Math.min(0.1, Math.max(0, t - last)), ease = 1 - Math.exp(-dt * 9), talk = root.userData.talking || root.parent?.userData.talking
    last = t
    const beat = (t + seed) % 4.3, b = beat < 0.17 ? Math.sin((beat / 0.17) * Math.PI) : 0
    smile += ((emote && emote !== 5 && emote !== 11 ? 0.85 : [0.22, 0.3, 0.05, 0.1, 0.32, 0.25][look] ?? 0.2) - smile) * ease
    brow += ((emote === 5 || emote === 11 || emote === 15 ? 0.9 : emote ? 0.6 : film ? 0.34 : 0.08) - brow) * ease
    mouth += ((talk ? 0.35 + 0.35 * Math.sin(t * 17 + seed) + 0.25 * Math.sin(t * 29) : 0) - mouth) * (1 - Math.exp(-dt * 24))
    face[0] = lid[0] = b
    face[1] = Math.max(0, mouth)
    face[2] = smile
    if (film) { // a closed smile at rest that opens into a grin
      const glad = root.userData.glad ?? root.parent?.userData.glad ?? 0
      face[2] = emote && emote !== 5 && emote !== 11 ? Math.max(smile, 0.9) : glad * (0.62 + 0.2 * Math.sin(t * 0.7 + seed))
      face[4] = Math.max(0, 1 - face[2] - face[1] * 0.5)
      eased.set(Math.sin(t * 0.31 + seed) * 0.1 * Math.sign(Math.sin(t * 0.83 + seed)), 0.02 * Math.sin(t * 0.47))
      own.gaze.value.lerp(eased, 1 - Math.exp(-dt * 22))
    }
    face[3] = brow
    if (!film) lid[1] = brow
    if (tuft) {
      const w = tuft.morphTargetInfluences
      w[0] = b
      w[1] = brow
    }
  }
  return root
}
