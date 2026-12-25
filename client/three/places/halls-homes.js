// Apartments and older halls: Vista del Sol, the Villas, Adelphi, Sonora, McClintock, Best,
// Irish and Hayden halls, plus the dining patio of the Memorial Union.
import { elevation } from '../../geo/navigation.js'
import { Kit, find, nameOf, place, clear } from './halls-kit.js'
import { Campus, M } from './campus/kit.js'
const vistas = [256986549, 256986550, 256986551, 256986552, 256986553, 256986555, 256992832, 256992834, 256992835, 256992836], centre = 256986557, villas = 712701946
const one = [257007821, 257007822, 257007823, 257007824, 257007826, 257007828], two = [257007829, 257007831, 257007832]
export const owns = [...vistas, centre, villas, ...one, ...two]
const best = [900000001, 900000002, 900000003, 900000004], irish = [900000005, 900000006, 900000007], hayden = [8, 9, 10, 11, 12, 13, 14, 15].map((i) => 900000000 + i)
// Plain blocks keep the shared wall sheets. Only Hayden Hall and Sonora are known from photos.
export const looks = [
  [new Set(hayden), 'ribbon', 0xb98a63], 
  [new Set([30408176, 958965010]), 'stucco', 0xe4dfd4, 0xb3a392], [new Set([256992837]), 'garage', 0xcfc5b6, 0x4a5260],
]
const steel = 0x55585b

