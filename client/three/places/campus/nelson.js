// Nelson Fine Arts Center and the ASU Art Museum. Heights are absolute metres
// from the 2020–21 lidar, including the open plaza between the two buildings.
import { arcade, museum, pillars, playhouse, pots, shades, studio } from '../../../geo/nelson.js'
import { elevation } from '../../../geo/navigation.js'
import { M } from './kit.js'
import { builtGround, line } from './ground.js'
import { volume } from './south.js'
import { letters } from './letters.js'

const rose = 0xad8d8d, sand = 0xb99b98, cement = 0xaea595, brick = 0xb86946
const steel = 0x423d39, shadow = 0x2b2324, roof = 0xd6cfc4
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]]
const west = (x, a, b) => line([x, a], [x, b])
const east = (x, a, b) => line([x, b], [x, a])
const south = (z, a, b) => line([a, z], [b, z])

function mass(k, points, bottom, top, hex = rose, mat = 'stucco', rim = 0, soffit) {
  return volume(k, 12350154, points, 0, bottom, top, () => ({ mat, hex }), {
    roof, soffit, rim: rim ? { h: rim, w: 0.35, out: 0, hex } : null,
  })
}

// The small square recesses repeat by the hundred. Two faces per opening
// give them a shaded reveal and dark back without a separate window mesh.
function punches(k, e, x, h, cols, rows, pitch = 0.47, size = 0.23, keep = () => true) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const u = x + i * pitch, y = h * M + j * pitch
    if (!keep(i, j, u, y)) continue
    const r = size / 2
    k.face(e, u - r, u + r, y - r, y + r, 'paint', 0x775d56, 0.012)
    k.face(e, u - r + 0.02, u + r, y - r + 0.036, y + r, 'paint', shadow, 0.019)
  }
}

function lattice(k, e, low, high, count) {
  const a = low * M, b = high * M, width = e.l / count
  for (const y of [a, b]) k.on(e, e.l / 2, y, 0, e.l, 0.065, 0.08, steel, 'fbt')
  for (let i = 0; i < count; i++) {
    for (const [p, q] of [[a, b], [b, a]]) k.bar(e, i * width, p, (i + 1) * width, q, 0, 0.035, 0.05, steel, 'fbtu')
    k.on(e, i * width, (a + b) / 2, 0, 0.055, b - a, 0.075, steel, 'fbrl')
  }
}

function museumFront(k) {
  // West drive. The side wings step out around two low sculpture courts.
  mass(k, rect(514.75, 1152.5, 526.2, 1158.5), -0.5, 4.55)
  for (const [a, b, c, d] of [[1158.15, 1165.35, 1167.37, 1169.65], [1186.95, 1179.1, 1177.1, 1174.8]]) {
    const wing = (x, z, u, v, top, hex, mat) => mass(k, rect(x, Math.min(z, v), u, Math.max(z, v)), -0.5, top, hex, mat)
    wing(503.35, a, 516.8, b, 6.68, rose)
    wing(516.8, a, 522.55, b, 5.55, sand)
    wing(497.7, a, 503.35, b, 1.69, cement, 'concrete')
    wing(497.65, a, 503.35, a + Math.sign(b - a) * 1.85, 4.25, sand)
    wing(497.7, b, 509.2, c, 4.37, cement, 'concrete')
    wing(509.2, b, 521, c, 7.86, rose)
    wing(497.7, c, 509.2, d, 1.67, sand)
    const screen = west(497.65, Math.min(a, b), Math.max(a, b))
    lattice(k, screen, 2.88, 4.3, 12)
    k.on(screen, screen.l / 2, 2.23 * M, -0.16, screen.l, 1.42 * M, 0.38, cement)
    for (let i = 0; i < 3; i++) {
      const x = 499.45 + i * 3.5, z = (c + d) / 2, y = 1.67 * M
      k.lathe(x, z, [[0.4, y], [0.72, y + 0.32], [0.82, y + 0.54], [0, y + 0.54]], cement, 12)
    }
  }
  letters(k, west(497.6, 1158.25, 1167.3), 5, 2.05 * M, 0.085, 6.2, 0.28, 'ASU ART MUSEUM', shadow, 0.82)
  for (const [x, z] of pillars) k.box(x, 1.05 * M, z, 0.36, 2.85 * M, 0.74, cement)

  mass(k, rect(509.15, 1167.23, 520.98, 1177.25), -0.4, 9.1, cement, 'concrete')
  mass(k, rect(511.1, 1167.3, 520.96, 1177.2), 9.08, 9.99, cement, 'concrete', 0.3)
  const e = west(509.15, 1167.23, 1177.25)
  punches(k, e, 0.44, 3.62, 24, 5, 0.396, 0.2)
  punches(k, e, 1.12, 7.27, 6, 1, 1.54, 0.24)
  k.face(e, 3.3, 6.7, 0.1, 2.1, 'paint', shadow, 0.012)
  k.entrance(e, 5, { wide: 2.55, high: 1.64, canopy: 0, frame: steel, lamps: false })
  for (const u of [3.34, 6.66]) k.on(e, u, 0.97, 0.36, 0.28, 2.04, 0.76, cement)
  k.on(e, 5, 2.03, 0.39, 3.62, 0.23, 0.86, cement)
}

