import * as T from 'three'
import { texture, mesh, bake } from './geometry.js'
import { rng } from '../core/config.js'

// Surfaces repeat in campus units. Generate the detail once, including the
// mortar, chipped edges and aggregate. No image requests during a walk.
const cache = new Map()
export function surface(name, color, span, painter, params = {}) {
  if (cache.has(name)) return cache.get(name)
  const map = texture(512, 512, (c, w, h) => {
    const rand = rng(205 + name.length * 37)
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    painter(c, rand)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.9, ...params })
  mat.name = name
  mat.userData.span = span
  cache.set(name, mat)
  return mat
}
function noise(c, r, count = 33000, size = 1.35) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = r() > 0.49 ? '#fff5db20' : '#210e091e'
    c.fillRect(r() * 512, r() * 512, size * (0.55 + r()), size)
  }
}
function masonry(xCount, yCount, palette, joint = 1.1, offset = true) {
  return (c, r) => {
    const dx = 512 / xCount,
      dy = 512 / yCount
    for (let j = 0; j < yCount; j++)
      for (let i = -1; i < xCount; i++) {
        const x = (i + (offset && j % 2 ? 0.5 : 0)) * dx,
          y = j * dy
        c.fillStyle = palette[Math.floor(r() * palette.length)]
        c.fillRect(x + joint, y + joint, dx - joint, dy - joint)
        c.fillStyle = '#fff4d638'
        c.fillRect(x + joint, y + joint, dx - joint, 1)
        c.fillStyle = '#1c0d1438'
        c.fillRect(x + joint, y + dy - 1, dx - joint, 1.4)
        for (let k = 0; k < 6; k++) c.fillRect(x + dx * r(), y + dy * r(), 1 + r() * 3, 0.7)
      }
    noise(c, r)
  }
}
export function materials() {
  const brick = surface(
    'russet',
    '#bd9380',
    1.85,
    masonry(10, 24, ['#ac5032', '#ae5539', '#9b452f', '#994329', '#bc6640', '#a6492f', '#b34c31'], 1.65),
  )
  const clay = surface(
    'pressed brick',
    '#915743',
    1.67,
    masonry(12, 27, ['#a45834', '#a05b38', '#a65837', '#9a5134', '#ac5d39', '#a2593a'], 1.26),
  )
  const terracotta = surface(
    'clay tile',
    '#8f462c',
    1.85,
    masonry(12, 11, ['#b15639', '#b66243', '#c06044', '#b4573c'], 1.2, false),
  )
  const rock = surface(
    'split limestone',
    '#80786f',
    2.4,
    masonry(6, 12, ['#ccc1aa', '#b7ae9f', '#d3c8b3', '#b5ae9e', '#e0d2bf', '#bfb6a2'], 2),
  )
  const pavers = surface(
    'fired clay',
    '#ad8b74',
    2.35,
    masonry(9, 18, ['#a65843', '#a75443', '#be7656', '#b46144', '#a55640', '#c67953'], 1.5),
  )
  const tile = surface(
    'sandstone',
    '#9b8878',
    4.1,
    masonry(4, 4, ['#ebd6ba', '#ebd5b9', '#e3ccb3', '#e2cfb6', '#e7d1b4'], 1.35, false),
  )
  const slate = surface(
    'slate',
    '#272631',
    2.8,
    masonry(14, 20, ['#545353', '#444349', '#51535a', '#49494e', '#585956', '#4a4647'], 1.45),
  )
  const concrete = surface('cast concrete', '#cab69f', 3.8, (c, r) => {
    for (let x = 0; x < 512; x += 128) {
      c.fillStyle = '#594b3939'
      c.fillRect(x, 0, 1, 512)
      for (let y = 32; y < 512; y += 128)
        for (const p of [x + 17, x + 112]) {
          c.beginPath()
          c.arc(p, y, 1.9, 0, Math.PI * 2)
          c.fill()
        }
    }
    noise(c, r, 55000, 1.7)
  })
  const grass = surface('turf', '#6d9145', 3.7, (c, r) => {
    for (let i = 0; i < 450; i++) {
      const x = r() * 512,
        y = r() * 512,
        s = r() * 34
      const g = c.createRadialGradient(x, y, 0, x, y, s + 0.01)
      g.addColorStop(0, i % 3 ? '#3e591944' : '#b7af4f77')
      g.addColorStop(1, '#53551400')
      c.fillStyle = g
      c.fillRect(x - s, y - s, 2 * s, 2 * s)
    }
    for (let i = 0; i < 53000; i++) {
      c.fillStyle = ['#183f1688', '#dedf6877', '#e3c67b55', '#112e0e4e'][i % 4]
      const x = r() * 512,
        y = r() * 512
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 2, y)
      c.lineTo(x + r() * 8 - 4, y - 1 - r() * 6)
      c.fill()
    }
  })
  const asphalt = surface('asphalt', '#4f4c4a', 3.5, (c, r) => noise(c, r, 84000, 1.9))
  const desert = surface('gravel', '#b8774d', 4, (c, r) => {
    noise(c, r, 12000, 6)
    noise(c, r, 52000, 2)
  })
  // Relief tiles on the exterior of Hayden. The voids reveal glazing behind.
  const screen = surface(
    'cast screen',
    '#d2c8bb',
    1.54,
    (c, r) => {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 5; j++) {
          const x = i * 128,
            y = j * 102.4
          c.fillStyle = '#b0a599'
          c.fillRect(x, y, 128, 102.4)
          c.fillStyle = '#9c948d'
          c.fillRect(x + 62, y, 66, 102.4)
          c.clearRect(x + 16, y + 34, 96, 38)
          c.fillStyle = '#6a615e'
          c.fillRect(x + 17, y + 14, 82, 18)
          for (const [col, dy] of [
            ['#645953', 25],
            ['#c7beb3', 12],
            ['#fff1db', 0],
          ]) {
            c.fillStyle = col
            c.beginPath()
            c.moveTo(x + 8, y + 54 + dy)
            c.lineTo(x + 73, y + 54 + dy)
            c.lineTo(x + 117, y + 17 + dy)
            c.lineTo(x + 117, y + 34 + dy)
            c.lineTo(x + 74, y + 74 + dy)
            c.lineTo(x + 8, y + 74 + dy)
            c.fill()
          }
          c.fillStyle = '#f4ead8'
          c.fillRect(x, y, 6, 102.4)
          c.fillRect(x, y, 128, 4)
        }
      noise(c, r, 10500)
    },
    { alphaTest: 0.44, side: T.DoubleSide },
  )
  const glass = surface(
    'glazing',
    '#32444a',
    null,
    (c, r) => {
      const g = c.createLinearGradient(0, 0, 0, 512)
      for (const [p, col] of [
        [0, '#23363c'],
        [0.14, '#405360'],
        [0.48, '#455966'],
        [0.55, '#3c5259'],
        [0.59, '#3c5259'],
        [1, '#203234'],
      ])
        g.addColorStop(p, col)
      c.fillStyle = g
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 9; i++) {
        c.fillStyle = '#ffe1b437'
        c.fillRect(r() * 490, 120 + r() * 33, 60, 4)
      }
      c.fillStyle = '#0c151955'
      c.fillRect(0, 0, 12, 512)
      c.fillRect(0, 0, 512, 13)
    },
    { roughness: 0.25, metalness: 0.16 },
  )
  const lit = surface(
    'lit windows',
    '#e5c488',
    null,
    (c, r) => {
      const g = c.createLinearGradient(0, 0, 0, 512)
      g.addColorStop(0, '#908670')
      g.addColorStop(0.21, '#ffeabc')
      g.addColorStop(1, '#a58a6e')
      c.fillStyle = g
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 21; i++) {
        c.fillStyle = '#55393255'
        c.fillRect(0, i * 25, 512, 4)
      }
      c.fillStyle = '#44372999'
      c.fillRect(22, 300, 120, 212)
      c.fillRect(230, 260, 16, 252)
    },
    { emissive: 0xffb96a, emissiveIntensity: 0.12 },
  )
  lit.emissiveMap = lit.map
  return {
    brick,
    clay,
    terracotta,
    rock,
    pavers,
    tile,
    slate,
    concrete,
    grass,
    asphalt,
    desert,
    glass,
    lit,
    screen,
  }
}

