// The two campus coffee shops: one at the Memorial Union, one at W. P. Carey. The spots are read from
// the campus dining lists; the shop front and its name are invented. Change the name in geo/names.js.
import { coffeeShop } from '../../geo/names.js'
import { Kit, Atlas, at, frame, shift, spin, doorAt } from './town-kit.js'
import * as prop from './town-props.js'
// [middle of the shop front, outward direction, width]
export const shops = [[759.4, 1205.55, 0, -1, 6.6], [784.34, 1293.4, 1, 0, 6.2]]
const green = 0x1f5a48, wood = 0x8a5f3f, cream = 0xf2ead8, dark = 0x2b2a28
export function build(root, { elevation, m }) {
  const paint = (c, w, h, hex) => { c.fillStyle = hex; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle' }
  const atlas = new Atlas(1024, [
    { id: 'name', w: 1000, h: 110, glow: 1, paint(c, w, h) { paint(c, w, h, '#1f5a48'); c.fillStyle = '#fff6e2'; c.font = '800 66px Georgia,serif'; c.fillText(coffeeShop.name.toUpperCase(), w / 2, h / 2 + 4, w - 40) } },
    { id: 'round', w: 256, h: 256, glow: 0.9, paint(c, w, h) {
      paint(c, w, h, '#f2ead8'); c.fillStyle = '#1f5a48'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.strokeStyle = '#f2ead8'; c.lineWidth = 6; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.stroke()
      c.fillStyle = '#f2ead8'; c.beginPath(); c.moveTo(78, 112); c.lineTo(162, 112); c.lineTo(150, 188); c.lineTo(90, 188); c.fill(); c.lineWidth = 10; c.beginPath(); c.arc(166, 140, 18, -1.4, 1.6); c.stroke()
      c.lineWidth = 6; for (const x of [100, 120, 140]) { c.beginPath(); c.moveTo(x, 100); c.bezierCurveTo(x - 14, 86, x + 14, 78, x, 60); c.stroke() }
      c.fillStyle = '#1f5a48'; c.beginPath(); c.arc(110, 142, 4, 0, 7); c.arc(132, 142, 4, 0, 7); c.fill(); c.strokeStyle = '#1f5a48'; c.lineWidth = 4; c.beginPath(); c.arc(121, 158, 9, 3.4, 6); c.stroke()
    } },
    { id: 'menu', w: 256, h: 380, glow: 0.4, paint(c, w, h) { paint(c, w, h, '#22302b'); c.fillStyle = '#ffe3a3'; c.font = '800 34px Georgia,serif'; c.fillText('TODAY', w / 2, 36); c.fillStyle = '#f7f0df'; c.font = '600 23px Arial,sans-serif'; coffeeShop.menu.forEach((t, i) => c.fillText(t, w / 2, 90 + i * 46, w - 24)) } },
  ])
  const k = new Kit(root, m, 'Coffee shop', atlas)
  for (const [x, z, nx, nz, w] of shops) {
    const y = elevation(x + nx * 0.8, z + nz * 0.8), f = frame(x, y, z, nx, nz), H = 2.55, d = 0.3
    k.box('solid', f, 0, -0.3, d / 2, w, H + 0.3, d, wood)
    for (let i = 0; i < 26; i++) k.panel('solid', f, -w / 2 + ((i + 0.5) * w) / 26, 0, d + 0.006, 0.02, H, 0x6c472d)
    // Wide lit windows with a counter inside, and a glass door between them.
    for (const s of [-1, 1]) {
      const c = s * (w / 4 + 0.32), g = w / 2 - 1.1
      k.panel('solid', f, c, 0.32, d + 0.012, g + 0.16, 1.62, dark); k.panel('lit', f, c, 0.4, d + 0.03, g, 1.46, 0xc9a06a, [0.01, 0.01, 0.99, 0.49])
      for (let i = 1; i < 3; i++) k.panel('solid', f, c - g / 2 + (i * g) / 3, 0.4, d + 0.045, 0.05, 1.46, dark)
      for (let i = 0; i < 3; i++) { const q = at(f, c - g / 3 + (i * g) / 3, 0, d + 0.05); k.drum('glow', q[0] + nx * 0.02, y + 1.42, q[2] + nz * 0.02, 0.07, 0.12, 0xffd592, 8, 0.03) }
    }
    doorAt(k, shift(f, 0, 0, d), 0, 1.1, 1.6, { leaf: green, trim: cream })
    k.box('solid', f, 0, H - 0.52, d + 0.06, w, 0.62, 0.14, green); k.sign(f, 'name', 0, H - 0.48, d + 0.145, w - 0.3, 0.52)
    // Striped awning.
    const n = 14
    for (let i = 0; i < n; i++) { const a = -w / 2 + (i * w) / n, b = a + w / n, hex = i % 2 ? cream : green, t = H - 0.56, l = t - 0.36; k.quad('roof', at(f, a, l, d + 1), at(f, b, l, d + 1), at(f, b, t, d + 0.05), at(f, a, t, d + 0.05), hex); k.quad('roof', at(f, a, l - 0.16, d + 1), at(f, b, l - 0.16, d + 1), at(f, b, l, d + 1), at(f, a, l, d + 1), hex) }
    // Round sign that hangs out over the walk.
    const r = shift(f, -w / 2 - 0.1, H - 0.9, d + 0.85); for (const a of [Math.PI / 2, -Math.PI / 2]) k.sign(shift(spin(r, a), 0, 0, 0.03), 'round', 0, 0, 0, 0.95, 0.95)
    k.bar('solid', at(f, -w / 2 - 0.1, H + 0.1, 0), at(f, -w / 2 - 0.1, H + 0.1, d + 1.35), 0.03, dark)
    // Menu board and tables, clear of the door.
    const ground = (u, o) => { const p = at(f, u, 0, o); return frame(p[0], elevation(p[0], p[2]), p[2], nx, nz) }
    const b = ground(1.25, 1.5); k.box('solid', b, 0, 0, 0, 0.62, 1.02, 0.1, wood, { back: true }); k.sign(b, 'menu', 0, 0.08, 0.055, 0.54, 0.86)
    for (const u of [-2.6, 2.9]) prop.cafe(k, ground(u, 2.4), green)
  }
  k.flush()
  return (t, day) => atlas.night(day)
}
