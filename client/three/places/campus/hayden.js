// Hayden Library: stone screens on tall piers under a broad coffered roof, a glass storey set back behind them, and the
// terrace, sunken court and walled yard around it. Bays were solved from photographs, heights come from the laser survey.
import * as T from 'three'
import { library } from '../../../geo/additions.js'
import { texture } from '../../geometry.js'
import { M, sheet, wallMats } from './kit.js'
import { builtGround, line } from './ground.js'
const stone = 0xe6dccf, pier = 0xe0d3c4, white = 0xf0e9dc, bronze = 0x3a2e27, cream = 0xdccbae, wall = 0xcfc3b2, brown = 0x9a7b64, steel = 0x6f6a64
const terrace = 1.92, sill = 8, head = 16.05, soffit = 16.4, roofTop = 17.2, coping = 17.5
const inset = (d) => { const { x0, x1, z0, z1 } = library; return [[x0 + d, z0 + d], [x1 - d, z0 + d], [x1 - d, z1 - d], [x0 + d, z1 - d]] }
const span = (y0, y1) => [(y0 + y1) / 2 * M, (y1 - y0) * M]

// One panel of the screens, two cells wide and four rows high, drawn from a close photo. Every cell is a raised island
// with blunt points inside a sunken ring, and a short channel links it to the ring below. People always look up at them,
// so the undersides of the upper edges show as thin brown strips.
let ready = false
function screenSheet() {
  if (ready) return; ready = true
  const hexagon = (c, x, y, half, side, tip) => { c.moveTo(x - half, y - side); c.lineTo(x, y - tip); c.lineTo(x + half, y - side); c.lineTo(x + half, y + side); c.lineTo(x, y + tip); c.lineTo(x - half, y + side); c.closePath() }
  const cells = (c, floor, under, foot) => {
    for (let j = -1; j < 5; j++) for (let i = 0; i < 2; i++) {
      const x = i * 256 + 128, y = j * 128 + 64
      c.fillStyle = floor; c.beginPath(); hexagon(c, x, y, 112, 22, 47); hexagon(c, x, y, 82, 10, 27); c.fill('evenodd'); c.fillRect(x - 18, y + 40, 36, 48)
      if (!under) continue
      for (const s of [-1, 1]) {
        c.fillStyle = under; c.beginPath(); c.moveTo(x + s * 112, y - 22); c.lineTo(x + s * 18, y - 43); c.lineTo(x + s * 18, y - 33); c.lineTo(x + s * 112, y - 12); c.fill()
        c.fillStyle = foot; c.beginPath(); c.moveTo(x + s * 82, y + 10); c.lineTo(x, y + 27); c.lineTo(x, y + 34); c.lineTo(x + s * 82, y + 17); c.fill()
      }
    }
  }
  const bump = texture(512, 512, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512); cells(c, '#555') }); bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.colorSpace = T.NoColorSpace
  const pebbles = ['#c9b8a6', '#b7a08c', '#fffaf0', '#8f8378', '#d9b99c', '#fdf6ea', '#a3978c']
  sheet('hayden', 1, (c, r) => {
    c.fillStyle = '#f1eae0'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 7000; i++) { c.globalAlpha = 0.35 + r() * 0.4; c.fillStyle = pebbles[Math.floor(r() * pebbles.length)]; c.fillRect(r() * 512, r() * 512, 1 + r() * 4, 1 + r() * 3) }
    c.globalAlpha = 1; cells(c, '#bdb3a7', '#94754f', '#6f5a45')
  }, { bumpMap: bump, bumpScale: 3 })
}

