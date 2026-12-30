// Neighbours on the campus edge: Union towers, the Graduate hotel, police, Newman Center, Institute.
import { M } from './kit.js'
import { volume } from './south.js'
import { elevation } from '../../../geo/navigation.js'
const side = (e) => Math.abs(e.n[0]) > Math.abs(e.n[1]) ? (e.n[0] > 0 ? 'E' : 'W') : e.n[1] > 0 ? 'S' : 'N'
const each = (ids, rows, fn) => { for (const id of ids) for (const row of rows[id] || []) fn(row, id) }

// Union Tempe. Photo: two slabs in blue-grey metal and cream panels with dark stacked balconies at
// the corners, on a glass and burnt-orange podium.
const union = [909817914, 909817915, 1375169901, 1319179370, 1375169898]
function unionTempe(k, rows) {
  const steel = 0x8d97a3, cream = 0xdcd2be, dark = 0x33363b, rust = 0xb4603c
  each(union, rows, (row, id) => {
    const tall = id === 909817914 || id === 909817915
    k.tower(row, (e, level) => {
      if (!tall) return [{ h: 4.6, type: 'curtain', col: 2.2, lines: [0.72], frame: dark, bands: { at: 'top', h: 0.5, out: 0.3, hex: rust } }, { type: 'open', mat: 'panel', hex: id === 1375169901 ? cream : 0x6d5f5a, bay: 3.8, storey: 3.2, win: { w: 1.9, h: 1.9, sill: 0.6, in: 0.25, cols: 2, frame: dark } }]
      if (e.l < 1.2) return [{ mat: 'panel', hex: steel }]
      const long = e.l > 24, end = side(e) === 'E' || side(e) === 'W'
      return [...(level ? [] : [{ h: 4.8, type: 'curtain', col: 2.2, lines: [0.72], frame: dark, bands: { at: 'top', h: 0.6, out: 0.25, hex: rust } }]),
        { type: 'open', mat: 'panel', hex: end ? steel : cream, bay: long ? 4 : 3.6, storey: 3.2, margin: 0.3, win: { w: long ? 2.3 : 1.7, h: 2.5, sill: 0.35, in: 0.2, cols: 2, rows: [0.3], frame: dark }, fins: { every: long ? 12 : 7.2, w: 0.8, out: 0.18, hex: steel } }]
    }, { roof: 0xeae6de, storey: 3.2, parapet: { h: 1.1, w: 0.3, out: 0.1, hex: tall ? steel : rust }, plant: { mat: 'ribbed', hex: 0x9aa0a6 } })
  })
  // Forest Avenue side, from a street photo: orange panels with tall blue glass strips on the south tower, and
  // an orange-framed podium of blue bays, tan panels and a tan block ground floor.
  const orange = 0xd0703c, sand = 0xc4a479, sky = 0x3f78b8, slate = 0x59636e
  const part = (e, a, b) => ({ ...e, a: [e.a[0] + e.t[0] * a, e.a[1] + e.t[1] * a], l: b - a })
  const street = (e) => side(e) === 'E' && e.a[0] > 634, shaft = (e) => e.id === 909817915 && street(e) && e.l > 9 && e.y1 - e.y0 > 5
  const shops = (e, y) => { k.zone(e, e.y0, y, { type: 'open', mat: 'block', hex: sand, bay: 5, rows: 1, margin: 0.3, win: { w: 3.8, h: (y - e.y0) / M - 1.1, sill: 0.15, in: 0.5, cols: 3, rows: [0.75], frame: dark, tint: 0x4f6470 } }, 0.05); k.on(e, e.l / 2, y, 0.2, e.l, 0.7, 0.3, orange, 'frltub') }
  for (const e of k.edges) {
    if (shaft(e)) {
      const y = e.y0 + (e.level ? 0 : 4.4 * M)
      if (!e.level) shops(e, y)
      k.zone(e, y, e.y1, { mat: 'panel', hex: orange }, 0.05)
      const l = e.l
      for (const [a, b, back] of [[0.12, 0.3, 0], [0.44, 0.52, 1], [0.52, 0.6, 0], [0.76, 0.84, 0], [0.95, 1, 0]]) {
        const q = part(e, a * l, b * l)
        if (back) k.zone(q, y + 0.6, e.y1 - 0.6, { mat: 'panel', hex: slate }, 0.07); else k.zone(q, y + 0.6, e.y1 - 0.6, { type: 'curtain', col: 1.4, storey: 3.2, frame: 0x34424f, tint: sky, spandrel: { h: 0.6, hex: 0x41566b } }, 0.07)
        k.on(e, a * l, (y + e.y1) / 2, 0.16, 0.08, e.y1 - y - 1.2, 0.2, 0xb9c2c8, 'frl')
      }
    } else if (e.id === 1375169901 && street(e) && e.l > 6) {
      if (!e.level) { shops(e, e.y1); continue }
      const n = Math.max(2, Math.round(e.l / 5)), b = e.l / n
      for (let i = 0; i < n; i++) {
        const q = part(e, i * b, (i + 1) * b), kind = i % 4
        k.zone(q, e.y0, e.y1, kind === 1 ? { mat: 'panel', hex: 0x6b4a3a } : kind === 3 ? { mat: 'panel', hex: sand } : { type: 'curtain', col: 1.5, rows: 1, frame: 0x34424f, tint: sky }, 0.05)
      }
      k.on(e, e.l / 2, e.y1 - 0.25, 0.2, e.l, 0.7, 0.3, orange, 'frltub')
    }
  }
  for (const e of k.edges) if ((e.id === 909817914 || e.id === 909817915) && e.l > 9 && e.y1 - e.y0 > 5 && !shaft(e)) {
    const n = Math.round((e.y1 - e.y0) / (3.2 * M)), at = e.l > 24 ? [2.2, e.l * 0.36, e.l * 0.64, e.l - 2.2] : [e.l / 2]
    for (const u of at) {
      if (u < 1.6 || u > e.l - 1.6) continue
      k.face(e, u - 1.5, u + 1.5, e.y0 + (e.level ? 0 : 3), e.y1 - 0.2, 'paint', 0x3e4650, 0.13)
      for (let j = e.level ? 0 : 2; j < n; j++) {
        const y = e.y0 + (j * (e.y1 - e.y0)) / n + 0.12
        k.glazed(e, u - 1.35, u + 1.35, y + 0.08, y + 1.6, 0.14, 0xffffff, j, u); k.on(e, u, y, 0.75, 3.1, 0.13, 1.3, 0x5c5752)
        k.on(e, u, y + 0.66, 1.37, 3.1, 0.06, 0.05, dark); for (const s of [-1, 0, 1]) k.on(e, u + s * 1.5, y + 0.36, 1.37, 0.05, 0.6, 0.05, dark); k.face({ ...e }, u - 1.5, u + 1.5, y + 0.14, y + 0.6, 'paint', 0x4a4d52, 1.35)
      }
    }
  }
}

