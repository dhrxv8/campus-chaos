// Apache Boulevard east of Rural Road, and Sonora Center: modelled from street photos.
import { M, faces } from './kit.js'
import { elevation } from '../../../geo/navigation.js'
const each = (ids, rows, fn) => { for (const id of ids) for (const row of rows[id] || []) fn(row, id) }
// Part of a side, u0..u1 in units, optionally set back by d.
const cut = (k, e, u0, u1, d = 0) => { const p = k.P(e, u0, 0, -d); return { ...e, a: [p[0], p[2]], l: u1 - u0 } }

// 922 Place. Street photo, April 2022: a concrete frame filled with blue glass. Four floors of long
// balconies with red perforated rails face Apache Boulevard over a red ledge and a white walkway, the top
// floors are set back under a flat cornice, and the west ends are bare concrete.
const place922 = 8354580
function nineTwentyTwo(k, rows) {
  const concrete = 0xcfcac0, grey = 0xbdbab2, red = 0xb04a40, tan = 0xc79a68, white = 0xe9e7e1, frame = 0x8d979c, blue = 0x8fb4e0, dark = 0x3f464b
  const glass = { type: 'curtain', col: 1.5, storey: 2.95, spandrel: { h: 0.42, hex: grey }, frame, tint: blue }
  const strips = { type: 'open', mat: 'concrete', hex: concrete, bay: 3.4, storey: 2.95, margin: 0.5, win: { w: 1.5, h: 2.4, sill: 0.3, in: 0.12, cols: 2, frame, tint: blue, reveal: grey } }
  const long = (e) => faces(e) === 'S' && e.l > 25
  const lowFront = (e) => long(e) && e.a[1] > 1431
  each([place922], rows, (row) => k.tower(row, (e) => {
    if (lowFront(e)) return [{ type: 'none' }]
    if (faces(e) === 'W' && e.l > 8 && e.l < 14) return [{ mat: 'render', hex: 0xf0eee8 }] // slot windows below
    if (e.l < 4) return [{ mat: 'concrete', hex: concrete }]
    if (faces(e) === 'W' && e.l > 20) return [{ ...glass, fins: { every: 6, w: 0.55, out: 0.45, hex: concrete } }]
    return [strips]
  }, { roof: 0xe4e0d8, storey: 2.95, small: 0.03, parapet: { h: 0.45, w: 0.4, out: 0.12, hex: concrete }, plant: { mat: 'panel', hex: 0xb7b8b5 } }))
  const balcony = (e, u0, u1, y, hex, out = 1.05, w = 0) => {
    k.on(e, (u0 + u1) / 2, y, w + out / 2, u1 - u0, 0.13, out, concrete, 'frltu')
    const h = 0.66, f = w + out - 0.03
    k.face(e, u0 + 0.03, u1 - 0.03, y + 0.1, y + 0.1 + h, 'perf', hex, f)
    k.on(e, (u0 + u1) / 2, y + 0.12 + h, f, u1 - u0, 0.05, 0.06, hex, 'fbtu')
    for (const u of [u0, u1]) k.on(e, u, y + 0.1 + h / 2, w + out / 2, 0.03, 0.05, out, hex, 'lrtu')
  }
  // White west end with narrow windows scattered floor by floor, some two floors tall.
  for (const e of [...k.edges]) if (e.id === place922 && faces(e) === 'W' && e.l > 8 && e.l < 14) for (let y = e.base + 2.4, j = 0; y + 1.6 < e.y1; y += 2.95 * M, j++) for (const [u, tall] of [[[0.3, 0.72], [0.18, 0.55], [0.4, 0.86], [0.24, 0.66]][j % 4][0], [[0.3, 0.72], [0.18, 0.55], [0.4, 0.86], [0.24, 0.66]][j % 4][1]].map((u, i) => [u, (i + j) % 3 === 0])) k.zone(cut(k, e, u * e.l - 0.24, u * e.l + 0.24), y, Math.min(e.y1 - 0.3, y + (tall ? 2.6 : 1.1)), { type: 'curtain', col: 1, rows: tall ? 2 : 1, frame: dark, tint: 0x5c7fa8 }, 0.03)
  for (const e of [...k.edges]) {
    if (e.id !== place922 || !long(e)) continue
    if (!lowFront(e)) continue
    if (e.level) continue
    {
      const y = (m) => e.base + m * M, top = 16.86, L = e.l, a = 20 * (L / 51), b = 47 * (L / 51)
      // West part: strip windows in concrete, a tan bay and a stack of small white balconies.
      k.zone(cut(k, e, 0, a), e.base, y(5.6), { type: 'curtain', col: 1.7, lines: [0.68], frame: dark })
      k.zone(cut(k, e, 0, 6), y(5.6), top, { ...strips, hex: tan, mat: 'stucco' }); k.zone(cut(k, e, 6, 14), y(5.6), top, { ...strips, bay: 2.6 })
      k.zone(cut(k, e, 14, a), y(5.6), top, { ...glass, spandrel: { h: 0.7, hex: white } })
      k.zone(cut(k, e, 1, 5.6), y(5.6), top, { ...glass, spandrel: { h: 0.4, hex: tan } }, 0.03); for (const u of [0.9, 5.7]) k.on(e, u, (y(5.6) + top) / 2, 0.45, 0.3, top - y(5.6), 0.9, tan, 'frl')
      for (let m = 5.75; m < 25; m += 2.95) balcony(e, 1.1, 5.5, y(m), white, 1.05)
      // Shops, with an open passage at the east end.
      k.zone(cut(k, e, a, 43 * (L / 51)), e.base, y(5.6), { type: 'curtain', col: 1.7, lines: [0.6], frame: dark })
      const gate = cut(k, e, 43 * (L / 51), L, 2.6); k.face(gate, 0, gate.l, e.base, y(5.6), 'concrete', 0x55585a)
      for (const u of [43.4, 47, 50.6]) k.on(e, u * (L / 51), (e.base + y(5.6)) / 2, -0.35, 0.5, y(5.6) - e.base, 0.6, concrete, 'frlb')
      k.on(e, (43 * (L / 51) + L) / 2, y(5.6), -1.3, L - 43 * (L / 51), 0.1, 2.6, grey, 'u')
      // Glass between the balconies, red panels low in some bays.
      k.zone(cut(k, e, a, b), y(5.6), top - 0.55, glass); k.zone(cut(k, e, b, L), y(5.6), top, { mat: 'concrete', hex: concrete })
      for (let i = 0; i < 6; i++) k.face(e, a + 1.2 + i * 4.3, a + 2.3 + i * 4.3, y(6.9), y(8.9), 'paint', 0x9a4338, 0.09)
      for (const u of [a, a + 12.3, a + 19.7, b]) k.on(e, u, (y(5.6) + top) / 2, 0.14, 0.5, top - y(5.6), 0.3, concrete, 'frl')
      balcony(e, 13.8, 43 * (L / 51), y(5.9), white, 1.5); balcony(e, a - 2, L - 0.1, y(9), red, 0.95)
      for (let j = 0; j < 4; j++) for (const [p, q] of [[a + 3.7, a + 11.9], [a + 12.8, a + 18.6], [a + 20.3, b - 0.1]]) balcony(e, p, q, y(11.6 + j * 2.95), red, 1.25)
      k.on(e, (a + L) / 2, top - 0.1, 0.55, L - a, 0.8, 1.3, white, 'frltu')
    }
  }
  // Upper floors: white balconies in pairs under a deep cornice.
  const up = k.edges.filter((e) => e.id === place922 && faces(e) === 'S' && e.l > 14 && e.level > 22).sort((p, q) => q.a[1] - p.a[1])[0]
  if (up) {
    k.zone(up, Math.max(up.y0, 16.9), up.y1, glass, 0.06)
    for (let j = 0; j < 2; j++) for (let i = 0, n = Math.round(up.l / 8); i < n; i++) { const w = up.l / n; balcony(up, i * w + (j ? 0.9 : 0.2), (i + 1) * w - 1.7, 19 + j * 1.85, white, 1, 0.06) }
    k.on(up, up.l / 2, up.y1 + 0.1, 0.7, up.l + 1.2, 0.55, 1.9, concrete, 'frltu')
  }
}