function screens(k) {
  const e4 = k.sides([inset(library.eave)]), y0 = sill * M, y1 = head * M, d = 0.35 * M, half = 0.34 * M, slot = 0.29 * M, [ny, nh] = span(head, soffit), [py, ph] = span(11.7, 12.45)
  for (const e of e4) {
    const n = e.n[1] ? library.bays[0] : library.bays[1], b = e.l / n
    k.face(e, 0.1, e.l - 0.1, y0 + 0.02, soffit * M, 'paint', 0x26303c, -d - 0.03)
    const slab = (u0, u1, cells) => {
      k.quad('wall hayden', k.P(e, u0, y0, 0), k.P(e, u1, y0, 0), k.P(e, u1, y1, 0), k.P(e, u0, y1, 0), stone, [0, 0, cells / 2, 4.5])
      k.on(e, (u0 + u1) / 2, (y0 + y1) / 2, -d / 2, u1 - u0, y1 - y0, d, stone, 'rltu')
    }
    for (let i = 0; i <= n; i++) {
      const c = (i + 0.5) * b, from = i ? (i - 0.5) * b + half + slot : 0, to = i < n ? c - half - slot : e.l
      slab(from, to, i && i < n ? 6 : 3)
      // Smooth strip where two screens meet at a corner.
      if (!i || i === n) k.on(e, i ? e.l - 0.07 : 0.07, (y0 + y1) / 2, 0.012, 0.14, y1 - y0, 0.024, white, 'frl')
      for (let j = 1; j < (i && i < n ? 3 : 2); j++) k.on(e, from + ((to - from) * j) / (i && i < n ? 3 : 1.5), ny, -d * 0.6, 0.05, nh, 0.05, pier, 'frl')
      if (i === n) continue
      // Pier from the terrace to the top of the screens, then a narrower neck up to the ceiling. Pale panel in each slot.
      const [y, h] = span(terrace - 0.1, head)
      k.on(e, c, y, 0.03 * M, half * 2, h, 0.84 * M, pier, 'frltb'); k.on(e, c, ny, 0, half * 1.3, nh, 0.4 * M, pier, 'frlb')
      for (let q = 1; q < 6; q++) k.on(e, c, (terrace + q * 2.42) * M, 0.452 * M, half * 2 + 0.006, 0.014, 0.012, 0xa89a88, 'frl')
      for (const s of [-1, 1]) k.on(e, c + s * (half + slot / 2), py, -d - 0.01, slot, ph, 0.03, pier, 'f')
    }
  }
  // Ceiling of the walk under the screens.
  const a = inset(library.eave), g = inset(library.eave + library.walk + 0.06)
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad('paint', ...[a[i], a[j], g[j], g[i]].map(([x, z]) => [x, sill * M, z]), cream, [0, 0, 1, 1], 0.95) }
}

// The roof: two rows of coffers beyond a plain band, a fascia with a row of teeth, a white deck, plant rooms.
function roof(k) {
  const { eave } = library, y = soffit * M, rise = 0.35 * M, band = 0.8 * M, rib = 0.2 * M, up = y + rise
  const under = (x0, z0, x1, z1) => k.box((x0 + x1) / 2, y + rise / 2, (z0 + z1) / 2, x1 - x0, rise, z1 - z0, cream, 0, 'fbrlu')
  const o = inset(0), s = inset(eave)
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad('paint', ...[o[i], o[j], s[j], s[i]].map(([x, z]) => [x, up, z]), 0xc6b597, [0, 0, 1, 1], 0.86) }
  for (const e of k.sides([s])) {
    const n = (e.n[1] ? library.bays[0] : library.bays[1]) * 5, p = e.l / n, mid = band + (eave - band) / 2
    // Everything is laid out along the side, w being the distance out from the screens.
    const lay = (u0, u1, w0, w1) => { const A = k.P(e, u0, 0, w0), B = k.P(e, u1, 0, w1); under(Math.min(A[0], B[0]), Math.min(A[2], B[2]), Math.max(A[0], B[0]), Math.max(A[2], B[2])) }
    lay(-band, e.l + band, -0.05, band); lay(-eave, e.l + eave, eave - rib, eave); lay(-eave, e.l + eave, mid - rib / 2, mid + rib / 2)
    lay(-band, p, band, eave - rib); lay(e.l - p, e.l + band, band, eave - rib)
    for (let i = 2; i < n - 1; i++) lay(i * p - rib / 2, i * p + rib / 2, band, eave - rib)
    for (const u of [-mid, e.l + mid]) lay(u - rib / 2, u + rib / 2, band, eave - rib)
  }
  const edge = k.sides([inset(0)]), t0 = (soffit - 0.06) * M, t1 = 16.8 * M, t2 = 17.42 * M
  for (const e of edge) {
    k.face(e, 0, e.l, t0, t1, 'paint', white, 0); k.on(e, e.l / 2, t0, -0.1, e.l, 0.02, 0.2, white, 'u')
    k.face(e, 0, e.l, t1, t2, 'paint', 0xcfc4b1, -0.12 * M); k.on(e, e.l / 2, t1, -0.06 * M, e.l, 0.012, 0.12 * M, white, 't')
    const n = Math.round(e.l / (0.69 * M)), b = e.l / n, lo = 0.15 * M, hi = 0.23 * M, d = 0.12 * M
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * b, P = (u, v, w) => k.P(e, c + u, v, w), q = t1 + 0.03
      k.quad('paint', P(-lo, q, 0), P(lo, q, 0), P(hi, t2, 0), P(-hi, t2, 0), white); k.quad('paint', P(-lo, q, -d), P(lo, q, -d), P(lo, q, 0), P(-lo, q, 0), cream)
      k.quad('paint', P(lo, q, 0), P(lo, q, -d), P(hi, t2, -d), P(hi, t2, 0), cream); k.quad('paint', P(-lo, q, -d), P(-lo, q, 0), P(-hi, t2, 0), P(-hi, t2, -d), cream)
    }
    k.on(e, e.l / 2, (t2 + coping * M) / 2, -0.2 * M, e.l + 0.08, coping * M - t2, 0.5 * M, 0xb9bbba, 'fbtu')
  }
  k.well(edge, coping * M - 0.02, { h: coping - roofTop, w: 0.45, hex: 0xe9e6de }); k.cap([inset(0.2)], roofTop * M, 0xf1efe9)
  for (const [x0, z0, x1, z1, top] of [[766.5, 1137.5, 773, 1143.6, 19.65], [775.2, 1149.2, 779.4, 1156.4, 20.6]]) {
    const [cy, h] = span(roofTop - 0.1, top); k.box((x0 + x1) / 2, cy, (z0 + z1) / 2, x1 - x0, h, z1 - z0, 0xe6e0d4, 0, 'fbrl'); k.box((x0 + x1) / 2, top * M, (z0 + z1) / 2, x1 - x0 + 0.1, 0.1, z1 - z0 + 0.1, 0xcdb99c)
  }
}