// Graduate hotel. Photo: seven white floors of turquoise balcony bays, and a white lobby wing with
// purple-tinted glass and a roof terrace.
const hotel = 28822616
function graduate(k, rows) {
  const white = 0xefece4, teal = 0x4fb5c4
  each([hotel], rows, (row) => k.tower(row, (e, level) => {
    if (level > 3.5 && e.l > 12) return [{ type: 'open', mat: 'render', hex: white, bay: 4, storey: 3, margin: 0.2, win: { w: 3.5, h: 2.6, sill: 0.25, in: 1.1, cols: 3, frame: 0xe4e8e8, reveal: teal } }]
    if (level > 3.5) return [{ mat: 'render', hex: white }]
    return [{ type: 'open', mat: 'render', hex: white, bay: 4.2, storey: 4, win: { w: 3.4, h: 2.6, sill: 0.6, in: 0.3, cols: 3, rows: [0.7], frame: 0x4a4350, tint: 0xd8c8f0 } }]
  }, { roof: 0xe3dccb, storey: 3, parapet: { h: 0.5, w: 0.3, out: 0.12, hex: white }, plant: { mat: 'render', hex: white } }))
  for (const e of k.edges) if (e.id === hotel && e.level > 3.5 && e.l > 12) {
    const z = k.bays(e, { margin: 0.2, bay: 4 }), n = Math.max(1, Math.round((e.y1 - e.y0) / (3 * M))), h = (e.y1 - e.y0) / n
    for (let j = 0; j < n; j++) { const y = e.y0 + j * h; k.on(e, e.l / 2, y + 0.08, 0.1, e.l, 0.16, 0.3, white); for (let i = 0; i < z.n; i++) { const u = z.m + (i + 0.5) * z.b; k.on(e, u, y + 0.75, 0.05, z.b * 0.88, 0.05, 0.05, 0xf4f4f0); k.face(e, u - z.b * 0.43, u + z.b * 0.43, y + 0.2, y + 0.7, 'paint', teal, 0.03) } }
  }
}

