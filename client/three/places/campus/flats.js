// Private flats and offices around campus, drawn from street photos on the surveyed outlines and heights.
import { M, faces } from './kit.js'
import { massing } from '../../../geo/massing.js'
import { geo } from '../../../geo/tempe.js'
const tiersOf = (row, over) => (massing[geo.buildings.indexOf(row)]?.[1] ?? []).filter(([y]) => y > over)
// Cut a side into vertical strips of about w units, each a small side of its own.
const strips = (e, w, fn) => { const n = Math.max(1, Math.round(e.l / w)), b = e.l / n; for (let i = 0; i < n; i++) fn({ ...e, a: [e.a[0] + e.t[0] * i * b, e.a[1] + e.t[1] * i * b], l: b }, i, n) }

// The District on Apache, November 2025: two glass storeys in pale stone frames, then orange, tan and
// rust stucco in upright strips with white windows and recessed balconies.
const district = 12897638
function onApache(k, rows) {
  const stone = 0xd8d0c2, dark = 0x3a3d40, coat = [0xc98a52, 0xd9b483, 0xa9543d, 0xc98a52, 0xa9543d, 0xd9b483]
  for (const row of rows[district]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 12.37, tiers: tiersOf(row, 13), roof: 0xeeebe4, parapet: { h: 0.5, w: 0.3, out: 0.03, hex: 0xd3ab78 } })
    k.edges.slice(from).forEach((e, q) => {
      const street = !e.level && faces(e) === 'N' && e.a[1] < 1457, base = e.level ? 0 : street ? 6.6 * M : 3.4 * M
      if (e.l < 1.6) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: coat[q % 6] }); return }
      if (street) k.zone(e, e.y0, e.y0 + base, { type: 'open', mat: 'block', hex: stone, bay: 7.4, rows: 1, margin: 0.4, win: { w: 6, h: 5.7, sill: 0.35, in: 0.4, cols: 5, rows: [0.3, 0.58, 0.8], frame: dark, tint: 0x7e8b90, reveal: stone } })
      else if (base) k.zone(e, e.y0, e.y0 + base, { type: 'open', mat: 'block', hex: stone, bay: 4.4, rows: 1, win: { w: 2.4, h: 2, sill: 0.8, in: 0.25, cols: 2, frame: 0xe9e6df } })
      if (street) k.on(e, e.l / 2, e.y0 + 3.7 * M, 0.55, e.l, 0.16, 1.1, dark) // flat canopy over the walk
      const y0 = e.y0 + base, n = Math.max(1, Math.round((e.y1 - y0) / (3.35 * M))), h = (e.y1 - y0) / n
      strips(e, 4, (p, i, count) => {
        const hex = coat[(i + q) % 6], open = i % 3 === 1 && count > 2 && p.l > 2.6
        for (let j = 0; j < n; j++) {
          const y = y0 + j * h
          k.zone(p, y, y + h, { type: 'open', mat: 'stucco', hex, count: open ? 1 : p.l > 3 ? 2 : 1, rows: 1, margin: 0.2, win: open ? { w: (p.l - 0.7) / M, h: h / M - 0.6, sill: 0.13, in: 1.3, cols: 3, frame: 0xe9e6df, tint: 0x5d676d, reveal: 0xb8a78d } : { w: 1.5, h: 1.75, sill: 0.8, in: 0.18, cols: 2, rows: [0.5], frame: 0xf0eee8, tint: 0x7f909a, reveal: 0xe9e0d0 } })
          if (open) { k.on(p, p.l / 2, y + 0.72, 0.04, p.l - 0.6, 0.06, 0.08, 0x4a4744); for (let u = 0.45; u < p.l - 0.4; u += 0.24) k.on(p, u, y + 0.4, 0.04, 0.04, 0.62, 0.04, 0x4a4744, 'frl') }
        }
      })
    })
  }
}

// 777 Tower at Novus: blue glass bands between white sills over a recessed ground floor, framed in white.
const tower777 = 910307714
function novusOffice(k, rows) {
  const white = 0xe9eaea, frame = 0x4d6f96
  for (const row of rows[tower777]) {
    const from = k.edges.length
    k.tower(row, (e) => (e.level ? [{ mat: 'ribbed', hex: 0xb9bcbd }] : [
      { h: 5.4, type: 'open', mat: 'panel', hex: 0xd3d3cf, bay: 7.5, rows: 1, margin: 0.3, win: { w: 6, h: 4.6, sill: 0.1, in: 1.6, cols: 4, rows: [0.7], frame: 0x3b4046, tint: 0x5c6a74, reveal: 0xa9aaa8 } },
      { h: 1, mat: 'panel', hex: 0x9b9fa3 },
      ...[0, 1, 2, 3, 4].map((i) => ({ ...(i < 4 ? { h: 4.15 } : {}), type: 'curtain', col: 1.6, rows: 1, frame, tint: 0x3f7fce, spandrel: { h: 1.05, hex: 0xc9cdd0 } }))]),
    { roof: 0xf0efea, parapet: { h: 1, w: 0.4, out: 0.15, hex: white } })
    for (const e of k.edges.slice(from)) {
      if (e.level || e.l < 6) continue
      const lo = e.y0 + 5.4 * M
      for (let i = 0; i < 5; i++) k.on(e, e.l / 2, lo + 1 * M + i * 4.15 * M + 0.02, 0.18, e.l, 0.2, 0.4, white)
      for (const u of [0.25, e.l - 0.25]) k.on(e, u, (lo + e.y1) / 2, 0.16, 0.5, e.y1 - lo, 0.4, white, 'frl')
    }
  }
}

