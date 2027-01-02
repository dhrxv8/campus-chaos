import { hedges, vines } from '../geo/additions.js'
import * as T from 'three'
import { path, elevation, palmCourt, bikeStands, walkLamps } from '../geo/navigation.js'
import { rng } from '../core/config.js'
import { group, box, rod, mesh, bake, texture, unit, metal, maroon } from './geometry.js'
import { vehicle } from './actors.js'
import { groveInstances, leafSpray } from './groves.js'

// Folded leaves, curved about the central rib, in normalized plant space.
function rosette() {
  const vertices = [],
    indices = []
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39996,
      reach = 0.92 - i * 0.04,
      height = 0.39 + i * 0.053
    const start = vertices.length / 3
    for (let j = 0; j <= 4; j++) {
      const f = j / 4,
        r = reach * f * f * 0.74 + f * 0.23,
        w = 0.105 * Math.sin(f * 2.73 + 0.41)
      for (let k = -1; k <= 1; k++) {
        vertices.push(
          Math.cos(a) * r - k * Math.sin(a) * w,
          height * (1.33 * f - 0.33 * f * f) + Math.abs(k) * w * 0.49,
          Math.sin(a) * r + k * Math.cos(a) * w,
        )
        const n = start + j * 3 + k + 1
        if (j && k >= 0) indices.push(n - 4, n - 1, n, n - 4, n, n - 3)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
// Tufts on the lawn margins catch grazing light, with soil and finer
// grass detail from the terrain material visible through the gaps.
function tuft(rand) {
  const pos = [],
    colors = [],
    c = new T.Color()
  for (let i = 0; i < 18; i++) {
    const a = rand() * 6.28,
      x = rand() - 0.5,
      z = rand() - 0.5,
      dz = 0.013 * Math.sin(a),
      dx = 0.013 * Math.cos(a)
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + dz * 3, 0.061 + rand() * 0.062, z + dx * 4)
    c.set(0x425428)
    colors.push(c.r, c.g, c.b, c.r, c.g, c.b)
    c.set(i % 3 ? 0x879047 : 0xb8a955)
    colors.push(c.r, c.g, c.b)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
function pennant() {
  const map = texture(256, 512, (c, w, h) => {
    c.fillStyle = '#801633'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#641028'
    c.fillRect(0, 293, w, 201)
    // The game's own mark, a saguaro in sunglasses: a burst of rays on maroon belongs to the university.
    c.translate(128, 168)
    c.strokeStyle = '#ffc536'
    c.lineCap = c.lineJoin = 'round'
    const path = (...pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))) }
    for (const [wide, ...pts] of [[42, [0, 82], [0, -88]], [26, [0, 20], [-58, 20], [-58, -26]], [26, [0, 2], [58, 2], [58, -52]]]) {
      c.lineWidth = wide
      path(...pts)
      c.stroke()
    }
    c.fillStyle = '#2a0d16'
    path([-24, -72], [24, -72], [24, -66], [21, -66], [18, -50], [4, -50], [2, -64], [-2, -64], [-4, -50], [-18, -50], [-21, -66], [-24, -66])
    c.fill()
    c.textAlign = 'center'
    c.font = 'bold 47px Arial'
    c.fillStyle = '#fff8da'
    c.fillText('TEMPE', 0, 222)
    c.font = 'bold 22px Arial'
    c.fillText('A R I Z O N A', 0, 261)
    c.fillStyle = '#efaf23'
    c.fillRect(-128, 323, 256, 22)
  })
  return new T.MeshStandardMaterial({ map, side: T.FrontSide, roughness: 0.9 })
}
// Creepers hanging over walls and tall clipped hedges, made of the same leafy sprays as the trees.
function creepers(root) {
  const card = new T.PlaneGeometry(1, 1), leafy = leafSpray(), r = rng(417), core = new T.MeshStandardMaterial({ color: 0x33491f, roughness: 1 })
  for (const [x0, z0, x1, z1, low, top] of vines) {
    const along = x1 - x0 > z1 - z0, l = along ? x1 - x0 : z1 - z0, wide = along ? z1 - z0 : x1 - x0, hedge = wide > 1, y0 = low / 1.6, y1 = top / 1.6, list = [], turn = along ? 0 : Math.PI / 2
    const put = (u, v, y, size, pitch = (r() - 0.5) * 0.7) => list.push([along ? x0 + u : x0 + v, y, along ? z0 + v : z0 + u, turn + (r() - 0.5) * 0.7, size, size, size, pitch, r() * 6.28])
    if (hedge) {
      mesh(root, new T.BoxGeometry(along ? l - 0.3 : wide - 0.4, y1 - y0 - 0.1, along ? wide - 0.4 : l - 0.3), core, (x0 + x1) / 2, (y0 + y1) / 2 - 0.05, (z0 + z1) / 2)
      for (let u = 0.2; u < l; u += 0.34) { for (let y = y0 + 0.2; y < y1; y += 0.36) for (const v of [0.12, wide - 0.12]) put(u + (r() - 0.5) * 0.3, v, y + (r() - 0.5) * 0.2, 0.62 + r() * 0.2); for (let v = 0.2; v < wide; v += 0.36) put(u + (r() - 0.5) * 0.3, v, y1 - 0.02, 0.62 + r() * 0.16, Math.PI / 2 + (r() - 0.5) * 0.5) }
    } else for (let u = 0.1; u < l; u += 0.075) {
      const reach = (y1 - y0) * (0.3 + 0.7 * Math.abs(Math.sin(u * 1.1 + 0.6) * Math.cos(u * 0.43))), t = Math.pow(r(), 1.5)
      put(u, wide * r(), y1 - t * reach, 0.5 + r() * 0.3 * (1 - t))
    }
    groveInstances(root, card, leafy, list)
  }
}
export function courtyards(root) {
  const fine = [],
    rand = rng(8632),
    chunks = new Map(),
    stamp = new T.Object3D()
  const leaves = rosette(),
    stone = new T.IcosahedronGeometry(1, 0),
    hedge = new T.IcosahedronGeometry(1, 1)
  const matte = new T.MeshStandardMaterial({ roughness: 0.89, side: T.DoubleSide })
  // Speckled foliage breaks up the silhouette of the small desert shrubs.
  const bushMap = texture(256, 256, (c) => {
    const noise = rng(954)
    c.fillStyle = '#756d5c'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 3600; i++) {
      c.fillStyle = ['#d5dfb0', '#7b864d', '#a6af74', '#e4efbf', '#565738'][i % 5]
      c.beginPath()
      c.ellipse(noise() * 256, noise() * 256, 2 + noise(), 3 + noise() * 3, noise() * 6, 0, Math.PI * 2)
      c.fill()
    }
  })
  const bushes = new T.MeshStandardMaterial({
    roughness: 0.83,
    map: bushMap,
    bumpMap: bushMap,
    bumpScale: 0.019,
  })
  const boxGeo = new T.BoxGeometry(1, 1, 1)
  function plant(g, x, y, z, w, h, d, rot, color) {
    const key = Math.floor(z / 44) * 512 + Math.floor(x / 48)
    if (!chunks.has(key)) chunks.set(key, new Map())
    const bin = chunks.get(key)
    if (!bin.has(g)) bin.set(g, [])
    stamp.position.set(x, y, z)
    stamp.rotation.y = rot
    stamp.scale.set(w, h, d)
    stamp.updateMatrix()
    bin.get(g).push([stamp.matrix.clone(), new T.Color(color)])
  }
  function desert(x, z, r) {
    const y = elevation(x, z) - 0.008
    const col = [0x5e8150, 0x466443, 0x778b53, 0x6e8e74, 0xa8ab56][Math.floor(rand() * 5)]
    plant(leaves, x, y, z, r, (0.62 + rand() * 0.97) * r, r, rand() * 6, col)
  }
  function shrub(x, z, r, color) {
    const base = elevation(x, z)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        h = (i === 0 ? 0.65 : 0.26 + rand() * 0.27) * r
      const X = x + Math.cos(a) * r * 0.61,
        Z = z + Math.sin(a) * r * 0.61
      plant(
        hedge,
        X,
        base + h * 0.72,
        Z,
        r * 0.55,
        h,
        r * 0.54,
        a,
        [0x789944, 0x6f843b, 0x829847, 0x627935][i % 4],
      )
      if (color)
        for (let j = 0; j < 7; j++) {
          const angle = a + j * 1.302
          plant(
            stone,
            X + Math.cos(angle) * r * 0.363,
            base + h * 1.43 + rand() * 0.064,
            Z + Math.sin(angle) * r * 0.363,
            0.038,
            0.043,
            0.044,
            angle,
            j % 4 ? color : 0xffb16c,
          )
        }
    }
  }
  for (const { x, y: z } of palmCourt) {
    const y = elevation(x, z)
    // The gravel lies flush with the walk, so the stones lie straight in it. desert-plants.js adds the plants.
    for (let i = 0; i < 13; i++) {
      const r = rand() * 0.07 + 0.023
      plant(
        stone,
        x + rand() * 1.14 - 0.57,
        y + 0.045,
        z + rand() * 2.3 - 1.15,
        r,
        r * 0.72,
        r * 0.87,
        rand() * 6,
        rand() < 0.5 ? 0xa48e76 : 0x695043,
      )
    }
  }
  // Flower beds either side of the staircases and around the dining terrace.
  for (const [x, z, dx, dz, n, r] of [
    [792, 1028, 0.76, 0, 11, 0.54],
    [809, 1028, 0.76, 0, 12, 0.57],
    [790, 1021, 0.74, 0, 9, 0.45],
    [810, 1021, 0.74, 0, 8, 0.43],
    [752, 1184, 0.81, 0, 10, 0.57],
    [779.1, 1184.6, 0.8, 0, 9, 0.52],
    [752, 1191, 0.95, 0, 8, 0.39],
    [782.6, 1197.6, 0.76, 0, 7, 0.35],
    [746.75, 1233, 0, 0.71, 10, 0.53],
    [746.75, 1246.92, 0, 0.71, 10, 0.51],
    [749, 1232.2, 0.74, 0, 9, 0.61],
    [749, 1249.5, 0.74, 0, 9, 0.61],
  ]) {
    for (let j = 0; j < n; j++) {
      const X = x + dx * j,
        Z = z + dz * j
      shrub(X, Z, r * (1 + rand() * 0.28), j % 3 === 1 ? 0xc73561 : 0)
      desert(X - 0.54 + rand() * 0.3, Z + 0.56 + rand() * 0.37, r * 0.65)
    }
  }
  const blades = tuft(rand)
  const grassMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 })
  for (const [x, z, width, d] of [
    [792, 1022, 9, 5.4],
    [809, 1022, 7.4, 5.4],
    [742.8, 1236, 3.3, 9.3],
    [753, 1185, 7.3, 3.1],
    [777, 1196.4, 8.2, 3.2],
  ]) {
    for (let i = 0; i < Math.floor(width * d * 12); i++) {
      const X = x + rand() * width,
        Z = z + rand() * d
      if (path(X, Z)) continue
      plant(
        blades,
        X,
        elevation(X, Z) - 0.041,
        Z,
        0.42,
        0.31 + rand() * 0.52,
        0.42,
        rand() * 6,
        0xffffff,
      )
    }
  }
  // Clipped hedges: two rows of overlapping leafy clumps, level on top.
  for (const [a, b, c, d] of hedges)
    for (let u = 0.3; u < Math.max(c - a, d - b); u += 0.42)
      for (const v of [0.28, Math.min(c - a, d - b) - 0.28]) { const [x, z] = c - a > d - b ? [a + u, b + v] : [a + v, b + u]; plant(hedge, x, elevation(x, z) + 0.34, z, 0.42, 0.44 + rand() * 0.05, 0.44, rand() * 6, [0x5c8a3c, 0x528036, 0x679644][Math.floor(rand() * 3)]) }
  for (const bin of chunks.values())
    for (const [g, items] of bin) {
      const o = new T.InstancedMesh(
        g,
        g === blades ? grassMat : g === hedge ? bushes : matte,
        items.length,
      )
      o.castShadow = g === boxGeo || g === hedge
      o.receiveShadow = true
      items.forEach(([m, c], i) => {
        o.setMatrixAt(i, m)
        o.setColorAt(i, c)
      })
      root.add(o)
      o.computeBoundingSphere()
      const { center, radius } = o.boundingSphere
      fine.push({ o, x: center.x, z: center.z, r: radius + (g === blades ? 16 : g === stone ? 18 : 36) })
    }
  creepers(root)
  const details = group(root),
    banner = pennant(),
    cloth = new T.PlaneGeometry(0.5, 1.04)
  for (const [x, z] of walkLamps) {
    const y = elevation(x, z),
      k = x < 877 ? -1 : 1
    for (const h of [1.59, 2.66]) rod(details, [x, y + h, z], [x + k * 0.641, y + h, z], 0.014, metal)
    // One plane for each side, so the lettering is never mirrored.
    mesh(details, cloth, banner, x + k * 0.34, y + 2.126, z + 0.006)
    mesh(details, cloth, banner, x + k * 0.34, y + 2.126, z - 0.006).rotation.y = Math.PI
  }
  const cycles = [vehicle(3, maroon), vehicle(3, 0xcfa84e), vehicle(3, 0x3d595c)]
  for (const { x, y: z } of bikeStands) {
    const y = elevation(x, z)
    for (let i = -1; i <= 1; i++) {
      const pos = x + 0.314 * i
      for (const s of [-1, 1])
        rod(details, [pos, y, z + s * 0.21], [pos, y + 0.467, z + s * 0.21], 0.014, metal)
      box(details, pos, y + 0.469, z, 0.032, 0.031, 0.45, metal)
      if (i === 0) continue
      const bike = cycles[Math.floor(rand() * cycles.length)].clone()
      bike.scale.setScalar(1 / unit)
      bike.position.set(pos - i * 0.094, y + 0.005, z + rand() * 0.17 - 0.088)
      bike.rotation.set(0, 0.06 * i, 0.128 * i)
      root.add(bike)
      fine.push({ o: bike, x, z, r: 31 })
    }
  }
  bake(details)
  return (x, z) => {
    for (const a of fine) {
      const d = (a.x - x) ** 2 + (a.z - z) ** 2
      a.o.visible = d < a.r * a.r
    }
  }
}
