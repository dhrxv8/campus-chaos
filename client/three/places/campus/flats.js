// Private flats and offices around campus, drawn from street photos on the surveyed outlines and heights.
import { M, faces } from './kit.js'
import { hip } from './mill.js'
import { massing } from '../../../geo/massing.js'
import { geo } from '../../../geo/tempe.js'
import { elevation } from '../../../geo/navigation.js'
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
    { roof: 0xf0efea, tiers: [], parapet: { h: 1, w: 0.4, out: 0.15, hex: white } })
    // The laser returns show open aisles between the plant screens, not one solid rooftop block.
    for (const [a, b, c, d, h] of [
      [1206, 860.6, 1208, 872.5, 33.12], [1208, 860.5, 1217.45, 867.9, 32.14], [1218, 858.8, 1224, 860.3, 32.86],
      [1220.1, 860.3, 1224, 865, 32.28], [1216.1, 865, 1226, 869.7, 31.27], [1227.6, 858.6, 1228.6, 865.2, 32.79]
    ]) k.box((a + c) / 2, (28.55 + h) * M / 2, (b + d) / 2, c - a, (h - 28.55) * M, d - b, 0xb9bcbd)
    const entry = k.side(tower777, 0)
    k.entrance(entry, entry.a[0] - 1210.31, { name: '777 TOWER', wide: 6.6, high: 2.73, frame: 0x354355, canopy: 0x414550, sign: { w: 3.72, h: 0.38, lift: 0.16 } })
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
// Marina Heights by the lake: blue glass raised on columns over a brown soffit, with short white fins
// scattered storey by storey and one deep slot round the body. Two garages in pale panels with dark slits.
const marina = [548483471, 548483472, 548483473, 439081930, 548483474], decks = [1077132273, 16863646], pavilions = [1019787161, 1019787162]
const speck = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v) }
function marinaHeights(k, rows) {
  const white = 0xf1f3f3, frame = 0x5f7f9c, wood = 0x8d6a4b, steel = 0xb4b8ba, glass = { type: 'curtain', col: 1.5, frame, tint: 0x5f9fdc, mw: 0.05 }
  for (const id of marina) for (const row of rows[id]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xeef0f0, parapet: { h: 0.6, w: 0.35, out: 0.03, hex: 0xaebccb } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.y1 - e.y0 < 3) { k.zone(e, e.y0, e.y1, { mat: 'ribbed', hex: 0xb7bfc6 }); return }
      const foot = e.level ? 0 : 5.6 * M, y0 = e.y0 + foot, n = Math.max(1, Math.round((e.y1 - y0) / (4.3 * M))), h = (e.y1 - y0) / n, slot = n > 6 ? 4 : -1
      if (foot) k.zone(e, e.y0, y0, { type: 'arcade', mat: 'paint', hex: wood, in: 2.8, lintel: 0.35, soffit: wood, col: { every: 8.5, w: 0.95, hex: steel }, back: { col: 2.2, lines: [0.7], frame: 0x3b4248, tint: 0x5a6872 } })
      for (let j = 0; j < n; j++) {
        const y = y0 + j * h
        if (j === slot) { k.zone(e, y, y + h * 0.5, { type: 'arcade', mat: 'paint', hex: 0xb99f84, in: 1.6, lintel: 0.12, soffit: wood, col: { every: 200, w: 0.08, hex: frame }, back: { col: 3, frame: 0x3b4248, tint: 0x4d5d69 } }); k.zone(e, y + h * 0.5, y + h, { ...glass, rows: 1 }); continue }
        k.zone(e, y, y + h, { ...glass, rows: 1 })
        const c = Math.max(1, Math.round(e.l / (1.5 * M))), b = e.l / c
        if (e.l > 4) for (let i = 0; i < c; i++) if (speck(i, j, q) < 0.34) k.on(e, (i + 0.5) * b, y + h / 2, 0.05, 0.3, h * 0.94, 0.09, white, 'frl')
      }
    })
  }
  for (const id of decks) for (const row of rows[id]) {
    const from = k.edges.length
    k.tower(row, () => [{ h: 2.6, mat: 'panel', hex: 0x8f9294 }, { mat: 'panel', hex: 0xd2d5d6 }], { tiers: [], roof: 0xc9c5ba, parapet: { h: 0.7, w: 0.25, out: 0.02, hex: 0xd2d5d6 } })
    k.edges.slice(from).forEach((e, q) => {
      const y0 = e.y0 + 2.6 * M, n = Math.max(1, Math.round((e.y1 - y0) / 1.9)), h = (e.y1 - y0) / n, c = Math.floor(e.l / 1.1)
      for (let j = 0; j < n; j++) for (let i = 0; i < c; i++) if (speck(i, j, q + 9) < 0.36) k.on(e, (i + 0.5) * (e.l / c), y0 + (j + 0.5) * h, 0.02, 0.34, h * 0.72, 0.03, 0x596066, 'frltu')
    })
  }
  for (const id of pavilions) for (const row of rows[id]) k.tower(row, () => [{ type: 'curtain', col: 1.8, lines: [0.65], frame: 0x4a5258, tint: 0x7f98a8 }, { h: 0.8, mat: 'panel', hex: white }], { roof: 0xf2f2ef, parapet: { h: 0.3, w: 0.4, out: 0.5, hex: white } })
}
// Canopy hotel on University Drive: white upright piers that shift from floor to floor between wide and
// narrow windows, over a dark glass base with a flat canopy and one tan stone block.
const cut = (e, a, b) => ({ ...e, a: [e.a[0] + e.t[0] * a, e.a[1] + e.t[1] * a], l: b - a })
const canopyId = 1319179367
function canopyHotel(k, rows) {
  const white = 0xf0efeb, grey = 0xb9bcbc, dark = 0x3b4046, blue = 0x5b8fbd
  for (const row of rows[canopyId]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xe9e6de, parapet: { h: 0.6, w: 0.3, out: 0.04, hex: white } })
    for (const e of k.edges.slice(from)) {
      if (e.level || e.y1 - e.y0 < 3) { k.zone(e, e.y0, e.y1, { mat: 'panel', hex: grey }); continue }
      const y0 = e.y0 + 6.2 * M, n = Math.round((e.y1 - y0) / (3.15 * M)), h = (e.y1 - y0) / n, c = Math.max(1, Math.round(e.l / 3.4)), b = e.l / c
      k.zone(e, e.y0, y0, e.l > 9 ? { type: 'arcade', mat: 'panel', hex: white, in: 1.6, lintel: 0.7, soffit: 0x77706a, col: { every: 9, w: 0.6, hex: 0x55585a }, back: { col: 2.2, lines: [0.6], frame: dark, tint: 0x55636c } } : { type: 'curtain', col: 2, lines: [0.6], frame: dark, tint: 0x55636c })
      for (let j = 0; j < n; j++) {
        const y = y0 + j * h, s = j % 2 ? 0.1 : -0.1
        k.face(e, 0, e.l, y, y + 0.36, 'panel', grey); k.zone(e, y + 0.36, y + h, { type: 'curtain', col: 1.7, rows: 1, frame: dark, tint: blue })
        if (b > 2) for (let i = 0; i < c; i++) for (const [u, w] of [[0.16, 0.62], [0.66, 0.5]]) { const at = Math.min(e.l - w / 2, Math.max(w / 2, (i + u) * b + s)); k.on(e, at, y + h / 2, 0.1, w, h, 0.22, i * 7 % 5 ? white : 0xe3e4e2, 'frl') }
      }
      if (faces(e) === 'S' && e.l > 20) { k.box(e.a[0] + e.l * 0.72, (e.y0 + y0) / 2 + 0.5, e.a[1] + 0.5, 6.4, y0 - e.y0 + 1.4, 1.4, 0xd8bf94); k.on(e, e.l * 0.38, e.y0 + 5.2 * M, 1, e.l * 0.58, 0.22, 2, 0x7d8182, 'frltub') }
    }
  }
}
// Hayden Ferry by the lake: the AC hotel, the tower with two glass bays, and the white four-storey flats.
const acHotel = 628936852, bays = 712504675, terrace = 712504678, ferry = [504282772, 1110280362]
function haydenFerry(k, rows) {
  const white = 0xf3f2ee, grey = 0xd9d8d4, dark = 0x3a4046, blue = 0x4f86bb, trim = 0xc3c6c6
  const start = (id, o) => { const from = k.edges.length; for (const row of rows[id]) k.tower(row, () => [{ type: 'none' }], { roof: 0xefede7, parapet: { h: 0.6, w: 0.3, out: 0.04, hex: white }, plant: { mat: 'panel', hex: 0xd5d6d4 }, ...o }); return k.edges.slice(from) }
  const punched = (e, y0, y1, hex = white) => k.zone(e, y0, y1, { type: 'open', mat: 'panel', hex, bay: 2.6, storey: 3.2, margin: 0.3, win: { w: 1.5, h: 2.1, sill: 0.6, in: 0.25, cols: 1, frame: dark, tint: blue } })
  // Stacked balconies: dark recess, white slab and a glass rail on every floor.
  const balcony = (e, y0, y1) => { const n = Math.max(1, Math.round((y1 - y0) / (3.2 * M))), h = (y1 - y0) / n; for (let j = 0; j < n; j++) { const y = y0 + j * h; k.zone(e, y, y + h, { type: 'open', mat: 'panel', hex: white, rows: 1, count: 1, margin: 0, win: { w: (e.l - 0.3) / M, h: h / M - 0.4, sill: 0.1, in: 1.4, cols: 2, frame: dark, tint: 0x56666f, reveal: 0xc9c8c3 } }); k.on(e, e.l / 2, y + 0.1, 0.25, e.l, 0.16, 0.5, white, 'frltub'); k.on(e, e.l / 2, y + 0.48, 0.46, e.l - 0.1, 0.56, 0.04, 0xa9c0c8, 'frltub') } }
  for (const e of start(acHotel)) {
    if (e.level || e.l < 3) { k.zone(e, e.y0, e.y1, { mat: 'panel', hex: e.level ? 0xd5d6d4 : white }); continue }
    const west = e.n[0] < -0.8, y = e.y0 + (west ? 7 : 3.8) * M
    if (west) { k.zone(e, e.y0, y, { type: 'curtain', col: 1.8, rows: 2, frame: 0x44586c, tint: 0x4a78a8 }); balcony(cut(e, e.l - 3.4, e.l), y, e.y1); k.zone(cut(e, 0, e.l - 3.4), y, e.y1, { type: 'open', mat: 'panel', hex: 0xc9c9c5, bay: 5, rows: 3, win: { w: 3, h: 2, sill: 0.8, in: 0.2, cols: 2, frame: dark, tint: blue } }) }
    else { k.zone(e, e.y0, y, { type: 'open', mat: 'panel', hex: 0xe6e1d6, bay: 6, rows: 1, win: { w: 4, h: 2.6, sill: 0.2, in: 0.4, cols: 3, frame: dark } }); k.zone(e, y, e.y1, { type: 'open', mat: 'panel', hex: white, bay: 5.4, rows: 4, win: [{ w: 1.9, h: 2.1, sill: 0.6, at: -0.21, in: 0.3, cols: 1, frame: dark, tint: blue }, { w: 1.9, h: 2.1, sill: 0.6, at: 0.21, in: 0.3, cols: 1, frame: dark, tint: blue }] }) }
  }
  for (const e of start(bays)) {
    const h = e.y1 - e.y0
    if (h < 2) { k.zone(e, e.y0, e.y1, { mat: 'panel', hex: white }); continue }
    const y0 = e.level ? e.y0 : e.y0 + 3.6 * M, glass = (q, out = 0) => k.zone(q, y0, e.y1, { type: 'curtain', col: 1.6, storey: 3.2, frame: 0xbfd0da, tint: 0x5a9ad6, spandrel: { h: 0.7, hex: 0x86a9c4 } }, out)
    if (!e.level) k.zone(e, e.y0, y0, e.l > 3 ? { type: 'open', mat: 'panel', hex: 0xe3ddd0, bay: 3.4, rows: 1, win: { w: 2.2, h: 2.4, sill: 0.5, in: 0.35, cols: 2, frame: dark } } : { mat: 'panel', hex: 0xe3ddd0 })
    const f = faces(e)
    if (f === 'S' && e.l > 6) { const west = e.mid[0] < 648, a = west ? 3.1 : 0, b = west ? e.l : 3.7; punched(west ? cut(e, 0, a) : cut(e, b, e.l), y0, e.y1); glass(cut(e, a, b), 0.45); for (const u of [a, b]) k.on(e, u, (y0 + e.y1) / 2, 0.24, 0.16, e.y1 - y0, 0.5, white, 'frl') }
    else if (f === 'S' && e.l > 3 && e.l < 3.6 && e.mid[0] < 652) balcony(e, y0, e.y1)
    else if (e.mid[1] < 304.5 && !e.level) glass(e)
    else if (e.l > 9 && 'EW'.includes(f)) { const n = Math.round(e.l / 4); strips(e, e.l / n, (p, i) => (i % 2 ? balcony(p, y0, e.y1) : punched(p, y0, e.y1))) }
    else if (e.l > 3.8) balcony(e, y0, e.y1)
    else if (e.l > 1.5) punched(e, y0, e.y1)
    else k.zone(e, y0, e.y1, { mat: 'panel', hex: white })
  }
  for (const id of ferry) for (const e of start(id)) {
    if (e.y1 - e.y0 < 2 || e.l < 2.5) { k.zone(e, e.y0, e.y1, { mat: 'panel', hex: white }); continue }
    if (e.l < 6) { punched(e, e.y0, e.y1); continue }
    strips(e, 4, (p, i) => (i % 2 ? balcony(p, e.y0, e.y1) : punched(p, e.y0, e.y1)))
  }
  // Flats: white picture frames round pale blue-green panels, deep balconies between, on a recessed grey base.
  start(terrace, { parapet: { h: 0.35, w: 0.3, out: 0.45, hex: white } }).forEach((e, q) => {
    if (e.level || e.l < 1) { k.zone(e, e.y0, e.y1, { mat: 'panel', hex: white }); return }
    const y0 = e.y0 + 3.2 * M, hex = [0xd3e2e1, white, 0xe4e6e3][q % 3]
    k.zone(e, e.y0, y0, e.l > 4 ? { type: 'open', mat: 'panel', hex: 0xb9b7b1, bay: 5, rows: 1, win: { w: 3, h: 2.2, sill: 0.4, in: 0.8, cols: 2, frame: dark } } : { mat: 'panel', hex: 0xb9b7b1 })
    if (e.l < 3) { k.zone(e, y0, e.y1, { mat: 'panel', hex }); return }
    const n = Math.max(1, Math.round(e.l / 3.6))
    strips(e, e.l / n, (p, i) => (n > 1 && (i + q) % 3 === 0 ? balcony(p, y0, e.y1) : k.zone(p, y0, e.y1, { type: 'open', mat: 'panel', hex, count: 1, storey: 3.2, margin: 0.2, win: { w: 2.9, h: 2.1, sill: 0.55, in: 0.2, cols: 2, frame: 0x7d8688, tint: 0x8fb3c0 } })))
    for (const u of [0.1, e.l - 0.1]) k.on(e, u, (y0 + e.y1) / 2, 0.22, 0.2, e.y1 - y0, 0.44, white, 'frl')
    k.on(e, e.l / 2, y0 + 0.05, 0.22, e.l, 0.18, 0.44, white, 'frltub')
  })
}
// Recessed balconies stacked up a strip: dark opening, slab edge and a rail on every floor.
const porch = (k, e, y0, y1, hex, rail, solidRail = false) => {
  const n = Math.max(1, Math.round((y1 - y0) / (3.2 * M))), h = (y1 - y0) / n
  for (let j = 0; j < n; j++) {
    const y = y0 + j * h
    k.zone(e, y, y + h, { type: 'open', mat: 'stucco', hex, rows: 1, count: 1, margin: 0, win: { w: (e.l - 0.3) / M, h: h / M - 0.4, sill: 0.1, in: 1.3, cols: 2, frame: 0x3a4046, tint: 0x56666f, reveal: hex } })
    k.on(e, e.l / 2, y + 0.4, 0.12, e.l, 0.66, solidRail ? 0.16 : 0.05, rail, 'frltub')
  }
}
// The Watermark by the lake: a blue glass office tower on a pale ribbed parking base. Norte across the
// road: white stucco with small paired windows, grey-green uprights at the top and thin flat roofs.
const watermark = 975882809, norte = 697503440
function watermarkTower(k, rows) {
  const pale = 0xc9c8c2, line = 0x9fa09c
  for (const row of rows[watermark]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 17.66, tiers: tiersOf(row, 18), roof: 0xe6e2da, parapet: { h: 0.5, w: 0.3, out: 0.03, hex: 0xb9c6cc }, plant: { mat: 'panel', hex: 0xc3c4c0 } })
    for (const e of k.edges.slice(from)) {
      if (e.level) {
        const deep = 'EN'.includes(faces(e)), foot = e.y0 < 18 ? 1.4 : 0
        if (foot) k.zone(e, e.y0, e.y0 + foot, { type: 'curtain', col: 3, frame: 0x2c3136, tint: 0x30383d })
        k.zone(e, e.y0 + foot, e.y1, { type: 'curtain', col: 1.6, storey: 4, frame: deep ? 0x3a6397 : 0x9db4c2, tint: deep ? 0x2f62ad : 0x86a9bf })
        if (faces(e) === 'S' && e.l > 8) k.on(e, e.l / 2, (e.y0 + foot + e.y1) / 2, 0.06, 0.2, e.y1 - e.y0 - foot, 0.3, 0x55626a, 'frl')
        continue
      }
      const y = e.y0 + 3.4 * M, wide = e.l > 5
      k.zone(e, e.y0, y, wide ? { type: 'curtain', col: 1.8, frame: 0x34393d, tint: 0x4a565c } : { mat: 'panel', hex: pale })
      k.zone(e, y, e.y1, { mat: 'panel', hex: pale })
      for (let v = y + 1; v < e.y1 - 0.5; v += 1.15) k.on(e, e.l / 2, v, 0.04, e.l, 0.1, 0.1, line, 'frtb')
      if (faces(e) === 'S' && e.l > 8) k.on(e, e.l * 0.45, y + 0.1, 1, e.l * 0.5, 0.3, 2, 0x4b5054, 'frltub') // entrance canopy
    }
  }
}
function norteFlats(k, rows) {
  const white = 0xefeeea, sage = 0x8d9c9a, teal = 0x4f7f86, dark = 0x3a4046
  for (const row of rows[norte]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 13.66, tiers: tiersOf(row, 14), roof: 0xece8df, parapet: { h: 0.5, w: 0.3, out: 0.04, hex: white }, plant: { mat: 'stucco', hex: white } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.y1 - e.y0 < 2.4 || e.l < 2.2) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: white }); return }
      const cap = e.level ? 0 : 4 * M
      strips(e, 3.6, (p, i, n) => {
        const kind = (i + q) % 4, roof = n > 3 && kind < 2
        if (kind === 2 && n > 2) { porch(k, p, p.y0, p.y1, 0xb9c0be, 0x66777b); return }
        k.zone(p, p.y0, p.y1, { type: 'open', mat: 'stucco', hex: white, bay: 1.9 / M, storey: 3.2, margin: 0.2, win: { w: 1.3, h: 1.4, sill: 0.95, in: 0.2, cols: 2, frame: dark, tint: 0x6f8790 } })
        if (roof && cap) {
          for (const u of [0.16, p.l / 2, p.l - 0.16]) k.on(p, u, p.y1 - cap / 2, 0.1, 0.34, cap, 0.22, sage, 'frlb')
          k.on(p, p.l / 2, p.y1 + 0.42, 0.35, p.l + 0.3, 0.16, 1.5, teal, 'frltub')
        }
      })
    })
  }
  for (const [x0, z0, x1, z1] of [[1267, 115.6, 1278, 130], [1267, 172.6, 1282, 190.4]]) k.box((x0 + x1) / 2, 17.55, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0, teal) // blue-green flat roofs, seen in the June 2025 aerial
}
// Nexa on Apache Boulevard: slate blue, grey stone and white stucco in upright strips, deep balconies with
// solid white rails, and a stone and glass ground floor under a thin canopy.
const nexa = 9907934, vertex = 8354969
function nexaFlats(k, rows) {
  const slate = 0x55637a, stone = 0xa39d96, white = 0xe9e5dc, grey = 0xb3b1ac, dark = 0x3a3f45
  for (const row of rows[nexa]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xd6d8d5, parapet: { h: 0.9, w: 0.3, out: 0.12, hex: white }, plant: { mat: 'stucco', hex: white } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.y1 - e.y0 < 2.4 || e.l < 1.6) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: [slate, grey, white][q % 3] }); return }
      const foot = 3.9 * M, y = e.y0 + foot
      strips(e, 3.7, (p, i) => {
        const kind = (i + q) % 6, tall = p.l > 2.2
        k.zone(p, p.y0, y, tall ? { type: 'open', mat: kind === 0 ? 'stucco' : 'block', hex: kind === 0 ? slate : stone, rows: 1, count: 1, margin: 0.2, win: { w: (p.l - 0.8) / M, h: 2.5, sill: 0.6, in: 0.25, cols: 3, rows: [0.7], frame: dark, tint: 0x6d7f88 } } : { mat: 'block', hex: stone })
        if (tall && (kind === 2 || kind === 4)) { porch(k, p, y, p.y1, kind === 2 ? white : grey, white, true); return }
        const hex = [slate, stone, white, white, grey, grey][kind], glass = { w: Math.min(1.9, p.l / M - 0.6), h: 1.7, sill: 0.8, in: 0.2, cols: 2, frame: 0xd9dcdc, tint: 0x7f97a1 }
        k.zone(p, y, p.y1, { type: 'open', mat: kind === 1 ? 'block' : 'stucco', hex, count: 1, storey: 3.2, margin: 0.1, win: glass })
        if (kind === 1) { k.zone(p, p.y1 - 3.2 * M, p.y1, { type: 'open', mat: 'stucco', hex: slate, count: 1, rows: 1, margin: 0.1, win: glass }, 0.06); k.on(p, p.l / 2, p.y1 - 3.2 * M, 0.12, p.l, 0.24, 0.3, slate, 'frltb') }
      })
      if (e.l > 9) k.on(e, e.l / 2, y, 0.4, e.l, 0.14, 0.9, dark, 'frltub')
    })
  }
}
// Vertex: four storeys of pale stucco boxes, some framed forward around deep balconies.
function vertexFlats(k, rows) {
  const pale = 0xe3ded5, taupe = 0xb5a99c, dark = 0x3f4347
  for (const row of rows[vertex]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf0eee8, parapet: { h: 0.6, w: 0.3, out: 0.04, hex: pale }, plant: { mat: 'stucco', hex: pale } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.y1 - e.y0 < 2.4 || e.l < 2) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: q % 2 ? pale : taupe }); return }
      strips(e, 4, (p, i, n) => {
        const kind = (i + q) % 4
        if (n > 1 && (i + q) % 3 === 1) {
          porch(k, p, p.y0, p.y1, taupe, 0x5a5e60)
          for (const u of [0.12, p.l - 0.12]) k.on(p, u, (p.y0 + p.y1) / 2, 0.35, 0.24, p.y1 - p.y0, 0.7, pale, 'frl')
          for (const v of [p.y1 - 0.12, (p.y0 + p.y1) / 2]) k.on(p, p.l / 2, v, 0.35, p.l, 0.24, 0.7, pale, 'frtb')
        } else k.zone(p, p.y0, p.y1, { type: 'open', mat: 'stucco', hex: kind === 3 ? taupe : pale, count: p.l > 3 ? 2 : 1, storey: 3.2, margin: 0.3, win: { w: 1.1, h: 1.5, sill: 0.9, in: 0.2, cols: 1, frame: dark, tint: 0x71858d } })
      })
    })
  }
}
// Verve, topped out at 15 storeys after the laser survey, so its height is storeys times 3.2 m: glass street
// level, a grey ribbed lower part with stacked windows, white and blush panels above, and a tan top band.
const verve = 1427223465, aura = 975882810
function verveTower(k, rows) {
  const white = 0xf1efec, grey = 0x9a9fa3, blush = 0xe5c4bb, tan = 0xa98d6b, dark = 0x33393f
  for (const row of rows[verve]) {
    const from = k.edges.length, ground = Math.max(...row[1][0].map((q) => elevation(...q)))
    k.tower(row, () => [{ type: 'none' }], { main: ground + 49.5 * M, tiers: [], roof: 0xe9e6df, parapet: { h: 1, w: 0.3, out: 0.3, hex: tan } })
    for (const e of k.edges.slice(from)) {
      const foot = e.y0 + 4.7 * M, h = (e.y1 - 1.2 * M - foot) / 14, n = Math.max(1, Math.round(e.l / 2.1)), b = e.l / n
      k.zone(e, e.y0, foot, { type: 'arcade', mat: 'panel', hex: 0xb9bcbd, in: 1.4, lintel: 0.4, soffit: tan, col: { every: 8, w: 0.6, hex: 0x8c8f90 }, back: { col: 2, lines: [0.7], frame: dark, tint: 0x5a686f } })
      k.zone(e, e.y1 - 1.2 * M, e.y1, { mat: 'panel', hex: tan })
      for (let j = 0; j < 14; j++) {
        const y = foot + j * h
        for (let i = 0; i < n; i++) {
          // the grey part climbs in steps toward one end, as in the street photos
          const low = j < 4 + Math.round((i / n) * 3), on = low ? i % 2 === 0 || i % 5 === 1 : (i + (j >> 1)) % 3 !== 0, pink = !low && (i * 7 + (j >> 1) * 5) % 9 < 2
          const piece = { ...e, a: [e.a[0] + e.t[0] * i * b, e.a[1] + e.t[1] * i * b], l: b }
          k.zone(piece, y, y + h, on ? { type: 'open', mat: 'panel', hex: low ? grey : pink ? blush : white, rows: 1, count: 1, margin: 0, win: { w: 1.25, h: low ? h / M - 0.5 : 2, sill: low ? 0.25 : 0.6, in: 0.15, cols: 1, frame: dark, tint: 0x4e6f8f } } : { mat: 'panel', hex: low ? grey : pink ? blush : white })
        }
      }
    }
  }
}
// Aura Watermark: pale blue siding and white tile bays with grids of balconies, over tall blue panes.
function auraFlats(k, rows) {
  const blue = 0xa6c0da, deep = 0x8fa6bb, white = 0xeeeeea, dark = 0x3b444c
  for (const row of rows[aura]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 14.94, tiers: tiersOf(row, 15), roof: 0xe8e6e0, parapet: { h: 0.6, w: 0.3, out: 0.04, hex: white }, plant: { mat: 'stucco', hex: deep } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.level || e.l < 1.5) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: [blue, white, deep][q % 3] }); return }
      const y = e.y0 + 4.6 * M, street = faces(e) === 'N'
      if (street && e.l > 3) k.zone(e, e.y0, y, { type: 'curtain', col: 1.5, lines: [0.4, 0.75], frame: 0xb9c3c8, tint: 0x3f7ea6 })
      else { k.zone(e, e.y0, y, { mat: 'panel', hex: 0x46566c }); for (let u = 0.6; u < e.l - 0.5; u += 1.1) for (let j = 0; j < 4; j++) if ((Math.round(u / 1.1) + j) % 3 === 0) k.on(e, u, e.y0 + 0.4 + j * 0.68, 0.02, 1, 0.6, 0.05, 0x6d7f96, 'f') }
      strips(e, 3.6, (p, i, n) => {
        const kind = (i + q) % 4
        if (n > 1 && kind === 1) { porch(k, p, y, p.y1, deep, 0x9fa9af); for (const u of [0.1, p.l - 0.1]) k.on(p, u, (y + p.y1) / 2, 0.15, 0.22, p.y1 - y, 0.3, white, 'frl'); return }
        k.zone(p, y, p.y1, { type: 'open', mat: kind === 3 ? 'panel' : 'stucco', hex: [blue, blue, deep, white][kind], count: p.l > 3 ? 2 : 1, storey: 3.2, margin: 0.2, win: { w: 1, h: 1.6, sill: 0.85, in: 0.15, cols: 1, frame: dark, tint: 0x5f7a8c } })
      })
      if (street && e.l > 3) k.on(e, e.l / 2, y, 0.35, e.l, 0.24, 0.8, 0x9b8f80, 'frltub')
    })
  }
}
// The airline headquarters on Rio Salado: nine storeys of tan stone with square windows in pairs. Beside it,
// from the June 2025 aerial: a low annex, a white covered walk and a red shade sail (heights by eye).
const airline = 230996851
function airlineOffice(k, rows) {
  const tan = 0xd6b795, pale = 0xdfc9ac, dark = 0x34393d
  for (const row of rows[airline]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf0efeb, parapet: { h: 0.7, w: 0.3, out: 0.04, hex: tan }, plant: { mat: 'panel', hex: 0xdfd8cc } })
    for (const e of k.edges.slice(from)) {
      const pair = { w: 1.35, h: 1.75, sill: 1, in: 0.4, cols: 1, frame: dark, tint: 0x47606c, reveal: tan }
      if (e.level) { k.zone(e, e.y0, e.y1, e.l > 4 && e.y1 - e.y0 > 2 ? { type: 'open', mat: 'panel', hex: tan, bay: 4.2, rows: Math.round((e.y1 - e.y0) / 2.6), win: [{ ...pair, at: -0.21 }, { ...pair, at: 0.21 }] } : { mat: 'panel', hex: tan }); continue }
      if (faces(e) === 'N' && e.l > 10) { // the street side is blue glass between white bands, under a flat tan eave
        k.zone(e, e.y0, e.y0 + 3, { type: 'open', mat: 'panel', hex: pale, bay: 5, rows: 1, win: { w: 3.4, h: 3, sill: 0.6, in: 0.4, cols: 2, frame: dark } })
        k.zone(e, e.y0 + 3, e.y1, { type: 'curtain', col: 1.7, rows: 8, frame: 0x3f68a0, tint: 0x2f6cc0 })
        for (let j = 0; j <= 8; j++) k.on(e, e.l / 2, e.y0 + 3 + ((e.y1 - e.y0 - 3.6) * j) / 8 + 0.3, 0.12, e.l, 0.62, 0.24, 0xe9ebec, 'frltb')
        k.on(e, e.l / 2, e.y1 + 0.2, 0.7, e.l + 0.8, 0.4, 1.6, tan, 'frltub')
        continue
      }
      const y = e.y0 + 4.4 * M
      k.zone(e, e.y0, y, e.l > 10 ? { type: 'arcade', mat: 'panel', hex: pale, in: 1.6, lintel: 0.8, soffit: pale, col: { every: 4.2, w: 0.9, hex: pale }, back: { col: 2, frame: dark, tint: 0x4c5b62 } } : { mat: 'panel', hex: pale })
      k.zone(e, y, e.y1, e.l > 3 ? { type: 'open', mat: 'panel', hex: tan, bay: 4.2, rows: 8, win: [{ ...pair, at: -0.21 }, { ...pair, at: 0.21 }] } : { mat: 'panel', hex: tan })
    }
  }
  k.box(329.9, 1.35, 480.8, 10.6, 2.7, 18.6, pale); k.box(329.9, 2.75, 480.8, 11, 0.22, 19, 0xf0efeb)
  for (let z = 473.5; z < 489; z += 3) k.box(324.56, 1.35, z, 0.08, 1.2, 1.5, dark)
  k.box(339.5, 2.3, 481, 4.4, 0.16, 19.4, 0xf0efeb)
  for (const z of [473, 477.5, 482, 486.5]) for (const x of [337.8, 341.2]) k.box(x, 1.12, z, 0.24, 2.3, 0.24, pale)
  // Shade sail: high at two opposite corners, low at the others.
  const c = [[360.2, 1.9, 477.4], [365.4, 2.7, 477.4], [365.4, 1.9, 487], [360.2, 2.7, 487]], n = 8, red = 0xc8323a
  const at = (u, v) => { const [a, b, d, f] = c, dip = 0.25 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); return [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (f[i] * (1 - u) + d[i] * u) * v - (i === 1 ? dip : 0)) }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [at(i / n, (j + 1) / n), at((i + 1) / n, (j + 1) / n), at((i + 1) / n, j / n), at(i / n, j / n)]; k.quad('paint', ...q, red); k.quad('paint', ...q.reverse(), red) }
  for (const [x, y, z] of c) k.box(x, y / 2, z, 0.16, y + 0.1, 0.16, 0xe6e4de)
}
// Orchidhouse at the Brickyard: a brick arcade, five brick storeys with windows in threes, and a cream top
// storey set back behind terraces.
const orchid = 157628508
function orchidhouse(k, rows) {
  const brick = 0xa8573f, cream = 0xe6d5b0, band = 0xd9c39c, dark = 0x2f3338
  for (const row of rows[orchid]) {
    const from = k.edges.length
    // Keep the courtyard wings and east setbacks. The survey's upper
    // polygon includes the mechanical screen, 3 m above the occupied roof.
    const tiers = tiersOf(row, 0).map(([y, rings]) => {
      if (Math.abs(y * 1.6 - 31.52) < .1) return [28.32 * M, rings]
      if (Math.abs(y * 1.6 - 33.84) < .1) return [32.72 * M, rings]
      if (Math.abs(y * 1.6 - 16.53) < .1) {
        // The long, low spur along the east side steps down at the court.
        return [y, rings.map(ring => ring.map(([x, z]) => [x, x > 545 ? Math.min(z, 807.6) : z]))]
      }
      return [y, rings]
    })
    const base = k.tower(row, () => [{ type: 'none' }], { tiers, roof: 0xece6d8, parapet: { h: 0.6, w: 0.3, out: 0.05, hex: band }, plant: { mat: 'stucco', hex: cream } })
    for (const [x,z,w,d,h] of [[526.16,797.19,6.99,3.32,32.01],[513.9,799.75,5.04,2.15,31.52],[511.25,797.38,2.42,3.65,30.76],[540.8,799.5,2.1,1.84,30.72],[502.9,792.68,6.26,7.36,29.8]]) {
      k.box(x, (28.32+h)*M/2,z,w,(h-28.32)*M,d,0xb6b5ad)
      k.box(x, h*M,z,w*.86,.05,d*.65,0x797d7b)
    }
    k.box(549.17, 10.21*M, 812.52, 7.01, 4.36*M, 10.7, brick)
    k.box(549.17, 12.4*M, 812.52, 7.15, .1, 10.7, cream)
    const entry = k.side(orchid,0), u = (525.7-entry.a[0])/entry.t[0]
    k.entrance(entry, u, { wide: 3.5, high: 2.05, frame: dark, canopy: 0 })
    for (const d of [-1,1]) {
      k.on(entry,u+1.95*d,base.high+1.42,.12,.4,2.84,.35,cream,'frlt')
      k.on(entry,u+1.95*d,base.high+2.7,.15,.65,.24,.45,band,'frltu')
      k.on(entry,u+2.47*d,base.high+1.72,.17,.105,.61,.12,0xffedbb,'frlt')
    }
    k.sign(entry,u,base.high+2.39,.16,3.52,.56,'ORCHIDHOUSE','#fff5db','#3c3230')
    for (const e of k.edges.slice(from)) {
      const h = e.y1 - e.y0, top = e.y0 > 15
      if (!e.level) { k.zone(e, e.y0, e.y1, e.l > 4 ? { type: 'open', mat: 'brick', hex: brick, bay: 4.4, rows: 1, win: { w: 3, h: h / M - 1, sill: 0.15, in: 0.6, cols: 3, rows: [0.72], frame: dark, tint: 0x4d5a60 } } : { mat: 'brick', hex: brick }); continue }
      if (top) { k.zone(e, e.y0, e.y1, e.l > 3 ? { type: 'open', mat: 'stucco', hex: cream, bay: 5.2, rows: Math.max(1, Math.round(h / 2.2)), win: { w: 3, h: 2.1, sill: 0.3, in: 0.7, cols: 3, frame: dark, tint: 0x4d5a60, reveal: cream } } : { mat: 'stucco', hex: cream }); continue }
      const n = Math.round(h / 1.9), w = { w: 1.15, h: 1.9, sill: 0.6, in: 0.25, cols: 1, frame: dark, tint: 0x4d6068 }
      k.zone(e, e.y0, e.y1, h > 1.6 && e.l > 3 ? { type: 'open', mat: 'brick', hex: brick, bay: 6.2, rows: n, win: [{ ...w, at: -0.27 }, { ...w, at: 0 }, { ...w, at: 0.27 }] } : { mat: 'brick', hex: brick })
      if (e.y0 < 5.1) k.on(e, e.l / 2, e.y0 + 0.1, 0.06, e.l, 0.26, 0.16, band, 'frltb')
    }
  }
}
// Skywater on 1st Street: white and grey stucco with projecting bays under shallow curved roofs.
const skywater = 562839028
function skywaterFlats(k, rows) {
  const white = 0xf0efea, grey = 0xaab4b6, dark = 0x3b4247
  let y = 9.37
  for (const row of rows[skywater]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: y, tiers: [], roof: 0xeae8e2, parapet: { h: 0.5, w: 0.3, out: 0.04, hex: white } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.l < 1.6) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: white }); return }
      strips(e, 3.6, (p, i, n) => {
        if ((i + q) % 3 === 1 && p.l > 2.4) porch(k, p, p.y0, p.y1, grey, 0x6a7477)
        else k.zone(p, p.y0, p.y1, { type: 'open', mat: 'stucco', hex: (i + q) % 3 ? grey : white, count: 1, storey: 3.2, margin: 0.2, win: { w: 1.9, h: 1.7, sill: 0.8, in: 0.2, cols: 2, frame: dark, tint: 0x6b828c } })
      })
    })
  }
  // Curved roofs run north to south, each over its own white end wall.
  for (const [x0, x1, z0, z1] of [[0.2, 10.6, 427, 440.2], [11.4, 21.8, 427, 438.2], [14, 24.8, 394.4, 413], [6, 16, 366, 374]]) {
    const n = 12, p = (i, lift = 0) => [x0 + ((x1 - x0) * i) / n, y + 0.5 + lift + 5.6 * (i / n) * (1 - i / n)]
    for (let i = 0; i < n; i++) {
      const [ax, ay] = p(i), [bx, by] = p(i + 1), base = y - 0.1
      k.quad('paint', [ax, ay, z1 + 0.3], [bx, by, z1 + 0.3], [bx, by, z0 - 0.3], [ax, ay, z0 - 0.3], 0xb7bdbd)
      for (const [z, s] of [[z1, 1], [z0, -1]]) {
        const wall = [[ax, base, z], [bx, base, z], [bx, by, z], [ax, ay, z]], lip = [[ax, ay - 0.2, z + s * 0.3], [bx, by - 0.2, z + s * 0.3], [bx, by, z + s * 0.3], [ax, ay, z + s * 0.3]]
        k.quad('paint', ...(s > 0 ? wall : wall.reverse()), white); k.quad('paint', ...(s > 0 ? lip : lip.reverse()), 0x8d9696)
      }
    }
    for (const x of [x0, x1]) k.box(x, y + 0.2, (z0 + z1) / 2, 0.1, 0.6, z1 - z0, white)
  }
}
// 100 Mill, finished after the laser survey: 69.2 m tall by the published figure. White bands and glass to the
// west and north, a sheer blue glass slab to the east, over a tan screened garage.
const hundred = 1120653002, deck = 490800917
const ringOf = (x0, z0, x1, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]
function hundredMill(k, rows) {
  const white = 0xe9ebeb, blue = 0x2f7fc8, tan = 0xb89a78, dark = 0x2f363b
  const g = Math.max(...rows[hundred][0][1][0].map((q) => elevation(...q))), top = g + 69.2 * M, half = g + 17.6
  const body = (ring, y0, y1, o) => { const from = k.edges.length; k.tower([hundred, [ring], 1], () => [{ type: 'none' }], { base: y0, main: y1, tiers: [], roof: 0xeceae5, parapet: { h: 0.7, w: 0.3, out: 0.03, hex: white }, ...o }); return k.edges.slice(from) }
  const bands = (e, y0, y1) => {
    const n = Math.round((y1 - y0) / 2.5), h = (y1 - y0) / n
    k.zone(e, y0, y1, { type: 'curtain', col: 1.7, rows: n, frame: 0x5f7886, tint: 0x5f8296 })
    for (let j = 0; j <= n; j++) k.on(e, e.l / 2, Math.min(y1 - 0.4, y0 + j * h + 0.4), 0.1, e.l + 0.2, 0.86, 0.2, white, 'frltb')
  }
  const sheer = (e, y0, y1) => k.zone(e, y0, y1, { type: 'curtain', col: 1.7, storey: 4, frame: 0x2c69a8, tint: blue })
  const foot = (e, y) => k.zone(e, e.y0, y, { type: 'arcade', mat: 'panel', hex: white, in: 2, lintel: 0.5, soffit: tan, col: { every: 6, w: 0.9, hex: 0xd4d6d5 }, back: { col: 2, lines: [0.5], frame: dark, tint: 0x506068 } })
  for (const e of body(ringOf(378.3, 431, 403.3, 478), g, top)) {
    const y = e.y0 + 3.6
    if (faces(e) === 'E') { const p = cut(e, 24, e.l), q = cut(e, 0, 24); k.zone(q, e.y0, half, { mat: 'panel', hex: tan }); sheer(q, half, e.y1); sheer(p, e.y0, e.y1) } else { foot(e, y); bands(e, y, e.y1) }
  }
  k.box(396, top + 1.4, 448, 10, 2.8, 26, 0xd7dadb) // plant screen on the roof
  // Garage: eight levels of tan mesh between concrete edges, with slits of shadow.
  for (const e of body([[378.65, 478.02], [378.65, 485.9], [413.76, 486.15], [413.98, 454.84], [403.35, 454.4], [403.35, 478.02]], g, half, { roof: 0xb9b4aa })) {
    if (faces(e) === 'N' && e.l > 20 || faces(e) === 'W' && e.l > 20) continue
    k.zone(e, e.y0, e.y0 + 2.6, { type: 'curtain', col: 2.2, frame: dark, tint: 0x4d5a60 })
    k.zone(e, e.y0 + 2.6, e.y1, { type: 'open', mat: 'panel', hex: tan, rows: 7, count: Math.max(1, Math.round(e.l / 5)), margin: 0.1, win: { w: 6.6, h: 0.9, sill: 1.6, in: 0.8, cols: 1, frame: dark, tint: 0x22272a } })
    for (let u = 0.6; u < e.l; u += 0.9) k.on(e, u, (e.y0 + 2.6 + e.y1) / 2, 0.08, 0.12, e.y1 - e.y0 - 2.8, 0.16, 0xa28560, 'frl')
  }
}
// Its neighbour's parking deck: tan brick with square openings, stair towers under white flat roofs, a round
// tower on the east side and white shade roofs on the top level (plan from the June 2025 aerial).
function airlineDeck(k, rows) {
  const brick = 0xc9a481, white = 0xeeece6, dark = 0x2a2e31
  for (const row of rows[deck]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 7.76, tiers: [], roof: 0xb7b4aa, parapet: { h: 1.6, w: 0.3, out: 0.03, hex: brick } })
    for (const e of k.edges.slice(from)) k.zone(e, e.y0, e.y1, e.l > 3 ? { type: 'open', mat: 'brick', hex: brick, bay: 4.4, rows: 4, margin: 0.4, win: { w: 3.2, h: 1.5, sill: 1.1, in: 0.9, cols: 1, frame: dark, tint: 0x24292c, reveal: brick } } : { mat: 'brick', hex: brick })
  }
  for (const [x0, z0, x1, z1] of [[334.6, 492, 339.2, 497], [364, 491.6, 368.4, 500]]) {
    const from = k.edges.length
    k.tower([deck, [ringOf(x0, z0, x1, z1)], 1], () => [{ type: 'none' }], { main: 12.5, tiers: [], roof: white })
    for (const e of k.edges.slice(from)) {
      k.zone(e, e.y0, e.y1, { mat: 'brick', hex: brick })
      if (faces(e) === 'E') for (let j = 0; j < 5; j++) { k.on(e, e.l * 0.72, e.y0 + 1.5 + j * 2.4, 0.03, 1.5, 0.95, 0.06, dark, 'f'); k.on(e, e.l * 0.72, e.y0 + 0.55 + j * 2.4, 0.08, 1.6, 0.9, 0.16, white, 'frltb') }
    }
    k.box((x0 + x1) / 2, 12.95, (z0 + z1) / 2, x1 - x0 + 1.6, 0.3, z1 - z0 + 1.6, white)
  }
  const round = [...Array(20).keys()].map((i) => [392.4 + 4.4 * Math.sin((i / 20) * 2 * Math.PI), 522.4 + 4.4 * Math.cos((i / 20) * 2 * Math.PI)])
  k.tower([deck, [round], 1], () => [{ type: 'solid', mat: 'brick', hex: brick }], { main: 10.6, tiers: [], roof: 0xe3d6bf })
  for (const [x0, z0, x1, z1] of [[368, 505.2, 389, 508.4], [368, 513, 384, 520], [372, 525, 384, 532], [366, 537, 384, 543.6], [329, 537, 350.6, 543.6], [320.4, 529, 338, 532.4], [320.4, 532.4, 324, 549], [389, 508.6, 394, 517.8], [389, 527, 394, 549]]) {
    k.box((x0 + x1) / 2, 10, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0, white)
    for (const x of [x0 + 0.6, x1 - 0.6]) for (let z = z0 + 0.6; z < z1; z += 5) k.box(x, 8.85, z, 0.18, 2.2, 0.18, 0xcfccc4)
  }
}
// Ten01 on the lake: cream stucco and grey-brown block, dark-framed windows and deep balconies.
// Aloft beside it: a plain white slab with tall windows in upright stripes.
const ten = 9904693, aloft = 300613098
function lakeNorth(k, rows) {
  const cream = 0xe4d9c8, block = 0xab9a8b, dark = 0x2f3439, white = 0xf4f3ef
  for (const row of rows[ten]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf0efea, parapet: { h: 0.8, w: 0.3, out: 0.06, hex: cream }, plant: { mat: 'stucco', hex: cream } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.y1 - e.y0 < 2.4 || e.l < 2) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: cream }); return }
      strips(e, 3.8, (p, i, n) => {
        const kind = (i + q) % 5
        if (n > 1 && (kind === 1 || kind === 4)) porch(k, p, p.y0, p.y1, kind === 1 ? cream : block, 0x3d4145)
        else k.zone(p, p.y0, p.y1, { type: 'open', mat: kind === 2 ? 'block' : 'stucco', hex: kind === 2 ? block : cream, count: 1, storey: 3.2, margin: 0.2, win: { w: 2, h: 1.6, sill: 0.9, in: 0.25, cols: 2, frame: dark, tint: 0x5f7787 } })
      })
    })
  }
  for (const row of rows[aloft]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xe9e2d4, parapet: { h: 0.8, w: 0.3, out: 0.04, hex: white }, plant: { mat: 'panel', hex: white } })
    for (const e of k.edges.slice(from)) k.zone(e, e.y0, e.y1, e.l > 2.4 && e.y1 - e.y0 > 2.2 ? { type: 'open', mat: 'stucco', hex: white, bay: 4, storey: 3.2, margin: 0.4, win: { w: 1.7, h: 1.9, sill: 0.6, in: 0.2, cols: 1, frame: dark, tint: 0x55707f } } : { mat: 'stucco', hex: white })
  }
}
// Emerson on Maple Avenue: tan stone panels between dark red brick piers, windows in pairs with white frames,
// stacked balconies, and two brick floors at the foot under cream string courses.
const emerson = 9908022
function emersonFlats(k, rows) {
  const brick = 0x82493d, tan = 0xd9c6a0, cream = 0xe8dcc2, rail = 0x33373b, frame = 0xe9e7e0
  for (const row of rows[emerson]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 13.71, tiers: tiersOf(row, 14), roof: 0xe9e4d8, parapet: { h: 1, w: 0.4, out: 0.2, hex: cream }, plant: { mat: 'stucco', hex: tan } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.level || e.l < 2) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: tan }); return }
      const foot = e.y0 + 7.2 * M
      strips(e, 3.7, (p, i, n) => {
        const kind = (i + q) % 4, pair = (c, hex, mat) => ({ type: 'open', mat, hex, count: 1, storey: 3.2, margin: 0.3, win: { w: c === 3 ? 3.2 : 2.2, h: 2, sill: 0.7, in: 0.2, cols: c, rows: [0.7], frame, tint: 0x6e8a99 } })
        k.zone(p, p.y0, foot, { ...pair(2, kind === 1 ? tan : brick, 'brick'), rows: 2 })
        if (n > 2 && kind === 2) porch(k, p, foot, p.y1, tan, rail); else k.zone(p, foot, p.y1, pair(kind === 0 ? 3 : 2, tan, 'stucco'))
        if (kind === 2 || kind === 0) for (const u of [0.25, p.l - 0.25]) k.on(p, u, (p.y0 + p.y1) / 2, 0.1, 0.62, p.y1 - p.y0, 0.2, brick, 'frl')
      })
      for (const y of [e.y0 + 3.7 * M, foot]) k.on(e, e.l / 2, y, 0.12, e.l, 0.22, 0.28, cream, 'frltb')
    })
  }
}
// West 6th: two tall flats of pale green glass, striped upright by white balcony stacks and corner piers.
const westSix = 230585346
function westSixTowers(k, rows) {
  const white = 0xeceeeb, glass = 0x8fb0a8, frame = 0xc8d0cc
  for (const row of rows[westSix]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { roof: 0xe9e7e1, parapet: { h: 1, w: 0.3, out: 0.05, hex: white }, plant: { mat: 'panel', hex: white } })
    for (const e of k.edges.slice(from)) {
      const h = e.y1 - e.y0
      if (e.l < 1.6 || h < 1.6) { k.zone(e, e.y0, e.y1, { mat: 'panel', hex: white }); continue }
      if (!e.level) { k.zone(e, e.y0, e.y0 + 3, { type: 'curtain', col: 2, frame: 0x4b5557, tint: 0x55676a }); k.zone(e, e.y0 + 3, e.y1, { type: 'open', mat: 'panel', hex: white, bay: 5, storey: 3.2, win: { w: 3.8, h: 1.3, sill: 1, in: 0.6, cols: 1, frame: 0x4b5557, tint: 0x3d484b } }); continue }
      strips(e, 3.4, (p, i, n) => {
        if (n > 2 && i % 3 === 1) porch(k, p, p.y0, p.y1, white, 0xcfd9d6); else k.zone(p, p.y0, p.y1, { type: 'curtain', col: 1.5, storey: 3.2, frame, tint: glass, spandrel: { h: 0.5, hex: 0xb9c7c1 } })
        k.on(p, 0, (p.y0 + p.y1) / 2, 0.14, 0.34, h, 0.28, white, 'frl')
      })
    }
  }
}
// Sonesta on Ash Avenue: white and salmon walls round a pool court, under one blue-green hipped roof, behind a
// white garden wall with square piers. The court plan is from the June 2025 aerial.
const sonesta = 157628489
function sonestaCourt(k, rows) {
  const white = 0xf1ece2, salmon = 0xcf9278, teal = 0x3f8f98, dark = 0x3d474b
  for (const row of rows[sonesta]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 6.3, tiers: [], roof: 0xd9d3c6, parapet: { h: 0.4, w: 0.3, out: 0.12, hex: white } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.l < 1.8) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: white }); return }
      strips(e, 3.6, (p, i) => k.zone(p, p.y0, p.y1, { type: 'open', mat: (i + q) % 3 ? 'stucco' : 'brick', hex: (i + q) % 3 ? white : salmon, count: 1, storey: 3.2, margin: 0.3, win: { w: 1.9, h: 1.7, sill: 0.8, in: 0.25, cols: 2, frame: dark, tint: 0x5f7680 } }))
    })
  }
  hip(k, 266.3, 710, 299.6, 723.9, 6.45, 2, teal, ''); hip(k, 286.4, 710.4, 299.7, 762.8, 6.4, 1.95, teal, ''); hip(k, 266.3, 748, 299.6, 764.3, 6.45, 2, teal, ''); hip(k, 282, 763, 290.2, 771.4, 3.4, 1.2, teal, '')
  for (const [z0, z1] of [[724.6, 747.6]]) {
    const g = elevation(265, (z0 + z1) / 2)
    k.box(265.2, g + 0.45, (z0 + z1) / 2, 0.24, 1, z1 - z0, white); for (let z = z0; z <= z1 + 0.1; z += 3.8) k.box(265.2, g + 0.62, z, 0.7, 1.4, 0.7, white)
  }
}
// Tempe Towne Centre on University Drive: tan block with a pale stone gable over the door, a round clock, and
// tall green glass bays on both sides.
const towne = 256984974
function towneCentre(k, rows) {
  const tan = 0xc9a07a, stone = 0xe8dfcf, red = 0x9c5a45, green = 0x4c8079, dark = 0x26393a
  for (const row of rows[towne]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { main: 6.6, tiers: [], roof: 0xeeebe3, parapet: { h: 0.6, w: 0.3, out: 0.04, hex: tan } })
    const list = k.edges.slice(from), front = list.filter((e) => faces(e) === 'S').sort((a, b) => b.l - a.l)[0]
    for (const e of list) if (e !== front) k.zone(e, e.y0, e.y1, e.l > 4 ? { type: 'open', mat: 'block', hex: tan, bay: 4.6, rows: 3, win: { w: 2.2, h: 1.6, sill: 0.9, in: 0.4, cols: 2, frame: dark, tint: green } } : { mat: 'block', hex: tan })
    const e = front, g = e.y0, Y = (v) => g + v, bay = (a, b, y0, y1) => { k.zone(cut(e, a, b), Y(y0), Y(y1), { type: 'curtain', col: 1.4, rows: 3, frame: 0x86a39c, tint: green }, 0.03) }
    k.zone(e, g, e.y1, { mat: 'block', hex: tan }, 0.01)
    // raised middle block, a step forward
    k.on(e, 19.3, Y(4), 0.3, 14.4, 8, 0.6, tan, 'frlt')
    const f = { ...e, a: k.P(e, 0, 0, 0.6).filter((_, i) => i !== 1) }, glass = (a, b, y0, y1) => k.zone(cut(f, a, b), Y(y0), Y(y1), { type: 'curtain', col: 1.3, rows: Math.max(1, Math.round((y1 - y0) / 1)), frame: 0x86a39c, tint: green }, 0.03)
    glass(12.8, 16.6, 4.3, 6.7); glass(12.8, 16.6, 0.4, 3.7); glass(22, 25.8, 4.3, 6.7); glass(22, 25.8, 2.2, 3.7)
    k.zone(cut(f, 22, 25.8), Y(0), Y(2.1), { mat: 'paint', hex: 0x2b2a29 }, 0.03) // garage way in
    for (const u of [12.4, 26.2]) k.on(f, u, Y(0.45), 0.15, 0.9, 0.9, 0.3, red, 'frlt')
    // stone gable
    const w = 5, c = 19.3
    k.on(f, c - 1.75, Y(3.9), 0.25, 1.5, 7.8, 0.5, stone, 'frlt'); k.on(f, c + 1.75, Y(3.9), 0.25, 1.5, 7.8, 0.5, stone, 'frlt'); k.on(f, c, Y(7.35), 0.25, 2, 0.9, 0.5, stone, 'frlb')
    const P = (u, y, v) => k.P(f, u, Y(y), v); k.quad('paint', P(c - w / 2, 7.8, 0.5), P(c + w / 2, 7.8, 0.5), P(c, 10.4, 0.5), P(c, 10.4, 0.5), stone)
    k.quad('paint', P(c + w / 2, 7.8, 0.5), P(c + w / 2, 7.8, -0.4), P(c, 10.4, -0.4), P(c, 10.4, 0.5), stone); k.quad('paint', P(c - w / 2, 7.8, -0.4), P(c - w / 2, 7.8, 0.5), P(c, 10.4, 0.5), P(c, 10.4, -0.4), stone)
    k.quad('paint', P(c + w / 2, 7.8, -0.4), P(c - w / 2, 7.8, -0.4), P(c, 10.4, -0.4), P(c, 10.4, -0.4), stone)
    for (const [r, hex, v] of [[0.55, 0x8b5b45, 0.53], [0.4, 0xf2eee2, 0.56]]) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI, b = ((i + 1) / 16) * 2 * Math.PI, m = P(c, 8.5, v); k.quad('paint', m, P(c + r * Math.cos(a), 8.5 + r * Math.sin(a), v), P(c + r * Math.cos(b), 8.5 + r * Math.sin(b), v), m, hex) }
    glass(c - 1, c + 1, 2.7, 6.9); k.on(f, c, Y(2.4), 0.2, 2, 0.6, 0.4, stone, 'frltb'); k.zone(cut(f, c - 1, c + 1), Y(0), Y(2.1), { type: 'curtain', col: 1, rows: 1, frame: dark, tint: 0x3c5654 }, 0.03)
    for (const u of [c - 1.75, c + 1.75]) { k.on(f, u, Y(0.6), 0.3, 1.7, 1.2, 0.6, red, 'frlt'); k.on(f, u, Y(5.7), 0.6, 0.3, 0.6, 0.25, 0x3a2f28) }
    // lower wings
    bay(6.6, 10.6, 0.3, 4.6); for (const u of [1.4, 3.2, 5]) { k.zone(cut(e, u - 0.6, u + 0.6), Y(4.9), Y(6), { type: 'curtain', col: 1.2, rows: 1, frame: dark, tint: 0x40524f }, 0.03) }
    bay(1, 5, 0.3, 3); if (e.l > 29) { bay(27.4, 29.8, 2.6, 5); k.zone(cut(e, 27.2, 30), Y(0), Y(1.9), { mat: 'paint', hex: 0x2b2a29 }, 0.03) }
  }
}
// Aiden hotel by the tracks, built after the laser survey, so its height (about four storeys) is by eye: cream
// walls, stacked dark balconies, an open ground floor and a pool deck at the south end.
const aiden = 1083336450, burger = 544152066, chicken = 257009016
function lowRow(k, rows) {
  const cream = 0xe6dcc7, dark = 0x34393c
  for (const row of rows[aiden]) {
    const from = k.edges.length, g = Math.max(...row[1][0].map((q) => elevation(...q)))
    k.tower(row, () => [{ type: 'none' }], { main: g + 9.4, tiers: [], roof: 0xefece4, parapet: { h: 0.9, w: 0.3, out: 0.05, hex: cream } })
    for (const e of k.edges.slice(from)) {
      const y = e.y0 + 2.2
      if (e.l < 3) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: cream }); continue }
      k.zone(e, e.y0, y, { type: 'open', mat: 'stucco', hex: cream, bay: 5, rows: 1, win: { w: 3.8, h: 2.5, sill: 0.2, in: 0.9, cols: 3, frame: dark, tint: 0x3f4b50 } })
      strips(e, 4, (p, i, n) => (n > 2 && i % 3 === 1 ? porch(k, p, y, p.y1, cream, dark) : k.zone(p, y, p.y1, { type: 'open', mat: 'stucco', hex: cream, count: 1, storey: 3.2, margin: 0.3, win: { w: 1.8, h: 1.8, sill: 0.7, in: 0.2, cols: 2, frame: dark, tint: 0x66808c } })))
    }
  }
  { const g = elevation(215.5, 754.6); k.box(215.5, g + 0.02, 754.6, 13, 0.06, 11, 0xd8cdb8); k.box(217.4, g + 0.06, 752.7, 5.6, 0.04, 3.4, 0x49c3c6) }
  // McDonald's: brick red walls, two square corner towers and a red awning curving round the west front.
  for (const row of rows[burger]) {
    const from = k.edges.length, red = 0xb5492f
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf0eee9, parapet: { h: 0.7, w: 0.3, out: 0.06, hex: red }, plant: { mat: 'stucco', hex: red } })
    for (const e of k.edges.slice(from)) k.zone(e, e.y0, e.y1, e.level || e.l < 2.5 ? { mat: 'stucco', hex: e.y1 > 7 ? 0xd9843f : red } : { type: 'open', mat: 'stucco', hex: red, bay: 3.4, rows: 1, win: { w: 2.5, h: 2.1, sill: 0.7, in: 0.3, cols: 2, frame: dark, tint: 0x3f4a4e } })
    nameSign(k, k.edges.slice(from), 'W', 'SYLLABURGER', 4.4, 0.6, '#ffe3a0', '#8e3422', -0.3, 0.12); nameSign(k, k.edges.slice(from), 'S', 'SYLLABURGER', 4.4, 0.6, '#ffe3a0', '#8e3422', -0.3, 0.12)
    const inn = [[1265.2, 1369], [1264.4, 1372], [1264.6, 1375], [1265.8, 1377.6], [1268, 1379]], out = [[1262.8, 1368.6], [1261, 1372], [1261, 1375.4], [1263, 1378.8], [1267, 1380.4]], y = elevation(1265, 1374)
    for (let i = 0; i < 4; i++) { const q = [[out[i][0], y + 2.5, out[i][1]], [out[i + 1][0], y + 2.5, out[i + 1][1]], [inn[i + 1][0], y + 3.3, inn[i + 1][1]], [inn[i][0], y + 3.3, inn[i][1]]]; k.quad('paint', ...q, 0xc93a34); k.quad('paint', ...q.reverse(), 0xc93a34) }
    for (const [x, z] of out) k.box(x + 0.2, y + 1.25, z, 0.3, 2.5, 0.3, red)
  }
  for (const row of rows[chicken]) {
    const from = k.edges.length, white = 0xf1ede4, brick = 0xa9694c, done = () => nameSign(k, k.edges.slice(from), 'S', 'TENDER DEADLINES', 4.8, 0.6, '#fff3dc', '#a8322c', -0.45, 0.12)
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf2f0eb, parapet: { h: 1, w: 0.3, out: 0.05, hex: white } })
    for (const e of k.edges.slice(from)) {
      k.zone(e, e.y0, e.y0 + 0.7, { mat: 'brick', hex: brick }); k.zone(e, e.y0 + 0.7, e.y1, e.l > 3 ? { type: 'open', mat: 'stucco', hex: white, bay: 3.6, rows: 1, win: { w: 2.3, h: 1.9, sill: 0.2, in: 0.3, cols: 2, frame: 0x24282a, tint: 0x46545a } } : { mat: 'stucco', hex: white })
      if (faces(e) === 'S') { done(); k.on(e, e.l / 2, e.y0 + 2.4, 0.6, e.l * 0.7, 0.14, 1.2, 0x24282a, 'frltub'); k.on(e, e.l / 2, e.y0 + 1.2, 1.1, 0.24, 2.4, 0.24, brick, 'frl') }
    }
  }
}
// The Marshall on Apache. Six residential levels above the lobby and parking.
// July 2026 contractor photos show the Apache and west elevations. Retain the
// original mapped height and solid perimeter until the parking plan is surveyed.
const marshall = 1539836605
function marshallFlats(k, rows) {
  const pale = 0xe8e6df, sand = 0xdac7ab, slate = 0x706e69, rust = 0x9d5038
  const frame = 0x303339, blue = 0x237999, tint = 0x587684
  for (const row of rows[marshall]) {
    const from = k.edges.length
    k.tower(row, () => ({ type: 'none' }), { roof: 0xdbd9d6, parapet: { h: 0.28, hex: pale } })
    for (const e of k.edges.slice(from)) {
      const front = faces(e) === 'N', base = e.y0 + 4.4 * M, top = e.y1
      const storefront = front ? e.l * 0.22 : 0
      if (front) k.zone(cut(e, storefront, e.l - storefront), e.y0, base,
        { type: 'curtain', col: 1.5, rows: 1, frame, tint, spandrel: { h: 0.14, hex: frame } })
      // Recess the dark backing behind the parking piers.
      for (const [a, b] of front ? [[0, storefront], [e.l - storefront, e.l]] : [[0, e.l]]) {
        k.face(e, a, b, e.y0, base, 'paint', 0x39393c, -0.18)
        const bays = Math.max(2, Math.round((b - a) / 4.9))
        for (let j = 0; j <= bays; j++) {
          k.on(e, a + (b - a) * j / bays, (base + e.y0) / 2, 0, 0.34, base - e.y0, 0.45, pale, 'frl')
        }
      }
      k.on(e, e.l / 2, base, 0, e.l, 0.17, 0.55, sand, 'frltu')
      const bays = front ? 14 : Math.round(e.l / 2.55), w = e.l / bays
      for (let i = 0; i < bays; i++) {
        const edge = Math.min(i, bays - i - 1)
        const hex = edge === 0 ? slate : front ? [slate,pale,sand,rust,sand,pale,pale,sand,pale,pale,rust,sand,pale,slate][i] : i % 4 === 2 ? sand : pale
        const wide = (front ? [0,2,6,9,11,13].includes(i) : i % 3 === 0)
        const bay = cut(e, i * w, (i + 1) * w)
        k.zone(bay, base, top, { type: 'open', mat: 'panel', hex, rows: 6, count: 1, margin: 0.15,
          win: { w: wide ? 2 : 1.05, h: 1.53, sill: 0.82, in: 0.15, cols: wide ? 2 : 1, frame, tint } })
        if (edge === 1) for (let j = 0; j < 6; j++) {
          const y = base + j * (top - base) / 6, x = w * (j % 2 ? 0.09 : 0.77)
          k.face(bay, x, x + 0.16 * w, y, y + (top - base) / 6, 'paint', rust, 0.04)
        }
      }
      if (!front) continue
      k.entrance(e, e.l * 0.5, { wide: 5.6, high: 2.55, deep: 0.3, frame, canopy: frame, lamps: false })
      for (const side of [-1, 1]) {
        const x = e.l * 0.5 + side * 5 * w
        k.on(e, x, (top + base) / 2, 0.14, 0.24, top - base, 0.32, blue)
        k.on(e, x + side * w, top, 0.14, 2 * w, 0.25, 0.32, blue)
        k.on(e, x - side * w * 0.5, base, 0.14, w, 0.22, 0.32, blue)
      }
      for (let j = 0; j < 4; j++) k.on(e, e.l * (0.66 + j * 0.08), top + 0.73, -0.36, 0.12, 1.46, 0.14, frame)
      k.on(e, e.l * 0.78, top + 1.47, -0.47, e.l * 0.27, 0.22, 1.6, blue, 'frltub')
    }
  }
}

