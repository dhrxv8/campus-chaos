import * as T from 'three'
import { group, cyl, rod, texture, bake } from './geometry.js'
import { surface } from './materials.js'
import { rng } from '../core/config.js'
import { trees } from '../core/world.js'
import { inMall } from '../geo/planting.js'

// Separate leaflets on a bent ribbon give each palm a feathered silhouette.
export function palmLeaf() {
  const map = texture(1024, 256, (c) => {
    const r = rng(247)
    c.fillStyle = '#c7b678'
    c.beginPath()
    c.moveTo(0, 122)
    c.lineTo(1024, 128)
    c.lineTo(0, 134)
    c.fill()
    for (const k of [-1, 1])
      for (let i = 0; i < 99; i++) {
        const t = i / 99,
          x = 18 + t * 952 + r() * 4
        const len = (0.18 + 0.82 * Math.sin(Math.pow(t, 0.77) * Math.PI)) * (82 + r() * 42)
        const dx = (0.57 + t * 0.71) * len * (0.78 + r() * 0.36)
        c.beginPath()
        c.moveTo(x, 128)
        c.quadraticCurveTo(x + dx * 0.31, 128 - k * len * 0.71, x + dx, 128 - k * len)
        c.quadraticCurveTo(x + dx * 0.46, 128 - k * len * 0.69, x + 7 + r() * 5, 128)
        c.fillStyle = ['#adc57d', '#d9db92', '#c3db91', '#8eac67', '#719355'][Math.floor(r() * 5)]
        c.fill()
        c.strokeStyle = '#c0c881b0'
        c.lineWidth = 0.9
        c.stroke()
      }
  })
  map.anisotropy = 8
  return new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.35,
    roughness: 0.84,
  })
}
export function crown(rand, fronds = 34, segments = 6) {
  const points = [],
    uv = [],
    colors = [],
    ix = []
  const c = new T.Color()
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.39996,
      level = (i + rand() * 0.45) / fronds
    const reach = (2.86 + 0.52 * rand()) * (0.56 + 0.5 * Math.sin(level * 3.84 + 0.27))
    const up = 2.46 - 4.37 * level,
      sway = rand() * 0.84 - 0.42
    const size = (0.84 + 0.32 * rand()) * 0.547
    const base = points.length / 3
    for (let j = 0; j <= segments; j++) {
      const t = j / segments
      for (let k = -1; k <= 1; k++) {
        const s = t * reach,
          side = k * size + sway * t * t
        const h =
          t * up +
          Math.sin(t * 2.677) * (0.69 + level * 0.84) -
          0.19 * Math.abs(k) +
          0.12 * Math.sin(a) * k
        points.push(Math.sin(a) * s + Math.cos(a) * side, h, Math.cos(a) * s - Math.sin(a) * side)
        uv.push(t, k * 0.5 + 0.5)
        c.set(level > 0.88 ? 0xb59d60 : level > 0.72 ? 0x91a354 : level < 0.29 ? 0xc3d176 : 0x7d995d)
        c.multiplyScalar((0.51 + t * 0.88) * (1 + Math.sin(a) * 0.17))
        colors.push(c.r, c.g, c.b)
        if (j < segments && k < 1) {
          const v = base + 3 * j + k + 1
          ix.push(v, v + 3, v + 1, v + 1, v + 3, v + 4)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
export function trunk() {
  const bark = surface('date bark', '#51372b', null, (c, r) => {
    c.save()
    c.scale(1, 1.05)
    for (let i = -1; i < 22; i++) {
      const y = 24 * i
      for (let j = -1; j < 11; j++) {
        const x = (j + (i % 2) * 0.5) * 51.2
        const size = 18 + 6 * r()
        c.fillStyle = ['#7d6450', '#857059', '#8d7259', '#6f6353', '#88715f'][Math.floor(r() * 5)]
        c.beginPath()
        c.moveTo(x, y - size)
        c.lineTo(x + 25, y - 3)
        c.lineTo(x + 13, y + 12)
        c.lineTo(x + 1, y + 19)
        c.lineTo(x - 22, y + 2)
        c.fill()
        c.fillStyle = '#37261aa3'
        c.beginPath()
        c.moveTo(x - 19, y)
        c.lineTo(x + 19, y)
        c.lineTo(x, y + 13)
        c.fill()
        c.strokeStyle = '#eac9949c'
        c.lineWidth = 2 + r()
        c.beginPath()
        c.moveTo(x - 22, y - 3)
        c.lineTo(x, y + 2)
        c.lineTo(x + 22, y - 3)
        c.stroke()
      }
    }
    c.restore()
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = i % 2 ? '#1d12096b' : '#ffead847'
      c.fillRect(r() * 512, r() * 512, r() * 2, r() * 6)
    }
  })
  bark.map.repeat.set(2, 3)
  bark.bumpMap = bark.map
  bark.bumpScale = 0.032
  const g = new T.CylinderGeometry(0.186, 0.236, 1, 13, 19)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5
    const radius =
      0.954 + 0.047 * Math.sin(t * 98) + 0.145 * Math.exp(-t * 20) + 0.23 * Math.exp((t - 1) * 14)
    p.setX(i, p.getX(i) * radius)
    p.setZ(i, p.getZ(i) * radius)
  }
  g.computeVertexNormals()
  return [g, bark]
}
export function leafSpray(blossom = false) {
  const r = rng(blossom ? 739 : 989)
  const map = texture(256, 256, (c) => {
    for (let i = 0; i < 740; i++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * (98 + 8 * Math.sin(a * 7) + 15 * Math.cos(a * 4))
      const x = 128 + Math.sin(a) * d,
        y = 128 + Math.cos(a) * d
      c.fillStyle =
        blossom && r() > 0.78
          ? ['#ff5478', '#fc90b3', '#f53765'][i % 3]
          : ['#567334', '#709143', '#426530', '#94ac49', '#657d32'][i % 5]
      c.beginPath()
      c.ellipse(x, y, 3 + r() * 4, 6 + r() * 7, a + r() - 0.5, 0, Math.PI * 2)
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, alphaTest: 0.41, roughness: 0.945 })
}
export function groveInstances(root, g, m, transforms, cast = true) {
  if (!transforms.length) return
  const inst = new T.InstancedMesh(g, m, transforms.length)
  const tmp = new T.Object3D()
  transforms.forEach(([x, y, z, a = 0, w = 1, h = w, d = w, pitch = 0, roll = 0], i) => {
    tmp.position.set(x, y, z)
    tmp.rotation.set(pitch, a, roll, 'YXZ')
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    inst.setMatrixAt(i, tmp.matrix)
  })
  inst.castShadow = cast
  inst.receiveShadow = true
  inst.computeBoundingSphere()
  root.add(inst)
  return inst
}
export function groves(root, elevation) {
  const rand = rng(780)
  const palms = [],
    heads = [],
    canopy = [],
    shrubs = [],
    blooms = [],
    shadows = [],
    cacti = []
  const branches = group()
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4
    const base = [0, 1.13 + j * 0.137, 0],
      end = [Math.cos(a) * 1.164, 2.786 + Math.sin(j * 0.55) * 0.35, Math.sin(a) * 1.164]
    rod(branches, base, end, 0.09, 0x70604e, 0.021, 7)
    rod(
      branches,
      [end[0] * 0.7, end[1] - 0.4, end[2] * 0.7],
      [end[0] * 0.8, end[1] + 0.44, end[2] * 0.8],
      0.043,
      0x655343,
      0.013,
      6,
    )
  }
  cyl(branches, 0, 1.126, 0, 0.092, 0.206, 2.32, 0x63503c, 10)
  const tree = bake(branches),
    woody = []
  const agave = group()
  cyl(agave, 0, 1, 0, 0.137, 0.179, 2.0, 0x557358, 14)
  for (let i = 0; i < 14; i++) {
    const a = i * 0.449
    rod(
      agave,
      [0.181 * Math.sin(a), 0.05, 0.181 * Math.cos(a)],
      [0.137 * Math.sin(a), 2, 0.137 * Math.cos(a)],
      0.012,
      0x829262,
    )
  }
  for (const k of [-1, 1]) {
    const h = 1 + k * 0.214
    rod(agave, [0, h, 0], [k * 0.455, h + 0.142, 0], 0.104, 0x54744d)
    rod(agave, [k * 0.455, h + 0.142, 0], [k * 0.455, h + 0.798, 0], 0.102, 0x597851, 0.078)
  }
  const cactus = bake(agave)
  function palm(x, z, h, size) {
    const y = elevation(x, z)
    const a = rand() * 6.283
    palms.push([x, y + h / 2, z, a, size, h, size])
    heads.push([x, y + h - 0.093, z, a, size])
    shadows.push([x, y + 0.019, z, a, 2.46 * size])
  }
  for (const { x, y: z, type, row, garden, h } of trees) {
    if (row && !inMall({ row, x })) continue
    if (!row && !garden) continue // drawn by places/canopy.js at the measured size
    const y = elevation(x, z)
    if (row) {
      palm(x, z, 4.28 + rand() * 1.43, 0.93 + rand() * 0.217)
      continue
    }
    if (garden) {
      palm(x, z, h || 4.813 + rand(), 1.064)
      continue
    }

    const s = 0.836 + rand() * 0.413
    if (type > 0.63) palm(x, z, 4.438 + rand() * 3.549, s * 0.941)
    else if (type < 0.155) cacti.push([x, y, z, rand() * 6.28, s])
    else {
      woody.push([x, y, z, 0, s])
      shadows.push([x, y + 0.018, z, 0, 3.371 * s])
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          d = rand() * 1.523
        canopy.push([
          x + Math.sin(a) * d * s,
          y + (3.693 - 0.631 * d + rand() * 0.786) * s,
          z + Math.cos(a) * d * s,
          a,
          (1.793 + rand() * 0.768) * s,
          1.84 * s,
          1,
          -rand() * 1.871,
          rand(),
        ])
      }
    }
  }
  const [g, bark] = trunk()
  const plain = new T.PlaneGeometry(1, 1)
  const foliage = leafSpray(),
    frond = palmLeaf()
  const shadow = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    opacity: 0.58,
    map: texture(128, 128, (c) => {
      const grad = c.createRadialGradient(64, 64, 5, 64, 64, 64)
      grad.addColorStop(0, '#160f0cee')
      grad.addColorStop(0.34, '#21130c88')
      grad.addColorStop(1, '#2f281000')
      c.fillStyle = grad
      c.fillRect(0, 0, 128, 128)
    }),
  })
  function batches(geometry, mat, items, distant) {
    // The campus culler compacts this list per instance, including shadow reach.
    const mesh = groveInstances(root, geometry, mat, items)
    if (!mesh) return
    mesh.frustumCulled = false
    if (distant) mesh.userData.distant = distant
  }
  // Both levels share the same fronds, tips, UVs and bend. Sample the
  // centre and ends of each blade in the distance, skipping four rows.
  const seed = Math.floor(rand() * 0x7fffffff)
  batches(g, bark, palms, new T.CylinderGeometry(0.186, 0.236, 1, 7, 2))
  batches(crown(rng(seed)), frond, heads, crown(rng(seed), 34, 2))
  batches(tree.geometry, tree.material, woody)
  batches(plain, foliage, canopy)
  batches(plain, foliage, shrubs)
  batches(plain, leafSpray(true), blooms)
  groveInstances(root, cactus.geometry, cactus.material, cacti)
  groveInstances(root, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadow, shadows, false)
}
