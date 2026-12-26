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

const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
const block = (k, id, rings, main, o = {}) => { const from = k.edges.length; k.tower([id, rings, 5], () => [{ type: 'none' }], { main, tiers: [], ...o }); return k.edges.slice(from) }
const rail = (k, e, y, w = 0.04, hex = 0x4a4744) => { k.on(e, e.l / 2, y + 0.7, w, e.l, 0.06, 0.08, hex); for (let u = 0.15; u < e.l; u += 0.26) k.on(e, u, y + 0.36, w, 0.04, 0.66, 0.04, hex, 'frl') }

// Mira on Rural Road: two storeys of grey and tan town houses under a long deck, then five storeys of
// orange stucco and stacked tan balconies round open courts (courts from the aerial of June 2025).
const mira = 1363020677
function miraFlats(k, rows) {
  const tan = 0xc9ae8b, orange = 0xc4744a, white = 0xe9e4da, dark = 0x4b4744, deck = 0x9a8f80
  for (const [, rings] of rows[mira]) {
    const top = 15.1, low = block(k, mira, rings, 0.13 + 6.6 * M, { roof: 0xb9ad9b, parapet: { h: 0.35, w: 0.6, out: 0.5, hex: tan } })
    for (const e of low) {
      const mid = (e.y0 + e.y1) / 2
      strips(e, 4.2, (p, i) => {
        const hex = i % 3 === 0 ? orange : i % 3 === 1 ? 0xb9babb : white
        for (const [y, h] of [[e.y0, mid - e.y0], [mid, e.y1 - mid]]) k.zone(p, y, y + h, { type: 'open', mat: 'stucco', hex, count: 2, rows: 1, margin: 0.5, win: [{ w: 1.7, h: 2.2, sill: 0.3, in: 0.6, cols: 2, frame: dark, tint: 0x74838a, reveal: 0xcfc6b6 }] })
        k.on(p, 0.1, mid, 0.35, 0.5, e.y1 - e.y0, 0.7, tan, 'frl'); k.on(p, p.l / 2, mid, 0.3, p.l - 1.6, 0.14, 0.6, 0xa8a294)
      })
      rail(k, e, e.y1 + 0.2, 0.2)
    }
    const from = 0.13 + 6.6 * M, up = [[1267.5, 774.7], [1349.6, 774.9], [1349.4, 818], [1267.8, 817.2], [1267.8, 803.2], [1281.5, 803.2], [1281.5, 792], [1267.5, 792]]
    const high = block(k, mira, [up, box(1295, 792, 1307, 803.2), box(1319, 792, 1331, 803.2)], top, { base: from, roof: 0xeeece6, parapet: { h: 0.5, w: 0.7, out: 0.55, hex: dark } }), n = 5
    high.forEach((e, q) => strips(e, 4.6, (p, i, c) => {
      const h = (e.y1 - e.y0) / n, kind = c < 2 ? 0 : (i + q) % 3
      for (let j = 0; j < n; j++) {
        const y = e.y0 + j * h
        if (kind === 1) {
          k.zone(p, y, y + h, { type: 'open', mat: 'stucco', hex: 0xa8653f, count: 1, rows: 1, margin: 0.2, win: { w: (p.l - 0.7) / M, h: h / M - 0.5, sill: 0.1, in: 0.9, cols: 3, frame: dark, tint: 0x5d676d, reveal: 0x9b7a5f } })
          k.on(p, p.l / 2, y + 0.4, 0.55, p.l - 0.1, 0.72, 1.1, tan)
        } else k.zone(p, y, y + h, { type: 'open', mat: 'stucco', hex: kind ? white : orange, count: p.l > 3.4 ? 2 : 1, rows: 1, win: { w: 1.7, h: 1.7, sill: 0.8, in: 0.25, cols: 2, frame: dark, tint: 0x5f6d75 } })
      }
      if (kind === 2) for (const u of [0.15, p.l - 0.15]) k.on(p, u, (e.y0 + e.y1) / 2 + 0.3, 0.3, 0.35, e.y1 - e.y0 + 0.6, 0.6, white, 'frlt')
    }))
  }
}