// ASU Police, from the laser survey, the 2025 aerial and photos of the College Avenue corner: pale concrete with five
// window strips between tall concrete blades, and a box of copper slats hung round the glass entrance at the corner.
const police = 909767574
function policeHall(k, rows) {
  const cast = 0xb3a898, rust = 0xa95733, deep = 0x7b4028, white = 0xf2f0ea, frame = 0xc9cccc, dark = 0x33373b, ring = rows[police][0][1][0], base = Math.min(...ring.map((p) => elevation(...p))), g = base / M
  const { edges } = k.block(police, ring, 13.1, () => [{ mat: 'concrete', hex: cast }], { base, roof: 0xebe7dd, parapet: { h: 0.12, w: 0.3, out: 0.02, hex: cast }, plinth: 0xa39888 })
  const pick = (n) => edges.filter((e) => side(e) === n).sort((p, q) => q.l - p.l), [N, door] = pick('N'), W = pick('W')[0], S = pick('S')[0], U = (e, x) => (x - e.a[0]) / e.t[0]
  const strip = (e, a, b, lights) => { for (const [lo, hi] of lights) { k.glazed(e, a, b, (g + lo) * M, (g + hi) * M, 0.03, 0xffffff, lo, a); for (const q of [0, 0.5, 1]) k.on(e, (a + b) / 2, (g + lo + (hi - lo) * q) * M, 0.045, b - a, 0.05, 0.05, frame, 'fu'); for (const q of [0, 0.5, 1]) k.on(e, a + (b - a) * q, (g + (lo + hi) / 2) * M, 0.045, 0.045, (hi - lo) * M, 0.05, frame, 'frl') } }
  // Going west in each group: a blade, dark lights, the second blade, lights between white panels.
  for (const x of [770.3, 775, 779.6, 784.2, 788.8]) {
    const u = U(N, x), y0 = g * M, y1 = (g + 10.45) * M
    k.face(N, u - 0.75, u - 0.1, y0, y1, 'paint', 0x4a4d50, 0.015); k.face(N, u + 0.1, u + 0.95, y0, y1, 'paint', white, 0.015)
    for (const [a, b] of [[u - 0.72, u - 0.13], [u + 0.13, u + 0.92]]) strip(N, a, b, [[0.6, 2.3], [3.65, 6.2], [7.9, 10.3]])
    for (const [v, h] of [[u - 0.85, 10.75], [u, 11.05]]) k.on(N, v, y0 + (h * M) / 2 - 0.1, 0.38, 0.2, h * M + 0.2, 0.76, cast)
  }
  // Box of slats: its long side runs from the street wall past the corner, its short side down College Avenue.
  const n = { a: [766.8, 1462.65], t: [-1, 0], n: [0, -1], l: 11.1 }, w = { a: [755.7, 1462.65], t: [0, 1], n: [-1, 0], l: 15.2 }, lo = 7.3, hi = 12.25
  for (const e of [n, w]) {
    for (let y = lo; y <= hi; y += 0.19) k.on(e, e.l / 2, y * M, 0, e.l + (e === n ? 0.06 : 0), 0.055, 0.1, rust, 'fbtu')
    for (let u = 0.25; u < e.l; u += 2.4) k.on(e, u, ((lo + hi) / 2) * M, -0.12, 0.09, (hi - lo) * M, 0.12, deep, 'fbrl')
    k.on(e, e.l / 2, hi * M + 0.03, -0.05, e.l + 0.08, 0.05, 0.2, deep)
  }
  const lid = (x0, z0, x1, z1) => k.plate([[x0, 12.2 * M, z1], [x1, 12.2 * M, z1], [x1, 12.2 * M, z0], [x0, 12.2 * M, z0]], 0.08, 0x86503c, { under: 0xa5613f })
  lid(755.75, 1462.7, 762.5, 1469); lid(755.75, 1469, 756.8, 1477.85)
  for (let i = 0; i < 6; i++) k.box(759.1, 7.32 * M, 1463.4 + i * 1.1, 6.7, 0.1, 0.12, deep)
  k.sign(n, n.l - 3.85, 7.62 * M, 0.075, 7.4, 0.4, 'ASU POLICE DEPARTMENT', '#eceae4', '#9d5232')
  // Glass front at the back of the corner, three wide panes with the doors in the middle, slats over them, and its steel post.
  const cuts = [0.12, 0.31 * door.l, 0.74 * door.l, door.l - 0.12], rowsUp = [0, 2.5, 4.1, 5.7, 7.3, 9.4, 11.4]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) k.glazed(door, cuts[i], cuts[i + 1], (g + rowsUp[j]) * M, (g + rowsUp[j + 1]) * M, 0.04, 0xffffff, i, j)
  for (const h of rowsUp) k.on(door, door.l / 2, (g + h) * M, 0.07, door.l, 0.07, 0.08, frame, 'ftu')
  for (const u of cuts) k.on(door, u, (g + 5.7) * M, 0.07, 0.07, 11.4 * M, 0.08, frame, 'frl')
  const c = (cuts[1] + cuts[2]) / 2; for (const u of [cuts[1] + 0.35, c, cuts[2] - 0.35]) k.on(door, u, (g + 1.2) * M, 0.075, 0.05, 2.4 * M, 0.06, frame, 'frl'); for (const s of [-1, 1]) k.on(door, c + s * 0.12, (g + 1.1) * M, 0.14, 0.03, 0.75, 0.03, 0xe5e7e8)
  for (let i = 0; i < 6; i++) k.on(door, c, (g + 2.65 + i * 0.24) * M, 0.16, cuts[2] - cuts[1], 0.06, 0.12, rust)
  k.box(756.25, ((g + 7.3) / 2) * M, 1468.3, 0.3, 7.3 * M, 0.3, deep, 0, 'fbrl')
  // West and south sides: rows of windows, the south ones under copper shades.
  strip(W, 0.7, W.l - 0.7, [[0.9, 3], [4.7, 6.7]])
  for (const [a, b] of [[767.5, 771.2], [772.3, 776], [777, 780.8], [781.9, 785.6], [787, 793.6]]) {
    const [p, q] = [U(S, a), U(S, b)].sort((i, j) => i - j), lights = [[1, 2.9], [5, 6.9], [9, 10.9]]; strip(S, p, q, lights)
    for (const [, h] of lights) k.on(S, (p + q) / 2, (g + h + 0.12) * M, 0.3, q - p + 0.15, 0.06, 0.6, rust)
  }
  // Rooftop screens, three flags, stone seats at the corner.
  const shed = (x0, z0, x1, z1, top, hex) => k.box((x0 + x1) / 2, ((13 + top) / 2) * M, (z0 + z1) / 2, x1 - x0, (top - 13) * M, z1 - z0, hex, 0, 'fbrlt')
  shed(763.6, 1471, 770.6, 1476.2, 15.2, 0xcdd6d0); shed(777, 1469.2, 784, 1471.8, 14.9, 0xd9dfcb); shed(784.8, 1471, 792, 1476, 14.9, 0xcdd6d0)
  for (const [i, hex] of [0xa63a44, 0x35508c, 0xf0b430].entries()) { const x = 768.9 - i * 1.15, z = 1460.9, y = elevation(x, z); k.post(x, z, y, y + 12 * M, 0.045, 0xd9dadb, 8); k.box(x - 0.62, y + 11.2 * M, z, 1.15, 0.72, 0.025, hex) }
  for (const [x, z] of [[764.6, 1460.4], [760.6, 1459.9], [757.4, 1461.2], [758.6, 1463.6]]) k.box(x, elevation(x, z) + 0.14, z, 0.6, 0.3, 0.34, 0xc3b9a9)
}