// Square observation ports in the piers are open on two axes. The blade
// above each pier tapers towards the steel truss, with a narrow vertical slit.
function gate(k) {
  for (const s of [-1, 1]) {
    const inner = 1172.2 + s * 2.9, outer = 1172.2 + s * 6.55, mid = (inner + outer) / 2
    const bounds = (a, b) => rect(a, Math.min(inner, outer), b, Math.max(inner, outer))
    mass(k, bounds(520.96, 524.24), -0.3, 7.12, cement, 'concrete')
    mass(k, bounds(520.96, 524.24), 8.86, 10.54, cement, 'concrete', 0, cement)
    for (const x of [521.35, 523.83]) for (const z of [inner + s * 0.57, outer - s * 0.57]) {
      k.box(x, 7.99 * M, z, 0.81, 1.76 * M, 1.14, cement)
    }
    // Two tapered concrete fins with open space between them.
    const tip = inner + s * 0.37
    for (const [x0, x1] of [[521.65, 522.22], [522.38, 522.95]]) {
      const a = [inner, 10.5], b = [outer, 10.5], c = [tip, 17.9], d = [inner, 17.9]
      const poly = s > 0 ? [b, a, d, c] : [a, b, c, d]
      for (const [edge, p] of [[east(x1, mid - 2, mid + 2), poly], [west(x0, mid - 2, mid + 2), [...poly].reverse()]]) {
        k.poly(edge, p.map(([z, y]) => [(z - edge.a[1]) * edge.t[1], y * M]), 'concrete', cement)
      }
      for (let i = 0; i < 4; i++) {
        const [z, y] = poly[i], [v, t] = poly[(i + 1) % 4]
        k.quad('paint', [x0, y * M, z], [x0, t * M, v], [x1, t * M, v], [x1, y * M, z], cement)
      }
    }
    const frame = east(524.26, mid - 1.85, mid + 1.85)
    for (const y of [3.45, 6.62, 9.94]) k.face(frame, 0.02, 3.68, y * M, y * M + 0.018, 'paint', 0x998f80)
  }
  for (const x of [522.02, 522.7]) {
    const e = east(x, 1169.25, 1175.15), gap = e.l / 4, a = 16.1 * M, b = 17.81 * M
    for (const y of [a, b]) k.on(e, e.l / 2, y, 0, e.l + 0.2, 0.14, 0.16, steel, 'fbrltu')
    for (let i = 0; i <= 4; i++) {
      k.on(e, gap * i, (a + b) / 2, 0, 0.12, b - a, 0.14, steel, 'fbrl')
      if (i !== 4) k.bar(e, gap * i, i < 2 ? a : b, gap * (i + 1), i < 2 ? b : a, 0, 0.11, 0.12, steel, 'fbtu')
      if (x === 522.02) for (const y of [a, b]) k.on(e, gap * i, y, 0.34, 0.12, 0.12, 0.68, steel)
    }
  }
  // Shadow below the lintel at the foot of the inner flight.
  const portal = east(521, 1169.24, 1175.16)
  k.face(portal, 0, portal.l, 0.1, 5.9 * M, 'paint', shadow, 0.04)
  k.entrance(portal, portal.l / 2, { wide: 3.82, high: 1.9, frame: steel, canopy: 0 })
  k.on(portal, portal.l / 2, 6.25 * M, 0.85, portal.l, 1.54 * M, 1.75, cement)
  lattice(k, east(522.65, 1169.25, 1175.15), 3.95, 5.5, 10)
  const side = east(524.26, 1175.1, 1179)
  k.entrance(side, 0.87, { wide: 2, high: 1.7, canopy: 0, lamps: false, deep: 0.1 })
  const door = east(523.06, 1179, 1186.95)
  k.on(door, 5.8, 1.35, -0.21, 4.1, 3.04, 0.5, sand)
  k.face(door, 4.8, 7.8, 0.1, 2.08, 'paint', shadow, 0.047)
  k.entrance(door, 6.25, { wide: 2.46, high: 1.7, frame: steel, canopy: 0, lamps: false })
  k.on(door, 6.3, 2.1, 0.58, 3.5, 0.24, 1.25, cement)
  k.on(door, 3.38, 1.33, -0.25, 2.05, 2.94, 0.6, sand)
  k.sign(door, 3.59, 1.62, 0.067, 2.36, 0.31, 'ART MUSEUM')
  lattice(k, east(522.92, 1179, 1186.84), 4.05, 5.43, 12)
}