// The Carmin. Street photo of 2025 or later (blurry): white floor edges in long thin lines, white panels between
// blue windows, dark open shops below, a tan recess in the Apache side and a thin overhanging tan roof edge.
const carminId = 12347003
function carmin(k, rows) {
  const white = 0xebe8e1, tan = 0xb58d6b, dark = 0x3b3d40, blue = 0x86a6cc
  each([carminId], rows, (row) => k.tower(row, (e, level) => {
    const upper = { type: 'open', mat: 'stucco', hex: white, bay: 3.1, storey: 3.1, margin: 0.4, win: { w: 2, h: 2.35, sill: 0.3, in: 0.14, cols: 2, frame: dark, tint: blue, reveal: 0xcfcac0 } }
    const lines = { ...upper, bands: { h: 0.2, out: 0.55, hex: white, first: 1 } }
    if (e.l < 3) return [{ mat: 'stucco', hex: tan }]
    const wall = faces(e) === 'S' || faces(e) === 'W' ? lines : upper
    return level ? [wall] : [{ h: 5, type: 'curtain', col: 1.8, lines: [0.7], frame: dark, tint: 0x7d8a92, bands: { at: 'top', h: 0.5, out: 0.8, hex: white } }, wall]
  }, { roof: 0xe6e2da, storey: 3.1, small: 0.05, parapet: { h: 0.35, w: 0.9, out: 0.6, hex: 0xc0a07e }, plant: { mat: 'panel', hex: 0xd9d6cf } }))
  const south = k.edges.filter((e) => e.id === carminId && faces(e) === 'S' && e.l > 20)
  for (const e of south) { // tan recess with glass a third of the way along
    const y0 = e.level ? e.y0 : e.base + 5 * M, a = e.l * 0.24, b = e.l * 0.32
    k.face(e, a, b, y0, e.y1, 'stucco', tan, 0.36); for (const u of [a, b]) k.on(e, u, (y0 + e.y1) / 2, 0.18, 0.03, e.y1 - y0, 0.36, tan, 'lr')
  }
}

