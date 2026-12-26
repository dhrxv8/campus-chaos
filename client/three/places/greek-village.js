import * as T from 'three'
import { contains } from '../../geo/navigation.js'
import { villageWalls } from '../../geo/plazas.js'
import { nameOf, marks } from '../../geo/names.js'
import { rng } from '../../core/config.js'
import { Kit, Atlas, at, shift, spin, turned, edges, windowAt, doorAt, railing, nearOnly } from './town-kit.js'
import * as prop from './town-props.js'
// Greek Leadership Village: 27 connected chapter houses in four rows, two courtyards and a
// community center. Rows, roof heights, porch canopies, lawns and pavilions follow the lidar scan and
// the June 2025 aerial photo. Outside walls follow November 2025 street photos: joined stucco boxes in
// rust, taupe, grey and cream with small paired windows, behind a tan wall with rust-red gates.
// The court side and all chapter names are invented.
export const rows = [942207801, 942159630, 942159631, 942159632], hall = 909817872
export const ids = [...rows, hall]
const red = 0x7c4a3a, bronze = 0x37302d, pale = 0xe9dfcd
// [walls are brick, wall, bay, accent]
const looks = [
  [1, 0xf2d2c4, 0xd9c5a4, 0x274b5c], [0, 0xd3bd9a, 0x9d5b41, 0x7a2430], [1, 0xb99a8f, 0xe5dcca, 0xb98427], [0, 0xb8805f, 0xe2d3b8, 0x2f5a4a],
  [1, 0xf5d9b8, 0x6d7a80, 0x8b2f3c], [0, 0xe4d9c4, 0xa7674a, 0x33485e], [1, 0xd8b0a0, 0xc9a25e, 0x3f3a5c], [0, 0x9aa18f, 0xe8dfcc, 0x9a4a2c],
]
const banners = ['TACO TUESDAY\nEVERY DAY', 'QUIET HOURS\nARE A MYTH', 'FREE\nHIGH FIVES', 'NAP SQUAD\nTRYOUTS', 'CEREAL\nIS A SOUP', 'WE HAVE\nSNACKS', 'CAR WASH\nSATURDAY', 'CHILI\nCOOK-OFF', 'BRING BACK\nOUR COUCH']
// Two stucco boxes for each house: [colour, step forward, height above the roof line].
const boxes = [
  [[0xa57b69, 0.42, 0.5], [0xc0c4c8, 0, 0]], [[0xa8988b, 0.3, 0.1], [0x9c6f5e, 0, 0.45]], [[0xd8cfbf, 0, 0], [0xac8573, 0.42, 0.35]], [[0xb4b8be, 0.36, 0.55], [0xad9c8c, 0, 0]],
  [[0x99685a, 0, 0.3], [0xb8a897, 0.42, 0.05]], [[0xccc3b4, 0.3, 0.45], [0xa57b69, 0, 0]], [[0xa8988b, 0, 0], [0xc6cad0, 0.4, 0.5]], [[0xad8674, 0.42, 0.1], [0xd5ccbc, 0, 0.4]],
]
const css = (hex) => '#' + hex.toString(16).padStart(6, '0')
function signs() {
  const out = []
  Object.entries(marks).forEach(([id, mark], i) => {
    const [, , , accent] = looks[(i * 3) % 8], hex = '#' + accent.toString(16).padStart(6, '0')
    out.push({ id: 'm' + id, w: 512, h: 80, glow: 1, paint(c, w, h) {
      c.fillStyle = hex; c.fillRect(0, 0, w, h); c.strokeStyle = '#f7e6bd'; c.lineWidth = 4; c.strokeRect(7, 7, w - 14, h - 14)
      c.fillStyle = '#fff3d2'; c.font = 'bold 58px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(mark, w / 2, h / 2 + 3, w - 50)
    } })
  })
  Object.keys(marks).forEach((id, i) => out.push({ id: 'n' + id, w: 512, h: 48, glow: 0.55, paint(c, w, h) {
    c.fillStyle = '#31201f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3e4c4'; c.font = '600 30px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(nameOf(id).toUpperCase(), w / 2, h / 2 + 2, w - 30)
  } }))
  Object.keys(marks).forEach((id, i) => i % 3 === 0 && out.push({ id: 'b' + id, w: 128, h: 320, glow: 0.12, paint(c, w, h) {
    const [, , , accent] = looks[(i * 3 + 1) % 8], hex = '#' + accent.toString(16).padStart(6, '0')
    c.fillStyle = '#f4ead5'; c.fillRect(0, 0, w, h); c.fillStyle = hex; c.fillRect(0, 0, w, 64); c.fillRect(0, h - 40, w, 40)
    c.beginPath()
    if (i % 3 === 0) for (let q = 0; q < 10; q++) { const a = (q * Math.PI) / 5 - 1.57, r = q % 2 ? 20 : 48; c.lineTo(64 + Math.cos(a) * r, 150 + Math.sin(a) * r) }
    else if (i % 3 === 1) { c.moveTo(64, 96); c.lineTo(112, 150); c.lineTo(64, 206); c.lineTo(16, 150) }
    else c.arc(64, 150, 46, 0, 7)
    c.fill(); c.fillStyle = '#f4ead5'; c.font = 'bold 60px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(marks[id][0], 64, 152, 80); c.fillText(marks[id][0], 64, 34, 80)
    c.fillStyle = hex; c.font = '800 19px Arial,sans-serif'; c.fillText('EST. ' + (1931 + i * 3), 64, 234, 110); c.fillText('GOOD VIBES', 64, 258, 112)
  } }))
  // Plain letters fixed high on the box, painted on its own colour.
  Object.keys(marks).forEach((id, i) => out.push({ id: 'g' + id, w: 160, h: 60, paint(c, w, h) {
    const [hex] = boxes[(i * 3) % 8][boxes[(i * 3) % 8][0][2] >= boxes[(i * 3) % 8][1][2] ? 0 : 1]
    c.fillStyle = css(hex); c.fillRect(0, 0, w, h); c.fillStyle = '#efe9de'; c.font = 'bold 48px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(marks[id].split(' ')[0], w / 2, h / 2 + 3, w - 20)
  } }))
  banners.forEach((text, i) => out.push({ id: 'cloth' + i, w: 384, h: 160, glow: 0.1, paint(c, w, h) {
    c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h); c.fillStyle = ['#a02c3c', '#24557a', '#3b6b3f'][i % 3]; c.font = '900 54px "Comic Sans MS",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    text.split('\n').forEach((t, j) => c.fillText(t, w / 2, 48 + j * 64, w - 30))
  } }))
  out.push({ id: 'hall', w: 1536, h: 80, glow: 1, paint(c, w, h) {
    c.fillStyle = '#5a1c28'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff1cf'; c.font = 'bold 66px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nameOf('GLVCC').toUpperCase(), w / 2, h / 2 + 4, w - 60)
  } })
  return out
}
// Project every house on the long axis of its row, then cut the row half way between neighbours.
function houses(ring, sites) {
  let l = 0, ux = 1, uz = 0
  ring.forEach((a, i) => ring.forEach((d) => { const q = Math.hypot(d[0] - a[0], d[1] - a[1]); if (q > l) { l = q; ux = (d[0] - a[0]) / q; uz = (d[1] - a[1]) / q } }))
  let best = 0
  ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length], q = Math.hypot(d[0] - a[0], d[1] - a[1]); if (q > best && Math.abs((d[0] - a[0]) * ux + (d[1] - a[1]) * uz) > q * 0.9) { best = q; ux = (d[0] - a[0]) / q; uz = (d[1] - a[1]) / q } })
  const along = (x, z) => x * ux + z * uz
  const list = sites.filter((s) => contains(s[3], s[4], [ring])).map((s) => ({ id: s[0], t: along(s[3], s[4]), door: [s[5], s[6]] })).sort((a, b) => a.t - b.t)
  // Site points of building C are not evenly spread. Share the row length out in order.
  const ts = ring.map((p) => along(...p)), lo = Math.min(...ts), hi = Math.max(...ts), cuts = [lo]
  for (let i = 1; i < list.length; i++) cuts.push(((list[i - 1].t + list[i].t) / 2 + lo + ((hi - lo) * i) / list.length) / 2)
  cuts.push(hi)
  return { along, list, cuts, ux, uz }
}
export function village(root, { geo, elevation, m }) {
  const atlas = new Atlas(2048, signs()), k = new Kit(root, m, 'Greek village', atlas), fine = new Kit(root, m, 'Greek village yard', atlas)
  const sites = geo.sites.filter((s) => /^GLV\d/.test(s[0])), number = Object.keys(marks), r = rng(7)
  const site = (f) => { const y = elevation(f.ox, f.oz); return { ...f, oy: y } }
  const clear = (x, z, d) => !sites.some((s) => Math.hypot(s[5] - x, s[6] - z) < d)
  for (const id of rows) {
    const ring = geo.buildings.find((b) => b[0] === id)[1][0], { along, list, cuts, ux, uz } = houses(ring, sites)
    const ground = Math.max(...ring.map((p) => elevation(...p))), low = Math.min(...ring.map((p) => elevation(...p))), H = 2.1, top = 10.32 - ground
    k.cap('roof', [ring], ground + top, 0xe9e5da)
    // Rooftop units, one or two per house, in from the edge.
    list.forEach((h, i) => { for (const s of [-0.24, 0.2]) { const t = cuts[i] + (cuts[i + 1] - cuts[i]) * (0.5 + s), c = ring.reduce((q, p) => [q[0] + p[0] / ring.length, q[1] + p[1] / ring.length], [0, 0]), d = t - along(...c), x = c[0] + ux * d, z = c[1] + uz * d
      if (contains(x, z, [ring])) prop.unit(k, turned(x, ground + top, z, Math.atan2(-uz, ux)), 1.1, 0.8, 0.6) } })
    edges([ring], (f0, l) => {
      const mid = along(f0.ox, f0.oz), dir = f0.ux * ux + f0.uz * uz
      const run = Math.abs(dir) > 0.8
      const parts = []
      if (run) list.forEach((h, i) => { const a = (cuts[i] - mid) / dir, b = (cuts[i + 1] - mid) / dir, p = Math.max(-l / 2, Math.min(a, b)), q = Math.min(l / 2, Math.max(a, b)); if (q - p > 0.05) parts.push([h, i, p, q]) })
      else { const i = Math.max(0, cuts.findIndex((c, j) => j && c >= mid - 0.4) - 1); parts.push([list[i], i, -l / 2, l / 2]) }
      for (const [h, i, p, q] of parts) {
        const w = q - p, f = shift({ ...f0, oy: ground }, (p + q) / 2, 0, 0), n = number.indexOf(h.id)
        const street = f.nx * (h.door[0] - f.ox) + f.nz * (h.door[1] - f.oz) > 0
        house(f, w, n, h, run ? ((id === 942159630) === street ? 'court' : 'street') : 'end', top, low - ground - 0.4, H, dir)
      }
    })
  }
  function house(f, w, n, h, side, top, below, H, dir) {
    const pair = boxes[(n * 3) % 8], accent = looks[(n * 3) % 8][3]
    // One box wall with everything on it. x is its middle, z how far it steps forward.
    const wall = (x, bw, [hex, z, up], j0, kind) => {
      const t = top + up
      if (z) k.box('solid', f, x, below, z / 2, bw, t - below, z, hex, { under: false }); else k.panel('solid', f, x, below, 0, bw, t - below, hex)
      if (up) k.box('solid', f, x, top - 0.02, z - 0.3, bw, up + 0.02, 0.6, hex, { back: true })
      k.box('solid', f, x, t - 0.05, z - 0.06, bw + 0.04, 0.07, 0.2, 0xd9d2c6, { back: true })
      // Score lines in the stucco at each floor.
      for (let j = 1; j < 4; j++) k.panel('solid', f, x, j * H - 0.05, z + 0.006, bw, 0.035, hex === 0xd8cfbf ? 0xbfb196 : 0x8f7767)
      for (let j = j0; j < 4; j++) {
        const y = j * H + 0.72, lit = ((n * 5 + j * 3) % 5) < 2
        if (kind === 0) { // small square windows in pairs, some in rust frames, some under a hood
          const gap = Math.min(0.62, bw * 0.24)
          for (const e of bw > 1.7 ? [-1, 1] : [0]) {
            if ((n + j) % 4 === 1) k.box('solid', f, x + e * gap, y - 0.09, z + 0.07, 0.86, 0.98, 0.16, 0x84503f)
            windowAt(k, f, x + e * gap, y, 0.62, 0.78, { trim: (n + j) % 4 === 1 ? 0x84503f : 0xe8e3da, z: z + ((n + j) % 4 === 1 ? 0.15 : 0), lit: lit && e > 0, cols: 2 })
            if ((n + j) % 4 === 3) k.box('solid', f, x + e * gap, y + 0.86, z + 0.14, 0.92, 0.07, 0.3, 0xa8988b)
          }
        } else if (kind === 1) { // one high slot
          windowAt(k, f, x, y + 0.42, Math.min(1.25, bw * 0.5), 0.26, { trim: 0x5d5048, z, cols: 1 })
          if ((n + j) % 2) windowAt(k, f, x + bw * 0.26, y - 0.1, 0.5, 0.78, { trim: 0xe8e3da, z, lit, cols: 1 })
        } else for (const e of [-1, 1]) windowAt(k, f, x + e * bw * 0.23, y - 0.12, 0.72, 0.98, { trim: 0xe8e3da, z, lit: lit && e < 0, cols: 2 })
      }
    }
    if (side === 'end' || w < 5) {
      const [a, b] = pair, c = side === 'end' && w > 7
      if (!c) { wall(0, w, [a[0], 0, a[2]], 0, w < 2 ? 3 : 0); return }
      wall(-w * 0.25, w * 0.5, [a[0], 0, 0.2], 0, 1); wall(w * 0.25, w * 0.5, [b[0], 0.2, 0], 0, 0)
      return
    }
    // The first box is on the same half of the house on both sides of the row.
    const s = dir < 0 ? 1 : -1, wide = w * (0.44 + (n % 3) * 0.06)
    const A = { x: s * (w / 2 - wide / 2), w: wide }, B = { x: -s * (w / 2 - (w - wide) / 2), w: w - wide }
    if (side === 'street') {
      wall(A.x, A.w, pair[0], 0, n % 2 ? 0 : 0); wall(B.x, B.w, pair[1], 0, n % 3 === 0 ? 1 : 0)
      const [q, c] = pair[0][2] >= pair[1][2] ? [A, pair[0]] : [B, pair[1]]
      k.sign(f, 'g' + h.id, q.x + (n % 2 ? 1 : -1) * Math.max(0, q.w / 2 - 0.95), top + c[2] - 0.86, c[1] + 0.012, 1.5, 0.56)
      return
    }
    // Court side: porches, balconies and front doors.
    wall(A.x, A.w, pair[0], 1, 0); wall(B.x, B.w, pair[1], 1, 2)
    const bx = A.x, bw = A.w, z = pair[0][1], ox = B.x, oz = pair[1][1], sgn = Math.sign(bx) || 1
    for (let j = 1; j < 4; j++) if ((n + j) % 3 === 0) {
      const y = j * H, bl = Math.min(B.w * 0.8, 3.2), d = 0.8
      k.box('solid', f, ox, y - 0.06, oz + d / 2, bl, 0.13, d, 0x8b7d70)
      railing(k, shift(f, ox, y + 0.07, oz + d - 0.05), 0, 0, 0, bl, 0.6, bronze)
      for (const e of [-1, 1]) railing(k, spin(shift(f, ox + (e * bl) / 2, y + 0.07, oz + d / 2), (e * Math.PI) / 2), 0, 0, 0, d, 0.6, bronze, { step: 0.2 })
      if (j === 2) fine.sign(shift(f, ox, y - 0.02, oz + d + 0.03), 'cloth' + (n % 9), 0, -0.06, 0, 1.75, 0.72)
      if (n % 2) prop.lawnChair(fine, shift(f, ox - bl * 0.3, y + 0.07, oz + 0.42), [0x3b7dae, 0xd0713a, 0x4d8d5a][n % 3])
      else prop.strings(fine, at(f, ox - bl / 2, y + 0.7, oz + d), at(f, ox + bl / 2, y + 0.7, oz + d), { sag: 0.12, gap: 0.34, colours: [0xff5a4a, 0xffc648, 0x59c06a, 0x58a6ff] })
    }
    const g = site(shift(f, bx, 0, z)); g.oy = Math.max(g.oy, f.oy - 0.25)
    const door = { ...g }
    doorAt(k, door, 0, 1.24, 1.42, { leaf: accent, trim: 0xe8e3da })
    for (const e of [-1, 1]) if (bw > 3.4) windowAt(k, door, e * 1.2, 0.42, 0.6, 1, { trim: bronze, lit: true })
    windowAt(k, f, ox, 0.4, Math.min(B.w * 0.7, 2.6), 1.15, { trim: bronze, lit: true, cols: 3, z: oz })
    // Rust-red steel canopy on slim posts.
    const cw = Math.min(bw + 0.3, 4), cd = 1.6, y = 1.86
    k.box('solid', door, 0, y, cd / 2, cw, 0.16, cd, red)
    for (let i = 0; i < 6; i++) k.box('solid', door, -cw / 2 + ((i + 0.5) * cw) / 6, y - 0.05, cd / 2, 0.05, 0.05, cd - 0.1, 0x6b3323)
    for (const e of [-1, 1]) { const q = site(shift(door, e * (cw / 2 - 0.12), 0, cd - 0.12)); k.box('solid', q, 0, -0.1, 0, 0.09, door.oy + y - q.oy + 0.1, 0.09, bronze, { back: true }) }
    k.box('solid', door, 0, -0.12, cd / 2, cw, 0.15, cd, 0xb9a78f)
    k.sign(door, 'm' + h.id, 0, y + 0.19, cd - 0.08, 2.9, 0.5)
    k.box('solid', door, 0, y + 0.16, cd - 0.14, 2.96, 0.55, 0.07, bronze, { back: true })
    k.sign(door, 'n' + h.id, 0, 1.6, 0.12, 1.75, 0.165)
    for (const e of [-1, 1]) { k.box('glow', door, e * 0.78, 1.16, 0.1, 0.1, 0.18, 0.1, 0xffd592); k.box('solid', door, e * 0.78, 1.34, 0.1, 0.15, 0.04, 0.15, bronze) }
    if (n % 3 === 0) { const flag = spin(shift(f, bx - sgn * (bw / 2 + 0.2), H * 1.05, Math.max(z, oz) + 0.6), Math.PI / 2); k.sign(flag, 'b' + h.id, 0, 0, 0.012, 0.82, 2.05); k.sign(spin(flag, Math.PI), 'b' + h.id, 0, 0, 0.012, 0.82, 2.05) }
    // Porch life. Everything stays within two metres of the wall and clear of the door.
    const porch = site(shift(f, ox, 0, oz + 0.45)), kind = (n + 2) % 5
    if (clear(porch.ox, porch.oz, 1.5)) {
      if (kind === 0) { prop.couch(fine, porch, [0x7c4a3a, 0x4d6b57, 0x8b5a6b][n % 3]); prop.cooler(fine, shift(porch, 1.05, 0, 0.05)) }
      if (kind === 1) { prop.grill(fine, shift(porch, -0.7, 0, 0)); prop.lawnChair(fine, shift(porch, 0.5, 0, 0.1), 0x3b7dae); prop.lawnChair(fine, shift(porch, 1.05, 0, 0.1), 0xd0713a) }
      if (kind === 2) for (let i = 0; i < 3; i++) prop.bike(fine, spin(shift(porch, (i - 1) * 0.85, 0, 0.05), 0.12 * i), [0xc0392f, 0x2f6fa8, 0x46534a][i])
      if (kind === 3) { prop.couch(fine, shift(porch, -0.5, 0, 0), 0x5b6675); prop.flamingo(fine, shift(porch, 0.75, 0, 0.2)); prop.barrel(fine, shift(porch, 1.2, 0, 0)) }
      if (kind === 4) { prop.lawnChair(fine, shift(porch, -0.8, 0, 0.1), 0x4d8d5a); prop.sofaCrate(fine, shift(porch, -0.1, 0, 0)); prop.lawnChair(fine, shift(porch, 0.6, 0, 0.1), 0xc9b04a) }
    }
    const pot = site(shift(f, bx + sgn * (cw / 2 - 0.3), 0, z + 0.42))
    if (clear(pot.ox, pot.oz, 1)) prop.cactus(fine, pot, 0.5 + (n % 3) * 0.16, accent)
    prop.strings(fine, at(door, -cw / 2, y - 0.02, cd), at(door, cw / 2, y - 0.02, cd), { sag: 0.14, gap: 0.36 })
  }
  // Garden walls on the two streets: tan block between runs of rust-red mesh. Each house has a gate.
  for (const [path, gates] of villageWalls) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) continue
    const n = Math.max(1, Math.round(l / 3.4)), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
    for (let j = 0; j < n; j++) {
      const m = ((j + 0.5) * l) / n, x = a[0] + ux * m, zz = a[1] + uz * m, f = { ox: x, oy: Math.min(elevation(x, zz), elevation(x - ux, zz - uz), elevation(x + ux, zz + uz)) - 0.05, oz: zz, ux, uz, nx: -uz, nz: ux }, len = l / n
      if (gates && j % 2) {
        k.box('solid', f, 0, 0.1, 0, len, 0.07, 0.07, red, { back: true }); k.box('solid', f, 0, 1.2, 0, len, 0.08, 0.08, red, { back: true })
        for (let q = 0; q <= 8; q++) k.box('solid', f, -len / 2 + (q * len) / 8, 0.05, 0, q % 4 ? 0.03 : 0.09, 1.2, q % 4 ? 0.03 : 0.09, red, { back: true })
      } else { k.box('solid', f, 0, -0.2, 0, len, 1.52, 0.24, 0xa89686, { back: true }); k.box('solid', f, 0, 1.32, 0, len + 0.02, 0.06, 0.3, 0x988676, { back: true }); for (const y of [0.42, 0.86]) for (const e of [-1, 1]) k.panel('solid', e > 0 ? f : spin(f, Math.PI), 0, y, 0.125, len, 0.025, 0x8d7c6e) }
    }
  }
  community()
  courtyard()
  // Photo of November 2025: dark ribbed bands over strip windows, a tall smooth silver box, and a
  // pointed prow over the glass corner at Rural and Terrace.
  function community() {
    const ring = geo.buildings.find((b) => b[0] === hall)[1][0], ground = Math.max(...ring.map((p) => elevation(...p))), mid = 8.83 - ground, top = 11.59 - ground
    const steel = 0x5c6470, silver = 0xaeb7c4, tan = 0xb49a82, upper = [[1260.7, 1108], [1260.4, 1127.6], [1277.23, 1128.27], [1285.89, 1120.29], [1283.7, 1117.88], [1282.77, 1118.62], [1270.78, 1105.53], [1271.87, 1104.27], [1267.49, 1099.96], [1266.3, 1100.9], [1263.5, 1103.6]]
    const ribs = (f, x, y, z, w, h, hex) => { k.box('solid', f, x, y, z / 2, w, h, z, hex); const n = Math.max(2, Math.round(w / 0.3)); for (let i = 0; i < n; i++) k.panel('solid', f, x - w / 2 + ((i + 0.5) * w) / n, y, z + 0.012, 0.07, h, 0x4b4d53) }
    const strip = (f, x, y, w, h, z = 0) => windowAt(k, f, x, y, w, h, { trim: 0x3a3c40, lit: true, cols: Math.max(2, Math.round(w / 0.9)), z })
    k.cap('roof', [ring], ground + mid, 0xe2ded6); k.cap('roof', [upper], ground + top, 0xefede6)
    edges([upper], (f0, l) => { const f = { ...f0, oy: ground }; k.panel('solid', f, 0, mid - 0.1, 0, l, top - mid + 0.1, silver); k.box('solid', f, 0, top - 0.05, 0, l, 0.12, 0.2, 0x8e9196, { back: true }) })
    edges([ring], (f0, l) => {
      const f = { ...f0, oy: ground }, west = f.nx < -0.9, terrace = f.nx > 0.5 && f.nz < -0.5
      k.panel('solid', f, 0, -0.8, 0, l, mid + 0.8, west ? silver : tan)
      if (l < 3) { ribs(f, 0, mid - 2.2, 0.1, l, 2.2, steel); return }
      if (west) {
        // North part: two ribbed bands and window strips. South part: the smooth box with panel joints.
        const w = l * 0.36, x = [1, -1].map((s) => s * (l / 2 - w / 2)).find((x) => at(f, x, 0, 0)[2] < 1109), out = -Math.sign(x)
        strip(f, x, 0.3, w - 0.5, 1.75); ribs(f, x, 2.25, 0.35, w, 1.35, steel); strip(f, x, 3.75, w - 0.5, 1.45); ribs(f, x, mid - 1.75, 0.55, w, 1.85, steel)
        const s = x + out * (w / 2 + (l - w) / 2), sw = l - w
        for (let i = 1; i < 6; i++) k.panel('solid', f, s - sw / 2 + (i * sw) / 6, 0, 0.01, 0.03, top, 0x94979c)
        for (const y of [1.8, 3.9, 6, 8]) if (y < top) k.panel('solid', f, s, y, 0.01, sw, 0.03, 0x94979c)
        return
      }
      if (terrace) {
        ribs(f, 0, mid - 1.7, 0.45, l, 1.75, steel); strip(f, 0, mid - 3.5, l - 0.8, 1.6)
        if (l > 12) { k.box('brick', f, -l * 0.3, -0.5, 0.06, l * 0.36, mid - 3.2, 0.14, 0xc9a48c); strip(f, l * 0.18, 0.3, l * 0.5, 2.1) } else strip(f, 0, 0.3, l - 0.8, 2.1)
        return
      }
      ribs(f, 0, mid - 1.2, 0.12, l, 1.25, steel)
      const n = Math.floor(l / 3.2); for (let i = 0; i < n; i++) for (const y of [0.5, 3.7]) windowAt(k, f, (i - (n - 1) / 2) * (l / n), y, 1.5, 1.5, { trim: 0x3a3c40, lit: i % 2 === 0, cols: 2 })
    })
    // The prow: a sharp metal roof that runs out past the north corner over the glass.
    { const P = [[1259.4, 1106], [1259.6, 1092.6], [1262.4, 1094.2], [1268.8, 1100.6], [1266, 1103.4]], y0 = ground + mid - 1.75, y1 = ground + mid + 0.35
      k.cap('roof', [P], y1, 0x8e9196); k.cap('roof', [P], y0, 0x55575c)
      edges([P], (f, l) => { const g = { ...f, oy: y0 }; k.panel('solid', g, 0, 0, 0, l, y1 - y0, steel); const n = Math.round(l / 0.3); for (let i = 0; i < n; i++) k.panel('solid', g, -l / 2 + ((i + 0.5) * l) / n, 0, 0.012, 0.07, y1 - y0, 0x4b4d53) }) }
    // Lobby door on Terrace Road, next to the mapped entrance.
    const s = geo.sites.find((q) => q[0] === 'GLVCC'); let door, d = 99
    edges([ring], (f, l) => { const x = (s[5] - f.ox) * f.ux + (s[6] - f.oz) * f.uz, z = (s[5] - f.ox) * f.nx + (s[6] - f.oz) * f.nz; if (z > 0 && z < d && Math.abs(x) < l / 2) { d = z; door = shift({ ...f, oy: ground }, x, 0, 0) } })
    k.panel('lit', door, 0, 0.1, 0.16, 4.4, 2.4, 0x4b6675, [0, 0, 1, 1])
    for (let i = -2; i <= 2; i++) k.box('solid', door, i * 1.08, 0, 0.18, 0.08, 2.5, 0.1, 0x3a3c40)
    k.box('solid', door, 0, 2.5, 0.9, 5.4, 0.2, 1.7, steel)
    for (const e of [-0.62, 0.62]) doorAt(k, shift(door, e, 0, 0.2), 0, 1.1, 1.5, { leaf: 0x3a3c40, trim: 0x8e9196 })
    // Low metal sign wall in the planting on Rural Road.
    const g = spin({ ...door, ox: 1258.9, oz: 1116, oy: elevation(1258.9, 1116) }, 0), sign = { ...g, ux: 0, uz: 1, nx: -1, nz: 0 }
    k.box('solid', sign, 0, -0.2, 0, 8.4, 1.15, 0.3, silver, { back: true }); k.sign(sign, 'hall', 0, 0.3, 0.17, 7.6, 0.4)
  }
  function courtyard() {
    // Outlines read from the aerial photo.
    const drape = (ring, mat, lift) => {
      const pos = []
      const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
      const flat = new T.ShapeGeometry(shape), p = flat.attributes.position, idx = flat.index
      // Subdivide triangles until they follow the ground.
      const out = []
      const far = (u, v) => (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2, half = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]
      const cut = (a, b, c) => {
        const x = far(a, b), y = far(b, c), z = far(c, a)
        if (Math.max(x, y, z) < 5) { out.push(a, b, c); return }
        if (x >= y && x >= z) { const h = half(a, b); cut(a, h, c); cut(h, b, c) } else if (y >= z) { const h = half(b, c); cut(a, b, h); cut(a, h, c) } else { const h = half(c, a); cut(a, b, h); cut(h, b, c) }
      }
      for (let i = 0; i < idx.count; i += 3) { const q = [0, 1, 2].map((j) => [p.getX(idx.getX(i + j)), p.getY(idx.getX(i + j))]); cut(q[0], q[2], q[1]) }
      const span = (mat.userData.span || 3) * 0.62, uv = []
      for (const [x, z] of out) { pos.push(x, elevation(x, z) + lift, z); uv.push(x / span, z / span) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
      const o = new T.Mesh(g, mat); o.receiveShadow = true; o.name = 'Greek village courtyard'; root.add(o)
    }
    const surface = (mat, n) => { const c = mat.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -n; c.polygonOffsetUnits = -n * 2; c.side = T.DoubleSide; c.userData.span = mat.userData.span; return c }
    const paver = surface(m.pavers, 1), turf = surface(m.grass, 2)
    const stone = m.concrete ? surface(m.concrete, 1) : paver
    drape([[1278, 1139], [1284, 1139.6], [1313.5, 1171], [1308, 1169.8], [1280.5, 1195.5], [1276.8, 1197]], paver, 0.02)
    drape([[1264.6, 1204.3], [1349, 1204.3], [1349, 1208.2], [1264.6, 1208.2]], paver, 0.02)
    drape([[1299.5, 1204.3], [1300.5, 1193.5], [1315, 1180], [1318.6, 1181], [1339.5, 1204.3]], paver, 0.02)
    const west = [[1281.6, 1147.5], [1288, 1149.4], [1293.4, 1157.6], [1294.2, 1165], [1291.6, 1173], [1286.5, 1180.5], [1282.2, 1182.6]]
    const south = [[1302.6, 1203.7], [1306, 1197.8], [1312, 1192.4], [1326, 1191.4], [1333, 1199.6], [1332.4, 1203.7]]
    drape(west, turf, 0.035); drape(south, turf, 0.035)
    // Hexagonal shade over the crossing of the paths, and a long one above the second lawn.
    const stand = (x, z, h) => { const y = elevation(x, z); k.bar('solid', [x, y - 0.1, z], [x, h, z], 0.075, bronze, 6) }
    const cx = 1297.2, cz = 1166, y1 = elevation(cx, cz) + 2.35, hex = (i, q) => [cx + Math.sin((i * Math.PI) / 3) * q, cz + Math.cos((i * Math.PI) / 3) * q]
    for (let i = 0; i < 6; i++) {
      const a = hex(i, 2.5), b = hex(i + 1, 2.5)
      stand(...hex(i, 2.15), y1)
      k.quad('roof', [a[0], y1, a[1]], [b[0], y1, b[1]], [cx, y1 + 0.75, cz], [cx, y1 + 0.75, cz], 0x8d2f39)
      k.quad('roof', [a[0], y1 - 0.16, a[1]], [b[0], y1 - 0.16, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], red)
    }
    const lx = 1319.2, lz = 1189.4, y2 = elevation(lx, lz) + 2.1, long = turned(lx, y2, lz, 0)
    k.box('solid', long, 0, 0, 0, 6.2, 0.14, 2.7, red); for (let i = 0; i < 12; i++) k.box('solid', long, -2.85 + i * 0.52, 0.14, 0, 0.07, 0.1, 2.9, 0x551820)
    for (const e of [-1, 1]) for (const q of [-1, 1]) stand(lx + e * 2.85, lz + q * 1.1, y2)
    // String lights from slim poles to the shades.
    const tie = (x, z, h = 3.1) => { const y = elevation(x, z); prop.post(k, x, y, z, h, bronze, 0.045); return [x, y + h, z] }
    const W = [[1281, 1147], [1294.8, 1156.6], [1281.4, 1183.6], [1290.6, 1177]].map((p) => tie(...p)), hub = [cx, y1 + 0.8, cz]
    W.forEach((p) => prop.strings(fine, p, hub, { sag: 0.8 })); prop.strings(fine, W[0], W[1], { sag: 0.7 }); prop.strings(fine, W[2], W[3], { sag: 0.5 }); prop.strings(fine, W[0], W[2], { sag: 1.1 })
    const S = [[1301.8, 1203.2], [1310.6, 1191.6], [1327.6, 1190.6], [1334, 1203.2]].map((p) => tie(...p))
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3]]) prop.strings(fine, S[a], S[b], { sag: 0.8 })
    const put = (fn, x, z, a, ...rest) => fn(fine, turned(x, elevation(x, z), z, a), ...rest)
    put(prop.table, cx, cz, 0.5); put(prop.table, lx - 1.4, lz, 0); put(prop.table, lx + 1.4, lz, 0)
    put(prop.cornhole, 1285, 1155, 0, 0x2f5a8a); put(prop.cornhole, 1285, 1161, Math.PI, 0xa02c3c)
    put(prop.cornhole, 1288, 1155.4, 0, 0x3b6b3f); put(prop.cornhole, 1288, 1161.4, Math.PI, 0xc99a2e)
    put(prop.cupTable, 1286.6, 1169.5, 0.3); put(prop.blocks, 1290.6, 1163.4, 0.6); put(prop.ladder, 1284, 1174.4, 0, 0x2f6fa8); put(prop.ladder, 1284, 1179.2, 0, 0xc0392f)
    put(prop.cupTable, 1314.5, 1199.6, -0.1); put(prop.couch, 1309.6, 1200.4, 1.2, 0x6b4f7a); put(prop.couch, 1323.6, 1194.4, -0.5, 0x4d6b57)
    for (let i = 0; i < 7; i++) put(prop.lawnChair, 1325 + Math.sin(i * 0.9) * 1.7, 1199 + Math.cos(i * 0.9) * 1.7, i * 0.9 + Math.PI, [0x3b7dae, 0xd0713a, 0x4d8d5a, 0xc9b04a][i % 4])
    // Fire bowl in the ring of chairs.
    const fy = elevation(1325, 1199); k.drum('solid', 1325, fy, 1199, 0.3, 0.26, 0x8a7e72, 10, 0.42); for (let i = 0; i < 5; i++) k.drum('glow', 1325 + Math.sin(i * 1.3) * 0.16, fy + 0.24, 1199 + Math.cos(i * 1.3) * 0.16, 0.08, 0.3 + (i % 3) * 0.09, i % 2 ? 0xff8a2c : 0xffc257, 5, 0.005)
    put(prop.grill, 1316, 1187.2, 0); put(prop.cooler, 1317.6, 1187.2, 0); put(prop.barrel, 1322.6, 1187.4, 0)
    for (let i = 0; i < 5; i++) put(prop.flamingo, 1305 + i * 0.6, 1201.6 - (i % 2) * 0.4, i)
    // Net across the first lawn.
    const n1 = tie(1283.2, 1165.8, 1.45), n2 = tie(1290.2, 1165.8, 1.45); for (let i = 0; i <= 4; i++) k.bar('solid', [n1[0], n1[1] - i * 0.13, n1[2]], [n2[0], n2[1] - i * 0.13, n2[2]], i % 4 ? 0.007 : 0.018, i % 4 ? 0x3a3a3a : pale, 3)
    for (let i = 1; i < 24; i++) { const t = i / 24, x = n1[0] + (n2[0] - n1[0]) * t; k.bar('solid', [x, n1[1] - 0.52, n1[2]], [x, n1[1], n1[2]], 0.006, 0x3a3a3a, 3) }
    // Planting beds along the paths and bike racks at the ends of the rows.
    for (let i = 0; i < 26; i++) { const t = i / 25, x = 1284.5 + t * 27, z = 1141.6 + t * 28.6; if (i % 3 !== 2) prop.agave(fine, turned(x, elevation(x, z), z, i), 0.3 + (i % 4) * 0.05) }
    for (let i = 0; i < 24; i++) { const x = 1267 + i * 3.4, z = 1209.2; if (i % 4 !== 3) prop.agave(fine, turned(x, elevation(x, z), z, i * 2), 0.3) }
    for (let i = 0; i < 9; i++) { const x = 1278.6 + (i % 5) * 0.62, z = 1199 + Math.floor(i / 5) * 1.6; if (i !== 6) put(prop.bike, x, z, Math.PI / 2 + 0.05 * i, [0xc0392f, 0x2f6fa8, 0x46534a, 0xd9a02c, 0x7b4a8c][i % 5]) }
  }
  k.flush()
  const small = nearOnly(fine.flush(['solid', 'roof']), 95)
  return (t, day, x, z) => { atlas.night(day); small(x, z) }
}