function studios(k) {
  // Dance studios: two oblique roof boxes, offset on a lower street wall.
  mass(k, studio, -0.45, 7.04, rose, 'stucco', 0.9)
  mass(k, [[531, 1164.2], [537.2, 1155.94], [565.8, 1155.23], [565.8, 1162.65], [545.27, 1163.1], [545.27, 1166.4], [540, 1166.95]], 7.02, 11.28, sand, 'stucco', 0.46)
  mass(k, [[525.9, 1164.7], [529, 1156.72], [535.7, 1159.2], [534, 1165.3], [531.8, 1164.3], [529.4, 1165.9]], 6.98, 12.76, rose, 'stucco', 0.96)
  mass(k, [[535.15, 1161.02], [537.6, 1155.3], [545.35, 1158.7], [543.3, 1164.62]], 7.02, 12.77, rose, 'stucco', 0.96)
  mass(k, rect(550, 1155.5, 559.4, 1161.8), 11.25, 11.81, sand)
  mass(k, rect(553.1, 1158, 554.83, 1161), 11.8, 13.37, rose, 'stucco', 0.3)
  mass(k, rect(563.1, 1161.16, 564.95, 1163.05), 11.23, 13.19, rose)
  const e = line(studio[3], studio[2])
  punches(k, e, 0.82, 5.2, 11, 3, 0.51)
  const wall = line(studio[4], studio[3])
  punches(k, wall, 6.2, 1.13, 20, 4, 0.48)
  for (const [u, w] of [[3.1, 1.62], [6.8, 1.92], [10.42, 3.04], [14.2, 1.23]]) {
    k.face(wall, u - w / 2, u + w / 2, 5.6 * M, 6.88 * M, 'paint', shadow, 0.02)
  }
}