// The Piedmont at Novus Place: pale curved corner over a tan block base with rust boxes on its west edge,
// cream walls with staggered slit windows beside it. Only the south-west corner is seen in the photo.
const piedmont = 17528859
function piedmontFlats(k, rows) {
  const pale = 0xece6d8, cream = 0xe8cf96, tan = 0xb9a78c, rust = 0xb95537, dark = 0x4a4c4e
  for (const row of rows[piedmont]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 14.2, tiers: tiersOf(row, 15), roof: 0xefede7, parapet: { h: 0.8, w: 0.3, out: 0.05, hex: pale } })
    k.edges.slice(from).forEach((e, q) => {
      const base = e.level ? 0 : 5 * M, curve = !e.level && e.a[0] < 1127 && e.a[1] > 799 && e.a[1] < 843, y0 = e.y0 + base, n = Math.max(1, Math.round((e.y1 - y0) / (3.35 * M))), h = (e.y1 - y0) / n
      if (e.level) { k.zone(e, e.y0, e.y1, { mat: 'panel', hex: 0xc9c4b8 }); return }
      if (base) k.zone(e, e.y0, y0, e.l < 3 || curve ? { mat: 'block', hex: tan } : { type: 'open', mat: 'stucco', hex: pale, bay: 4.6, rows: 1, win: { w: 3.2, h: 3.4, sill: 0.4, in: 0.35, cols: 2, rows: [0.75], frame: dark, tint: 0x76848b } })
      if (e.l < 1.3) { k.zone(e, y0, e.y1, { mat: 'stucco', hex: pale }); return }
      strips(e, curve ? 5 : 7.5, (p, i) => {
        const slit = !curve && (i + q) % 3 === 1, box = !slit && (i + q) % 3 === 2 && p.l > 3.4, hex = slit ? cream : pale
        for (let j = 0; j < n; j++) {
          const y = y0 + j * h
          if (slit) k.zone(p, y, y + h, { type: 'open', mat: 'stucco', hex, bay: 1.9, rows: 1, margin: 0.4, skip: (a) => (a + j) % 3 === 2, win: { w: 0.7, h: 1.8, sill: 0.8, in: 0.2, cols: 1, frame: dark, tint: 0x56636b } })
          else k.zone(p, y, y + h, { type: 'open', mat: 'stucco', hex, count: Math.max(1, Math.round(p.l / 2.4)), rows: 1, win: { w: j % 2 ? 2 : 1.6, h: 1.6, sill: 0.85, in: 0.25, cols: 2, frame: dark, tint: 0x65747c } })
          if (box && j % 2 === 0 && j < n - 1) { const w = Math.min(p.l * 0.55, 3); k.on(p, p.l / 2, y + h * 0.42, 0.45, w, h * 0.62, 0.9, rust); k.hole(p, p.l / 2 - w / 2 + 0.2, p.l / 2 + w / 2 - 0.2, y + h * 0.74, y + h * 1.1, 0.02, { in: 0.01, cols: 2, frame: dark, tint: 0x65747c }) }
        }
      })
    })
  }
}

// Vero, across the street: white balcony fronts stacked on grey walls, with a rust strip between groups.
const veroId = 1123501778
function vero(k, rows) {
  const grey = 0x6f7274, white = 0xeeece7, rust = 0xc4694a
  for (const row of rows[veroId]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xefede7, parapet: { h: 0.7, w: 0.3, out: 0.05, hex: grey } })
    for (const e of k.edges.slice(from)) {
      const y0 = e.y0 + 4.6 * M, n = Math.max(1, Math.round((e.y1 - y0) / (3.4 * M))), h = (e.y1 - y0) / n
      k.zone(e, e.y0, y0, { type: 'open', mat: 'panel', hex: 0x57595b, bay: 4.4, rows: 1, win: { w: 3.4, h: 3.4, sill: 0.3, in: 0.5, cols: 2, rows: [0.75], frame: 0x2f3133, tint: 0x76848b } })
      strips(e, 4.4, (p, i) => {
        if (i % 4 === 3) { k.zone(p, y0, e.y1, { type: 'open', mat: 'panel', hex: rust, count: 1, rows: n, win: { w: 1.5, h: 1.8, sill: 0.8, in: 0.2, cols: 2, frame: 0x2f3133 } }); return }
        for (let j = 0; j < n; j++) {
          const y = y0 + j * h
          k.zone(p, y, y + h, { type: 'open', mat: 'panel', hex: i % 4 === 1 ? grey : white, count: 1, rows: 1, margin: 0.1, win: { w: (p.l - 0.6) / M, h: h / M - 0.5, sill: 0.1, in: 0.8, cols: 3, frame: 0x2f3133, tint: 0x5d676d, reveal: 0xa9a7a2 } })
          if (i % 4 !== 1) k.on(p, p.l / 2, y + 0.36, 0.4, p.l - 0.25, 0.66, 0.8, white)
        }
      })
    }
  }
}
export const buildings = [
  { ids: [district], name: 'The District on Apache', match: 'approximate', refs: [], build: onApache },
  { ids: [tower777], name: '777 Tower at Novus', match: 'approximate', refs: [], build: novusOffice },
  { ids: [piedmont], name: 'The Piedmont', match: 'approximate', refs: [], build: piedmontFlats },
  { ids: [veroId], name: 'Vero', match: 'approximate', refs: [], build: vero },
]