// Nine20 on Terrace Road: white stucco bays in thick red frames, others with red panels under a tan cornice,
// all over tall shopfronts between stone piers.
const nine20 = 12350621
function nine20Flats(k, rows) {
  const white = 0xeeebe3, tan = 0xc9b797, red = 0xa63a3c, stone = 0xcdbfa8, dark = 0x45423f
  const win = { w: 1.9, h: 1.5, sill: 0.9, in: 0.2, cols: 2, frame: dark, tint: 0x6c7b83 }
  for (const row of rows[nine20]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 13.84, tiers: [], roof: 0xeeece6, parapet: { h: 0.4, w: 0.3, out: 0.05, hex: tan } })
    let bay = 0
    for (const e of k.edges.slice(from)) {
      const y0 = e.y0 + 5 * M, n = 4, h = (e.y1 - y0) / n
      if (e.l < 3) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: tan }); continue }
      k.zone(e, e.y0, y0, { type: 'open', mat: 'block', hex: stone, bay: 6, rows: 1, margin: 0.4, win: { w: 4.6, h: 4, sill: 0.3, in: 0.5, cols: 3, rows: [0.7], frame: dark, tint: 0x76848b } })
      const kind = bay++ % 4, framed = kind === 1 || kind === 2, count = Math.max(1, Math.round(e.l / 2.9))
      k.zone(e, y0, e.y1, { type: 'open', mat: 'stucco', hex: kind === 3 ? tan : white, count, rows: n, margin: 0.8, win })
      if (framed && e.l > 6) {
        for (const u of [0.25, e.l - 0.25]) k.on(e, u, (y0 + e.y1) / 2 + 0.2, 0.3, 0.55, e.y1 - y0 + 0.5, 0.6, red, 'frlt')
        for (const y of [y0 + 0.05, e.y1 + 0.2]) k.on(e, e.l / 2, y, 0.3, e.l, 0.6, 0.6, red)
      } else if (kind === 0) {
        const m = k.bays(e, { count, margin: 0.8 })
        for (let i = 0; i < count; i += 2) for (let j = 1; j < n; j++) k.face(e, m.m + (i + 0.5) * m.b - 0.62, m.m + (i + 0.5) * m.b + 0.62, y0 + j * h - 0.5, y0 + j * h + 0.5, 'panel', red, 0.03)
        k.on(e, e.l / 2, e.y1 + 0.25, 0.45, e.l + 0.6, 0.5, 1.1, tan)
      }
    }
  }
}

// Canvas: pale brick with blue panels between the windows and a grey striped corner on top of a tall glass base
// with a rust soffit. Courts and pool deck from the aerial of June 2025; the survey is older than the building.
const canvas = 812688384
function canvasFlats(k, rows) {
  const pale = 0xe3ded3, blue = 0x4e6fae, greys = [0x8d9196, 0xb4b7b9, 0x757a80, 0xa2a6a9], dark = 0x3b3f44, rust = 0xb5653c
  const courts = [[[1513, 1138], [1521, 1137], [1524, 1146], [1518, 1152], [1511, 1150]], [[1491, 1172.5], [1505, 1163], [1508, 1166.5], [1496, 1176.5]], [[1433, 1217], [1442, 1207.5], [1445, 1210.5], [1436.5, 1219]]]
  for (const [, rings] of rows[canvas]) {
    const all = block(k, canvas, [rings[0], ...courts], 16.48, { roof: 0xefede8, parapet: { h: 0.6, w: 0.3, out: 0.05, hex: pale } })
    all.forEach((e, q) => {
      const y0 = e.y0 + 7 * M, n = 5, h = (e.y1 - y0) / n
      k.zone(e, e.y0, y0, { type: 'open', mat: 'panel', hex: 0xaeaaa2, bay: 7, rows: 1, margin: 0.3, win: { w: 6, h: 6.3, sill: 0.2, in: 0.7, cols: 5, rows: [0.52, 0.6], frame: dark, tint: 0x6f7e86 } })
      k.on(e, e.l / 2, y0 + 0.02, 0.25, e.l, 0.16, 0.5, rust)
      strips(e, 7.6, (p, i, c) => {
        const corner = i === c - 1 && e.l > 14
        for (let j = 0; j < n; j++) {
          const y = y0 + j * h
          if (corner) {
            for (let t = 0; t < 4; t++) k.face(p, 0, p.l * 0.5, y + (t * h) / 4, y + ((t + 1) * h) / 4, 'panel', greys[(t + j * 3 + q) % 4])
            k.hole(p, p.l * 0.2, p.l * 0.33, y + h * 0.25, y + h * 0.85, 0.02, { in: 0.03, cols: 1, frame: dark, tint: 0x6c7b83 })
            k.zone({ ...p, a: [p.a[0] + p.t[0] * p.l * 0.5, p.a[1] + p.t[1] * p.l * 0.5], l: p.l * 0.5 }, y, y + h, { type: 'curtain', col: 1.5, rows: 1, frame: dark, tint: 0x6d8794, spandrel: { h: 0.5, hex: 0x8d9196 } })
            k.on(p, p.l * 0.75, y + h * 0.96, 0.3, p.l * 0.5, 0.08, 0.6, dark)
          } else {
            k.zone(p, y, y + h, { type: 'open', mat: 'panel', hex: pale, count: 2, rows: 1, win: { w: 2.1, h: 1.8, sill: 0.7, in: 0.22, cols: 2, frame: dark, tint: 0x6c7b83 } })
            const m = k.bays(p, { count: 2 })
            if (j) k.face(p, m.m + 1.5 * m.b - 0.66, m.m + 1.5 * m.b + 0.66, y - h * 0.18, y + 0.42, 'panel', blue, 0.02)
          }
        }
      })
    })
  }
}