function vista(root, m) {
  const k = new Campus('Vista del Sol', m), white = 0xf2e9d6, taupe = 0xcdb795, olive = 0x9a9a5c, rust = 0xc0583a, slate = 0x7d7a78
  // Projecting volumes take one colour each, chosen by position so that a volume stays whole.
  const volume = (id) => (e) => {
    const c = [e.mid[0] - e.n[0] * 1.6, e.mid[1] - e.n[1] * 1.6], q = Math.abs(Math.round(c[0] / 7) * 7 + Math.round(c[1] / 7) * 13 + (id % 5)) % 10
    const tall = id === 256986553 || id === 256986550
    const flat = id === villas // the Villas are only white panels and olive bays
    const hex = flat ? (q < 4 && e.l < 16 ? olive : 0xe9e2d6) : q < 2 && !tall ? olive : q === 2 && !tall ? rust : q < 5 ? taupe : white
    // Published photos: smooth render in cream and tan volumes, slate inner bays, paired windows in
    // shallow recesses, and a glazed ground floor under a wide white canopy on the two tall blocks.
    const rooms = { type: 'open', mat: 'stucco', hex: tall && e.l < 5 ? slate : hex, bay: 3.9, storey: 3.2, margin: 0.8, win: { w: 1.9, h: 1.6, sill: 0.85, in: 0.2, cols: 2, frame: 0x4d4a47, reveal: 0xd9cbb2 } }
    if (e.l < 2.6) return [{ mat: 'stucco', hex }]
    if (flat) return [{ ...rooms, bay: hex === olive ? 3.2 : 5.5, win: { ...rooms.win, w: hex === olive ? 1.9 : 1, h: hex === olive ? 2 : 1.6, in: hex === olive ? 0.45 : 0.15, cols: hex === olive ? 2 : 1 }, bands: { h: 0.04, out: 0.012, hex: hex === olive ? 0x7d7d49 : 0xb9b0a2, first: 1 } }]
    return tall ? [{ h: 4.6, type: 'curtain', col: 1.6, lines: [0.7], frame: 0x4d4a47, bands: { at: 'top', h: 0.45, out: 1.9, hex: 0xf4efe4 } }, rooms] : [{ ...rooms, bands: { h: 0.04, out: 0.012, hex: 0xb7a78e, first: 1 } }]
  }
  for (const id of [...vistas, villas]) for (const row of find(id)) k.tower(row, volume(id), { roof: 0xeeebe4, storey: 3.2, parapet: { h: 0.6, w: 0.3, out: 0.06, hex: 0xf4efe4 } })
  for (const e of k.edges) {
    if (e.level || e.ring) continue
    // Balconies with bar railings on the medium-width fronts.
    if (e.l > 3 && e.l < 9 && (e.i * 7 + (e.id % 11)) % 3 === 0) for (let j = 1; e.base + j * e.floor < e.y1 - 1; j++) {
      const y = e.base + j * e.floor, w = Math.min(3, e.l - 0.5)
      k.on(e, e.l / 2, y, 0.4, w, 0.12, 0.8, 0xcfc8bb)
      k.on(e, e.l / 2, y + 0.72, 0.77, w, 0.05, 0.05, steel, 'fbtu')
      for (let u = -w / 2; u <= w / 2 + 0.01; u += 0.25) k.on(e, e.l / 2 + u, y + 0.38, 0.77, 0.03, 0.66, 0.03, steel, 'fb')
      k.pane(e, e.l / 2, y + 0.82, 0.03, w * 0.6, 1.45, 'glass')
    }
  }
  // The two tall blocks face the palm walk with tall plain fins from the canopy to a thin overhanging roof.
  for (const e of k.edges) if ([256986553, 256986550].includes(e.id) && !e.level && e.l > 25) {
    const y0 = e.base + 4.6 * M, n = Math.round(e.l / 3.9)
    for (let i = 0; i <= n; i++) k.on(e, Math.min(e.l - 0.35, Math.max(0.35, i * e.l / n)), (y0 + e.y1) / 2, 0.42, 0.62, e.y1 - y0, 0.84, 0xf0e6d4, 'frl')
    k.on(e, e.l / 2, e.y1 + 0.1, 0.7, e.l + 1.2, 0.2, 1.4, 0xd9b98c, 'frltu')
  }
  // Cream shades with orange lining over the cafe tables between them.
  k.patio(1079.6, 1468, 1081, 1494, 0xe8b27c, { step: 5.2, max: 5 }); k.patio(1087.4, 1470, 1088.8, 1494, 0xe8b27c, { step: 5.2, max: 5 })
  // Community centre: rust and yellow volumes under one broad white roof.
  for (const row of find(centre)) {
    const b = k.tower(row, (e) => e.i % 3 === 1 ? { type: 'curtain', col: 1.6, lines: [0.6], frame: 0x4d4a47 } : { type: 'open', mat: 'stucco', hex: [rust, 0, rust, 0x6f8568, 0xe0a63c][e.i % 5] || rust, bay: 6, storey: 8, margin: 1, win: { w: 2, h: 1.6, sill: 3.4, in: 0.2, frame: 0x4d4a47, reveal: 0xa04a30 } }, { roof: 0xf2f0ea, tiers: [] })
    // Tall white columns stand in front of the walls and carry the roof.
    for (const e of b.edges) if (e.l > 5) for (let u = 1.2; u < e.l; u += 3.4) { const x = e.a[0] + e.t[0] * u + e.n[0] * 1.1, z = e.a[1] + e.t[1] * u + e.n[1] * 1.1; if (clear(x, z, 0.3)) k.post(x, z, elevation(x, z) - 0.05, b.main + 0.1, 0.19, 0xf4f1ea, 14) }
    k.box(1085, b.main + 0.25, 1558, 22.4, 0.4, 29.6, 0xf4f1ea); k.box(1085.6, b.main + 0.7, 1558, 5.4, 0.6, 16, 0xaeb0ac)
  }
  for (const [id, site] of [[256986549, 'VDSI'], [256986550, 'VDSJ'], [256986551, 'VDSG'], [256986552, 'VDSH'], [256986553, 'VDSK'], [256986555, 'VDSF'], [256992832, 'VDSE'], [256992834, 'VDSB'], [256992835, 'VDSD'], [256992836, 'VDSC'], [centre, 'VDSCC'], [villas, 'VVDS']]) {
    const s = place(site), f = s && k.facing([id], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site), wide: 3.4, frame: steel, canopy: rust, deep: 1.2 })
  }
  goldDome(k)
  // Square orange shades around the pool terrace.
  for (const z of [1544, 1547.4, 1550.8, 1565.5, 1568.9]) for (const x of [1058.4, 1062, 1065.6]) if (clear(x, z, 0.4)) {
    const y = elevation(x, z)
    k.post(x, z, y, y + 2.1, 0.05, steel, 5); k.lathe(x, z, [[1.55, y + 2.02], [1.55, y + 2.1], [0, y + 2.5]], 0xd07a35, 4, Math.PI / 4)
  }
  return k.build(root)
}
// The old bank dome: a faceted gold shell, open at the sides. Size and crown are from the survey.
function goldDome(k) {
  const X = 1102.2, Z = 1514.1, R = 8.5, y = elevation(X, Z), N = 10, rings = [[1, 2.35], [0.88, 3.4], [0.68, 4.35], [0.42, 5], [0.14, 5.32]]
  const P = (j, i) => { const a = ((i + (j % 2) / 2) * Math.PI * 2) / N, [r, h] = rings[j]; return [X + R * r * Math.sin(a), y + h, Z + R * r * Math.cos(a)] }
  // Every triangle becomes a shallow pyramid pressed outwards.
  const facet = (a, b, c, i) => {
    const o = [0, 1, 2].map((q) => (a[q] + b[q] + c[q]) / 3), l = Math.hypot(o[0] - X, o[1] - y + 4, o[2] - Z), d = [X, y - 4, Z], t = o.map((v, q) => v + ((v - d[q]) / l) * 0.34)
    ;[[a, b], [b, c], [c, a]].forEach(([p, q], s) => k.quad('paint', p, q, t, t, [0xb8965c, 0xa27f49, 0xcbab70][(s + i) % 3]))
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = P(j, i), b = P(j, i + 1), c = P(j + 1, i), d = P(j + 1, i + 1)
    if (j % 2) { facet(a, b, d, i); facet(a, d, c, i + 1) } else { facet(a, b, c, i); facet(b, d, c, i + 1) }
  }
  // Dark steel ring and splayed plate legs at every second corner, with open air between.
  for (let i = 0; i < N; i++) {
    const a = P(0, i), b = P(0, i + 1), c = [(a[0] + b[0]) / 2, y + 2.28, (a[2] + b[2]) / 2], t = Math.atan2(a[2] - b[2], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[2] - a[2])
    k.box(c[0], c[1], c[2], l + 0.1, 0.28, 0.2, 0x3f4449, t)
    for (let q = -2; q <= 2; q++) k.box(c[0] + Math.cos(t) * q * l / 5, y + 1.98, c[2] - Math.sin(t) * q * l / 5, 0.05, 0.4, 0.05, 0x3f4449, t, 'fbrl')
    if (i % 2) continue
    const w = Math.atan2(a[0] - X, a[2] - Z), ox = Math.sin(w), oz = Math.cos(w)
    if (clear(a[0] + ox * 0.5, a[2] + oz * 0.5, 0.35)) for (const s of [-1, 1]) k.brick([a[0] + ox * 0.35, y + 1.1, a[2] + oz * 0.35], [oz * 0.09, 0, -ox * 0.09], [-ox * 0.42 + oz * s * 0.34, 1.15, -oz * 0.42 - ox * s * 0.34], [ox * 0.3, 0, oz * 0.3], 0x3f4449)
  }
}
// Published photo: grey block towers with a glass lantern under a thin dark roof, upper rooms clad in dark
// ribbed metal with a long window band beside them, and tall tan slat fences at the ground.
function adelphi(root, m) {
  const k = new Campus('Adelphi Commons', m), block = 0xab9f92, pod = 0x4f555e, trim = 0x5a4744, slat = 0xb9a488, panel = 0x9a948c
  for (const id of [...one, ...two]) for (const row of find(id)) {
    const late = two.includes(id), hex = late ? 0xc6bcad : block
    const b = k.tower(row, () => [{ type: 'none' }], { tiers: [], roof: 0xdedbd4, parapet: { h: 0.2, w: 0.7, out: 0.4, hex: 0x3f444c } })
    for (const e of b.edges) {
      const lo = b.high, hi = b.main, mid = lo + Math.min(1.9, (hi - lo) * 0.47)
      if (e.l < 2.2) { k.zone(e, lo, hi, { mat: 'block', hex }); continue }
      const n = Math.max(1, Math.round(e.l / 9)), w = e.l / n
      for (let i = 0; i < n; i++) {
        const u = i * w, tower = Math.min(3, w * 0.36), clad = tower + (w - tower) * 0.36, S = { ...e, a: [e.a[0] + e.t[0] * u, e.a[1] + e.t[1] * u], l: w }, sub = (p, q) => ({ ...S, a: [S.a[0] + S.t[0] * p, S.a[1] + S.t[1] * p], l: q - p })
        // Block tower: bare below, a strip of glass under the roof.
        k.zone(sub(0, tower), lo, hi - 0.75, { mat: 'block', hex }); k.zone(sub(0, tower), hi - 0.75, hi, { type: 'curtain', col: 2.2, frame: trim, tint: 0xb5bfc0 })
        k.zone(sub(tower, w), lo, mid, { mat: 'block', hex })
        k.zone(sub(tower, clad), mid, hi, { mat: 'paint', hex: pod, fins: { every: 0.42, w: 0.07, out: 0.09, hex: 0x3e444c } })
        k.zone(sub(clad, w), mid, hi, { type: 'curtain', col: 1.5, lines: [0.42, 0.66], frame: 0xc9c6bf, tint: 0x8f9896 })
        k.on(S, (clad + w) / 2, mid + (hi - mid) * 0.2, 0.05, w - clad - 0.1, (hi - mid) * 0.36, 0.04, panel, 'f')
        k.on(S, (tower + w) / 2, mid, 0.18, w - tower, 0.16, 0.36, pod, 'frltu')
        // Slat fence in front of the ground-floor rooms, kept tight to the wall.
        if (w > 5) for (let v = tower + 0.5; v < w - 1.6; v += 0.24) k.on(S, v, lo + 0.62, 0.3, 0.14, 1.24, 0.05, slat, 'frlt')
      }
    }
  }
  for (const site of ['ADEAB', 'ADECD', 'ADEEFG', 'ADEHJK', 'ADELM', 'ADEN', 'ADEPQR', 'ADESTU', 'ADEV']) {
    const s = place(site), f = s && k.facing([...one, ...two], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site).replace(' Ii ', ' II '), wide: 3, frame: steel, canopy: pod, deep: 1.1 })
  }
  return k.build(root)
}
// Entrances only: walls of these halls come from blocks().
function older(root, m) {
  const k = new Kit('Older halls', m), add = (ids) => { for (const id of ids) for (const [, rings] of find(id)) k.edges.push(...k.sides(rings).map((e) => Object.assign(e, { id }))) }
  add([...best, ...irish, ...hayden, 30408176, 958965010, 28822637])
  const done = new Set(), door = (ids, site, o = {}) => {
    const s = place(site), f = s && k.facing(ids, s.x, s.y)
    if (f) k.entrance(...f, { name: done.has(nameOf(site)) ? '' : nameOf(site), wide: 4, frame: 0x4a4038, canopy: 0xcfc6b8, ...o }); done.add(nameOf(site))
  }
  door([900000001], 'MB'); door([900000002], 'MB53'); door([900000003], 'MB54')
  door([900000007], 'IRISH'); door([900000005], 'IRISH152'); door([900000006], 'IRISH153')
  door([900000010], 'HAYDN', { wide: 6 }); door([900000008], 'HHW'); door([900000009], 'HHE')
  door([958965010], 'SONX')
  door([30408176], 'X39', { name: nameOf('SCD'), wide: 5 })
  // Memorial Union: glazed dining front in the west recess, under the red umbrellas seen from the air.
  const mu = k.facing([28822637], 760, 1224)
  if (mu) k.entrance(...mu, { name: 'DINING', wide: 7, high: 2.3, frame: steel, canopy: 0x8a2f3a, deep: 1.6, sign: { w: 3, h: 0.44, fg: '#f6efe2', bg: '#6d2430' } })
  k.patio(757.5, 1220, 762, 1228.4, 0xa8323a, { step: 2.4, max: 8 })
  k.patio(757, 1277.6, 781, 1281, 0xa8323a, { step: 2.7, max: 10 }); k.patio(787, 1201, 798, 1207, 0xa8323a, { step: 2.7, max: 6 })
  return k.build(root)
}
export const homes = [vista, adelphi, older]
