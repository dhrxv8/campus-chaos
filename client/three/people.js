import * as T from 'three'

// Skinned people. Each model file holds one body with quantised buffers and three
// texture sheets. Bones rest with straight arms and identity rotations, so poses
// written for the simple rig (shoulder1, elbow1, hip1 ...) mean the same thing here.
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const image = async (url, srgb) => {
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
const types = { pos: [Int16Array, 3, 1], nor: [Int8Array, 3, 1], uv: [Uint16Array, 2, 1], ji: [Uint8Array, 4, 0], jw: [Uint8Array, 4, 1], tint: [Uint8Array, 1, 0] }
const names = { pos: 'position', nor: 'normal', uv: 'uv', ji: 'skinIndex', jw: 'skinWeight', tint: 'tint' }

export async function decode(file) {
  const raw = bytes(file.bin).buffer, parts = {}
  for (const p of file.meta.parts) {
    const g = new T.BufferGeometry()
    for (const [k, [Type, size, norm]] of Object.entries(types)) {
      const [at, n] = p[k]
      let array = new Type(raw, at, n)
      // Positions span two metres each way, stored as 16-bit fractions.
      if (k === 'pos') array = Float32Array.from(array, (v) => (v / 32767) * 2)
      g.setAttribute(names[k], new T.BufferAttribute(array, size, k !== 'pos' && !!norm))
    }
    g.setIndex(new T.BufferAttribute(new Uint16Array(raw, ...p.ix), 1))
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7)
    parts[p.kind] = g
  }
  const [color, normal, cut] = await Promise.all([image(file.color, true), image(file.normal), image(file.cut, true)])
  return { bones: file.meta.bones, parts, color, normal, cut }
}
// Tint slots: 1 shirt, 2 skin, 3 shoes, 4 hair, 5 trousers.
function tinted(mat, tints) {
  mat.userData.tints = tints
  mat.onBeforeCompile = (s) => {
    s.uniforms.tints = { value: tints }
    s.vertexShader = 'attribute float tint;varying float slot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slot=tint;')
    s.fragmentShader =
      'uniform vec3 tints[6];varying float slot;\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n int kind=int(slot+.5);diffuseColor.rgb*=tints[kind];')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=kind==0?.12:kind==2?.52:kind==4?.55:roughnessFactor;')
        // Light bleeding through thin skin softens the shadow edge and warms it.
        .replace('#include <opaque_fragment>', 'if(kind==2)outgoingLight+=diffuseColor.rgb*vec3(.09,.025,.012)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => 'person'
  return mat
}
export function person(model, colours = {}) {
  const root = new T.Group(), bones = [], inverse = []
  const m = new T.Matrix4()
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
  const skeleton = new T.Skeleton(bones, inverse)
  const tints = ['#ffffff', colours.shirt ?? '#ffffff', colours.skin ?? '#ffffff', colours.shoes ?? '#ffffff', colours.hair ?? '#ffffff', colours.pants ?? '#ffffff'].map((c) => new T.Color(c))
  const cloth = tinted(new T.MeshStandardMaterial({ map: model.color, normalMap: model.normal, roughness: 0.86 }), tints)
  const hair = tinted(new T.MeshStandardMaterial({ map: model.cut, roughness: 0.6, alphaTest: 0.35, side: T.DoubleSide }), tints)
  for (const [kind, mat] of [['body', cloth], ['cut', hair]]) {
    const mesh = new T.SkinnedMesh(model.parts[kind], mat)
    mesh.bind(skeleton, new T.Matrix4())
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = model.parts[kind].boundingSphere
    root.add(mesh)
  }
  root.userData.bones = Object.fromEntries(bones.map((b) => [b.name, b]))
  return root
}