// Culinary Dropout by the tracks: a row of white metal sheds under pale roofs, with dark glazed fronts.
const dropout = 625701364
function whiteSheds(k, rows) {
  for (const row of rows[dropout]) {
    const from = k.edges.length, white = 0xe9ebe9, dark = 0x33393c
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf0f1ef, parapet: { h: 0.4, w: 0.25, out: 0.08, hex: 0xd3d7d6 }, plant: { mat: 'ribbed', hex: white } })
    for (const e of k.edges.slice(from)) {
      // South parking court. The centre entrance sits under a tall dark
      // surround, with a shaded garage opening and clerestory on each side.
      if (!e.level && faces(e) === 'S' && e.l > 14) {
        const mid = e.l / 2, y = e.y0
        const frame = { frame: dark, tint: 0x42505b, in: 0.05, bar: 0.09 }
        k.face(e, 0, e.l, y, e.y1, 'ribbed', white)
        for (const side of [-1, 1]) {
          const x = mid + side * 4.5
          k.hole(e, x - 1.95, x + 1.95, y, y + 2.15, 0.07, { ...frame, cols: 5, rows: [0.57] })
          k.hole(e, x - 2.05, x + 2.05, y + 2.65, y + 3.26, 0.07, { ...frame, cols: 4 })
          k.on(e, x, y + 2.22, 0.52, 4.5, 0.1, 1.05, dark, 'frltub')
          k.on(e, mid + side * 2, y + 1.96, 0.16, 0.16, 3.92, 0.32, dark, 'frltu')
        }
        k.hole(e, mid - 1.42, mid + 1.42, y, y + 1.85, 0.08, { ...frame, cols: 4, rows: [0.79] })
        k.on(e, mid, y + 3.9, 0.15, 4.16, 0.16, 0.32, dark, 'frltub')
        k.sign(e, mid, y + 2.83, 0.16, 3.6, 0.65, 'KITCHEN INCOMPLETE', '#f9efe4', '#8e4035')
      } else {
        k.zone(e, e.y0, e.y1, e.l > 6 && !e.level ? { type: 'open', mat: 'ribbed', hex: white, bay: 6, rows: 1, win: { w: 3.6, h: 2.4, sill: 0.2, in: 0.3, cols: 3, frame: dark, tint: 0x46545a } } : { mat: 'ribbed', hex: white })
      }
    }
    nameSign(k, k.edges.slice(from), 'W', 'KITCHEN INCOMPLETE', 6, 0.7, '#f3efe6', '#33393c', 0.6); nameSign(k, k.edges.slice(from), 'E', 'KITCHEN INCOMPLETE', 6, 0.7, '#f3efe6', '#33393c', 0.6)
  }
}
// Tempe Police on 5th Street: three floors of big square dark windows in tan concrete, one row per floor.
const police = 28769209, inn = 930841791, driveIn = 256984971, grill = 428155635, encore = 625704931, farmer = 625704932
function policeOffices(k, rows) {
  const tan = 0xc3a88a, dark = 0x33383b
  for (const row of rows[police]) {
    const from = k.edges.length
    k.tower(row, () => [{ type: 'none' }], { small: 0.02, tiers: tiersOf(row, 3.5).map(([y, ...r]) => [y > 8 && y < 9 ? 8.2 : y, ...r]), roof: 0xf0eee9, parapet: { h: 0.7, w: 0.35, out: 0.04, hex: tan }, plant: { mat: 'concrete', hex: tan } })
    for (const e of k.edges.slice(from)) k.zone(e, e.y0 - (e.level ? 0 : 0.7), e.y1, e.l < 2.6 || e.y1 - e.y0 < 1.5 ? { mat: 'concrete', hex: tan } : { type: 'open', mat: 'concrete', hex: tan, bay: 4.6, rows: Math.max(1, Math.round((e.y1 - e.y0) / 2.3)), margin: 0.4, win: { w: 3.3, h: 2.3, sill: 0.35, in: 0.4, cols: 3, frame: dark, tint: 0x465157 } })
  }
}
// University Inn on Mill Avenue: a cream two-floor motel under grey shingled roofs, a flat porch over the
// driveway and a blue-grey garden wall.
function motel(k, rows) {
  const cream = 0xe9dcc4, slate = 0x5d676c, dark = 0x4a5358
  for (const row of rows[inn]) {
    const from = k.edges.length, porchEdge = (e) => !e.level && e.a[0] + e.t[0] * e.l / 2 > 440 && Math.max(e.a[1], e.a[1] + e.t[1] * e.l) <= 1064.8
    k.tower(row, () => [{ type: 'none' }], { roof: 0x6a7276, parapet: { h: 0.12, w: 0.3, out: 0.35, hex: 0xe5e2da } })
    for (const e of k.edges.slice(from)) {
      if (porchEdge(e)) continue
      const zone = { type: 'open', mat: 'stucco', hex: cream, bay: 4, rows: 1, win: { w: 1.9, h: 1.4, sill: 0.8, in: 0.15, cols: 2, frame: 0xf0efe9, tint: 0x8ea3a8 } }
      // Mill Avenue side: the walls start south of the porch.
      if (!e.level && e.l > 8 && faces(e) === 'E' && e.a[0] > 444) { k.zone(cut(e, 0, e.l - 3.94), e.y0, e.y1, zone); continue }
      if (!e.level && faces(e) === 'W' && e.a[0] > 440 && e.a[0] < 441) { k.zone(cut(e, 3.94, e.l), e.y0, e.y1, zone); continue }
      k.zone(e, e.y0, e.y1, e.l > 2.4 ? zone : { mat: 'stucco', hex: cream })
    }
    const g = elevation(445, 1062)
    k.box(442.8, g + 1.1, 1064.6, 4.7, 2.2, 0.2, slate)
    for (const x of [440.8, 444.8]) for (const z of [1061.1, 1064.2]) k.box(x, g + 1.1, z, 0.32, 2.2, 0.32, slate)
    k.box(444.6, g + 0.5, 1057.2, 0.24, 1, 6.6, 0x7f969c)
    hip(k, 421.7, 1053.3, 429.7, 1068, 3.98, 0.9, slate, ''); hip(k, 419.4, 1066.7, 445.8, 1073.9, 3.98, 0.95, slate, ''); hip(k, 439.8, 1064.1, 445.8, 1073.2, 3.98, 0.85, slate, '')
  }
}
// Two food places: a dark canopy round a timber box with a red corner, and a tan brick box with a pale front
// inside a dark frame.
function foodPlaces(k, rows) {
  const dark = 0x2f3331
  for (const row of rows[driveIn]) {
    const from = k.edges.length, wood = 0xa57a52
    k.tower(row, () => [{ type: 'none' }], { roof: 0xefece4, parapet: { h: 0.3, w: 0.8, out: 0.02, hex: 0xc9b08c } })
    for (const e of k.edges.slice(from)) {
      const y = e.y0 + 1.9
      k.zone(e, e.y0, y, e.l > 4 ? { type: 'open', mat: 'block', hex: 0xb79a78, bay: 4, rows: 1, win: { w: 3.2, h: 2.2, sill: 0.5, in: 0.3, cols: 3, frame: dark, tint: 0x3d4a4e } } : { mat: 'block', hex: 0xb79a78 })
      k.zone(e, y, e.y1, { mat: 'ribbed', hex: wood }); if (e.l > 4) k.on(e, e.l / 2, y, 0.5, e.l + 0.9, 0.22, 1, 0x3b4a3f, 'frltub')
      if (faces(e) === 'W' && e.l > 8) k.on(e, e.l - 2, (y + e.y1) / 2 + 0.2, 0.06, 3.6, 1.1, 0.12, 0xb3202c)
      if (faces(e) === 'S' && e.l > 8) k.on(e, 2, (y + e.y1) / 2 + 0.2, 0.06, 3.6, 1.1, 0.12, 0xb3202c)
      if (e.l > 8 && 'WS'.includes(faces(e))) k.sign(e, faces(e) === 'W' ? e.l - 2 : 2, (y + e.y1) / 2 + 0.2, 0.14, 3.3, 0.6, 'DRIVE-THRU U', '#fff3dc', '#b3202c')
    }
  }
  for (const row of rows[grill]) {
    const from = k.edges.length, brick = 0xbda68b
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf0eee8, parapet: { h: 0.35, w: 0.35, out: 0.08, hex: dark }, plant: { mat: 'brick', hex: brick } })
    for (const e of k.edges.slice(from)) {
      k.zone(e, e.y0, e.y1, { mat: 'brick', hex: brick })
      if (faces(e) !== 'N' || e.l < 8 || e.level) { if (!e.level && e.l > 4) strips(e, 3, (p, i) => i % 2 || k.zone(cut(p, 0.4, p.l - 0.4), p.y0 + 0.5, p.y0 + 2, { type: 'curtain', col: 1.4, rows: 1, frame: dark, tint: 0x46565c }, 0.03)); continue }
      k.zone(cut(e, 0.6, e.l - 0.6), e.y0 + 0.1, e.y1 - 0.5, { mat: 'stucco', hex: 0xe6e1d6 }, 0.05)
      const w = (e.l - 1.6) / 4
      for (let i = 0; i < 4; i++) { k.zone(cut(e, 0.8 + i * w + 0.2, 0.8 + (i + 1) * w - 0.2), e.y0 + 0.4, e.y0 + 2, { type: 'curtain', col: 1.3, rows: 1, frame: dark, tint: 0x3f4c51 }, 0.08); k.on(e, 0.8 + (i + 0.5) * w, e.y0 + 2.1, 0.4, w - 0.2, 0.12, 0.7, dark, 'frltub') }
      for (const u of [0.3, e.l - 0.3]) k.on(e, u, (e.y0 + e.y1) / 2, 0.1, 0.5, e.y1 - e.y0, 0.24, dark, 'frl')
    }
  }
  nameSign(k, k.edges.filter((e) => e.id === grill), 'N', 'CHICKEN ELECTIVE', 5, 0.42, '#f6efe2', '#2f3331', 0.26, 0.16)
  // red shade umbrellas on the brick patio, seen in the 2025 aerial
  const y = elevation(398, 959.5)
  for (let i = 0; i < 5; i++) { const x = 394.7 + i * 1.65; k.box(x, y + 0.75, 959.1, 0.07, 1.5, 0.07, 0x55595a); k.box(x, y + 1.55, 959.1, 1.4, 0.1, 1.4, 0xc22a35) }
}
// Farmer Avenue: Encore, white upper floors with scattered windows and tan recesses over a red brick ground
// floor, and its white neighbour on a sandy ground floor with an orange frame at the south corner.
function farmerFlats(k, rows) {
  const white = 0xf1eee7, brick = 0xa9583f, tan = 0xb9a288, dark = 0x3c4346, tint = 0x7f979c
  const loose = (k, p, y0, y1, n, mat, hex, seed) => {
    k.zone(p, y0, y1, { mat, hex })
    const h = (y1 - y0) / n
    for (let j = 0; j < n; j++) for (const [c, w] of (seed + j) % 2 ? [[0.27, 0.55], [0.7, 0.24]] : [[0.24, 0.24], [0.62, 0.55]]) k.zone(cut(p, p.l * c - w, p.l * c + w), y0 + (j + 0.28) * h, y0 + (j + 0.86) * h, { type: 'curtain', col: 1, rows: 1, frame: dark, tint }, 0.03)
  }
  for (const id of [encore, farmer]) for (const row of rows[id]) {
    const from = k.edges.length, own = id === encore
    k.tower(row, () => [{ type: 'none' }], { roof: 0xf2f0ea, parapet: { h: 0.4, w: 0.3, out: 0.04, hex: white }, plant: { mat: 'panel', hex: white } })
    k.edges.slice(from).forEach((e, q) => {
      if (e.level || e.l < 3) { k.zone(e, e.y0, e.y1, { mat: 'stucco', hex: white }); return }
      const y = e.y0 + 2.3, n = own ? 4 : 3
      k.zone(e, e.y0, y, { type: 'open', mat: own ? 'brick' : 'block', hex: own ? brick : 0xc7ab84, bay: own ? 6 : 5, rows: 1, win: { w: 3.8, h: 2.2, sill: 0.6, in: 0.35, cols: 3, frame: dark, tint: 0x4d5d62 } })
      strips(e, own ? 4.4 : 4, (p, i, m) => {
        if (m > 3 && i % 4 === 2) { if (faces(e) === 'W' && own) k.zone(p, y, p.y1, { type: 'open', mat: 'stucco', hex: tan, count: 1, rows: n, win: { w: 1.1, h: 1.7, sill: 0.8, in: 0.2, frame: dark, tint } }, -0.5); else porch(k, p, y, p.y1, own ? tan : white, dark) } else loose(k, p, y, p.y1, n, 'stucco', white, i + q)
      })
      if (own && faces(e) === 'W') strips(e, 4.4, (p, i, m) => { if (m > 3 && i % 4 === 2) for (const u of [0, p.l]) k.on(p, u, (y + p.y1) / 2, -0.25, 0.12, p.y1 - y, 0.5, white, 'frl') })
      if (!own && faces(e) === 'W') { const a = e.a[1] > e.a[1] + e.t[1] * e.l ? 0 : e.l - 10.5; k.on(e, a + 5.25, e.y1 + 0.1, 0.3, 10.5, 0.5, 0.7, 0xcf6a3c, 'frltub'); for (const u of [a + 0.25, a + 10.25]) k.on(e, u, (y + e.y1) / 2, 0.3, 0.4, e.y1 - y, 0.7, 0xcf6a3c, 'frltub') }
    })
  }
}
// Two bus shelters at 7th and Mill: brick end piers, a dark red flat roof and a bench.
const shelters = [723806835, 723806836]
function millShelters(k, rows) {
  for (const id of shelters) for (const row of rows[id]) {
    const p = row[1][0], x0 = Math.min(...p.map((q) => q[0])), x1 = Math.max(...p.map((q) => q[0])), z0 = Math.min(...p.map((q) => q[1])), z1 = Math.max(...p.map((q) => q[1])), x = (x0 + x1) / 2, z = (z0 + z1) / 2, y = elevation(x, z)
    for (const zz of [z0 + 0.16, z1 - 0.16]) k.box(x1 - 0.35, y + 0.8, zz, 0.6, 1.6, 0.32, 0xa2583f)
    k.box(x, y + 1.66, z, x1 - x0 + 0.3, 0.12, z1 - z0 + 0.2, 0x7a3634); k.box(x1 - 0.3, y + 0.3, z, 0.3, 0.06, z1 - z0 - 0.9, 0x4a4f50); k.box(x1 - 0.12, y + 0.9, z, 0.04, 0.9, z1 - z0 - 0.7, 0x9fb4ba)
    for (const zz of [z0 + 0.7, z1 - 0.7]) k.box(x1 - 0.3, y + 0.15, zz, 0.2, 0.3, 0.06, 0x4a4f50)
  }
}
// Invented names over the doors of the food places. No real brand name or logo is drawn.
const nameSign = (k, list, side, text, w, h, fg, bg, drop = 0.45, out = 0.1) => { const e = list.filter((q) => !q.level && faces(q) === side).sort((a, b) => b.l - a.l)[0]; if (e) k.sign(e, e.l / 2, e.y1 - drop, out, Math.min(w, e.l - 0.4), h, text, fg, bg) }
export const buildings = [
  { ids: shelters, name: 'Mill Avenue bus shelters', match: 'approximate', refs: [], build: millShelters },
  { ids: [police], name: 'Tempe Police', match: 'approximate', refs: [], build: policeOffices },
  { ids: [inn], name: 'University Inn', match: 'approximate', refs: [], build: motel },
  { ids: [driveIn, grill], name: 'Two food places', match: 'approximate', refs: [], build: foodPlaces },
  { ids: [encore, farmer], name: 'Farmer Avenue flats', match: 'approximate', refs: [], build: farmerFlats },
  { ids: [marshall], name: 'The Marshall', match: 'approximate', refs: ['https://www.armays.com/the-marshall-tempe'], build: marshallFlats },
  { ids: [dropout], name: 'Culinary Dropout', match: 'approximate', refs: ['https://www.trademarkvisual.com/projects/farmer-arts-district', 'https://www.dtrlandscapedevelopment.com/project/culinary-dropout'], build: whiteSheds },
  { ids: [westSix], name: 'West 6th', match: 'approximate', refs: [], build: westSixTowers },
  { ids: [sonesta], name: 'Sonesta', match: 'approximate', refs: [], build: sonestaCourt },
  { ids: [towne], name: 'Tempe Towne Centre', match: 'approximate', refs: [], build: towneCentre },
  { ids: [aiden, burger, chicken], name: 'Aiden and two food places', match: 'approximate', refs: [], build: lowRow },
  { ids: [emerson], name: 'Emerson', match: 'approximate', refs: [], build: emersonFlats },
  { ids: [hundred], name: '100 Mill', match: 'approximate', refs: ['https://www.skyscrapercenter.com/building/100-mill/51703'], build: hundredMill },
  { ids: [deck], name: 'Airline parking deck', match: 'approximate', refs: [], build: airlineDeck },
  { ids: [ten, aloft], name: 'Ten01 and Aloft', match: 'approximate', refs: [], build: lakeNorth },
  { ids: [airline], name: 'Airline headquarters', match: 'approximate', refs: [], build: airlineOffice },
  { ids: [orchid], name: 'Orchidhouse', match: 'approximate', refs: ['https://tours.asu.edu/tempe/orchid-house-brickyard'], build: orchidhouse },
  { ids: [skywater], name: 'Skywater', match: 'approximate', refs: [], build: skywaterFlats },
  { ids: [verve], name: 'Verve', match: 'approximate', refs: [], build: verveTower },
  { ids: [aura], name: 'Aura Watermark', match: 'approximate', refs: [], build: auraFlats },
  { ids: [watermark], name: 'The Watermark', match: 'approximate', refs: [], build: watermarkTower },
  { ids: [norte], name: 'Norte', match: 'approximate', refs: [], build: norteFlats },
  { ids: [nexa], name: 'Nexa', match: 'approximate', refs: [], build: nexaFlats },
  { ids: [vertex], name: 'Vertex', match: 'approximate', refs: [], build: vertexFlats },
  { ids: [canopyId], name: 'Canopy hotel', match: 'approximate', refs: [], build: canopyHotel },
  { ids: [acHotel, bays, terrace, ...ferry], name: 'Hayden Ferry and the AC hotel', match: 'approximate', refs: [], build: haydenFerry },
  { ids: [...marina, ...decks, ...pavilions], name: 'Marina Heights', match: 'approximate', refs: [], build: marinaHeights },
  { ids: [moxy, lobby], name: 'Moxy', match: 'approximate', refs: [], build: moxyHotel },
  { ids: [mira], name: 'Mira', match: 'approximate', refs: [], build: miraFlats },
  { ids: [nine20], name: 'Nine20', match: 'approximate', refs: [], build: nine20Flats },
  { ids: [canvas], name: 'Canvas', match: 'approximate', refs: [], build: canvasFlats },
  { ids: [residence], name: 'Residence Inn', match: 'approximate', refs: [], build: residenceInn },
  { ids: [district], name: 'The District on Apache', match: 'approximate', refs: [], build: onApache },
  { ids: [tower777], name: '777 Tower at Novus', match: 'approximate', refs: ['https://www.novusasu.com/work/777-tower/'], build: novusOffice },
  { ids: [piedmont], name: 'The Piedmont', match: 'approximate', refs: [], build: piedmontFlats },
  { ids: [veroId], name: 'Vero', match: 'approximate', refs: [], build: vero },
]