function theatre(k) {
  // The light well cuts through to the courtyard floor behind the fly tower.
  const well = rect(557.86, 1167.02, 561.18, 1174.72)
  for (const e of k.sides([playhouse, well])) k.face(e, 0, e.l, -0.45, 5.84 * M, 'stucco', rose)
  k.cap([playhouse, well], 5.84 * M, roof)
  k.cap([well], 1.11 * M, sand)
  mass(k, rect(557.86, 1167.02, 561.18, 1168.35), 3.93, 4.23, sand)
  mass(k, rect(560.1, 1168.35, 561.18, 1174.7), 4.03, 4.58, sand)
  mass(k, rect(545.45, 1179, 549.6, 1181.45), 4.98, 5.84, rose, 'stucco', 0, sand)
  mass(k, rect(545.23, 1162.9, 557.3, 1179), 5.82, 8.67, sand, 'stucco', 0.54)
  mass(k, rect(557, 1156.56, 579.55, 1167.26), 5.81, 7.45, rose, 'stucco', 0.4)
  mass(k, rect(561.85, 1167.07, 579.92, 1176.14), 5.83, 23.56, rose, 'stucco', 0.52)
  mass(k, rect(579.4, 1167.18, 582.28, 1178.6), 5.8, 5.91, sand)
  mass(k, rect(579.4, 1175.8, 582.28, 1178.6), 5.91, 8.05, sand)
  const drum = [[561.9, 1176.12], [579.35, 1176.12], [579.35, 1190.65], [574, 1190.96], [568, 1190.45], [561.9, 1189.34]]
  mass(k, drum, 5.82, 9.36, sand, 'stucco', 0.37)
  mass(k, [[563.7, 1176.09], [578.55, 1176.09], [578.55, 1187.5], [574, 1188.04], [568.1, 1189.04], [563.7, 1188.48]], 9.33, 12.24, rose, 'stucco', 0.34)
  // Thin blade on the west edge of the fly tower. It stands above the back roof.
  mass(k, rect(561.92, 1167.02, 562.78, 1175.99), 23.55, 29.91, rose)
  punches(k, west(545.4, 1167, 1176.5), 0.71, 1.35, 13, 4, 0.55)
  punches(k, west(545.23, 1167, 1178.9), 1.9, 6.95, 6, 1, 0.86, 0.31)
  punches(k, west(561.9, 1176.15, 1189.25), 8.9, 6.61, 4, 3, 0.65, 0.31)
  const foyer = line(playhouse[14], playhouse[13])
  k.entrance(foyer, 2.65, { name: 'GALVIN PLAYHOUSE', wide: 3.5, high: 1.85, canopy: 0, lamps: false, frame: steel, sign: { out: 0.17, lift: 0.28 } })
  mass(k, rect(545.4, 1176.45, 547.8, 1179.28), -0.3, 7.18)
  k.entrance(west(545.4, 1176.8, 1179.28), 1.2, { wide: 2.1, high: 1.67, lamps: false, deep: 0.06, canopy: 0 })
  for (let i = 8; i <= 11; i++) {
    const e = line(playhouse[i], playhouse[i - 1])
    punches(k, e, 0.62, 1.98, Math.floor((e.l - 1) / 0.56), 3, 0.56, 0.28)
  }
}

function colonnade(k) {
  // Shade panels between the brick edge and the building, above the baffles.
  // The steps break the row at the third bay. Keep their landing clear overhead.
  const awning = points => volume(k, 12350154, points, 0, 4.29, 4.43, () => ({ mat: 'concrete', hex: cement }), { roof: 0xe7dfd6, soffit: 0xf4eee1 })
  awning([...arcade.slice(0, 3), [545.4, 1176.65], [545.4, 1167.1]])
  mass(k, [[554.45, 1186.58], [558.4, 1190.22], [562.3, 1191.85], [565.95, 1191.94], [565.95, 1190.63]], 4.52, 5.83, rose, 'stucco', 0, sand)
  awning([...arcade.slice(3), [579.35, 1191.4], [571.1, 1191.45], [565.9, 1190.95], [560.7, 1189.65], [554.4, 1186.45], [554.4, 1181.85]])
  const h = 5.2 * M, depth = 0.58, half = 0.39
  for (const [x, z] of arcade) {
    mass(k, rect(x - half, z - half, x + half, z + half), -0.45, 5.2, brick, 'brick')
  }
  for (let i = 1; i < arcade.length; i++) {
    if (i === 3) continue // Open sky above the stair to the theatre.
    const e = line(arcade[i - 1], arcade[i]), span = e.l - half * 2, n = 12
    // Shallow brick arches with a full soffit, readable from either side.
    const crown = t => h - 0.45 - 0.53 * (2 * t - 1) ** 2
    for (let j = 0; j < n; j++) {
      const a = half + span * j / n, b = half + span * (j + 1) / n, y = crown(j / n), v = crown((j + 1) / n)
      const profile = [[a, y], [b, v], [b, h], [a, h]]
      k.poly(e, profile, 'brick', brick, depth / 2)
      k.poly(e, profile.reverse(), 'brick', brick, -depth / 2)
      k.quad('paint', k.P(e, a, y, -depth / 2), k.P(e, b, v, -depth / 2), k.P(e, b, v, depth / 2), k.P(e, a, y, depth / 2), 0x8e4d35)
    }
    k.on(e, e.l / 2, h, 0, e.l, 0.07, depth + 0.05, brick)
    if (i > 3) {
      // Ceiling baffles above the shaded walk.
      const n = Math.round(e.l / 0.49)
      for (let j = 0; j < n; j++) k.on(e, (j + 0.5) * e.l / n, 4.23 * M, -1.61, 0.092, 0.17, 2.84, 0xe1d9c9, 'fbrltu')
    }
  }
}