// Newman Center: a stucco church set at 45 degrees to the streets, its barrel roof ending in an arched brick front
// with a round window over a cloister, and a parish hall along University Drive under curved parapets.
const newman = 256984978
function newmanCenter(k, rows) {
  const tan = 0xcdb98f, red = 0xa9675a, flag = 0x9c7565, cope = 0xb98a78, frame = 0x4a3a30, base = Math.min(...rows[newman][0][1][0].map((p) => elevation(...p))), roof = 0xe6dfd0, cap = { base, roof, parapet: { h: 0.12, w: 0.3, out: 0.05, hex: cope } }
  const plain = [{ h: 0.9, mat: 'stone', hex: flag }, { mat: 'stucco', hex: tan }], S = Math.SQRT1_2, P = (s, t) => [712.9 + S * (s + t), 922.6 + S * (s - t)]
  // Dark round-headed opening with a frame: middle u, foot, springing and half width.
  const light = (e, u, y0, y1, r, { hex = 0x39434c, rim = frame, flat = 1, out = 0.03 } = {}) => {
    const arc = (q, d) => Array.from({ length: 11 }, (_, i) => [u + Math.cos((i * Math.PI) / 10) * q, y1 + Math.sin((i * Math.PI) / 10) * q * flat + d])
    k.poly(e, [[u - r - 0.07, y0], [u + r + 0.07, y0], ...arc(r + 0.07, 0)], 'paint', rim, out); k.poly(e, [[u - r, y0 + 0.05], [u + r, y0 + 0.05], ...arc(r, 0)], 'paint', hex, out + 0.02)
  }
  // Wall top that swells in a flat curve between two sides, with a brick coping.
  const swell = (e, a, b, y, rise, mat, hex, w = 0, back = 0.3) => {
    const n = 14, Y = (i) => y + rise * (1 - (2 * i / n - 1) ** 2), U = (i) => a + ((b - a) * i) / n
    k.poly(e, [[a, y - 0.02], [b, y - 0.02], ...Array.from({ length: n + 1 }, (_, i) => [U(n - i), Y(n - i) + 0.02])], mat, hex, w)
    for (let i = 0; i < n; i++) k.quad('paint', k.P(e, U(i), Y(i) + 0.02, w + 0.06), k.P(e, U(i + 1), Y(i + 1) + 0.02, w + 0.06), k.P(e, U(i + 1), Y(i + 1) + 0.02, w - back), k.P(e, U(i), Y(i) + 0.02, w - back), cope)
    const m = { ...e, a: [k.P(e, b, 0, w - back)[0], k.P(e, b, 0, w - back)[2]], t: e.t.map((v) => -v), n: e.n.map((v) => -v) }; k.poly(m, [[0, y - 0.02], [b - a, y - 0.02], ...Array.from({ length: n + 1 }, (_, i) => [b - U(i), Y(i) + 0.02])], mat, hex)
  }
  // Aisles, low sacristy strips and the clerestory under the barrel roof.
  const main = k.block(newman, [[709.5, 906.7], P(0, 8.8), P(0, -8.35), [699, 920.7], [696.8, 918.5], [696.8, 913.8], [698.2, 913.8], [698.2, 910.8], [701.5, 908.2], [704.6, 908.2], [704.6, 906.8]], 10.5, () => plain, cap)
  k.block(newman, [[696.8, 908.7], [699.3, 906.9], [704.6, 906.8], [704.6, 908.2], [701.5, 908.2], [698.2, 910.8], [698.2, 913.8], [696.8, 913.8]], 6.1, () => plain, cap)
  const h = 4.55, long = 17.6, cut = 2.6, eaves = 13.1 * M, crown = 15.2 * M, drum = [P(-0.3, h), P(-0.3, -h), P(cut - long, -h), P(-long, -h + cut), P(-long, h - cut), P(cut - long, h)]
  const nave = k.block(newman, drum, 13, () => [{ mat: 'stucco', hex: tan }], { base: 10.4 * M, roof, parapet: { h: 0.1, w: 0.3, out: 0.16, hex: cope } })
  for (const e of nave.edges) if (e.l > 12) for (let i = 0; i < 6; i++) light(e, (e.l * (i + 0.7)) / 6.4, 11 * M, 12.1 * M, 0.28)
  const n = 10, at = (i) => { const c = -1 + (2 * i) / n; return [c * (h + 0.12), eaves + (crown - eaves) * (1 - c * c)] }
  for (let i = 0; i < n; i++) { const [t0, y0] = at(i), [t1, y1] = at(i + 1), s1 = cut - long, q = (s, t, y) => { const p = P(s, t); return [p[0], y, p[1]] }; k.quad('paint', q(s1, t1, y1), q(s1, t0, y0), q(-0.2, t0, y0), q(-0.2, t1, y1), 0xd9d2c2); const f = (t) => q(-long, Math.max(-h + cut, Math.min(h - cut, t)), eaves); k.quad('paint', f(t1), f(t0), q(s1, t0, y0), q(s1, t1, y1), 0xd2cbbb) }
  // Arched brick front with its round window, between taller piers.
  const F = main.edges.reduce((a, e) => (e.n[0] > 0.6 && e.n[1] > 0.6 && e.l > a.l ? e : a), { l: 0 }), c = F.l * (F.t[0] < 0 ? 8.8 / 17.15 : 8.35 / 17.15), y0 = 6 * M, y1 = 13.7 * M
  k.face(F, c - h, c + h, y0, y1, 'brick', red, 0.12); swell(F, c - h, c + h, y1, 1.4 * M, 'brick', red, 0.12, 0.5)
  for (const s of [-1, 1]) { k.on(F, c + s * (h - 0.2), (y0 + y1 + 1.2) / 2, 0.15, 0.95, y1 + 1.2 - y0, 0.75, red, 'frltub'); k.on(F, c + s * (h - 0.2), y1 + 1.24, 0.15, 1.05, 0.1, 0.85, 0xd8c4a8) ; k.on(F, c + s * (F.l / 2 - 0.4), (y0 + 11.2 * M) / 2, 0.1, 0.7, 11.2 * M - y0, 0.5, red, 'frltub') }
  for (const [r, hex, o] of [[1.05, 0xefeadd, 0.16], [0.74, 0x3f5f74, 0.19]]) k.poly(F, Array.from({ length: 24 }, (_, i) => [c + Math.cos((i * Math.PI) / 12) * r, 11.3 * M + Math.sin((i * Math.PI) / 12) * r]), 'paint', hex, o)
  for (const [w, t] of [[1.5, 0.05], [0.05, 1.5]]) k.on(F, c, 11.3 * M, 0.2, w, t, 0.04, frame, 'f')
  // Cloister in front of it: wide flat arches on stone piers.
  const walk = k.block(newman, [[717.7, 915], [719.2, 913.5], [721.8, 913.5], [721.9, 917], [712.8, 926.3], [710.4, 928.6], P(0, -8.35), P(0, 8.8)], 6, (e) => e.l < 0.2 ? [{ type: 'none' }] : [{ h: 1.5, mat: 'stone', hex: flag }, { mat: 'stucco', hex: tan }], cap)
  for (const e of walk.edges) if (e.l > 2.4 && (e.n[0] > 0.3 || e.n[1] > 0.3)) { const m = Math.max(1, Math.round(e.l / 4.2)), b = e.l / m; for (let i = 0; i < m; i++) { light(e, (i + 0.5) * b, base - 0.1, base + 2.4 * M, b * 0.36, { hex: 0x4b4238, rim: 0xb7a37c, flat: 0.35 }); k.on(e, (i + 0.5) * b, base + 1.1 * M, 0.06, 0.9, 2.2 * M, 0.03, 0x5a3c2c, 'f') } }
  // Parish hall, its street front in three swelling sections with brick piers and a small arched portico.
  const hall = k.block(newman, [[696.1, 921.9], [697.7, 921.9], [699, 920.7], P(0, -8.35), [710.4, 928.6], [712.8, 926.3], [716, 929.3], [716, 930.8], [714.7, 930.8], [714.7, 935.3], [716.5, 935.3], [716.5, 936.7], [710.4, 936.7], [710.4, 935.8], [702.6, 935.8], [702.6, 936.7], [696.2, 936.7]], 7, () => plain, cap)
  for (const e of hall.edges) {
    if (e.l < 4) continue
    const south = e.n[1] > 0.9
    if (south) swell(e, 0, e.l, 7.1 * M, 1 * M, 'stucco', tan, 0.01)
    if (south && e.l > 7) { // portico over the hall door
      const u = e.l / 2, w = 1.35, y = base + 4.4 * M; k.on(e, u, (base + y) / 2, 0.55, 2 * w, y - base, 1.1, red, 'frl'); swell(e, u - w, u + w, y, 0.55, 'brick', red, 1.1, 1.1); light(e, u, base + 0.5, base + 2.9 * M, 0.85, { flat: 0.3, out: 1.12 })
      for (const s of [-1, 1]) { light(e, u + s * 2.4, base + 0.2, base + 2.5 * M, 0.34); k.on(e, u + s * (e.l / 2 - 0.35), (base + 7.6 * M) / 2, 0.25, 0.75, 7.6 * M - base, 0.6, red, 'frltu'); k.on(e, u + s * (e.l / 2 - 0.35), 7.65 * M, 0.25, 0.86, 0.1, 0.7, 0xd8c4a8) }
    } else if (south || e.n[0] < -0.9) { const m = Math.max(2, Math.round(e.l / (south ? 1.5 : 3))); for (let i = 0; i < m; i++) { const u = ((i + 0.5) * e.l) / m; light(e, u, base + 1.2 * M, base + 2.9 * M, 0.42); south && k.on(e, u, base + 3.95 * M, 0.08, 0.2, 0.14, 0.14, 0xe2dccd) } }
  }
  // Chapel at the east end with its arched brick front.
  k.block(newman, [[714.7, 930.8], [719.8, 930.8], [719.9, 935.3], [714.7, 935.3]], 8.2, () => plain, cap)
  const end = k.block(newman, [[719.8, 931.3], [721.3, 931.3], [721.3, 934.9], [719.8, 934.9]], 9.6, (e) => [{ mat: 'brick', hex: red }], { ...cap, parapet: { h: 0.02, hex: cope } }).edges.find((e) => side(e) === 'E')
  swell(end, 0, end.l, 9.6 * M, 1.3 * M, 'brick', red, 0.01, 1.5); k.on(end, end.l / 2, base + 3.6 * M, 0.02, 1.2, 3.4 * M, 0.06, frame, 'f'); k.pane(end, end.l / 2, base + 3.6 * M, 0.06, 1.05, 3.2 * M)
}

