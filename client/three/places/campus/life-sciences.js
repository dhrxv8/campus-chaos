// The two decks between Life Sciences C and E, and the greenhouse on E.
// Plan coordinates are map units. Heights are metres above the survey datum.
import { lifeC } from '../../../geo/landmark-plans.js'
import { line } from './ground.js'
import { M } from './kit.js'

const red = 0xb73831, ivory = 0xeee7d8, grey = 0x797c78, girder = 0x4e5755
function slab(k, x0, z0, x1, z1, low, high, colour) {
  k.box((x0 + x1) / 2, (low + high) * M / 2, (z0 + z1) / 2, x1 - x0, (high - low) * M, z1 - z0, colour)
}

function rail(k, e, side, h0, h1) {
  const n = Math.ceil(e.l / 1.55)
  for (const h of [0.21, 0.42, 0.63, 0.84, 1.06]) {
    const r = h > 1 ? 0.044 : 0.014
    k.bar(e, 0, (h0 + h) * M, e.l, (h1 + h) * M, side, r, r, ivory, 'fbtu')
  }
  for (let i = 0; i <= n; i++) {
    k.on(e, e.l * i / n, (h0 + (h1 - h0) * i / n + 0.53) * M, side, 0.035, 1.06 * M, 0.035, grey, 'fbrl')
  }
}

export function lifeBridge(k) {
  // The west plate is open in the middle and forked above the upper walk.
  const [[x, z, w, d], [u, v, a, b]] = lifeC.supports
  const plate = (z0, z1, y0, y1) => slab(k, x - w / 2, z + z0, x + w / 2, z + z1, y0, y1, red)
  const r = d / 2
  plate(-r, r, 1.1, 8.45)
  for (const sign of [-1, 1]) {
    const band = (s, t, lo, hi) => plate(...(sign < 0 ? [-t, -s] : [s, t]), lo, hi)
    band(0.59, r, 8.45, 10.58)
    band(0.81, r, 18.2, 20.97)
  }
  plate(-r, r, 10.58, 18.2)
  slab(k, u - a / 2, v - b / 2, u + a / 2, v + b / 2, 1.1, 8.13, red)
  slab(k, 813.31, 1098.76, 813.65, 1099.27, 6.96, 21, grey)
  slab(k, 810.66, 1098.83, 813.55, 1099.17, 20.14, 21, grey)
  for (const [lo, hi] of [[1.65, 7.45], [15.12, 18.2]]) slab(k, x - 0.36, z - 0.16, x - 0.16, z + 0.16, lo, hi, grey)

  // The upper deck runs straight. Taper the steel beams towards the buildings.
  const high = line([811.5, 1092.7], [812.88, 1104.65]), h = 16.78, mid = high.l * 0.53
  k.on(high, high.l / 2, h * M - 0.09, 0, high.l, 0.18, 1.73, ivory, 'fbrltu')
  for (const s of [-1, 1]) {
    rail(k, high, s * 0.82, h, h)
    const web = [[0, h * M - 0.29], [mid, h * M - 0.98], [high.l, h * M - 0.29], [high.l, h * M - 0.17], [0, h * M - 0.17]]
    k.poly(high, web, 'paint', girder, s * 0.57)
    k.poly(high, web.reverse(), 'paint', girder, s * 0.57)
    for (const end of [0, high.l]) k.bar(high, end, h * M - 0.29, mid, h * M - 0.98, s * 0.57, 0.06, 0.15, grey, 'fbtu')
  }

  // The lower landings differ by 1.15 m. A ramp doubles back to the east of the plates.
  const run = (p, q, low, top, width, sides) => {
    const e = line(p, q)
    k.bar(e, 0, low * M - 0.11, e.l, top * M - 0.11, 0, 0.22, width, ivory, 'fbrltu')
    for (const s of sides) rail(k, e, s * (width / 2 - 0.035), low, top)
  }
  run([811.77, 1092.62], [811.97, 1099], 5.83, 5.83, 2.08, [1])
  rail(k, line([812.8, 1092.8], [812.96, 1097.36]), 0, 5.83, 5.83)
  run([812.98, 1098.18], [817.75, 1098.18], 5.83, 6.41, 1.64, [-1, 1])
  run([813.65, 1099.82], [817.75, 1099.82], 6.98, 6.41, 1.64, [1])
  run([818.49, 1097.36], [818.49, 1100.64], 6.41, 6.41, 1.48, [-1])
  for (const at of [1097.36, 1100.64]) rail(k, line([817.75, at], [819.23, at]), 0, 6.41, 6.41)
  run([812.27, 1099], [812.27, 1104.66], 6.98, 6.98, 2.76, [1])
  rail(k, line([813.65, 1100.64], [813.65, 1102.34]), 0, 6.98, 6.98)
  // Balcony against the tower, splayed towards its entrance.
  for (const [l, r, x0, x1] of [[807.4, 810.89, 810.45, 810.89], [813.65, 818.75, 813.65, 815.1]]) {
    k.plate([[l, 6.98 * M, 1104.55], [r, 6.98 * M, 1104.55], [x1, 6.98 * M, 1102.34], [x0, 6.98 * M, 1102.34]], 0.22, ivory)
    rail(k, line([x0, 1102.34], [x1, 1102.34]), 0, 6.98, 6.98)
    const side = x0 === l ? [r, x1] : [l, x0]
    rail(k, line([side[0], 1104.55], [side[1], 1102.34]), 0, 6.98, 6.98)
  }
  // Glazed doors at the four landings. Bring the frames out to the rib tips on C.
  for (const [x, z, y, side] of [[811.77, 1093.29, 5.83, 1], [811.5, 1093.29, h, 1], [812.27, 1104.28, 6.98, -1], [812.88, 1104.28, h, -1]]) {
    const e = line([x - side * 0.86, z], [x + side * 0.86, z])
    k.on(e, 0.86, y * M + 0.91, -0.31, 1.72, 1.82, 0.62, girder)
    for (const u of [0.46, 1.26]) {
      k.pane(e, u, y * M + 0.9, 0.012, 0.74, 1.64, 'glass')
      k.on(e, 0.86 + (u - 0.86) / 4, y * M + 0.7, 0.055, 0.025, 0.42, 0.06, ivory)
    }
    k.on(e, 0.86, y * M + 1.83, 0.06, 1.86, 0.085, 0.35, grey)
  }
}

