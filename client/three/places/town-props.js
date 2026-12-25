import { at, frame, shift, spin, turned } from './town-kit.js'
// Yard and pavement props. Every function takes a frame standing on the ground, facing +z.
const wood = 0xa87446, dark = 0x2c2a2b, steel = 0xb9bcbd, cream = 0xeee4d0
const ball = (k, p, r, hex, kind = 'solid') => { k.drum(kind, p[0], p[1] - r, p[2], r * 0.55, r, hex, 6, r); k.drum(kind, p[0], p[1], p[2], r, r, hex, 6, r * 0.5) }
export function couch(k, f, hex = 0x7c4a3a, w = 1.25) {
  k.box('solid', f, 0, 0.05, 0, w, 0.2, 0.52, hex, { back: true })
  k.box('solid', f, 0, 0.2, -0.2, w, 0.33, 0.15, hex, { back: true })
  for (const s of [-1, 1]) k.box('solid', f, s * (w / 2 - 0.07), 0.2, 0.02, 0.14, 0.16, 0.5, hex, { back: true })
  for (const s of [-1, 1]) k.box('solid', f, s * w * 0.21, 0.24, 0.05, w * 0.36, 0.07, 0.38, 0xffffff & (hex + 0x141414))
  k.box('solid', spin(shift(f, -w * 0.24, 0.3, -0.06), 0.2), 0, 0, 0, 0.24, 0.2, 0.08, 0xe0b34a)
}
export function lawnChair(k, f, hex) {
  k.box('solid', f, 0, 0.2, 0.02, 0.34, 0.03, 0.34, hex)
  k.quad('roof', at(f, -0.17, 0.2, -0.15), at(f, 0.17, 0.2, -0.15), at(f, 0.17, 0.62, -0.32), at(f, -0.17, 0.62, -0.32), hex)
  for (const s of [-0.17, 0.17]) { k.bar('solid', at(f, s, 0, 0.2), at(f, s, 0.6, -0.31), 0.013, steel, 3); k.bar('solid', at(f, s, 0, -0.25), at(f, s, 0.34, 0.16), 0.013, steel, 3) }
}
export function grill(k, f) {
  k.box('solid', f, 0, 0.12, 0, 0.62, 0.34, 0.34, dark, { back: true })
  k.box('solid', f, 0, 0.47, -0.02, 0.6, 0.17, 0.36, 0x8c1f28, { back: true })
  k.box('solid', f, 0, 0.53, 0.19, 0.42, 0.025, 0.03, steel)
  for (const s of [-1, 1]) k.box('solid', f, s * 0.47, 0.44, 0, 0.3, 0.03, 0.3, steel)
  for (const s of [-1, 0, 1]) k.box('solid', f, s * 0.15, 0.37, 0.18, 0.05, 0.05, 0.03, steel)
  for (const [x, z] of [[-0.27, 0.13], [0.27, 0.13], [-0.27, -0.13], [0.27, -0.13]]) k.box('solid', f, x, 0, z, 0.04, 0.13, 0.04, dark)
}
export function bike(k, f, hex) {
  const p = (x, y, z = 0) => at(f, x, y, z), r = 0.21
  for (const x of [-0.33, 0.33]) {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2; k.bar('solid', p(x + Math.cos(a) * r, r + 0.01 + Math.sin(a) * r), p(x + Math.cos(b) * r, r + 0.01 + Math.sin(b) * r), 0.013, dark, 3) }
    for (const a of [0.4, 1.45, 2.5]) k.bar('solid', p(x + Math.cos(a) * r, r + Math.sin(a) * r), p(x - Math.cos(a) * r, r - Math.sin(a) * r), 0.004, steel, 3)
  }
  const crank = p(-0.05, 0.2), seat = p(-0.14, 0.52), head = p(0.24, 0.55)
  for (const [a, b] of [[crank, seat], [crank, head], [p(-0.13, 0.48), p(0.23, 0.5)], [crank, p(-0.33, r)], [p(-0.12, 0.46), p(-0.33, r)], [p(0.21, 0.62), p(0.33, r)]]) k.bar('solid', a, b, 0.016, hex, 4)
  k.box('solid', f, -0.15, 0.53, 0, 0.17, 0.035, 0.08, dark)
  k.box('solid', f, 0.21, 0.62, 0, 0.03, 0.025, 0.3, dark)
}
export function cornhole(k, f, hex, hex2 = cream) {
  const P = (x, y, z) => at(f, x, y, z)
  k.quad('roof', P(-0.19, 0.05, 0.38), P(0.19, 0.05, 0.38), P(0.19, 0.21, -0.38), P(-0.19, 0.21, -0.38), hex)
  k.quad('roof', P(-0.05, 0.075, 0.37), P(0.05, 0.075, 0.37), P(0.02, 0.22, -0.3), P(-0.02, 0.22, -0.3), hex2)
  k.quad('roof', P(-0.055, 0.185, -0.17), P(0.055, 0.185, -0.17), P(0.055, 0.205, -0.27), P(-0.055, 0.205, -0.27), 0x161314)
  for (const s of [-1, 1]) k.quad('roof', P(s * 0.19, 0, 0.38), P(s * 0.19, 0, -0.38), P(s * 0.19, 0.21, -0.38), P(s * 0.19, 0.05, 0.38), wood)
  k.box('solid', f, 0.1, 0.13, 0.05, 0.09, 0.03, 0.09, 0x2f5f9a)
}
export function cupTable(k, f) {
  k.box('solid', f, 0, 0.44, 0, 1.5, 0.035, 0.42, 0xf0ede4)
  for (const x of [-0.6, 0.6]) for (const z of [-0.16, 0.16]) k.bar('solid', at(f, x, 0, z), at(f, x, 0.45, z), 0.014, steel, 3)
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) {
    const [x, y, z] = at(f, s * (0.42 + r * 0.075), 0.475, (i - r / 2) * 0.085)
    k.drum('solid', x, y, z, 0.026, 0.075, 0xc22a30, 5, 0.036)
  }
}
export function cooler(k, f, hex = 0x2f6fa8) {
  k.box('solid', f, 0, 0, 0, 0.42, 0.24, 0.26, hex, { back: true }); k.box('solid', f, 0, 0.24, 0, 0.44, 0.05, 0.28, 0xf5f3ee, { back: true })
}
export function barrel(k, f, hex = 0x74808a) { const [x, y, z] = at(f, 0, 0, 0); k.drum('solid', x, y, z, 0.15, 0.4, hex, 10); k.drum('solid', x, y + 0.13, z, 0.158, 0.05, 0xd2d5d6, 10); k.bar('solid', [x, y + 0.4, z], [x, y + 0.55, z], 0.02, dark) }
export function blocks(k, f) {
  for (let j = 0; j < 9; j++) for (let i = -1; i < 2; i++) if ((j * 3 + i) % 7 !== 5) k.box('solid', spin(f, j % 2 ? Math.PI / 2 : 0), i * 0.105, j * 0.075, 0, 0.1, 0.07, 0.315, j % 3 ? 0xcf9f68 : 0xbd8850, { back: true, under: false })
}
export function ladder(k, f, hex) {
  for (const s of [-0.3, 0.3]) k.bar('solid', at(f, s, 0, 0), at(f, s, 0.72, 0), 0.02, hex)
  for (const y of [0.25, 0.47, 0.69]) k.bar('solid', at(f, -0.3, y, 0), at(f, 0.3, y, 0), 0.015, hex)
  for (const s of [-0.3, 0.3]) k.bar('solid', at(f, s, 0.03, -0.26), at(f, s, 0.03, 0.26), 0.02, hex)
}
export function flamingo(k, f) {
  const p = (x, y, z = 0) => at(f, x, y, z), pink = 0xf0709a
  for (const x of [-0.03, 0.05]) k.bar('solid', p(x, 0), p(x, 0.3), 0.008, dark, 3)
  k.bar('solid', p(-0.16, 0.34), p(0.13, 0.4), 0.075, pink, 6); k.bar('solid', p(0.12, 0.4), p(0.2, 0.62), 0.025, pink, 5)
  k.bar('solid', p(0.2, 0.62), p(0.12, 0.7), 0.028, pink, 5); k.bar('solid', p(0.12, 0.7), p(0.03, 0.62), 0.016, dark, 4)
}
export function planter(k, f, w, d, h, hex, leaf = 0x5d7a3c, seed = 1) {
  k.box('solid', f, 0, 0, 0, w, h, d, hex, { back: true, under: false })
  const n = Math.max(2, Math.round(w / 0.17))
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n, t = 0.24 + 0.16 * Math.abs(Math.sin(seed * 9 + i * 4.1)), a = seed * 3 + i * 1.9
    for (const q of [a, a + 1.57]) { const g = spin(shift(f, x, h - 0.02, 0), q); k.quad('roof', at(g, -0.05, 0, 0), at(g, 0.05, 0, 0), at(g, 0.17, t, 0.03), at(g, -0.17, t * 0.86, -0.03), i % 3 ? leaf : 0x7f9550) }
    if (i % 4 === seed % 4) ball(k, at(f, x, h + t * 0.8, 0.03), 0.045, [0xd8467a, 0xe8a43a, 0xb04fc0][seed % 3])
  }
}
export function agave(k, f, r = 0.34) {
  for (let i = 0; i < 9; i++) { const g = spin(f, i * 0.7), l = r * (0.8 + (i % 3) * 0.14); k.quad('roof', at(g, -0.045, 0, 0.03), at(g, 0.045, 0, 0.03), at(g, 0.01, l * 0.8, l), at(g, -0.01, l * 0.8, l), i % 2 ? 0x7d9c8a : 0x67887a) }
}
export function cactus(k, f, h = 0.8, pot = 0xb5623f) {
  const [x, y, z] = at(f, 0, 0, 0)
  k.drum('solid', x, y, z, 0.13, 0.24, pot, 8, 0.18)
  k.drum('solid', x, y + 0.22, z, 0.085, h, 0x4f7c4d, 8, 0.07)
  for (const s of [-1, 1]) { const b = y + 0.22 + h * (s > 0 ? 0.42 : 0.56); k.bar('solid', [x, b, z], [x + s * 0.17, b, z], 0.042, 0x4f7c4d, 5); k.bar('solid', [x + s * 0.17, b - 0.03, z], [x + s * 0.17, b + h * 0.3, z], 0.045, 0x588755, 5) }
}
export function cafe(k, f, hex, umbrella = true) {
  const [x, y, z] = at(f, 0, 0, 0)
  k.drum('solid', x, y + 0.43, z, 0.22, 0.03, 0x4c4642, 10); k.bar('solid', [x, y, z], [x, y + (umbrella ? 1.5 : 0.43), z], 0.02, dark); k.drum('solid', x, y, z, 0.13, 0.03, dark, 8)
  for (const s of [-1, 1]) {
    const c = shift(f, s * 0.38, 0, 0)
    k.box('solid', c, 0, 0.26, 0, 0.24, 0.03, 0.24, hex); k.box('solid', c, s * 0.12, 0.28, 0, 0.025, 0.27, 0.23, hex)
    for (const a of [-0.1, 0.1]) for (const b of [-0.1, 0.1]) k.bar('solid', at(c, a, 0, b), at(c, a, 0.27, b), 0.01, dark, 3)
  }
  if (umbrella) for (let i = 0; i < 8; i++) {
    const p = (q, r, Y) => [x + Math.sin((q * Math.PI) / 4) * r, y + Y, z + Math.cos((q * Math.PI) / 4) * r]
    k.quad('roof', p(i, 0.68, 1.27), p(i + 1, 0.68, 1.27), [x, y + 1.55, z], [x, y + 1.55, z], i % 2 ? hex : cream)
    k.quad('roof', p(i, 0.68, 1.2), p(i + 1, 0.68, 1.2), p(i + 1, 0.68, 1.27), p(i, 0.68, 1.27), i % 2 ? hex : cream)
  }
}
export function table(k, f, hex = wood) {
  k.box('solid', f, 0, 0.42, 0, 1.2, 0.05, 0.45, hex)
  for (const s of [-1, 1]) { k.box('solid', f, 0, 0.24, s * 0.42, 1.2, 0.04, 0.18, hex); k.box('solid', f, s * 0.45, 0, 0, 0.06, 0.42, 0.7, dark) }
}
export function sofaCrate(k, f, hex = wood) { k.box('solid', f, 0, 0, 0, 0.5, 0.2, 0.34, hex, { back: true }); k.box('solid', f, 0.05, 0.2, 0, 0.12, 0.09, 0.12, 0xc22a30) }
// Bulbs on a sagging wire between two points.
export function strings(k, a, b, { sag = 0.45, gap = 0.62, hex = 0xffd488, colours = null } = {}) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(l / gap))
  let last = a
  for (let i = 1; i <= n; i++) {
    const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
    k.bar('solid', last, p, 0.009, dark, 3)
    if (i < n) { const h = colours ? colours[i % colours.length] : hex; k.drum('glow', p[0], p[1] - 0.12, p[2], 0.018, 0.06, h, 5, 0.045); k.drum('glow', p[0], p[1] - 0.06, p[2], 0.045, 0.05, h, 5, 0.012) }
    last = p
  }
}
export function post(k, x, y, z, h, hex = dark, r = 0.05) { k.drum('solid', x, y, z, r * 2, 0.12, hex, 8); k.bar('solid', [x, y, z], [x, y + h, z], r, hex, 6) }
export function unit(k, f, w = 1.3, d = 0.9, h = 0.75) {
  k.box('solid', f, 0, 0.08, 0, w, h, d, 0xc9cbc8, { back: true, under: false }); k.box('solid', f, 0, h + 0.08, 0, w * 0.98, 0.05, d * 0.98, 0xa9aca9, { under: false })
  const [x, y, z] = at(f, w * 0.2, h + 0.12, 0); k.drum('solid', x, y, z, Math.min(w, d) * 0.3, 0.07, 0x4d5152, 10)
  k.panel('solid', f, -w * 0.22, 0.2, d / 2 + 0.015, w * 0.4, h * 0.6, 0x7e8483)
}
export const facing = (x, y, z, X, Z) => { const l = Math.hypot(X - x, Z - z) || 1; return frame(x, y, z, (X - x) / l, (Z - z) / l) }
export { turned }