// Institute of Religion. Aerial of June 2025: a long hipped roof in blue-grey metal, lower hipped
// pavilions at both ends and flat white wings. Street photo of 2013: brown block in fine bands, deep
// flat eaves and tall dark windows between block piers.
const institute = 221569491
function religion(k, rows) {
  const id = institute, g = Math.max(...rows[id][0][1][0].map((p) => elevation(...p))), block = 0x9a8470, dark = 0x7d6a5a, metal = 0x8d9aa3, pale = 0xd8d2c6, bronze = 0x3a3430
  const bands = { every: 0.62, h: 0.05, out: 0.02, gap: 0, hex: 0x6f5e50 }
  const wall = { mat: 'splitblock', hex: block, louvres: bands }
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  const bay = { type: 'open', mat: 'splitblock', hex: block, bay: 2.7, storey: 5.9, margin: 0.5, win: { w: 1.9, h: 4.6, sill: 0.5, in: 0.7, cols: 2, rows: [0.3, 0.72], frame: bronze, reveal: dark, tint: 0x9aa4a8 } }
  const low = { type: 'open', mat: 'splitblock', hex: block, bay: 4.4, storey: 7, margin: 0.8, win: { w: 1.6, h: 3.4, sill: 1, in: 0.4, cols: 2, rows: [0.7], frame: bronze, reveal: dark } }
  // Flat wings north and south, each with a tall porch in the middle.
  for (const [r, h] of [[rect(1048, 1152.4, 1078, 1159.4), 8.8], [rect(1046.4, 1171, 1077.7, 1178.6), 8.8], [rect(1059.7, 1150.5, 1065.9, 1153), 9.4], [rect(1060.2, 1178, 1065.8, 1180.8), 9.4]])
    for (const e of volume(k, id, r, g, 0, h, (e) => (e.l > 20 ? low : wall), { sunk: true, roof: 0xf0eee8, rim: { h: 0.5, w: 0.3, out: 0.18, hex: pale } })) { if (e.l > 20) k.on(e, e.l / 2, g + 1.1 * M, 0.05, e.l, 0.2, 0.12, dark) }
  // Hipped halls. The eave is a broad flat metal edge.
  const hall = (x0, z0, x1, z1, h, rise, out, side) => {
    volume(k, id, rect(x0, z0, x1, z1), g, 0, h, side, { sunk: true, roof: metal })
    const y = g + h * M, X0 = x0 - out, Z0 = z0 - out, X1 = x1 + out, Z1 = z1 + out, d = (Z1 - Z0) / 2, m = (Z0 + Z1) / 2, r = rise * M
    k.box((X0 + X1) / 2, y + 0.11, m, X1 - X0, 0.26, Z1 - Z0, 0xc9c6bd)
    const c = [[X0, y + 0.25, Z0], [X1, y + 0.25, Z0], [X1, y + 0.25, Z1], [X0, y + 0.25, Z1]], A = [X0 + d, y + r, m], B = [X1 - d, y + r, m]
    const [p, q] = A[0] <= B[0] ? [A, B] : [[(X0 + X1) / 2, y + r, m], [(X0 + X1) / 2, y + r, m]]
    k.quad('paint', c[3], c[2], q, p, 0x97a4ad); k.quad('paint', c[1], c[0], p, q, 0x85929b); k.quad('paint', c[2], c[1], q, q, 0xa3b0b8); k.quad('paint', c[0], c[3], p, p, 0x85929b)
    // Standing seams.
    for (let x = X0 + 0.8; x < X1; x += 0.8) { const t = Math.min(1, Math.min(x - X0, X1 - x) / d); for (const s of [-1, 1]) { const a = [x, y + 0.27, m + s * d], b = [x, y + 0.27 + (r - 0.25) * t, m + s * d * (1 - t)], w = 0.03; const v = [[a[0] - w, a[1] + 0.02, a[2]], [a[0] + w, a[1] + 0.02, a[2]], [b[0] + w, b[1] + 0.02, b[2]], [b[0] - w, b[1] + 0.02, b[2]]]; s > 0 ? k.quad('paint', ...v, 0x7f8c95) : k.quad('paint', v[1], v[0], v[3], v[2], 0x7f8c95) } }
  }
  hall(1047.4, 1159.6, 1079.6, 1172, 10.7, 3.2, 0.7, (e) => (e.l < 20 ? wall : { ...wall, louvres: bands }))
  hall(1079.6, 1160.8, 1087.4, 1170.8, 5.9, 2.3, 0.95, (e) => (side(e) === 'W' ? wall : bay))
  hall(1037.7, 1160.8, 1047.4, 1170.8, 5.9, 2.3, 0.95, (e) => (side(e) === 'E' ? wall : bay))
}

