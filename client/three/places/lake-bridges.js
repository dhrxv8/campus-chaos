// The bridges over Tempe Town Lake: the 1931 open-spandrel arches and the 1994 road bridge on Mill
// Avenue, Scottsdale Road, the black freight trusses and the light rail deck on V-shaped piers.
import { spans } from '../../geo/lake-bridges.js'
import { Kit, frame, nearOnly } from './town-kit.js'
const cream = 0xc9bfae, pale = 0xd8d0c2, shade = 0xaca18f, asphalt = 0x6b6764, iron = 0x37332f, dark = 0x2a2826, tube = 0x9fa6ab, white = 0xf1efe8, gold = 0xd8a838, stone = 0x9b9182, below = 0x74809a // undersides catch warm light from the ground, so they are painted cooler
function walker({ points, level }) {
  const at = [0]
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const height = (s) => { let i = 1; while (i < level.length - 1 && s > level[i][0]) i++; const [a, b] = [level[i - 1], level[i]]; return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]) }
  const spot = (s) => { let i = 1; while (i < at.length - 1 && s > at[i]) i++; const [a, b] = [points[i - 1], points[i]], t = (s - at[i - 1]) / (at[i] - at[i - 1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
  const place = (s) => {
    const [x, z] = spot(s), [a, b] = [spot(Math.max(0, s - 1.5)), spot(Math.min(at.at(-1), s + 1.5))], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    return { s, x, z, t, y: height(s) }
  }
  return { place, length: at.at(-1), on: (p, d, y) => [p.x - p.t[1] * d, y, p.z + p.t[0] * d] }
}
export function build(root, { elevation, m }) {
  const k = new Kit(root, m, 'Lake bridges'), fine = new Kit(root, m, 'Lake bridge detail')
  const flat = new Kit(root, m, 'Lake bridge roads') // takes shadows and casts none, or low sun stripes it
  const quad = (q, a, b, c, d, hex) => q.quad('roof', a, b, c, d, hex)
  const floor = Math.max(elevation(360, 155), elevation(240, 150)) // lake bed
  for (const span of spans) {
    const w = walker(span), { on } = w, H = span.half, bed = (p) => Math.min(elevation(p.x, p.z), p.y) - 0.3
    // Extrude a closed section [[across, height above deck]...] along the deck.
    const run = (q, from, to, step, section, hex, under = 1) => {
      let last = null
      for (let i = 0, n = Math.max(1, Math.round((to - from) / step)); i <= n; i++) {
        const p = w.place(from + ((to - from) * i) / n), cut = section(p), row = cut.map(([d, y]) => on(p, d, p.y + y))
        // A flat strip is one face looking up. A second one looking down in the same place would lie in its own shadow.
        if (last) for (let j = 0; j < row.length; j++) if (cut.length > 2 || cut[j][0] > cut[1 - j][0]) quad(q, last[j], row[j], row[(j + 1) % row.length], last[(j + 1) % row.length], row.length > 2 && j < under ? below : hex)
        last = row
      }
    }
    const beam = (q, from, to, d, wide, y0, y1, hex, step = 2) => run(q, from, to, step, () => [[d - wide / 2, y0], [d + wide / 2, y0], [d + wide / 2, y1], [d - wide / 2, y1]], hex)
    // Upright block on the deck line: s along, d across, sizes in units, absolute heights.
    const block = (q, s, d, long, wide, y0, y1, hex, flare = 1) => {
      const p = w.place(Math.max(0, Math.min(w.length, s))), P = (a, b, y) => { const c = on(p, d + b, y); return [c[0] + p.t[0] * a, y, c[2] + p.t[1] * a] }, a = long / 2, b = wide / 2, A = a * flare, B = b * flare
      const lo = [P(-a, -b, y0), P(a, -b, y0), P(a, b, y0), P(-a, b, y0)], hi = [P(-A, -B, y1), P(A, -B, y1), P(A, B, y1), P(-A, B, y1)]
      for (let i = 0; i < 4; i++) quad(q, lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i], hex)
      quad(q, ...hi, hex); quad(q, ...lo, hex)
    }
    if (span.road) {
      beam(k, 0, w.length, 0, H * 2, -0.38, -0.3, cream)
      run(flat, 0, w.length, 2, () => [[-H + 1.1, 0], [H - 1.1, 0]], asphalt)
      for (const s of [-1, 1]) {
        beam(k, 0, w.length, s * (H - 0.65), 0.9, -0.05, 0.09, pale)
        beam(k, 0, w.length, s * (H + 0.02), 0.34, -0.42, 0.2, pale); beam(k, 0, w.length, s * H, 0.22, 0.6, 0.72, pale)
        run(flat, 0, w.length, 3, () => [[s * (H - 1.35), 0.012], [s * (H - 1.42), 0.012]], white)
        for (let u = 0.25; u < w.length; u += 0.5) { const p = w.place(u); fine.box('solid', frame(...on(p, s * H, p.y + 0.2), p.t[1], -p.t[0]), 0, 0, 0, 0.2, 0.4, 0.14, pale, { back: true }) }
      }
      const lanes = span.id === 'scottsdale' ? [-3.9, 0, 3.9] : [0]
      for (const d of lanes) for (let u = 1; u < w.length - 3; u += d || lanes.length === 1 ? 7.5 : 2) run(flat, u, u + (d || lanes.length === 1 ? 1.9 : 2), 2, () => [[d - 0.05, 0.012], [d + 0.05, 0.012]], d || lanes.length === 1 ? white : gold)
    }
    if (span.kind === 'arch') {
      const spring = floor + 1.1, piers = span.piers
      for (let i = 0; i < piers.length; i++) {
        const s = piers[i], p = w.place(s), base = bed(p)
        block(k, s, 0, 2.6, H * 2 + 0.9, base, spring + 0.1, shade); block(k, s, 0, 1.5, H * 2 + 0.3, spring, p.y - 0.36, cream)
        for (const e of [-1, 1]) { block(k, s, e * (H + 0.18), 1.15, 0.7, spring, p.y + 0.95, pale); block(k, s, e * (H + 0.18), 1.4, 0.95, p.y + 0.95, p.y + 1.1, pale) }
        if (!i) continue
        const a = piers[i - 1] + 0.75, b = s - 0.75, low = Math.max(spring, Math.max(elevation(w.place(a).x, w.place(a).z), elevation(w.place(b).x, w.place(b).z)) - 0.6)
        const crown = (u) => { const t = (2 * (u - a)) / (b - a) - 1, top = w.place((a + b) / 2).y - 0.55; return low + (top - low) * (1 - t * t) }
        for (const d of [-H + 0.75, 0, H - 0.75]) {
          run(k, a, b, (b - a) / 22, (q) => { const y = crown(q.s) - q.y, t = Math.abs((2 * (q.s - a)) / (b - a) - 1), h = 0.55 + 0.55 * t; return [[d - 0.6, y - h], [d + 0.6, y - h], [d + 0.6, y], [d - 0.6, y]] }, cream)
          // Spandrel walls joined by little arches under the deck.
          const n = 14, gap = (b - a) / n
          for (let j = 1; j < n; j++) {
            const u = a + j * gap, q = w.place(u), y = crown(u) - 0.1
            if (q.y - 0.38 - y < 0.5) continue
            block(k, u, d, 0.34, 1.05, y, q.y - 0.36, cream)
          }
          for (let j = 0; j < n; j++) {
            const u = a + (j + 0.5) * gap, q = w.place(u)
            if (q.y - crown(u) < 1) continue
            run(k, u - gap / 2 + 0.17, u + gap / 2 - 0.17, gap / 8, (c) => { const t = (c.s - u) / (gap / 2 - 0.17), y = -0.36 - 0.62 * (1 - Math.sqrt(Math.max(0, 1 - t * t * 0.98))); return [[d - 0.52, y - 0.05], [d + 0.52, y - 0.05], [d + 0.52, -0.35], [d - 0.52, -0.35]] }, cream)
          }
        }
      }
      // Lamp posts with strings of lights between them.
      const posts = []
      for (let i = 0; i < piers.length; i++) { posts.push(piers[i]); if (i < piers.length - 1) posts.push((piers[i] + piers[i + 1]) / 2) }
      for (const e of [-1, 1]) posts.forEach((s, i) => {
        const p = w.place(s), y = p.y + (i % 2 ? 0.72 : 1.1), c = on(p, e * (H + 0.1), y), top = p.y + 3.1
        fine.bar('solid', c, [c[0], top, c[2]], 0.05, dark, 6); fine.drum('glow', c[0], top, c[2], 0.17, 0.34, 0xffe3b0, 8, 0.1)
        if (i) { const o = w.place(posts[i - 1]), a = on(o, e * (H + 0.1), o.y + 3), b = [c[0], top - 0.1, c[2]]; for (let j = 0; j < 16; j++) { const f = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.3 * 4 * t * (1 - t) * 0.6, a[2] + (b[2] - a[2]) * t], q = f((j + 0.5) / 16); fine.bar('solid', f(j / 16), f((j + 1) / 16), 0.012, dark, 3); fine.drum('glow', q[0], q[1] - 0.05, q[2], 0.04, 0.07, 0xffe6b8, 5) } }
      })
    }
    if (span.kind === 'haunch') {
      // Girders that deepen toward broad piers.
      const stops = [0, ...span.piers, w.length]
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1], b = stops[i]
        if (b - a < 1) continue
        for (const d of [-H + 1.1, 0, H - 1.1]) run(k, a, b, (b - a) / 14, (p) => { const t = Math.abs((2 * (p.s - a)) / (b - a) - 1), h = 0.9 + 1.25 * t ** 2.6; return [[d - 0.75, -h], [d + 0.75, -h], [d + 0.75, -0.36], [d - 0.75, -0.36]] }, cream)
      }
      for (const s of span.piers) {
        const p = w.place(s)
        block(k, s, 0, 1.7, H * 2 - 0.5, bed(p), p.y - 1.9, pale); block(k, s, 0, 2.4, H * 2 + 0.1, bed(p), floor + 1, shade)
        for (const e of [-1, 1]) { block(k, s, e * (H + 0.12), 1.2, 0.6, p.y - 0.45, p.y + 0.95, pale); const c = on(p, e * (H + 0.1), p.y + 0.95); fine.bar('solid', c, [c[0], p.y + 4.2, c[2]], 0.06, dark, 6); fine.drum('glow', c[0], p.y + 4.2, c[2], 0.16, 0.3, 0xffe3b0, 8, 0.1) }
      }
    }
    if (span.kind === 'truss') {
      beam(k, 0, w.length, 0, H * 2 - 0.5, -0.32, -0.06, iron); for (let u = 0.3; u < w.length; u += 0.45) block(fine, u, 0, 0.16, 1.7, w.place(u).y - 0.06, w.place(u).y, 0x5b4a3c)
      for (const d of [-0.45, 0.45]) beam(k, 0, w.length, d, 0.05, 0, 0.09, 0x8b8782)
      span.piers.forEach((s, i) => {
        const p = w.place(s); block(k, s, 0, 1.5, 4, bed(p), p.y - 0.75, stone); for (const e of [-1, 1]) { const c = on(p, e * 2, bed(p)); k.drum('solid', c[0], c[1], c[2], 0.75, p.y - 0.75 - c[1], stone, 12) }
        block(k, s, 0, 1.9, 4.6, p.y - 0.95, p.y - 0.72, shade)
        if (!i) return
        const a = span.piers[i - 1] + 0.25, b = s - 0.25, n = Math.max(6, 2 * Math.round((b - a) / 7.4) + 2), top = 4.6, P = (u, d, y) => { const q = w.place(u); return on(q, d, q.y + y) }, x = (j) => a + ((b - a) * j) / n
        const member = (u, v, r) => k.bar('solid', u, v, r, iron, 4)
        for (const d of [-H, H]) {
          member(P(a, d, -0.4), P(b, d, -0.4), 0.17); member(P(x(1), d, top), P(x(n - 1), d, top), 0.19); member(P(a, d, -0.4), P(x(1), d, top), 0.19); member(P(b, d, -0.4), P(x(n - 1), d, top), 0.19)
          for (let j = 1; j < n; j++) { member(P(x(j), d, -0.4), P(x(j), d, top), 0.1); if (j < n - 1) { const mid = j < n / 2; member(P(x(mid ? j : j + 1), d, top), P(x(mid ? j + 1 : j), d, -0.4), 0.09) } }
        }
        for (let j = 1; j < n; j++) { member(P(x(j), -H, top), P(x(j), H, top), 0.1); if (j < n - 1) { member(P(x(j), -H, top), P(x(j + 1), H, top), 0.05); member(P(x(j), H, top), P(x(j + 1), -H, top), 0.05) } }
        for (const j of [1, n - 1]) for (const e of [-1, 1]) member(P(x(j), e * H, top - 1), P(x(j), 0, top), 0.07)
      })
    }
    if (span.kind === 'tube') {
      // Shallow concrete trough for two tracks over a triangular steel truss of round tubes.
      run(k, 0, w.length, 2, () => [[-H, -0.35], [-H + 0.9, -0.62], [H - 0.9, -0.62], [H, -0.35], [H, 0.42], [H - 0.2, 0.42], [H - 0.2, -0.02], [-H + 0.2, -0.02], [-H + 0.2, 0.42], [-H, 0.42]], pale, 3)
      for (const c of [-1.3, 1.3]) for (const d of [-0.45, 0.45]) beam(k, 0, w.length, c + d, 0.05, -0.02, 0.09, 0x8b8782)
      const from = span.piers[0] - 8, to = span.piers.at(-1) + 4, P = (u, d, y) => { const q = w.place(u); return on(q, d, q.y + y) }, n = Math.round((to - from) / 3), x = (j) => from + ((to - from) * j) / n
      for (let j = 0; j < n; j++) {
        for (const d of [-2, 2]) { k.bar('solid', P(x(j), d, -0.95), P(x(j + 1), d, -0.95), 0.2, tube, 8); k.bar('solid', P(x(j), d, -0.95), P(x(j) + (to - from) / n / 2, 0, -2.5), 0.1, tube, 6); k.bar('solid', P(x(j + 1), d, -0.95), P(x(j) + (to - from) / n / 2, 0, -2.5), 0.1, tube, 6) }
        if (j < n - 1) k.bar('solid', P(x(j) + (to - from) / n / 2, 0, -2.5), P(x(j + 1) + (to - from) / n / 2, 0, -2.5), 0.22, tube, 8)
      }
      for (const s of span.piers) {
        const p = w.place(s), y0 = bed(p), y1 = p.y - 1.1, knee = Math.min(y1 - 1.5, Math.max(elevation(p.x, p.z), floor) + 0.9)
        block(k, s, 0, 2.2, 3.4, y0, knee, shade)
        for (const e of [-1, 1]) { const A = (d, t, y) => { const c = on(p, d, y); return [c[0] + p.t[0] * t, y, c[2] + p.t[1] * t] }, lo = [A(e * 0.1, -0.7, knee), A(e * 1.5, -0.7, knee), A(e * 1.5, 0.7, knee), A(e * 0.1, 0.7, knee)], hi = [A(e * 1.5, -0.6, y1), A(e * 2.7, -0.6, y1), A(e * 2.7, 0.6, y1), A(e * 1.5, 0.6, y1)]; for (let i = 0; i < 4; i++) quad(k, lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i], pale); quad(k, ...hi, pale) }
        const c = on(p, 0, p.y); k.bar('solid', c, [c[0], p.y + 4.4, c[2]], 0.08, 0x7b8084, 6); k.bar('solid', on(p, -1.6, p.y + 3.9), on(p, 1.6, p.y + 3.9), 0.04, 0x7b8084, 5)
      }
      for (const d of [-1.3, 1.3]) for (let i = 1; i < span.piers.length; i++) fine.bar('solid', P(span.piers[i - 1], d, 3.8), P(span.piers[i], d, 3.8), 0.015, dark, 3)
    }
  }
  k.flush()
  flat.flush([])
  const near = nearOnly(fine.flush(), 240)
  return (t, day, x, z) => near(x, z)
}