// Residence Inn: an eleven-storey tan tower at 5th Street with paired blue windows, a balcony bay on each front and
// curved balconies under a dark roof at the corner. The garage behind it carries two white shade roofs (aerial 2025).
const residence = 544817171
function residenceInn(k) {
  const tan = 0xcfa583, light = 0xd9b896, stone = 0xb79c7c, dark = 0x46403c
  const garage = block(k, residence, [[[581.05, 708.97], [620.4, 708.8], [620.4, 740.6], [606.93, 740.68], [606.98, 760.27], [585.53, 760.33], [585.39, 716.43], [581.05, 716.44]]], 9.2, { roof: 0xb9ae9c, parapet: { h: 0.9, w: 0.3, hex: light } })
  for (const e of garage) k.zone(e, e.y0, e.y1, { type: 'open', mat: 'stucco', hex: light, bay: 6, storey: 3.3, margin: 0.4, win: { w: 4.8, h: 1.4, sill: 1.2, in: 0.9, cols: 1, frame: dark, tint: 0x2c2a28, reveal: 0xa98f74 } })
  for (const [x0, z0, x1, z1] of [[593, 722.3, 601, 751.5], [605.3, 722.3, 612.3, 740]]) {
    k.box((x0 + x1) / 2, 11, (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, 0xf3f2ee)
    for (let z = z0 + 1; z < z1; z += 5.4) k.post((x0 + x1) / 2, z, 9.2, 11, 0.12, 0xd9d7d1, 8)
  }
  const tower = block(k, residence, [box(620.4, 708.8, 639.4, 740.6)], 23.2, { roof: 0xd9cdb9, parapet: { h: 0.8, w: 0.35, out: 0.1, hex: light } })
  for (const e of tower) {
    const y0 = e.y0 + 6.6 * M, n = 9, h = (e.y1 - y0) / n, side = faces(e)
    k.zone(e, e.y0, y0, { type: 'open', mat: 'block', hex: stone, bay: 5, rows: 1, win: { w: 3.8, h: 5, sill: 0.3, in: 0.4, cols: 3, rows: [0.62], frame: dark, tint: 0x6f7c84 } })
    strips(e, 4.4, (p, i, c) => {
      const open = i % 3 === 1 && c > 2
      for (let j = 0; j < n; j++) {
        const y = y0 + j * h
        k.zone(p, y, y + h, open ? { type: 'open', mat: 'stucco', hex: stone, count: 1, rows: 1, margin: 0.2, win: { w: (p.l - 0.9) / M, h: h / M - 0.5, sill: 0.1, in: 1.1, cols: 3, frame: dark, tint: 0x5f6d75, reveal: 0xa98f74 } } : { type: 'open', mat: 'stucco', hex: i % 2 ? light : tan, count: 2, rows: 1, win: { w: 1.6, h: 1.6, sill: 0.9, in: 0.2, cols: 2, frame: 0x5a6f8a, tint: 0x5b86bd } })
        if (open) rail(k, p, y + 0.08, 0.05, dark)
      }
    })
    if (side === 'N' || side === 'E') k.on(e, e.l / 2, y0, 0.15, e.l, 0.3, 0.3, light)
  }
  const up = block(k, residence, [box(620.6, 716.5, 639.2, 740.4)], 25.5, { base: 23.2, roof: 0xe9e3d6, parapet: { h: 0.6, w: 0.35, out: 0.1, hex: light } })
  for (const e of up) k.zone(e, e.y0, e.y1, { type: 'open', mat: 'stucco', hex: tan, bay: 3.2, rows: 1, win: { w: 1.6, h: 1.6, sill: 0.9, in: 0.2, cols: 2, frame: 0x5a6f8a, tint: 0x5b86bd } })
  // Curved balconies on the east front beside the corner, with the dark roof above.
  for (const y of [15.8, 17.9, 20, 22.1]) { k.lathe(639.4, 714.6, [[0, y - 0.12], [1.7, y - 0.12], [1.7, y + 0.1], [1.7, y + 0.62], [1.6, y + 0.62], [1.6, y + 0.1], [0, y + 0.1]], [0xb89a7c, light, 0x6a5c50, dark, dark, 0xb8a78f], 20) }
  k.lathe(639.2, 714.6, [[2.2, 24], [2.2, 24.2], [0, 25.2]], [dark, 0x4c4744], 20)
}
// Moxy on Rural Road: three plain blue-grey storeys in an L round a pool, with its low lobby to the north.
const moxy = 591451171, lobby = 591451172
function moxyHotel(k, rows) {
  const grey = 0x8b9aa5, dark = 0x3f464c, white = 0xe8e8e4
  for (const [id, ring] of [[moxy, rows[moxy][0][1]], [lobby, rows[lobby][0][1]]]) {
    const low = id === lobby, all = block(k, id, ring, low ? 5.2 : 8.58, { roof: 0xe9e2d3, parapet: { h: 0.5, w: 0.3, out: 0.05, hex: low ? white : 0x7c8b96 } })
    for (const e of all) {
      if (low) k.zone(e, e.y0, e.y1, { type: 'open', mat: 'stucco', hex: 0x77868f, bay: 5, rows: 1, win: { w: 4, h: 2.6, sill: 0.3, in: 0.4, cols: 3, frame: dark, tint: 0x6f7c84 } })
      else k.zone(e, e.y0, e.y1, { type: 'open', mat: 'stucco', hex: grey, bay: 3.8, rows: 3, win: { w: 1.9, h: 1.6, sill: 0.9, in: 0.2, cols: 2, frame: dark, tint: 0x5f6d75 } })
    }
  }
  const g = 1.98, ring = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = 1 - 0.28 * Math.max(0, Math.cos(a - 0.2)); return [1277.6 + 2.9 * r * Math.cos(a), 1530.4 + 5.6 * Math.sin(a)] })
  for (let i = 0; i < 24; i++) { const [a, b] = [ring[i], ring[(i + 1) % 24]], c = [1277.2, g + 0.05, 1530.4]; k.quad('paint', c, [b[0], g + 0.05, b[1]], [a[0], g + 0.05, a[1]], c, 0x3fc0bd); k.box((a[0] + b[0]) / 2, g + 0.03, (a[1] + b[1]) / 2, 0.5, 0.12, 0.5, 0xdcd6ca) }
}
export const buildings = [
  { ids: [moxy, lobby], name: 'Moxy', match: 'approximate', refs: [], build: moxyHotel },
  { ids: [mira], name: 'Mira', match: 'approximate', refs: [], build: miraFlats },
  { ids: [nine20], name: 'Nine20', match: 'approximate', refs: [], build: nine20Flats },
  { ids: [canvas], name: 'Canvas', match: 'approximate', refs: [], build: canvasFlats },
  { ids: [residence], name: 'Residence Inn', match: 'approximate', refs: [], build: residenceInn },
  { ids: [district], name: 'The District on Apache', match: 'approximate', refs: [], build: onApache },
  { ids: [tower777], name: '777 Tower at Novus', match: 'approximate', refs: [], build: novusOffice },
  { ids: [piedmont], name: 'The Piedmont', match: 'approximate', refs: [], build: piedmontFlats },
  { ids: [veroId], name: 'Vero', match: 'approximate', refs: [], build: vero },
]