// Merge repeated textured architectural parts by material per site, keeping
// facade UVs at a constant physical scale even across differently sized walls.
export function finish(root) {
  bake(root)
  const inv = root.matrixWorld.clone().invert(),
    byMaterial = new Map()
  root.traverse((m) => {
    if (!m.isMesh || !m.material.map || m.material.userData.span === undefined || m.isInstancedMesh)
      return
    if (!byMaterial.has(m.material)) byMaterial.set(m.material, [])
    byMaterial.get(m.material).push(m)
  })
  const mat = new T.Matrix4(),
    normalMat = new T.Matrix3(),
    v = new T.Vector3(),
    n = new T.Vector3()
  for (const [material, parts] of byMaterial) {
    const geometry = new T.BufferGeometry(),
      pos = [],
      normal = [],
      uv = [],
      index = []
    const scale = material.userData.span
    for (const part of parts) {
      const { attributes: a, index: ix } = part.geometry,
        start = pos.length / 3
      mat.multiplyMatrices(inv, part.matrixWorld)
      normalMat.getNormalMatrix(mat)
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(mat)
        n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normalMat)
        pos.push(v.x, v.y, v.z)
        normal.push(n.x, n.y, n.z)
        if (!scale) uv.push(a.uv.getX(i), a.uv.getY(i))
        else if (Math.abs(n.y) > 0.71) uv.push(v.x / scale, -v.z / scale)
        else uv.push((Math.abs(n.z) > 0.65 ? v.x : v.z) / scale, v.y / scale)
      }
      for (let i = 0; i < (ix?.count ?? a.position.count); i++) index.push(start + (ix ? ix.getX(i) : i))
      part.removeFromParent()
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setIndex(index)
    mesh(root, geometry, material, 0, 0, 0)
  }
}
export function lettering(o, text, x, y, z, w, h, col = '#f8f0e0', background = '', serif = false) {
  const map = texture(1024, 160, (c, W, H) => {
    if (background) {
      c.fillStyle = background
      c.fillRect(0, 0, W, H)
    }
    c.fillStyle = col
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = serif ? 'bold 109px Georgia, serif' : 'bold 104px Arial, sans-serif'
    c.fillText(text, W / 2, 85, W - 34)
  })
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    alphaTest: 0.17,
  })
  const m = mesh(o, new T.PlaneGeometry(w, h), mat, x, y, z)
  m.castShadow = false
  return m
}