// Garage beside it. Pale concrete decks between brown block piers at the corners, a block lift tower
// on the south walk and steel stairs in the cut corners.
const garage = 221569492
function terrace(k, rows) {
  const block = 0x94796a, cast = 0xc6b9a6
  each([garage], rows, (row) => k.tower(row, (e) => e.l < 6 ? [{ mat: 'splitblock', hex: block }] : [{ type: 'open', mat: 'concrete', hex: cast, bay: 8, storey: 3.2, margin: 0.4, win: { w: 7.6, h: 1.75, sill: 1.05, in: 1.4, bar: 0.02, frame: 0x55504a, tint: 0x24221f, reveal: 0x8d8372 }, bands: { at: 'base', h: 0.12, out: 0.04, hex: 0xa3917f } }],
    { roof: 0xc2bdb4, storey: 3.2, parapet: { h: 1, w: 0.25, hex: cast }, plant: { mat: 'splitblock', hex: block } }))
  for (const e of k.edges) if (e.id === garage && !e.level && e.l > 20) for (const u of [2.1, e.l - 2.1]) { k.on(e, u, (e.y0 + e.y1) / 2 + 0.3, 0.06, 4.2, e.y1 - e.y0 + 1.2, 0.5, block, 'frltu'); for (let y = e.y0 + 0.5; y < e.y1 + 0.8; y += 0.55) k.on(e, u, y, 0.32, 4.2, 0.05, 0.03, 0x7a6256, 'f') }
  // Flights of steel stairs in the notched corners.
  const g = Math.max(...rows[garage][0][1][0].map((p) => elevation(...p))), steel = 0x6f6a66
  for (const [x, z] of [[1087.2, 1140.6], [1036.6, 1140.6]]) for (let j = 0; j < 3; j++) {
    const y = g + j * 3.2 * M
    for (let i = 0; i < 9; i++) k.box(x - 1.5 + i * 0.34, y + 0.1 + (i * 3.2 * M) / 9, z + (j % 2 ? 0.7 : -0.7), 0.34, 0.08, 1.1, steel)
    k.box(x + 1.6, y + 3.2 * M, z, 0.9, 0.1, 2.8, steel); for (const s of [-1, 1]) k.box(x + s * 1.9, y + 1.6 * M, z + 1.3, 0.1, 3.2 * M, 0.1, steel)
  }
}

