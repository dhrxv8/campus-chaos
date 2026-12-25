import * as T from 'three'
import { motion } from './motion.js'
import { wear } from './gear.js'

// Skinned people. Each file in people/ holds one body with quantised buffers and its texture
// sheets; hair is shared by all of them. Bones rest with straight arms and identity rotations,
// so poses written for the simple rig (shoulder1, elbow1, hip1 ...) mean the same thing here.
const sources = [
  () => import('./people/p0.js'), () => import('./people/p1.js'), () => import('./people/p2.js'),
  () => import('./people/p3.js'), () => import('./people/p4.js'), () => import('./people/p5.js'),
]
export const tones = [0xb5794f, 0x7f4f35, 0xd6a37e, 0x54331f, 0x9c6240, 0xe9b796]
const hairs = [0x2c1f1a, 0x1b1614, 0x7a3420, 0x17120f, 0x16151a, 0xb8602c, 0xcf9a4a, 0x5d2f86]
const cloths = [0xa4143c, 0xf2ab2c, 0x1a887c, 0x7a5ab5, 0x2f5a90, 0xe65a3a, 0x25242f, 0xf4ead8]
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
const types = { pos: [Int16Array, 3, 1], nor: [Int8Array, 3, 1], uv: [Uint16Array, 2, 1], ji: [Uint8Array, 4, 0], jw: [Uint8Array, 4, 1], tint: [Uint8Array, 1, 0], scalp: [Uint8Array, 1, 1] }
const names = { pos: 'position', nor: 'normal', uv: 'uv', ji: 'skinIndex', jw: 'skinWeight', tint: 'tint', scalp: 'scalp' }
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
  const skeleton = new T.Skeleton(bones, inverse), style = p.hair ?? i, tone = new T.Color(tones[p.skin ?? i]), avg = model.skin
  const shirt = p.kind === 'security' ? 0x273a56 : cloths[p.outfit ?? i]
  const worn = wear(model, { ...p, shirt })
  const own = {
    tints: { value: [linear('#ffffff', 1), linear(shirt, 1.6), new T.Color(tone.r / avg[0], tone.g / avg[1], tone.b / avg[2]), linear(soles[p.shoes || 0], 1.12), linear(hairs[style], 1.7), linear('#ffffff', 1), linear(look === 4 ? 0xe9e2d2 : 0xf2ead9, 1.35)] },
    brim: { value: worn.brim },
    freckles: { value: p.features === 3 ? 1 : 0 },
    nose: { value: new T.Vector3(0, model.head.eye[1] - 0.026, model.head.front) },
  }
  const cloth = tinted(new T.MeshStandardMaterial({ map: model.color, normalMap: model.normal, roughness: 0.88 }), own)
  const strands = tinted(new T.MeshStandardMaterial({ map: model.hair.map, roughness: 0.55, alphaTest: 0.32, side: T.DoubleSide }), own)
  const put = (geo, mat, shadow = true) => {
    const mesh = new T.SkinnedMesh(geo, mat)
    mesh.bind(skeleton, new T.Matrix4())
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    mesh.boundingSphere = geo.boundingSphere
    root.add(mesh)
    return mesh
  }
  const near = put(model.parts.body, cloth), far = put(model.parts.lod, cloth), lids = put(model.parts.cut, strands, false)
  put(fit(model, style), strands)
  for (const [geo, mat] of worn.parts) put(geo, mat).userData.baked = true
  near.userData.person = strands.userData.person = true
  far.visible = false
  root.userData.free = () => { cloth.dispose(); strands.dispose() }
  // Faces: rounder or narrower heads, blinking, talking and grinning.
  const { head } = root.userData.bones, wide = [1, 1.06, 0.95, 1][p.features || 0]
  head.scale.set(1.05 * wide, 1.05, 1.05 * (wide > 1 ? 1.02 : 1))
  const seed = Math.random() * 60, move = motion(root, { seed, cast: look > 2 ? 0 : 1 })
  const state = { speed: 0, emote: 0, mode: 0, sitting: false, lift: 0, look: 0, style: look }, at = new T.Vector3()
  const face = near.morphTargetInfluences, lid = lids.morphTargetInfluences
  let last = 0, smile = 0, mouth = 0, brow = 0, tick = Math.floor(seed)
  root.userData.animate = (t, speed, emote, mode, sitting = false, lift = 0) => {
    root.getWorldPosition(at)
    const away = at.distanceTo(lens), distant = away > 13 && lens.y > -1e3
    near.visible = lids.visible = !distant
    far.visible = distant
    if (distant && tick++ % (away > 38 ? 4 : 2) && !lift) return
    Object.assign(state, { speed: speed * 1.6, emote, mode: mode || 0, sitting, lift, look })
    move.update(t, state)
    if (distant) return
    const dt = Math.min(0.1, Math.max(0, t - last)), ease = 1 - Math.exp(-dt * 9), talk = root.userData.talking || root.parent?.userData.talking
    last = t
    const beat = (t + seed) % 4.3, b = beat < 0.17 ? Math.sin((beat / 0.17) * Math.PI) : 0
    smile += ((emote && emote !== 5 && emote !== 11 ? 0.85 : [0.22, 0.3, 0.05, 0.1, 0.32, 0.25][look]) - smile) * ease
    brow += ((emote === 5 || emote === 11 || emote === 15 ? 0.9 : emote ? 0.45 : 0.08) - brow) * ease
    mouth += ((talk ? 0.35 + 0.35 * Math.sin(t * 17 + seed) + 0.25 * Math.sin(t * 29) : 0) - mouth) * (1 - Math.exp(-dt * 24))
    face[0] = lid[0] = b
    face[1] = Math.max(0, mouth)
    face[2] = smile
    face[3] = lid[1] = brow
  }
  return root
}
