// Apartments and older halls: Vista del Sol, the Villas, Adelphi, Sonora, McClintock, Best,
// Irish and Hayden halls, plus the dining patio of the Memorial Union.
import { elevation } from '../../geo/navigation.js'
import { Kit, find, nameOf, place, clear } from './halls-kit.js'
const vistas = [256986549, 256986550, 256986551, 256986552, 256986553, 256986555, 256992832, 256992834, 256992835, 256992836], centre = 256986557, villas = 712701946
const one = [257007821, 257007822, 257007823, 257007824, 257007826, 257007828], two = [257007829, 257007831, 257007832]
export const owns = [...vistas, centre, villas, ...one, ...two]
const best = [900000001, 900000002, 900000003, 900000004], irish = [900000005, 900000006, 900000007], hayden = [8, 9, 10, 11, 12, 13, 14, 15].map((i) => 900000000 + i)
// Plain blocks keep the shared wall sheets. Only Hayden Hall and Sonora are known from photos.
export const looks = [
  [new Set(hayden), 'ribbon', 0xb98a63], [new Set(best), 'slots', 0xb98d6d], [new Set(irish), 'punched', 0xb07f66],
  [new Set([30408176, 958965010]), 'stucco', 0xe4dfd4, 0xb3a392], [new Set([256992837]), 'garage', 0xcfc5b6, 0x4a5260], [new Set([56414]), 'punched', 0xb9967c],
]
const steel = 0x55585b

function vista(root, m) {
  const k = new Kit('Vista del Sol', m), white = 0xe6e1d7, taupe = 0xb9ab99, olive = 0x8b8b55, rust = 0xa85a42
  // Projecting volumes take one colour each, chosen by position so that a volume stays whole.
  const volume = (id) => (e) => {
    const c = [e.mid[0] - e.n[0] * 1.6, e.mid[1] - e.n[1] * 1.6], q = Math.abs(Math.round(c[0] / 7) * 7 + Math.round(c[1] / 7) * 13 + (id % 5)) % 10
    const tall = id === 256986553 || id === 256986550
    return { style: 'stucco', wall: q < 2 && !tall ? olive : q === 2 && !tall ? rust : q < 5 ? taupe : white, foot: 1, footWall: tall ? 0x8c8378 : undefined }
  }
  for (const id of [...vistas, villas]) for (const row of find(id)) k.raise(row, volume(id), { roof: 0xeeebe4, floor: 2.05, bay: 2 })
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
  // Community centre: rust and yellow volumes under one broad white roof.
  for (const row of find(centre)) {
    const b = k.raise(row, (e) => e.i % 3 === 1 ? { style: 'curtain', wall: 0xb9c6c8 } : { style: 'stucco', wall: e.i % 3 ? 0xd9a53f : rust }, { roof: 0xf2f0ea, tiers: [] })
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
    ;[[a, b], [b, c], [c, a]].forEach(([p, q], s) => k.quad('paint', p, q, t, t, [0xd9b160, 0xc99d4b, 0xe6c47a][(s + i) % 3]))
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = P(j, i), b = P(j, i + 1), c = P(j + 1, i), d = P(j + 1, i + 1)
    if (j % 2) { facet(a, b, d, i); facet(a, d, c, i + 1) } else { facet(a, b, c, i); facet(b, d, c, i + 1) }
  }
  for (let i = 0; i < N; i++) { const [x, , z] = P(0, i), a = Math.atan2(x - X, z - Z); if (clear(x, z, 0.3)) k.box(x, y + 1.17, z, 0.5, 2.4, 0.36, 0xcfc7b9, a) }
}
function adelphi(root, m) {
  const k = new Kit('Adelphi Commons', m), block = 0x9a9086, pod = 0x59626e
  // The short teeth along each bar are the metal-clad rooms. The bars behind are block.
  for (const id of [...one, ...two]) for (const row of find(id)) k.raise(row, (e) => {
    const tooth = one.includes(id) && e.l < 8 && row[1][0].length > 8
    return tooth ? { style: 'stucco', wall: pod } : e.l > 14 ? { style: 'gallery', wall: two.includes(id) ? 0xc9c0b2 : 0xb8a994 } : { style: 'slots', wall: two.includes(id) ? 0xcfc7ba : block }
  }, { roof: 0xdedbd4, floor: 2, tiers: [] })
  for (const e of k.edges) if (e.look.wall === pod) for (let u = 0.2; u < e.l; u += 0.5) k.on(e, u, (e.base + 1.9 + e.y1) / 2, 0.06, 0.08, e.y1 - e.base - 1.9, 0.12, 0x474f5a, 'frl')
  for (const site of ['ADEAB', 'ADECD', 'ADEEFG', 'ADEHJK', 'ADELM', 'ADEN', 'ADEPQR', 'ADESTU', 'ADEV']) {
    const s = place(site), f = s && k.facing([...one, ...two], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site).replace(' Ii ', ' II '), wide: 3, frame: steel, canopy: pod, deep: 1.1 })
  }
  return k.build(root)
}
// Entrances only: walls of these halls come from blocks().
function older(root, m) {
  const k = new Kit('Older halls', m), add = (ids) => { for (const id of ids) for (const [, rings] of find(id)) k.edges.push(...k.sides(rings).map((e) => Object.assign(e, { id }))) }
  add([...best, ...irish, ...hayden, 56414, 30408176, 958965010, 28822637])
  const done = new Set(), door = (ids, site, o = {}) => {
    const s = place(site), f = s && k.facing(ids, s.x, s.y)
    if (f) k.entrance(...f, { name: done.has(nameOf(site)) ? '' : nameOf(site), wide: 4, frame: 0x4a4038, canopy: 0xcfc6b8, ...o }); done.add(nameOf(site))
  }
  door([900000001], 'MB'); door([900000002], 'MB53'); door([900000003], 'MB54')
  door([900000007], 'IRISH'); door([900000005], 'IRISH152'); door([900000006], 'IRISH153')
  door([900000010], 'HAYDN', { wide: 6 }); door([900000008], 'HHW'); door([900000009], 'HHE')
  door([56414], 'MCL'); door([958965010], 'SONX')
  door([30408176], 'X39', { name: nameOf('SCD'), wide: 5 })
  // Memorial Union: glazed dining front in the west recess, under the red umbrellas seen from the air.
  const mu = k.facing([28822637], 760, 1224)
  if (mu) k.entrance(...mu, { name: 'DINING', wide: 7, high: 2.3, frame: steel, canopy: 0x8a2f3a, deep: 1.6, sign: { w: 3, h: 0.44, fg: '#f6efe2', bg: '#6d2430' } })
  k.patio(757.5, 1220, 762, 1228.4, 0xa8323a, { step: 2.4, max: 8 })
  k.patio(757, 1277.6, 781, 1281, 0xa8323a, { step: 2.7, max: 10 }); k.patio(787, 1201, 798, 1207, 0xa8323a, { step: 2.7, max: 6 })
  return k.build(root)
}
export const homes = [vista, adelphi, older]
