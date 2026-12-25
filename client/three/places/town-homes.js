import * as T from 'three'
import { geo } from '../../geo/tempe.js'
import { massing } from '../../geo/massing.js'
import { blocked, path, contains, elevation } from '../../geo/navigation.js'
import { finish, onMill } from '../../geo/finishes.js'
import { owned, looks as rules } from './index.js'
import { roofPalette, roofColour, pools } from './town-data.js'
import { Kit, area, centre, at, shift, turned, edges, windowAt, doorAt, railing, rectangles, pitched, nearOnly } from './town-kit.js'
import * as prop from './town-props.js'
// Off-campus Tempe: towers, apartment courts, small shops and houses.
// Omni Tempe is newer than the scan. Plan of tower, ballroom roof and pool deck from the June 2025
// aerial photo; 54 m tower height from its storey count; podium heights are estimates.
export const omni = 18094599
export const ids = [omni]
const roads = new Map()
for (const [type, w, , pts] of geo.lines) if (type === 'road' && w > 3) for (let i = 1; i < pts.length; i++) {
  const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)
  for (let j = 0; j <= n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n, key = Math.floor(x / 20) + Math.floor(y / 20) * 1000; if (!roads.has(key)) roads.set(key, []); roads.get(key).push([x, y, w]) }
}
function road(x, y, wide = 0) {
  let best = 99
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of roads.get(Math.floor(x / 20) + i + (Math.floor(y / 20) + j) * 1000) || []) if (p[2] >= wide) best = Math.min(best, Math.hypot(p[0] - x, p[1] - y))
  return best
}
// Single-storey buildings beside a wide road trade as shops.
const strip = new Set(geo.buildings.filter(([id, rings, , name], i) => {
  const a = area(rings[0]) * 2.56, m = massing[i]
  if (a < 230 || a > 2600 || !m || name && !/liquor|chevron|circle|7-|staples|starbucks|cvs|pharmac|chili|mcdon|burger|cane|cafe|café|deli|pita|repair|brew|distill|dental|jack|quiz|grill|pizza|market|store|shop|first watch|chick/i.test(name)) return false
  return m[0] - elevation(...centre(rings[0])) < 4 && m[1].length < 3 && rings[0].some(([x, y]) => road(x, y, 6) < 13) && !rings[0].some(([x, y]) => onMill(x, y))
}).map((b) => b[0]))
// Unnamed blocks of three storeys and more off campus are nearly all apartments.
const blocksOf = (n) => new Set(geo.buildings.filter(([id, rings, , name], i) => {
  if (name || id % 5 !== n || !massing[i]) return false
  const [x, y] = centre(rings[0]), h = Math.max(massing[i][0], ...massing[i][1].map((t) => t[0])) - elevation(x, y)
  return area(rings[0]) * 2.56 > 700 && h > 5 && !(x > 690 && x < 1290 && y > 700 && y < 1720) && !(x < 520 && x > 300 && y < 960 && y > 480)
}).map((b) => b[0]))
// [name pattern, facade style, wall colour, roof colour?, shop?]
export const looks = [
  [/union tempe/i, 'balcony', 0xcdbf9f, 0xe4e0d6, true],
  [/west 6/i, 'balcony', 0xe2dccf, 0xe4e0d6, true],
  [/vertex/i, 'balcony', 0xd6c3a6, 0xe9e5da],
  [/nexa/i, 'balcony', 0xd5d0c6, 0xb4b3ad, true],
  [/the marshall/i, 'balcony', 0xb98d74, 0xdfd9cc, true],
  [/norte town/i, 'balcony', 0xcfc6b4, 0xe4e0d6],
  [/mirabella/i, 'balcony', 0xb9886d, 0xc8c6c0],
  [/^university towers$/i, 'balcony', 0xc9ae91, 0xe4e0d6],
  [/district on|carmin|canvas|verve|922 place|\bvero\b|^mira /i, 'balcony', 0xd9ccb6, 0xe9e5da, true],
  [/liv tempe/i, 'curtain', 0x9fb6bf, 0xd8d5cc, true],
  [/^canopy$|ac hotel|residence inn|holiday inn|moxy/i, 'punched', 0xcfc0a8, 0xe4e0d6, true],
  [/westin/i, 'punched', 0xc7b69d, 0xe4e0d6, true],
  ...[0xd9c4a4, 0xe6ddcd, 0xc09a7c, 0xcbbfae, 0xb98f73].map((hex, n) => [blocksOf(n), 'balcony', hex, 0xe6e1d6]),
  [strip, 'blank', 0xd8c3a0, 0xdcd6ca, true],
]
const accents = [[/union tempe/i, 0xa88a5c], [/west 6/i, 0x7d4a38], [/vertex/i, 0x8a4a34], [/nexa/i, 0xc2673a], [/marshall/i, 0x3a4046], [/norte/i, 0x4f7078], [/mirabella/i, 0x6b3f33], [/^university towers$/i, 0x7a5a45], [/district on|carmin|canvas|verve|922|vero|^mira /i, 0x6f5140], [/liv tempe/i, 0x3b4d55], [/westin/i, 0x5b4434], [/^canopy$|moxy/i, 0x2f5a5f], [/ac hotel|residence inn|holiday inn/i, 0x6b4a3a]]
// Balcony in units of one facade bay by one storey, hung on the bays that district.js paints.
function balcony(solid) {
  const pos = [], col = [], quad = (a, b, c, d, v) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) col.push(v, v, v) }
  const block = (x0, x1, y0, y1, z0, z1, v) => { quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], v); quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], v); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], v * 0.8); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], v * 0.9); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], v * 0.9) }
  const D = 0.75
  block(-0.45, 0.45, 0.06, 0.13, 0, D, 0.95)
  if (solid) { block(-0.45, 0.45, 0.13, 0.4, D - 0.06, D, 1); for (const s of [-1, 1]) block(s * 0.435 - 0.015, s * 0.435 + 0.015, 0.13, 0.4, 0, D, 0.9) }
  else {
    block(-0.45, 0.45, 0.385, 0.41, D - 0.05, D, 0.22)
    for (let i = 0; i < 7; i++) { const x = -0.43 + i * 0.1433; quad([x - 0.008, 0.13, D - 0.03], [x + 0.008, 0.13, D - 0.03], [x + 0.008, 0.39, D - 0.03], [x - 0.008, 0.39, D - 0.03], 0.2) }
    for (const s of [-0.44, 0.44]) { quad([s, 0.385, 0], [s, 0.385, D], [s, 0.41, D], [s, 0.41, 0], 0.2); for (let i = 0; i < 2; i++) { const z = 0.22 + i * 0.26; quad([s, 0.13, z - 0.012], [s, 0.13, z + 0.012], [s, 0.39, z + 0.012], [s, 0.39, z - 0.012], 0.2) } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g
}
// Drawn as landmarks, so nothing may be hung on their plain outlines.
const landmarks = new Set([30406665, 28822655, 30407398, 15635252, 28753079, 182798022])
export function homes(root, { m }) {
  const k = new Kit(root, m, 'Off-campus', null, 150), fine = new Kit(root, m, 'Off-campus yard', null, 110)
  const water = new T.MeshStandardMaterial({ color: 0x35b4c6, roughness: 0.08, metalness: 0.1, emissive: 0x1fa9c0, emissiveIntensity: 0 })
  water.name = 'pool water'; k.mats.water = water
  const kinds = [balcony(false), balcony(true)], hung = new Map(), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: T.DoubleSide }); mat.name = 'balconies'
  const M = new T.Matrix4(), tint = new T.Color()
  const hang = (kind, f, x, y, w, h, hex) => {
    const key = kind + '/' + Math.floor(f.ox / 96) + '/' + Math.floor(f.oz / 96); if (!hung.has(key)) hung.set(key, [])
    const [px, , pz] = at(f, x, 0, 0); hung.get(key).push([f.ux * w, 0, f.uz * w, 0, 0, h, 0, 0, f.nx, 0, f.nz, 0, px, y, pz, 1, hex])
  }
  const tops = geo.buildings.map(([, rings, height], i) => massing[i] || [Math.max(...rings[0].map((p) => elevation(...p))) + height, []])
  geo.buildings.forEach(([id, rings, height, name], index) => {
    if (owned.has(id) || landmarks.has(id)) return
    const ring = rings[0], size = area(ring) * 2.56, ys = rings.flat().map((p) => elevation(...p)), low = Math.min(...ys), high = Math.max(...ys), [top, tiers] = tops[index]
    const look = finish(id, name, size, (top - low) * 1.6, ...ring[0], ring.some((p) => onMill(...p)), rules)
    if (look.style === 'house') { if (size < 330) house(index, id, ring, size, top, high, look); return }
    const storeys = Math.max(1, Math.round((top - high) / 2.3)), H = Math.max(1.5, (top - high) / storeys), accent = accents.find(([r]) => name && r.test(name))
    if (look.style === 'balcony') {
      const solid = accent ? +(index % 2) : id % 3 === 0 ? 1 : 0, hex = accent ? (solid ? accent[1] : look.wall) : look.wall
      const side = (set, from, to) => edges(set, (f, l, dir) => {
        const n = Math.max(1, Math.round(l / 1.79)), w = l / n
        for (let i = 0; i < n; i += 2) for (let j = Math.max(1, Math.ceil((from - high - 0.3) / H)); high + (j + 0.75) * H < to; j++) hang(solid, f, dir * (-l / 2 + (i + 0.5) * w), high + j * H, w, H, hex)
      })
      side(rings, high + (look.shop ? 2.4 : 0), top)
      const levels = [top, ...new Set(tiers.map((t) => t[0]))]
      for (const [y, shape] of tiers) { const from = levels[levels.indexOf(y) - 1], cover = area(shape[0]) * 2.56 / size; if (!(cover < 0.16 || (cover < 0.5 && y - from < 2))) side(shape, from, y) }
    }
    // Named towers carry a colour of their own up the corners and round the top.
    if (accent) {
      const levels = [top, ...new Set(tiers.map((t) => t[0]))], sets = [[rings, high, top], ...tiers.filter(([, s]) => area(s[0]) * 2.56 > size * 0.16).map(([y, s]) => [s, levels[levels.indexOf(y) - 1], y])]
      for (const [set, a, b] of sets) if (b - a > 2) edges(set, (f0, l) => { if (l < 5) return; const f = { ...f0, oy: a }; for (const s of [-1, 1]) k.box('solid', f, s * (l / 2 - 0.3), 0, 0.12, 0.5, b - a + 0.45, 0.26, accent[1], { under: false }); k.box('solid', f, 0, b - a + 0.22, 0.1, l + 0.2, 0.2, 0.5, accent[1], { back: true }) })
    }
    if (strip.has(id) && look.shop) shopfront(ring, high, top, id)
    else if (!name && size > 330 && size < 2600 && top - high > 2.6 && top - high < 6 && !tiers.some(([y]) => y > top + 2)) court(ring, high, H, storeys, id)
    // Plant on flat roofs, on whichever plane is highest at that spot.
    if (size > 330 && !/stadium|arena|parking|garage|dome/i.test(name || '') && look.style !== 'garage') {
      const c = centre(ring), n = Math.min(7, 1 + Math.round(size / 420)), reach = Math.sqrt(size / 2.56) * 0.55
      for (let i = 0; i < n; i++) { const a = i * 2.4 + id % 7, x = c[0] + Math.cos(a) * reach * Math.sqrt((i + 0.3) / n), z = c[1] + Math.sin(a) * reach * Math.sqrt((i + 0.3) / n)
        if (![[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([u, v]) => contains(x + u, z + v, rings))) continue
        prop.unit(k, turned(x, roof(index, x, z), z, (id % 2) * 1.571), 1 + (i % 3) * 0.35, 0.95, 0.7) }
    }
  })
  function roof(index, x, z) { const [top, tiers] = tops[index]; return tiers.reduce((y, [t, s]) => t > y && contains(x, z, s) ? t : y, top) }
  function house(index, id, ring, size, top, high, look) {
    const letter = roofColour.charCodeAt(index) - 97, sky = letter >= 0 ? roofPalette[letter] : 0xa39188, lum = ((sky >> 16) + ((sky >> 8) & 255) + (sky & 255)) / 3
    // Very bright roofs in the photo are flat, foam-coated ones. The rest get a pitch.
    const dark = new T.Color(sky).lerp(new T.Color(0x8a6a55), 0.18).getHex()
    if (lum < 205) for (const [i, r] of rectangles(ring, 3).entries()) if (Math.min(r.w, r.d) > 1.2) pitched(k, r, top + 0.09 - i * 0.03, dark, { hip: id % 3 !== 0, pitch: size < 50 ? 0.22 : 0.3 + (id % 4) * 0.035, eave: size < 50 ? 0.15 : 0.34, wall: look.wall })
    else if (size > 90) { const c = centre(ring); if (contains(...c, [ring])) prop.unit(k, turned(c[0], top, c[1], 0), 0.8, 0.7, 0.5) }
    if (size < 60 || top - high < 1.25) return
    // The front door faces the closest road.
    let best = null, d = 1e9
    edges([ring], (f, l, dir) => { if (l < 3) return; const q = road(f.ox + f.nx * 3, f.oz + f.nz * 3) - Math.min(l, 8) * 0.3; if (q < d && !blocked({ x: f.ox + f.nx, y: f.oz + f.nz })) { d = q; best = [f, l, dir] } })
    if (!best) return
    const [f0, l, dir] = best, n = Math.max(1, Math.round(l / 1.79)), i = n > 1 ? (n >> 2) * 2 + 1 : 0, x = dir * (-l / 2 + ((Math.min(i, n - 1) + 0.5) * l) / n)
    const g = shift(f0, x, 0, 0), y = Math.max(high - 0.12, elevation(g.ox + g.nx * 0.6, g.oz + g.nz * 0.6)), f = { ...g, oy: y }, tall = Math.min(1.3, top - y - 0.12)
    if (tall < 1) return
    doorAt(fine, f, 0, 0.62, tall, { leaf: [0x7a2f2a, 0x2f5a5f, 0xf2ece0, 0x4a3a2c, 0xc28a2c][id % 5], glass: false })
    fine.box('solid', f, 0, -0.35, 0.45, 1.5, 0.37, 0.9, 0xbfb3a2); fine.box('glow', f, 0.52, 0.95, 0.06, 0.08, 0.13, 0.08, 0xffd592)
    if (id % 4) { const h = Math.min(tall + 0.16, top - y - 0.02); fine.box('solid', f, 0, h, 0.5, 1.9, 0.09, 1.05, dark, { back: true }); for (const s of [-1, 1]) fine.box('solid', f, s * 0.82, -0.3, 0.92, 0.09, h + 0.3, 0.09, 0xe9dfcd, { back: true }) }
    const pot = shift(f, 1.25, 0, 0.35); if (id % 3 === 0 && !path(pot.ox, pot.oz)) prop.cactus(fine, { ...pot, oy: elevation(pot.ox, pot.oz) }, 0.45 + (id % 4) * 0.12)
    const yard = shift(f, -1.7, 0, 1.4); if (id % 2 && !blocked({ x: yard.ox, y: yard.oz }) && !path(yard.ox, yard.oz) && road(yard.ox, yard.oz) > 3.5) prop.agave(fine, { ...yard, oy: elevation(yard.ox, yard.oz) }, 0.42)
    // Open carport against a side wall when the ground beside it is free.
    if (id % 5 < 2) edges([ring], (e, len) => {
      if (len < 3.4 || Math.abs(e.nx * f0.nx + e.nz * f0.nz) > 0.3 || best[3]) return
      const w = 2.5, c = shift(e, 0, 0, w / 2), spots = []; for (const a of [-1.7, 0, 1.7]) for (const b of [0.25, 1.4, 2.7]) spots.push(at(e, a, 0, b))
      if (!spots.every(([X, , Z]) => !blocked({ x: X, y: Z }) && !path(X, Z) && road(X, Z) > 3)) return
      best[3] = 1; const Y = Math.min(top - 0.05, high + 1.55)
      fine.box('solid', { ...c, oy: Y }, 0, 0, 0, 3.6, 0.1, w, 0xe4dccd, { back: true }); for (const a of [-1.65, 1.65]) { const q = shift(e, a, 0, w - 0.12), u = elevation(q.ox, q.oz); fine.box('solid', { ...q, oy: u - 0.1 }, 0, 0, 0, 0.1, Y - u + 0.1, 0.1, 0xd0c5b3, { back: true }) }
    })
  }
  function shopfront(ring, high, top, id) {
    const tone = [0x8a3b2f, 0x2f5d62, 0xb07a35, 0x4a4a5a, 0x5b6b45][id % 5]
    edges([ring], (f0, l) => {
      if (l < 4 || road(f0.ox + f0.nx * 3, f0.oz + f0.nz * 3) > 14 || top - high < 1.9) return
      const f = { ...f0, oy: high }, y = Math.min(2.5, top - high) - 0.42, n = Math.max(1, Math.round(l / 5))
      fine.box('solid', f, 0, y, 0.05, l, 0.44, 0.14, tone); fine.box('solid', f, 0, y - 0.08, 0.5, l * 0.96, 0.08, 0.95, 0xe6dcc8, { back: true })
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (l / n), ground = elevation(...at(f, x, 0, 0.4).filter((v, q) => q !== 1)); doorAt(fine, { ...f, oy: Math.min(high, ground + 0.02) }, x, 0.8, 1.35, { leaf: 0x2b2a2c }); for (let q = -2; q < 3; q++) fine.box('solid', f, x + q * 0.32, y + 0.12, 0.14, 0.24, 0.2, 0.04, 0xf6ecd4) }
    })
  }
  // Older walk-up courts: an open gallery with a rail along the long side, doors behind it, one stair.
  function court(ring, high, H, storeys, id) {
    let best, L = 7
    edges([ring], (f, l, dir) => { if (l > L && [-0.4, 0, 0.4].every((t) => { const [X, , Z] = at(f, t * l, 0, 1.15); return !blocked({ x: X, y: Z }) && !path(X, Z) })) { L = l; best = [f, l, dir] } })
    if (!best) return
    const [f0, l, dir] = best, f = { ...f0, oy: high }, n = Math.max(1, Math.round(l / 1.79)), w = l / n, deep = 1, trim = [0x6b4b3a, 0x45565c, 0x8a5a3c][id % 3]
    for (let j = 0; j < storeys; j++) for (let i = 1; i < n; i += 3) { const x = dir * (-l / 2 + (i + 0.5) * w), q = { ...f, oy: high + j * H }; fine.panel('solid', q, x, 0, 0.02, Math.min(w * 0.96, 1.2), H * 0.8, 0xe5d9c4); doorAt(fine, q, x, 0.66, 1.34, { leaf: trim, glass: false, z: 0.02 }) }
    for (let j = 1; j < storeys; j++) { k.box('solid', f, 0, j * H - 0.12, deep / 2, l, 0.13, deep, 0xd9ccb8); railing(fine, shift(f, 0, j * H, deep - 0.04), 0, 0, 0, l, 0.6, trim, { step: 0.24 }) }
    k.box('solid', f, 0, storeys * H - 0.06, deep / 2, l, 0.1, deep + 0.1, 0xe5dcc9)
    const p = Math.max(1, Math.round(l / 4)); for (let i = 0; i <= p; i++) { const q = shift(f, -l / 2 + 0.08 + (i * (l - 0.16)) / p, 0, deep - 0.06), y = elevation(q.ox, q.oz); k.box('solid', { ...q, oy: y - 0.1 }, 0, 0, 0, 0.1, high + storeys * H - y + 0.1, 0.1, 0xe5dcc9, { back: true }) }
  }
  const deck = Math.max(...geo.buildings.find((b) => b[0] === omni)[1][0].map((p) => elevation(...p))) + 7.5
  // Pools found in the aerial photo, on the ground or on the roof deck they belong to.
  for (const [x, z, w, d, turn] of pools) {
    const index = geo.buildings.findIndex(([, rings]) => contains(x, z, rings))
    if (index >= 0 && owned.has(geo.buildings[index][0]) && geo.buildings[index][0] !== omni) continue
    const c = Math.cos(turn), s = Math.sin(turn), corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w * 0.5 * c - b * d * 0.5 * s, z + a * w * 0.5 * s + b * d * 0.5 * c])
    let y = Math.max(...corner.map((p) => elevation(...p))) + 0.03
    if (index >= 0) y = geo.buildings[index][0] === omni ? deck : roof(index, x, z)
    pool({ ...turned(x, y, z, -turn) }, w, d, index >= 0, x)
  }
  function pool(f, w, d, high, seed) {
    k.box('solid', f, 0, -0.25, 0, w + 0.9, 0.28, d + 0.9, 0xd9cfbd, { back: true, under: false }); k.box('solid', f, 0, 0.03, 0, w + 0.24, 0.03, d + 0.24, 0xf1ebdd, { back: true, under: false })
    k.quad('water', at(f, -w / 2, 0.068, d / 2), at(f, w / 2, 0.068, d / 2), at(f, w / 2, 0.068, -d / 2), at(f, -w / 2, 0.068, -d / 2))
    const n = Math.min(5, Math.floor(w / 1.5))
    for (let i = 0; i < n; i++) { const q = shift(f, (i - (n - 1) / 2) * 1.4, 0, -d / 2 - 0.75), y = high ? f.oy : elevation(q.ox, q.oz); if (!high && (blocked({ x: q.ox, y: q.oz }) || path(q.ox, q.oz))) continue; if (i % 2) prop.cafe(fine, { ...q, oy: y }, [0xc2673a, 0x2f7f8a, 0xb8913a][Math.floor(seed) % 3]); else prop.lawnChair(fine, { ...q, oy: y }, 0xf2eee4) }
  }
  hotel()
  function hotel() {
    const [, rings] = geo.buildings.find((b) => b[0] === omni), ring = rings[0], ys = ring.map((p) => elevation(...p)), ground = Math.max(...ys), low = Math.min(...ys)
    const tower = [[465.4, 965.4], [468.1, 965.4], [468.1, 958.6], [499.6, 958.1], [499.6, 965.7], [504.7, 965.7], [504.7, 970.4], [503.4, 973.4], [466.6, 973.4]], H = 33.8, podium = 13
    const hall = [[472.8, 973.3], [495, 973.3], [495, 1012.6], [472.8, 1012.6]], sand = 0xd3bd9d, clay = 0xa8704f, dark = 0x3a332f
    k.cap('roof', [ring], ground + 7.5, 0xd2c9ba); k.cap('roof', [hall], ground + podium, 0xeee8da); k.cap('roof', [tower], ground + H, 0xe6dfd0)
    edges([ring], (f0, l) => {
      const f = { ...f0, oy: ground }; k.panel('brick', f, 0, low - ground - 0.4, 0, l, 3.1 + ground - low, 0xe9c9b8); k.panel('solid', f, 0, 2.7, 0, l, 4.8, sand); k.box('solid', f, 0, 2.62, 0.1, l, 0.18, 0.36, dark); k.box('solid', f, 0, 7.42, 0, l + 0.1, 0.55, 0.24, clay, { back: true })
      const n = Math.floor(l / 2.4); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (l / n); windowAt(k, f, x, 0.25, l / n - 0.5, 2.05, { trim: dark, lit: true, cols: 2, rows: 2 }); windowAt(k, f, x, 3.4, l / n - 0.8, 2.9, { trim: dark, lit: i % 3 === 0, cols: 2, rows: 2 }) }
    })
    edges([hall], (f0, l) => { const f = { ...f0, oy: ground + 7.4 }; k.panel('solid', f, 0, 0, 0, l, podium - 7.4, 0xdfceb2); k.box('solid', f, 0, podium - 7.5, 0, l, 0.3, 0.3, clay, { back: true }); const n = Math.floor(l / 1.8); for (let i = 0; i < n; i++) k.box('solid', f, (i - (n - 1) / 2) * (l / n), 0.3, 0.1, 0.16, podium - 8, 0.22, i % 5 ? 0xcab594 : clay) })
    edges([tower], (f0, l) => {
      const f = { ...f0, oy: ground + 7.4 }, floors = 12, h = H - 7.4, F = h / floors, n = Math.max(1, Math.round(l / 2.2)); k.panel('solid', f, 0, 0, 0, l, h, sand)
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (l / n), w = l / n
        if (l > 4 && i % 4 === 3) k.box('solid', f, x + w / 2, 0, 0.12, 0.5, h + 0.4, 0.26, clay, { under: false })
        for (let j = 0; j < floors; j++) if (w > 1.2) windowAt(k, f, x + (j % 2 ? 0.12 : -0.12), j * F + 0.35, w * 0.6, F * 0.72, { trim: dark, lit: (i * 5 + j * 3) % 7 < 2, cols: 2 }) }
      k.box('solid', f, 0, h - 0.05, 0, l + 0.1, 0.5, 0.26, clay, { back: true })
    })
    for (let i = 0; i < 5; i++) prop.unit(k, turned(474 + i * 5.4, ground + H, 968, 0), 2.4, 1.6, 1.3)
    for (let i = 0; i < 6; i++) prop.unit(k, turned(476 + (i % 2) * 14, ground + podium, 978 + (i >> 1) * 12, 0), 1.4, 1, 0.8)
  }
  k.flush()
  const list = fine.flush(['solid', 'roof']), far = []
  for (const [key, rows] of hung) {
    const o = new T.InstancedMesh(kinds[+key[0]], mat, rows.length)
    rows.forEach((r, i) => { M.fromArray(r); o.setMatrixAt(i, M); o.setColorAt(i, tint.setHex(r[16])) })
    o.name = 'Balconies'; o.castShadow = o.receiveShadow = true; o.computeBoundingSphere()
    far.push({ geometry: { boundingSphere: o.boundingSphere }, set visible(v) { o.visible = v } }); root.add(o)
  }
  const small = nearOnly(list, 85), hangings = nearOnly(far, 140)
  return (t, day, x, z) => { water.emissiveIntensity = (1 - day) * 0.9; small(x, z); hangings(x, z) }
}