// A barrel roof rises from 47.55 m to 49.52 m above map zero. The dark
// rectangles in the aerial are greenhouse glazing, split by a service aisle.
export function greenhouse(k) {
  const frame = 0xbcc6c0, base = 42.45, lo = 47.55, n = 12
  const section = i => [1108.12 + i, (49.52 - 1.97 * ((i - n / 2) / (n / 2)) ** 2) * M]
  const wall = (p, q) => k.zone(line(p, q), base * M, lo * M, { type: 'curtain', col: 1.5, lines: [0.3, 0.7], tint: 0x8cabb4, frame, rows: 1 })
  for (const [west, east] of [[812.18, 824.04], [825.45, 827.81]]) {
    wall([east, 1108.12], [west, 1108.12])
    wall([west, 1120.12], [east, 1120.12])
    wall([west, 1108.12], [west, 1120.12])
    wall([east, 1120.12], [east, 1108.12])
    const count = Math.round((east - west) / 1.18)
    for (let i = 0; i < n; i++) {
      const [z, h] = section(i), [v, y] = section(i + 1)
      k.slope([[west, h, z], [west, y, v], [east, y, v], [east, h, z]], 'paint', i % 2 ? 0x7195a3 : 0x698a99)
      k.box((west + east) / 2, h, z, east - west, 0.038, 0.04, frame)
      for (let j = 0; j <= count; j++) {
        const x = west + (east - west) * j / count, rib = line([x, z], [x, v])
        k.bar(rib, 0, h, 1, y, 0, 0.05, 0.06, frame, 'fbtu')
        if (!j || j === count) {
          const cap = [[0, lo * M], [1, lo * M], [1, y], [0, h]]
          k.poly(rib, j ? cap.reverse() : cap, 'paint', 0x7796a1)
        }
      }
    }
  }
  slab(k, 824.04, 1108.12, 825.45, 1120.12, base, 49.3, 0xbcb9ad)
  slab(k, 824.3, 1110.1, 825.04, 1118.66, 49.29, 50.7, ivory)
  // Equipment stands separately on the west roof. Keep the open service aisles.
  for (const [x, z, u, v, h] of [[805.1, 1107.52, 809.23, 1111.4, 46.2], [809.24, 1109.52, 811.38, 1112.8, 45.53], [806.6, 1111.4, 809.3, 1114.1, 45.9], [807.4, 1115.1, 809.8, 1118.57, 47.12], [805.6, 1120, 811.6, 1120.9, 47.36]]) {
    slab(k, x, z, u, v, base, h, 0xc3bcb2)
    for (let y = h - 1.12; y < h; y += 0.2) slab(k, x + 0.12, v, u - 0.12, v + 0.06, y, y + 0.09, grey)
  }
}

// The short link at B has a lower roof than the blocks and vents above it.
export function linkRoof(k) {
  for (const [x, z, u, v, h] of [
    [833.12, 1100.56, 841.6, 1102, 13.33], [833.18, 1102, 837.23, 1105.15, 12.18],
    [835, 1105.15, 836.94, 1108.18, 11.65], [835, 1108.18, 836.98, 1113.08, 12.99],
    [841.1, 1101.2, 843.83, 1105, 11.48], [841.12, 1106.1, 843.04, 1107.9, 11.01],
  ]) {
    slab(k, x, z, u, v, 9.1, h, 0xb8ab97)
    slab(k, x - 0.03, z - 0.03, u + 0.03, v + 0.03, h, h + 0.08, ivory)
  }
}