// Apartment slab at Veterans Way: grey panels and a curved green-glass end with a pool deck on top.
const slab = 872138143
function veterans(k, rows) {
  each([slab], rows, (row) => k.tower(row, (e) => {
    const curve = Math.max(e.a[0], e.d[0]) < 1034 && Math.max(e.a[1], e.d[1]) < 828
    if (curve) return [{ type: 'curtain', col: 1.6, storey: 3.2, lines: [0.7], tint: 0xb9e0d8, frame: 0x59706c }]
    if (e.l < 1.4) return [{ mat: 'panel', hex: 0x77797c }]
    return [{ type: 'open', mat: 'panel', hex: e.l > 20 ? 0xd9d4ca : 0x8b8d90, bay: 3.6, storey: 3.2, win: { w: 2, h: 2, sill: 0.6, in: 0.25, cols: 2, frame: 0x3b3e42 }, fins: { every: 10.8, w: 0.6, out: 0.35, hex: 0x6a7276 } }]
  }, { roof: 0xeeeae0, storey: 3.2, parapet: { h: 0.9, w: 0.3, out: 0.08, hex: 0x6a7276 }, plant: { mat: 'ribbed', hex: 0x9a9c9e } }))
}

// Art Warehouse. Photo: rose-tan stucco under a deep band of brown ribbed metal, with flat piers.
const warehouse = 28822381
function artWarehouse(k, rows) {
  each([warehouse], rows, (row) => k.tower(row, (e) => [{ h: 3.4, mat: 'stucco', hex: 0xc9a78e, fins: { every: 7.5, w: 0.5, out: 0.15, hex: 0x8a5f4c } }, { mat: 'panel', hex: 0x7d6357 }],
    { roof: 0xe8dfcf, storey: 3.4, parapet: { h: 0.3, w: 0.3, out: 0.12, hex: 0x6a5348 }, plant: { mat: 'panel', hex: 0x9a9088 } }))
  for (const e of k.edges) if (e.id === warehouse && e.l > 4) for (let y = e.y0 + 3.4 * M + 0.15; y < e.y1; y += 0.3) k.on(e, e.l / 2, y, 0.1, e.l, 0.13, 0.12, 0x86695a)
}