function plaza(k) {
  builtGround(k, museum.name, { mat: 'stucco', wall: sand, low: 0xa68d7d, tread: 0xb6ab99, rails: false })
  for (const r of museum.rows) {
    const [a, b, c, d, kind, axis, first, last] = r
    if (kind !== 'steps' || axis !== 'x' || Math.abs(first - last) < 2) continue
    // Narrow contrasting nosings at the front edge of each concrete tread.
    const n = Math.round(Math.abs(first - last) / 0.158)
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, x = a + (c - a) * (j + (first > last ? 1 : 0)) / n
      k.box(x, (first + (last - first) * t) * M - 0.013, (b + d) / 2, 0.042, 0.044, d - b - 0.02, 0x6c5d53, 0, 'trl')
    }
  }
  const cheek = south(1175.32, 522.65, 534.1)
  punches(k, cheek, 0.54, 0.91, 20, 5, 0.55, 0.27, (i, j, u, y) =>
    y + 0.25 < elevation(522.65 + u, 1175.16) && !(i >= 6 && i <= 8 && j < 2))
  k.on(cheek, 4.36, 0.96, 0.035, 0.94, 1.51, 0.065, shadow, 'f')
  for (const [x, z, r] of pots) {
    const y = elevation(x, z)
    k.lathe(x, z, [[0.42 * r, y - 0.04], [0.8 * r, y + 0.2 * r], [r, y + 0.51 * r], [0.92 * r, y + 0.53 * r], [0, y + 0.49 * r]], [cement, 0xcac0ac, 0xeee4c9, 0x513e2c], 14)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, length = r * (0.48 + i % 4 * 0.11)
      const tip = [x + Math.cos(a) * r * 0.7, y + 0.47 * r + length, z + Math.sin(a) * r * 0.7]
      const leaf = t => [x + Math.cos(t) * r * 0.21, y + r * 0.45, z + Math.sin(t) * r * 0.21]
      for (const s of [1, -1]) k.tri('paint', leaf(a - s), leaf(a + s), tip, i % 2 ? 0x769054 : 0x526740, [[0, 0], [1, 0], [0, 1]])
    }
  }
  for (const [x, z, a] of shades) {
    const y = (6.1 + 0.73 * a) * M, n = 20, c = Math.cos(a), s = Math.sin(a)
    const edge = (i, h) => {
      const t = i * 2 * Math.PI / n, u = Math.cos(t) * 2.78, v = Math.sin(t) * 1.42
      return [x + u * c + v * s, y + h + 0.22 * Math.sin(t) - 0.35 * Math.cos(t) ** 2, z - u * s + v * c]
    }
    for (let i = 0; i < n; i++) {
      k.tri('paint', edge(i + 1, 0), edge(i, 0), [x, y + 0.32, z], 0xfaf9f1, [[0, 0], [1, 0], [0, 1]])
      k.tri('paint', edge(i, -0.04), edge(i + 1, -0.04), [x, y + 0.28, z], 0xe6e5dd, [[0, 0], [1, 0], [0, 1]])
      k.quad('paint', edge(i, 0), edge(i + 1, 0), edge(i + 1, -0.04), edge(i, -0.04), 0xdcdcd3)
    }
    k.post(x, z, elevation(x, z) - 0.22, y + 0.83, 0.077, 0xebe9e3)
  }
}

export function nelson(k) {
  museumFront(k)
  gate(k)
  studios(k)
  theatre(k)
  colonnade(k)
  plaza(k)
}