// Sonora Center and its annex. Street photo, June 2024: dusty pink block, small white framed windows and wide
// eaves under pale grey tile. Its wings step up from one floor in the west to five in the east around an eight-sided
// hall with a white skylight box. Lines from the June 2025 aerial, ridge heights from the laser survey.
const sonora = [30408176, 958965010]
const wings = { // ends of each ridge, the width across it and its height
  30408176: [[1166.8, 1596, 1166.8, 1610, 10.7, 5.9], [1167.6, 1611.9, 1173, 1617.2, 8, 5.3], [1173.4, 1598.3, 1196, 1598.3, 7.2, 8.5], [1193.4, 1597, 1193.4, 1612, 7.6, 8.5], [1193.4, 1613.6, 1193.4, 1618, 7.6, 10.3],
    [1194.3, 1619.9, 1197.4, 1623.2, 7.4, 10.3], [1199, 1624.8, 1202.2, 1628.1, 7.4, 12.05], [1203.2, 1629.6, 1203.2, 1648.8, 7.2, 12.05], [1195.4, 1659.8, 1192.6, 1662.6, 7.3, 12.05], [1190.9, 1664.3, 1184.6, 1670.6, 7.3, 10.3], [1183.4, 1672, 1183.4, 1680.8, 7.1, 10.3],
    [1181, 1678.2, 1176.2, 1678.2, 7.5, 10.3], [1174, 1678.2, 1168, 1678.2, 7.5, 8.5], [1165.8, 1677.5, 1164.2, 1675.9, 7.9, 8.5], [1162.6, 1674.3, 1154.5, 1666.2, 7.9, 6.75], [1153.4, 1664.6, 1153.4, 1661.2, 7.3, 6.75], [1153.4, 1658.8, 1153.4, 1654, 7.3, 4.9], [1154.3, 1652.1, 1163.4, 1642.4, 7.4, 4.8]],
  958965010: [[1139, 1585.6, 1148.8, 1585.6, 6, 6.1], [1151.2, 1585.4, 1158.6, 1585.4, 5, 5]],
}
function sonoraCenter(k, rows) {
  const wall = 0xd6bcaa, tile = 0x9e968b, trim = 0xe6dfd4, flat = [0, 0, 1, 1]
  each(sonora, rows, (row, id) => {
    const base = Math.max(...row[1][0].map((p) => elevation(...p)))
    wings[id].forEach(([ax, az, bx, bz, w, ridge], i) => {
      const l = Math.hypot(bx - ax, bz - az), t = [(bx - ax) / l, (bz - az) / l], D = w / 2 + 0.4, rise = D * 0.38, y = ridge - rise + (i % 4) * 0.012, a = -1.3, b = l + 1.3
      const P = (u, h, v) => [ax + t[0] * u - t[1] * v, y + h, az + t[1] * u + t[0] * v], q = (u, v) => { const p = P(u, 0, v); return [p[0], p[2]] }, rowsN = Math.max(1, Math.round((y - base - 0.4) / 1.77))
      k.tower([id, [[q(a, -w / 2), q(b, -w / 2), q(b, w / 2), q(a, w / 2)]], ...row.slice(2)], (e) => [{ bare: true, ...(e.l < 2.2 ? { mat: 'block', hex: wall } : { type: 'open', mat: 'block', hex: wall, bay: 4.2, rows: rowsN, margin: 0.8, win: { w: 1.5, h: 1.3, sill: 1, in: 0.12, cols: 2, rows: [0.5], frame: 0xf0ece4, reveal: trim } }) }], { main: y, tiers: [], roof: tile, plinth: 0xa59080 })
      k.quad('paint', P(a, 0, D), P(b, 0, D), P(b, rise, 0), P(a, rise, 0), tile, flat); k.quad('paint', P(b, 0, -D), P(a, 0, -D), P(a, rise, 0), P(b, rise, 0), tile, flat, 0.95)
      for (const v of [D, -D]) { const s = Math.sign(v), q = [P(a, -0.17, v), P(b, -0.17, v), P(b, 0, v), P(a, 0, v)]; k.quad('paint', ...(s > 0 ? q : q.reverse()), trim, flat) }
      k.quad('paint', P(a, -0.17, -D), P(b, -0.17, -D), P(b, -0.17, D), P(a, -0.17, D), trim, flat, 0.8)
      k.quad('paint', P(a, 0, -D), P(a, 0, D), P(a, rise, 0), P(a, rise, 0), wall, flat); k.quad('paint', P(b, 0, D), P(b, 0, -D), P(b, rise, 0), P(b, rise, 0), wall, flat)
      // The small white vents along the ridge.
      for (let u = 2; u < l; u += 8) k.box(...P(u, rise + 0.1, 0), 0.7, 0.5, 0.55, 0xf1eee8, Math.atan2(-t[1], t[0]))
    })
    if (id !== sonora[0]) return
    const [x, z, r, eave] = [1198.8, 1655.1, 6.3, 13], ring = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4; return [x + (r - 0.3) * Math.cos(a), z + (r - 0.3) * Math.sin(a)] })
    k.tower([id, [ring], ...row.slice(2)], () => [{ bare: true, type: 'open', mat: 'block', hex: wall, bay: 2.6, rows: 6, margin: 0.5, win: { w: 1.4, h: 1.3, sill: 1, in: 0.12, cols: 2, rows: [0.5], frame: 0xf0ece4, reveal: trim } }], { main: eave, tiers: [], roof: tile, plinth: 0xa59080 })
    k.lathe(x, z, [[r + 0.3, eave - 0.15], [r + 0.3, eave + 0.05], [2, eave + 2.4]], tile, 8, Math.PI / 8)
    k.box(x, eave + 3.4, z, 3.4, 2.4, 3.4, 0xefece6, Math.PI / 4); k.lathe(x, z, [[2.4, eave + 4.6], [0, eave + 5.2]], 0x7f8b90, 4, 0)
    // White skylight on the small pavilion at the west gate, and the low roofed walk that closes the court.
    k.box(1174, 6.6, 1619.4, 2.6, 1.5, 2.6, 0xefece6); k.lathe(1174, 1619.4, [[1.9, 7.35], [0, 8]], 0x7f8b90, 4, Math.PI / 4)
    k.box(1164.1, 3.6, 1634.8, 1.9, 0.24, 12, tile); k.box(1166, 3.6, 1626.8, 1.9, 0.24, 5.6, tile, -0.7)
    for (let i = 0; i < 6; i++) k.box(1163.4, (base + 3.6) / 2, 1629.6 + i * 2.2, 0.35, 3.6 - base, 0.35, wall)
  })
}
export const buildings = [
  { ids: [place922], name: '922 Place', match: 'photo', refs: ['Street photo, April 2022'], build: nineTwentyTwo },
  { ids: [carminId], name: 'The Carmin', match: 'approximate', refs: ['Street photo, blurry'], build: carmin },
  { ids: sonora, name: 'Sonora Center', match: 'photo', refs: ['Street photo, June 2024', 'USDA NAIP, June 2025'], build: sonoraCenter },
]
