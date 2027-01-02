import * as T from 'three'
import { preference } from './grading.js'
import { motion } from './motion.js'
import { wear } from './gear.js'
import { auraOutfits } from '../core/aura-rewards.js'

// Skinned people. Each file in people/ holds one body with quantised buffers and its texture
// sheets; hair is shared by all of them. Bones rest with straight arms and identity rotations,
// so poses written for the simple rig (shoulder1, elbow1, hip1 ...) mean the same thing here.
// Six student rigs share a hair atlas. Sterling has a separate suit and hair sculpt.
const sources = [
  () => import('./people/p0.js'), () => import('./people/p1.js'), () => import('./people/p2.js'),
  () => import('./people/p3.js'), () => import('./people/p4.js'), () => import('./people/p5.js'), () => import('./people/t6.js'),
]
export const tones = [0xb5794f, 0x7f4f35, 0xd6a37e, 0x54331f, 0x9c6240, 0xe9b796, 0xe0aa86]
const hairs = [0x34241e, 0x241c17, 0x7a3420, 0x211816, 0x201b1b, 0xa85e36, 0xcf9a4a, 0x452a3f, 0x99918a]
const cloths = [
  0x791f38, 0xd49b42, 0x206660, 0x504b65, 0x3e5877, 0xaf4230, 0x292932, 0xded7c7,
  ...auraOutfits.map((a) => Number.parseInt(a.color.slice(1), 16)),
]
const casual = [0x643240, 0xb29466, 0x435448, 0x716c7b, 0x3f5069, 0xa65b4a, 0x282931, 0xd7d2c9]
// Other students wear the same bodies in jeans, chinos and greys of their own.
const trousers = [[1, 1, 1], [.55, .62, .85], [1.25, 1.05, .75], [.6, .6, .62], [.85, .7, .6], [.7, .85, .8], [1.2, 1.18, 1.1]].map((c) => new T.Color(...c))
const soles = [0xf6f1e6, 0x931635, 0xe8a828, 0x24262c, 0x3f74a8]
// People further than this from the lens use the light body and move at a lower rate.
export const lens = new T.Vector3(0, -1e4, 0)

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
    // Downsample the sheet once, before upload. Keep the source as a fallback
    // for engines without bitmap resizing. Normal maps are linear data.
    const resizeHeight = Math.round(img.height * limit / img.width)
    try {
      source = await createImageBitmap(img, { resizeWidth: limit, resizeHeight, resizeQuality: 'high', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
    } catch {}
  }
  const map = new T.Texture(source)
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
// Bind-space differences in millimetres. Keep the eye sockets and scalp
// fixed so the same eyelids, expressions and hairstyles still fit.
const profiles = [
  // jaw width, chin projection, cheek fullness, nose bridge, brow ridge
  [ 1,  1,  2, -1,  1],
  [-3, -1,  1, -2,  0],
  [ 5,  4, -1,  2,  3],
  [-2, -1,  3, -2,  0],
  [ 1,  1,  1,  2,  1],
  [-4,  0,  0,  0, -1],
  [ 4,  3, -3,  2,  2],
]
// Preserve photographic skin detail and add local contact shade in the eye sockets,
// under the nose and under the chin. These coordinates are in bind space, in metres.
function faceDetail(g, { eye: [ex, ey, ez] }, look) {
  const { position, tint } = g.attributes
  const a = new Uint8Array(position.count).fill(255)
  const [jaw, chin, cheek, bridge, brow] = profiles[look]
  const stubble = [0.22, 0.1, 0.38, 0, 0, 0, 0.16][look]
  const lip = [0.070, 0.072, 0.073, 0.063, 0.066, 0.063, 0.073][look]
  for (let i = 0; i < a.length; ++i) {
    if (tint.getX(i) !== 2) continue
    const x = Math.abs(position.getX(i)), y = position.getY(i) - ey, z = position.getZ(i)
    if (y > 0.06 || y < -0.19 || z < ez - 0.09) continue
    const patch = (u, v, w, h) => Math.exp(-(((x - u) / w) ** 2 + ((y - v) / h) ** 2))
    const front = T.MathUtils.smoothstep(z, ez - 0.09, ez - 0.025)
    const shade = 0.21 * patch(ex, 0.005, 0.022, 0.01) + 0.4 * patch(0, -lip * 0.63, 0.016, 0.005)
      + 0.57 * patch(0.008, -lip, 0.017, 0.0022) + 0.24 * patch(0.022, -lip, 0.004, 0.004)
      + 0.22 * patch(0, -lip - 0.013, 0.018, 0.005) + 0.15 * patch(ex, -0.01, 0.019, 0.006)
      + 0.36 * patch(0, -0.123, 0.062, 0.026) + 0.19 * patch(0.048, -0.054, 0.015, 0.023)
    // Beard shadow wraps around the jaw and fades before the lower lip.
    // Use bind-space distances so the tone stays attached during speech.
    const beard = stubble && (patch(0.042, -0.089, 0.027, 0.023) +
      0.78 * patch(0.006, -lip - 0.029, 0.031, 0.014) +
      0.8 * patch(0.012, -lip + 0.013, 0.015, 0.0048) +
      0.8 * patch(0.062, -0.056, 0.012, 0.029))
    a[i] = Math.round(255 * Math.max(0.17, 1 - front * (shade + beard * stubble)))
    const jawline = patch(0.052, -0.079, 0.027, 0.029)
    const cheekbone = patch(0.044, -0.031, 0.023, 0.018)
    const profile = chin * patch(0, -0.104, 0.026, 0.02) + cheek * cheekbone
      + bridge * patch(0, -0.025, 0.011, 0.021) + brow * patch(ex, 0.023, 0.023, 0.009)
    position.setX(i, position.getX(i) * (1 + front * (jaw * jawline + cheek * cheekbone) / 52))
    position.setZ(i, z + front * (0.001 * profile - 0.004 * patch(0, -lip, 0.038, 0.019)))
  }
  g.setAttribute('shade', new T.BufferAttribute(a, 1, true))
}
// A sleeve should follow the upper arm instead of flaring out like a
// shoulder pad. Taper both sides of the sleeve and gather the hem.
function fitShirt(g, bones, look) {
  const { position: p, tint, shade } = g.attributes
  const shoulder = bones.find(b => b[0] === 'shoulder1')[6]
  const waist = bones[0][6], tee = look === 1 || look === 2
  for (let i = 0; i < p.count; i++) {
    const slot = tint.getX(i)
    if (slot !== 1 && !(tee && slot === 2)) continue
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const side = Math.abs(x), down = shoulder - y
    const weight = T.MathUtils.smoothstep(side, 0.17, 0.295) * Math.exp(-(((down - 0.036) / 0.103) ** 2))
    if (slot === 2) {
      // The exposed upper arm continues into the sleeve. Move its hidden cap
      // with the fabric and taper back to the original elbow without a ledge.
      if (down > 0 && down < 0.23 && side > 0.17) {
        const cap = weight * (1 - T.MathUtils.smoothstep(down, 0.09, 0.2))
        p.setXYZ(i, x - Math.sign(x) * cap * 0.026, y, z * (1 - cap * 0.1))
      }
      continue
    }
    const fold = Math.sin((y - waist) * 85 + 4 * Math.sin(x * 13 + look) + z * 12)
    const gather = Math.exp(-(((y - waist - 0.07) / 0.092) ** 2))
    const tuck = (tee ? 0.022 : 0.009) * weight
    const seam = tee ? weight * T.MathUtils.smoothstep(down, -0.015, 0.1) : 0
    p.setXYZ(i, x - Math.sign(x) * tuck, y - 0.045 * seam, z * (1 - 0.09 * weight + 0.029 * gather * fold))
    shade.setX(i, 1 - 0.12 * seam - 0.16 * gather * (0.5 - fold * 0.5))
  }
}
// The left six columns of the shared cutout atlas are brows. Relax the
// inner ends and keep the lash strips attached to the blinking eyelids.
function relaxBrows(g, { eye: [, ey] }, look) {
  const { position: pos, uv } = g.attributes
  const thick = [0.55, 0.85, 1, 0, 0.15, 0, 0.4][look]
  // Facial hair uses its own pigment even on dyed hairstyles.
  g.attributes.tint.array.fill(7)
  for (let i = 0; i < pos.count; i++) {
    if (uv.getX(i) >= 0.6) {
      // Tuck the lash strips closer to the lids, with shorter lashes on the first three rigs.
      const length = look < 3 || look === 6 ? 0.63 : 0.9
      pos.setY(i, ey + (pos.getY(i) - ey) * length)
      continue
    }
    if (look === 1) {
      // Use the fuller brow in the first column with this rig's own arch.
      uv.setXY(i, 0.003 + (uv.getX(i) - 0.204) * 1.045, 0.829 + (uv.getY(i) - 0.822) * 0.81)
    }
    const x = Math.abs(pos.getX(i))
    const inside = 1 - T.MathUtils.smoothstep(x, 0.013, 0.046)
    const lift = [0.003, 0.004, 0.006, 0.001, 0.005, 0.007, 0.004][look] * inside
    // Fill out the brow over the ridge and let it narrow towards the temple.
    const weight = thick * (1 - T.MathUtils.smoothstep(x, 0.033, 0.057))
    const offset = (pos.getY(i) - ey) * 0.9 + 0.002 + lift
    const arch = look === 1 ? 0.003 * Math.exp(-(((x - 0.035) / 0.012) ** 2)) : 0
    pos.setY(i, ey + offset + weight * (offset - 0.017) * 0.65 - 0.002 * thick - arch)
    pos.setZ(i, pos.getZ(i) + 0.0006 + weight * 0.0018)
  }
}
// Add tiny left/right and up/down rotations of the textured eyeballs. Only
// those vertices move, so the catchlight and lid line stay on the face.
function eyeMotion(g, { eye: [ex, ey, ez] }) {
  const { position: pos, tint } = g.attributes
  const horizontal = new Float32Array(3 * pos.count), vertical = new Float32Array(3 * pos.count)
  for (let i = 0; i < pos.count; ++i) {
    if (tint.getX(i) !== 0) continue
    const x = pos.getX(i), front = pos.getZ(i) - ez + 0.012
    horizontal[i * 3] = front
    horizontal[i * 3 + 2] = Math.sign(x) * ex - x
    vertical[i * 3 + 1] = front
    vertical[i * 3 + 2] = ey - pos.getY(i)
  }
  for (const [name, data] of [['lookX', horizontal], ['lookY', vertical]]) {
    const attr = new T.BufferAttribute(data, 3)
    attr.name = name
    g.morphAttributes.position.push(attr)
  }
}

function keepFaces(g, include) {
  const { tint, position } = g.attributes, indices = []
  const keep = i => include(tint.getX(i), position.getY(i))
  for (let j = 0; j < g.index.count; j += 3) {
    const [a, b, c] = g.index.array.subarray(j, j + 3)
    if (keep(a) && keep(b) && keep(c)) indices.push(a, b, c)
  }
  g.setIndex(indices)
}

// Keep Sterling’s tailored suit, hands and skeleton. Fit a human face and
// separate hair to his neck using the same bone order and expression rig.
async function sterling(model) {
  const { default: suit } = await sources[6]()
  const raw = bytes(suit.bin).buffer
  const parts = {}
  for (const part of suit.meta.parts) {
    if (part.kind === 'brow') continue
    const g = geometry(raw, part)
    keepFaces(g, (slot, y) => slot === 5 || slot === 3 || (slot === 2 && y < 1.45))
    g.morphAttributes = {}
    parts[part.kind] = g
  }
  for (const k of ['body', 'lod']) keepFaces(model.parts[k], (slot, y) => slot === 0 || (slot === 2 && y > 1.497))
  const anchor = bones => bones.find(b => b[0] === 'head')[6]
  const lift = anchor(suit.meta.bones) - anchor(model.bones) + 0.013
  model.bones = suit.meta.bones
  model.fit[7] += lift
  for (const g of Object.values(model.parts)) {
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i)
      const jaw = Math.exp(-(((y - 1.62) / 0.042) ** 2))
      const collar = T.MathUtils.smoothstep(y, 1.537, 1.59)
      a.setXYZ(i, a.getX(i) * (0.75 + collar * 0.25 + 0.085 * jaw), y + lift, a.getZ(i) - 0.011 * (1 - collar))
    }
  }
  model.suit = { parts, color: await image(suit.color, true, 1024), normal: await image(suit.normal, false, 512) }
}
let wigs
const models = [], waiting = [], fileMaps = []
async function read(look) {
  const { default: file } = await sources[look === 6 ? 2 : look]()
  const raw = bytes(file.bin).buffer, parts = {}
  for (const p of file.meta.parts) parts[p.kind] = geometry(raw, p)
  for (const g of [parts.body, parts.lod]) {
    faceDetail(g, file.meta.head, look)
    if (look !== 6) fitShirt(g, file.meta.bones, look)
  }
  relaxBrows(parts.cut, file.meta.head, look)
  eyeMotion(parts.body, file.meta.head)
  wigs ??= import('./people/hair.js').then(async ({ default: f }) => {
    const raw = bytes(f.bin).buffer
    return { map: await image(f.cut, true), styles: f.meta.styles.map((s) => geometry(raw, s)) }
  })
  // The president and the third student use the same head atlas. Share
  // textures only, as the president needs independently fitted geometry.
  const high = preference() === 'high'
  const [[color, normal], hair] = await Promise.all([fileMaps[look === 6 ? 2 : look] ??= Promise.all([
    image(file.color, true, high ? 1280 : 1024), image(file.normal, false, high ? 640 : 512),
  ]), wigs])
  const model = { ...file.meta, fit: file.meta.fit.slice(), parts, color, normal, hair, fitted: [] }
  if (look === 6) await sterling(model)
  return (models[look] = model)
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
      const height = m[4] * x + m[5] * y + m[6] * z + m[7]
      const clearance = style === 6 || style === 7 ? 0.006 * T.MathUtils.smoothstep(height, model.head.top - 0.076, model.head.top) : 0
      a.setXYZ(i, m[0] * x + m[1] * y + m[2] * z + m[3], height + clearance, m[8] * x + m[9] * y + m[10] * z + m[11])
    }
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7)
    return g
  })())
}
// Tint slots: 0 eyes, 1 shirt, 2 skin, 3 shoes, 4 hair, 5 trousers, 6 trim, 7 brows and lashes.
// Preserve the source albedo, with a small amount of wrap on skin and fabric.
const softLight = T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += dotNL * directLight.color *').replace('vec3 irradiance = dotNL * directLight.color;', `
  vec3 irradiance = dotNL * directLight.color;
  float bare = dot( geometryNormal, directLight.direction );
  if(kind==2) irradiance = directLight.color * mix( vec3(saturate(bare)), pow( vec3(saturate((bare+.36)/1.36)), vec3(1.,1.4,1.6) ), .7 );
  else if(kind==4||kind==1||kind==5) irradiance = directLight.color * saturate((bare+.16)/1.16);`)
function dress(mat, own) {
  mat.defaultAttributeValues = { shade: [1], scalp: [0] }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own)
    s.vertexShader = 'attribute float tint;attribute float scalp;attribute float shade;varying float slot;varying float crown;varying float nook;varying vec3 still;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slot=tint;crown=scalp;nook=shade;still=position;')
    s.fragmentShader =
      'uniform vec3 tints[9];uniform float everyday;uniform vec4 brim;uniform float freckles;uniform vec3 nose;varying float slot;varying float crown;varying float nook;varying vec3 still;int kind;\n' +
      s.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', softLight)
        .replace('#include <map_fragment>', `#include <map_fragment>
  kind=int(slot+.5);
  if(kind==4&&still.y>brim.x+brim.y*(still.z-brim.z)&&brim.w>.5)discard;
  float ink=kind==1?smoothstep(.06,.2,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b)):0.;
  // Save the printed jokes for the leads. Students passing them wear plain tees.
  if(kind==1 && everyday>.5) {
    float base=mix(dot(diffuseColor.rgb,vec3(.21,.72,.07)),.62,ink);
    diffuseColor.rgb=tints[1]*base;
  } else diffuseColor.rgb=mix(diffuseColor.rgb*tints[kind],diffuseColor.rgb,ink);
  if(kind==0){
    float luminance=dot(diffuseColor.rgb,vec3(.21,.72,.07));
    diffuseColor.rgb=mix(vec3(luminance),diffuseColor.rgb,.72)*.93;
  }
  if(kind==2||kind==1)diffuseColor.rgb*=nook;
  if(kind==2){
    if(freckles>.5){
      vec3 f=(still-nose)*vec3(.8,1.3,.6);float near=exp(-dot(f.xy,f.xy)*520.)*step(nose.z-.07,still.z);
      vec2 cell=still.xy*170.,id=floor(cell);float r=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5);
      vec2 at=fract(cell)-.5-vec2(r-.5,fract(r*17.)-.5)*.5;
      diffuseColor.rgb*=1.-near*step(.5,r)*(1.-smoothstep(.1,.26,length(at)))*vec3(.22,.36,.4);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,tints[4]*.25,crown*.9);
  }
  if(kind==1||kind==5){
    float weave=sin(still.y*2500.)*sin((still.x+still.z)*2100.);
    diffuseColor.rgb*=1.+weave*.065*(1.-smoothstep(.001,.004,length(fwidth(still))));
  }
  // Baked contact shade keeps some colour, so folds and creases never go grey.
  vec3 deep=kind==2?vec3(.62,.30,.24):vec3(.42,.36,.40);
  float hid=1.-smoothstep(.12,.82,nook);
  if(kind!=0&&kind!=4)diffuseColor.rgb*=mix(vec3(1.),deep*mix(.35,1.,smoothstep(.0,.25,nook)),hid);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=kind==0?.12:kind==2?.52:kind==4?.56:kind==3?.62:.92;')
        .replace('#include <opaque_fragment>', `float edge=pow(1.-saturate(dot(normal,normalize(vViewPosition))),kind==2?3.:2.4);
  if(kind==0){
    vec3 catchlight=normalize(vec3(-.30,.46,1.)+normalize(vViewPosition));
    outgoingLight+=vec3(.60,.65,.70)*pow(saturate(dot(normal,catchlight)),140.);
  }
  if(kind==2)outgoingLight+=diffuseColor.rgb*vec3(.20,.07,.035)*edge;
  if(kind==1||kind==5||kind==6)outgoingLight+=diffuseColor.rgb*edge*.38*nook;
  if(kind==4)outgoingLight+=(diffuseColor.rgb+.02)*edge*.5*nook;

#include <opaque_fragment>`)
  }
  mat.customProgramCacheKey = () => 'student'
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
  const skeleton = new T.Skeleton(bones, inverse), style = p.hair ?? i
  const tone = new T.Color(tones[p.skin ?? i]), avg = model.skin
  const shirt = p.kind === 'security' ? 0x273a56 : (p.npc ? casual : cloths)[p.outfit ?? i]
  const worn = wear(model, { ...p, shirt })
  const legs = p.npc ? trousers[(parseInt(String(p.id).slice(3)) || 0) % trousers.length] : trousers[0]
  const own = {
    tints: { value: [
      linear('#ffffff', 1), linear(shirt, 1.22), new T.Color(tone.r / avg[0], tone.g / avg[1], tone.b / avg[2]),
      linear(soles[p.shoes || 0], 1.12), linear(hairs[style], 1.7), legs,
      linear(look === 4 ? 0xe9e2d2 : 0xf2ead9, 1.35), linear(model.suit ? 0x574e4a : 0x33231c, 1.5), legs,
    ] },
    everyday: { value: p.npc ? 1 : 0 },
    brim: { value: worn.brim },
    freckles: { value: p.features === 3 ? 1 : 0 },
    nose: { value: new T.Vector3(0, model.head.eye[1] - 0.026, model.head.front) },
  }
  const cloth = dress(new T.MeshStandardMaterial({ map: model.color, normalMap: model.normal, roughness: 0.88 }), own)
  const strands = dress(new T.MeshStandardMaterial({ map: model.hair.map, roughness: 0.62, alphaTest: 0.32, side: T.DoubleSide }), own)
  const put = (geo, mat, shadow = true) => {
    const mesh = new T.SkinnedMesh(geo, mat)
    mesh.bind(skeleton, new T.Matrix4())
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    mesh.boundingSphere = geo.boundingSphere
    root.add(mesh)
    return mesh
  }
  const near = put(model.parts.body, cloth), far = put(model.parts.lod, cloth)
  const lids = put(model.parts.cut, strands, false)
  put(fit(model, model.suit ? 0 : style), strands)
  let suit, jacket, jacketFar
  if (model.suit) {
    suit = dress(new T.MeshStandardMaterial({ map: model.suit.color, normalMap: model.suit.normal }), own)
    jacket = put(model.suit.parts.body, suit)
    jacketFar = put(model.suit.parts.lod, suit)
    jacketFar.visible = false
  }
  const accessories = worn.parts.map(([geo, mat]) => {
    const mesh = put(geo, mat)
    mesh.userData.baked = true
    return mesh
  })
  near.userData.person = true
  far.visible = false
  root.userData.free = () => { cloth.dispose(); strands.dispose(); suit?.dispose() }
  const { head } = root.userData.bones
  head.scale.x = [1, 1.027, 0.978, 1][p.features || 0]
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
    if (jacket) { jacket.visible = !distant; jacketFar.visible = distant }
    far.visible = distant
    for (const item of accessories) item.visible = !p.npc || !distant || away < 30 || worn.brim.w > 0
    if (distant && last !== 0 && tick++ % (away > 38 ? 4 : 2) && !lift) return
    const dt = Math.min(0.1, Math.max(0, t - last))
    last = t
    state.passenger = !!p.ride
    Object.assign(state, { speed: speed * 1.6, emote, mode: mode || 0, sitting, lift, look })
    move.update(t, state)
    busy.grip += ((hands ? 1 : 0) - busy.grip) * (1 - Math.exp(-dt * 13))
    if (hands) busy.what = hands
    if (busy.grip > 0.01) for (const [k, shoulder, elbow] of arms) {
      const type = busy.what === 'type'
      shoulder.quaternion.slerp(busy.q.setFromEuler(busy.e.set(type ? -0.72 + 0.05 * Math.sin(t * 19 + k) : busy.what === 'carry' ? -0.62 : -0.9, 0, k * (type ? -0.08 : 0.04))), busy.grip)
      elbow.quaternion.slerp(busy.q.setFromEuler(busy.e.set(type ? -0.95 : busy.what === 'carry' ? -0.9 : -0.25, 0, 0)), busy.grip)
    }
    if (distant) return
    const ease = 1 - Math.exp(-dt * 9), talk = root.userData.talking || root.parent?.userData.talking
    // A quicker downstroke, slower recovery and slightly different cadence per actor.
    const beat = (t + seed) % (3.4 + 0.96 * Math.sin(seed))
    const b = beat < 0.063 ? T.MathUtils.smoothstep(beat, 0, 0.063) : 1 - T.MathUtils.smoothstep(beat, 0.063, 0.185)
    const glad = root.userData.glad || root.parent?.userData.glad
    const rest = [0.18, 0.28, 0.09, 0.13, 0.22, 0.15, 0.14][look] + 0.035 * Math.sin(t * 1.23 + seed)
    smile += ((emote === 5 || emote === 11 ? 0 : glad || emote ? 0.6 : rest) - smile) * ease
    brow += ((emote === 5 || emote === 11 || emote === 15 ? 0.9 : emote ? 0.6 : glad ? 0.36 : 0.15) - brow) * ease
    mouth += ((talk ? (0.29 + 0.21 * Math.sin(t * 17 + seed) + 0.18 * Math.sin(t * 29)) * T.MathUtils.smoothstep(Math.sin(t * 5.5 + seed), -1, -0.65) : 0) - mouth) * (1 - Math.exp(-dt * 24))
    face[0] = lid[0] = b
    face[1] = T.MathUtils.clamp(mouth, 0, 0.8)
    face[2] = smile * (1 - 0.55 * mouth)
    face[3] = lid[1] = brow
    // Hold each fixation briefly instead of sweeping continuously side to side.
    const fixation = Math.floor(t * 0.74 + seed + 0.15 * Math.sin(t * 1.8 + seed))
    const tracking = 1 - Math.exp(-dt * 29)
    const range = speed || mode ? 0.035 : 0.095
    eased.x += (Math.sin(fixation * 47.3 + seed) * range - eased.x) * tracking
    eased.y += ((hands === 'type' ? -0.13 : Math.cos(fixation * 18.4) * 0.035) - eased.y) * tracking
    face[4] = eased.x
    face[5] = eased.y
    // Eyes lead a small head turn. The rig writes a fresh orientation every frame.
    if (!emote && !mode) {
      const aim = root.userData.aim ??= new T.Vector2()
      aim.lerp(eased, 1 - Math.exp(-dt * 4))
      head.rotateY(aim.x * 0.9)
      head.rotateX(-aim.y * 0.7 + (talk ? 0.032 * Math.sin(t * 6 + seed) : 0))
    }
  }
  return root
}