function ground(k) {
  const y0 = terrace * M, y1 = sill * M, g = library.eave + library.walk
  for (const e of k.sides([inset(g)])) {
    const n = e.n[1] ? library.bays[0] : library.bays[1], b = e.l / n
    k.zone(e, y0, y1, { type: 'curtain', col: 1.33, lines: [0.4, 0.7], frame: bronze, tint: 0x8d9aa0, mw: 0.08, out: 0.1 })
    k.on(e, e.l / 2, y1 - 0.2, 0.05, e.l, 0.4, 0.1, cream, 'fu')
    for (let i = 0; i < n; i++) k.on(e, (i + 0.5) * b, (y0 + y1) / 2, 0.1, 0.42, y1 - y0, 0.2, cream, 'frl')
  }
  // South entrance: a folded white canopy with its peaks on the three middle piers, over oak doors.
  const { x0, x1, z1, eave } = library, bay = (x1 - x0 - 2 * eave) / library.bays[0], pierAt = (i) => x0 + eave + (i + 0.5) * bay, z = z1 - g, out = 3.25, hi = 6 * M, lo = 5.3 * M, oak = 0x8b5e3c
  for (let i = 2; i < 5; i++) for (const s of [-1, 1]) {
    const p = pierAt(i), v = p + s * bay / 2, [a, b, ya, yb] = s < 0 ? [v, p, lo, hi] : [p, v, hi, lo]
    k.plate([[a, ya, z + out], [b, yb, z + out], [b, yb, z], [a, ya, z]], 0.42 * M, 0xf4f1ea, { under: 0xe4ddd0, side: 0xf4f1ea })
  }
  const front = line([pierAt(3) - 2.3, z], [pierAt(3) + 2.3, z]), top = terrace * M + 1.65
  k.on(front, 2.3, (y0 + top) / 2, 0.14, 4.6, top - y0, 0.16, oak, 'frlt')
  for (let i = 0; i < 4; i++) for (const [a, b] of [[y0 + 0.08, top - 0.12]]) { k.glazed(front, i * 1.15 + 0.1, i * 1.15 + 1.05, a, b, 0.226, 0x9fb0b4, i, 0); k.on(front, i * 1.15 + (i % 2 ? 0.2 : 0.95), y0 + 0.65, 0.25, 0.03, 0.4, 0.04, 0xd8d4cc, 'frl') }
  k.on(front, 2.3, top + 0.2, 0.16, 4.6, 0.3, 0.1, bronze, 'frltu'); k.sign(front, 2.3, top + 0.2, 0.215, 3.3, 0.26, 'HAYDEN LIBRARY', '#efe6d6', '#3a2e27')
  // Walled service yard on the east side, partly under the screens.
  const yard = [[782.34, 1139.6], [789.5, 1139.6], [789.5, 1168.2], [782.34, 1168.2]]
  for (const e of k.sides([yard])) if (e.n[0] !== -1) {
    const u = (x) => (x - e.a[0]) * e.t[0]
    k.face(e, 0, e.l, 0.5 * M, 7.62 * M, 'splitblock', 0xd9cbb8)
    if (e.n[1]) { const [a, b] = [u(784.3), u(789.5)].sort((p, q) => p - q); k.face(e, a, b, 7.62 * M, 8.8 * M, 'splitblock', 0xd9cbb8); k.on(e, (a + b) / 2, 8.8 * M, -0.12, b - a + 0.1, 0.08, 0.34, white); k.on(e, (a + b) / 2, 8.2 * M, -0.24, b - a, 1.2 * M, 0.02, 0xc9bba8, 'b') }
    else { k.on(e, e.l / 2, 7.66 * M, -0.1, e.l, 0.1, 0.3, white); for (const [c, w] of [[5, 2.2], [15.5, 2.2]]) { k.on(e, c, (1.25 + 1.4) * M, 0.02, w, 2.7 * M, 0.06, 0x8f897f, 'frlt'); k.on(e, c, (1.25 + 1.4) * M, 0.055, 0.03, 2.7 * M, 0.02, 0x5f5a54, 'f') } }
  }
  k.cap([yard], 7.62 * M, 0xd8d3c8)
}