// Old St. Mary's Church, 1903. Photo: orange brick on a dark stone foot, a square bell tower with a
// slate spire and white cross over the south door, a round window and arched side windows.
const church = 1124031071
function stMary(k, rows) {
  const brick = 0xb5714b, slate = 0x4d4f57, stone = 0x6d5548, glass = 0x2f3a48
  for (const row of rows[church]) {
    const g = Math.min(...row[1][0].map((p) => elevation(...p))), y = g - 0.3, eave = g + 5.95, ridge = g + 9.05, x0 = 725.6, x1 = 733.75, z0 = 916.35, z1 = 931.75, xm = (x0 + x1) / 2
    const wall = (a, d) => { const l = Math.hypot(d[0] - a[0], d[1] - a[1]), t = [(d[0] - a[0]) / l, (d[1] - a[1]) / l]; return { a, d, l, t, n: [-t[1], t[0]], i: 0, ring: 0, id: church, y0: y, y1: eave } }
    const arch = (e, u, y0, w, h, hex = glass, o = 0.05) => { // round-headed opening with a brick hood
      k.face(e, u - w / 2, u + w / 2, y0, y0 + h, 'paint', hex, o)
      for (let i = 0; i < 8; i++) { const A = (i * Math.PI) / 8, B = ((i + 1) * Math.PI) / 8, f = (t, r, q) => k.P(e, u + Math.cos(t) * r, y0 + h + Math.sin(t) * r, q), m = k.P(e, u, y0 + h, o); k.quad('paint', m, f(A, w / 2, o), f(B, w / 2, o), f(B, w / 2, o), hex); k.quad('paint', f(A, w / 2, o + 0.05), f(A, w / 2 + 0.2, o + 0.05), f(B, w / 2 + 0.2, o + 0.05), f(B, w / 2, o + 0.05), 0x9a5a3c) }
      for (const s of [-1, 1]) k.on(e, u + s * w / 2, y0 + h / 2, o + 0.03, 0.07, h, 0.06, 0xe9dfcc); k.on(e, u, y0 - 0.05, 0.1, w + 0.3, 0.12, 0.25, 0xcdbda2)
    }
    const S0 = wall([x0, z1], [x1, z1]), E0 = wall([x1, z1], [x1, z0]), N0 = wall([x1, z0], [x0, z0]), W0 = wall([x0, z0], [x0, z1])
    for (const e of [S0, E0, N0, W0]) { k.face(e, 0, e.l, y, g + 0.9, 'splitblock', stone, 0.06); k.face(e, 0, e.l, g + 0.9, eave, 'brick', brick); k.on(e, e.l / 2, g + 0.95, 0.08, e.l + 0.1, 0.1, 0.16, 0xb98b62) }
    for (const e of [E0, W0]) for (let i = 0; i < 6; i++) { const u = 1.5 + (i * (e.l - 3)) / 5; arch(e, u, g + 1.6, 0.75, 1.8); if (i < 5) k.on(e, u + (e.l - 3) / 10, (g + eave) / 2, 0.14, 0.35, eave - g, 0.3, brick) }
    for (const e of [S0, N0]) { const m = k.P(e, e.l / 2, ridge, 0); k.quad('wall brick', k.P(e, 0, eave, 0), k.P(e, e.l, eave, 0), m, m, brick, [0, 0, 6, 3]); if (e === S0) for (const u of [1.35, e.l - 1.35]) arch(e, u, g + 1.6, 0.7, 1.9) }
    for (const s of [-1, 1]) { // slate roof with a small overhang
      const xe = xm + s * ((x1 - x0) / 2 + 0.35), ye = eave - 0.3, q = [[xe, ye, z1 + 0.25], [xe, ye, z0 - 0.25], [xm, ridge + 0.12, z0 - 0.25], [xm, ridge + 0.12, z1 + 0.25]]; if (s < 0) q.reverse(); k.quad('paint', ...q, slate); k.quad('paint', ...[...q].reverse().map(([a, b, c]) => [a, b - 0.12, c]), 0x7b6a5c)
    }
    // Bell tower
    const a = 728.1, b = 731.25, c = 929.9, d = 933.2, top = g + 12.1, T = [wall([a, d], [b, d]), wall([b, d], [b, c]), wall([b, c], [a, c]), wall([a, c], [a, d])]
    T.forEach((e, i) => {
      k.face(e, 0, e.l, y, g + 0.9, 'splitblock', stone, 0.06); k.face(e, 0, e.l, g + 0.9, top, 'brick', brick)
      for (const h of [6.2, 8.2, 11.8]) k.on(e, e.l / 2, g + h, 0.08, e.l + 0.2, 0.16, 0.2, 0xc58a5e); k.on(e, e.l / 2, top, 0.2, e.l + 0.6, 0.22, 0.45, 0x5a4a44)
      arch(e, e.l / 2, g + 8.9, 1.05, 1.6, 0x3a3230); for (let j = 0; j < 7; j++) k.on(e, e.l / 2, g + 9 + j * 0.24, 0.1, 1, 0.06, 0.1, 0x8a7060)
      if (i) return
      arch(e, e.l / 2, g + 6.7, 0.45, 0.7); arch(e, e.l / 2, g + 0.9, 1.3, 1.75, 0x6b2a22, 0.07); k.on(e, e.l / 2, g + 1.75, 0.12, 0.06, 1.7, 0.05, 0x3a1a16)
      for (const [r, hex, o] of [[0.75, 0x9a5a3c, 0.08], [0.52, glass, 0.12]]) for (let j = 0; j < 20; j++) { const f = (t) => k.P(e, e.l / 2 + Math.cos(t) * r, g + 5 + Math.sin(t) * r, o), m = k.P(e, e.l / 2, g + 5, o); k.quad('paint', m, f((j * Math.PI) / 10), f(((j + 1) * Math.PI) / 10), f(((j + 1) * Math.PI) / 10), hex) }
      for (let j = 0; j < 5; j++) k.box((a + b) / 2, g + 0.8 - j * 0.18 - 0.2, d + 0.3 + j * 0.32, 2.6, 0.4, 0.34, 0xe5ddcd)
      for (const s of [-1, 1]) k.box((a + b) / 2 + s * 1.45, g + 0.5, d + 1, 0.25, 1.1, 1.9, 0xf0ebe0)
    })
    const o = 0.42, p = [[a - o, d + o], [b + o, d + o], [b + o, c - o], [a - o, c - o]], m = [(a + b) / 2, (c + d) / 2], in1 = p.map(([x, z]) => [m[0] + (x - m[0]) * 0.52, m[1] + (z - m[1]) * 0.42])
    p.forEach((v, i) => { const w = p[(i + 1) % 4], A = in1[i], B = in1[(i + 1) % 4], tip = [m[0], top + 5.4, m[1]]; k.quad('paint', [v[0], top, v[1]], [w[0], top, w[1]], [B[0], top + 1.3, B[1]], [A[0], top + 1.3, A[1]], slate); k.quad('paint', [A[0], top + 1.3, A[1]], [B[0], top + 1.3, B[1]], tip, tip, slate) })
    k.box(m[0], top + 7.9, m[1], 0.1, 1.7, 0.1, 0xf2efe6); k.box(m[0], top + 8.2, m[1], 0.85, 0.1, 0.1, 0xf2efe6)
  }
}
const wiki = 'https://commons.wikimedia.org/wiki/File:'
export const buildings = [
  { ids: union, name: 'Union Tempe', match: 'photo', refs: ['https://www.smithgroup.com/projects/union-tempe'], build: unionTempe },
  { ids: [hotel], name: 'Graduate by Hilton Tempe', match: 'photo', refs: ['https://guide.michelin.com/lu/fr/hotels-stays/Tempe/graduate-tempe-9000'], build: graduate },
  { ids: [police], name: 'ASU Police Department', match: 'matched', refs: [wiki + 'Architecture,_Arizona_State_University_Police_Department_-_panoramio.jpg'], build: policeHall },
  { ids: [newman], name: 'All Saints Catholic Newman Center', match: 'photo', refs: ['https://icfmag.com/2014/05/all-saints-catholic-newman-center/'], build: newmanCenter },
  { ids: [church], name: "Old St. Mary's Church", match: 'photo', refs: ["https://en.wikipedia.org/wiki/Old_St._Mary's_Church_(Tempe,_Arizona)"], build: stMary },
  { ids: [warehouse], name: 'Art Warehouse', match: 'photo', refs: [wiki + 'Art_Warehouse_-_Arizona_State_University_-_Tempe,_AZ_-_DSC06000.JPG'], build: artWarehouse },
  { ids: [institute], name: 'Institute of Religion', match: 'approximate', refs: [], build: religion },
  { ids: [garage], name: 'Terrace Road garage', match: 'approximate', refs: [], build: terrace },
  { ids: [slab], name: 'Veterans Way apartments', match: 'approximate', refs: [], build: veterans },
]