// Walls, rails and treads of the built ground come from its plan; the south side stands on brown walls.
function site(k) {
  builtGround(k, 'Hayden Library', { wall: (d, p) => (['bed', 'block', 'rim'].includes(d.top?.[4]) && p[1] > 1183 ? brown : wall), edge: white, rail: steel })
  // White tapered blocks along the edge above the court, one under every coffer.
  const edge = 1119.86, p = (library.x1 - library.x0 - 2 * library.eave) / 35
  for (let i = 4; i < 34; i++) {
    const x = library.x0 + library.eave + (i + 0.5) * p, y = terrace * M, e = { a: [x, edge], t: [-1, 0], n: [0, -1], l: 1 }, lo = 0.39 * M, hi = 0.26 * M, h = 1.04 * M, d = 0.1
    k.poly(e, [[-lo, y], [lo, y], [hi, y + h], [-hi, y + h]], 'paint', white, d); k.poly({ ...e, t: [1, 0], n: [0, 1] }, [[-lo, y], [lo, y], [hi, y + h], [-hi, y + h]], 'paint', white, d)
    for (const s of [-1, 1]) { const q = [[x + s * lo, y, edge + s * d], [x + s * lo, y, edge - s * d], [x + s * hi, y + h, edge - s * d], [x + s * hi, y + h, edge + s * d]]; k.quad('paint', ...q, cream) }
    k.box(x, y + h, edge, hi * 2, 0.02, d * 2, white, 0, 't')
  }
  // Lower reading rooms look into the court through glass.
  const low = { a: [784, 1119.64], t: [-1, 0], n: [0, -1], l: 784 - 751.1 }
  k.zone(low, -1.93 * M, 0.95 * M, { type: 'curtain', col: 1.39, lines: [0.72], frame: bronze, tint: 0x8d9aa0 }, 0.02)
  // Handrails up the middle of the main steps.
  for (const x of [766.6, 768.5, 770.4]) for (const h of [0.55, 0.34]) { const e = { a: [x, 1184.3], t: [0, 1], n: [1, 0], l: 1.9 }; k.bar(e, 0, terrace * M + h, 1.9, 0.97 * M + h, 0, 0.035, 0.035, steel, 'fbtu'); if (h > 0.5) for (const u of [0.04, 1.86]) k.on(e, u, (terrace + (0.97 - terrace) * (u / 1.9)) * M + 0.27, 0, 0.035, 0.56, 0.035, steel, 'fbrl') }
}

export const buildings = [{
  name: 'Hayden Library', ids: [28822655],
  build(k) { screenSheet(); Object.assign(k.m, wallMats()); screens(k); roof(k); ground(k); site(k) },
}]
