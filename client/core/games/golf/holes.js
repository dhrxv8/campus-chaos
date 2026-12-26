// Six holes in local metres. The rules roll balls over this and the scene draws from it, so what
// you see is what you hit. Play runs from the tee at the origin towards -z.
// Everything that moves is a pure function of absolute game time.
export const BALL = 0.07
export const CUP = 0.16
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
const wrap = (v, n) => ((v % n) + n) % n
const TAU = Math.PI * 2

// Floors. The first patch that contains a point wins, so a hole never has two levels in one spot.
const flat = (poly, y = 0, kind = 'turf', more = {}) => ({ poly, y, h: () => y, flat: true, kind, ...more })
const slope = (poly, h, kind = 'turf', more = {}) => ({ poly, h, kind, ...more })
const round = (x, z, r, n = 32) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * TAU), z + r * Math.sin((i / n) * TAU)])

function finish(hole) {
  for (const p of hole.floors) {
    if (!p.poly) continue
    let area = 0
    p.poly.forEach(([x, z], i) => { const [u, v] = p.poly[(i + 1) % p.poly.length]; area += x * v - u * z })
    if (area < 0) p.poly.reverse()
    p.box = [0, 1].flatMap((k) => [Math.min(...p.poly.map((q) => q[k])), Math.max(...p.poly.map((q) => q[k]))])
    const { poly, box } = p
    p.in = (x, z) => {
      if (x < box[0] - 0.01 || x > box[1] + 0.01 || z < box[2] - 0.01 || z > box[3] + 0.01) return false
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1]
        if (dx * (z - a[1]) - dz * (x - a[0]) < -0.004 * Math.hypot(dx, dz)) return false
      }
      return true
    }
  }
  hole.floor = (x, z) => hole.floors.find((p) => p.in(x, z))
  hole.walls = []
  for (const r of hole.rails) {
    const pts = r.shut ? [...r.pts, r.pts[0]] : r.pts
    r.line = []
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = r.y === undefined ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)) : 1
      for (let k = i > 1 ? 1 : 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n
        r.line.push([x, r.y ?? near(hole, x, z), z])
      }
    }
    for (let i = 1; i < r.line.length; i++) {
      const [ax, ay, az] = r.line[i - 1], [bx, by, bz] = r.line[i], w = r.w ?? 0.08
      hole.walls.push({
        ax, az, bx, bz, ay, by, w, high: r.high ?? 0.2, e: r.e ?? 0.62, kind: r.kind || 'wood', rub: r.rub, dx: bx - ax, dz: bz - az,
        len: (bx - ax) ** 2 + (bz - az) ** 2 || 1e-9,
        x0: Math.min(ax, bx) - w - BALL, x1: Math.max(ax, bx) + w + BALL, z0: Math.min(az, bz) - w - BALL, z1: Math.max(az, bz) + w + BALL,
      })
    }
  }
  // Walls by half-metre cell. A shot asks a few thousand times.
  const cells = new Map(), none = []
  for (const w of hole.walls) for (let i = Math.floor(w.x0 * 2); i <= Math.floor(w.x1 * 2); i++) for (let j = Math.floor(w.z0 * 2); j <= Math.floor(w.z1 * 2); j++) {
    const key = i * 1000 + j
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(w)
  }
  hole.near = (x, z) => cells.get(Math.floor(x * 2) * 1000 + Math.floor(z * 2)) || none
  hole.movers ||= []
  hole.jets ||= []
  hole.route.reduceRight((sum, p, i, list) => {
    const q = list[i + 1]
    return (p[2] = q ? sum + Math.hypot(p[0] - q[0], p[1] - q[1]) : 0)
  }, 0)
  // Distance still to travel along the intended line, which is what "closer" means on a spiral.
  hole.left = (x, z) => {
    let best = 1e9, left = 0
    for (let i = 0; i < hole.route.length - 1; i++) {
      const [ax, az, al] = hole.route[i], [bx, bz, bl] = hole.route[i + 1]
      const k = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
      const d = Math.hypot(x - ax - k * (bx - ax), z - az - k * (bz - az))
      if (d < best - 1e-6) { best = d; left = al + (bl - al) * k }
    }
    return left + best * 0.6
  }
  const c = hole.cup
  c.y = near(hole, c.x, c.z)
  hole.tee.y = near(hole, hole.tee.x, hole.tee.z)
  return hole
}
// A rail sits on the edge of the turf, so look a little either side for the floor.
function near(hole, x, z) {
  for (const d of [0, 0.03, 0.12, 0.3]) for (let i = 0; i < 8; i++) {
    const u = x + d * Math.cos((i * TAU) / 8), v = z + d * Math.sin((i * TAU) / 8), p = hole.floor(u, v)
    if (p) return p.h(u, v)
  }
  return 0
}

// 1. The lawn waters itself at the exact moment you need it not to.
const jet = (z, side, phase) => ({ z, side, x: side * 1.78, phase, x0: -1.6, x1: 1.6, z0: z - 0.55, z1: z + 0.55, on: (t) => wrap(t + phase, 4.4) < 1.9, push: -side * 7.5 })
const sprinklers = {
  id: 'lawn', name: 'Keep off the grass', joke: 'The sprinklers know your schedule.', par: 2, hour: 16.85,
  tee: { x: 0, z: 0 }, cup: { x: 0.9, z: -14.2 }, base: -0.9,
  ruin: 'got power washed by a sprinkler', splash: 'Found the only puddle in Tempe. +1',
  floors: [
    slope(rect(-1.6, 1.6, 1.2, -11.6), (x, z) => 0.1 * Math.exp(-(((z + 5.5) / 0.75) ** 2))),
    flat([[-1.6, -11.6], [1.6, -11.6], [2.7, -12.7], [2.7, -15.2], [1.9, -16], [-1.9, -16], [-2.7, -15.2], [-2.7, -12.7]]),
  ],
  rails: [
    { pts: [[-1.6, -3], [-1.6, 1.2], [1.6, 1.2], [1.6, -11.6], [2.7, -12.7], [2.7, -15.2], [1.9, -16], [-1.9, -16], [-2.7, -15.2], [-2.7, -12.7], [-1.6, -11.6], [-1.6, -5]] },
    { pts: [[-0.35, -11.9], [0.3, -11.9]], w: 0.14, high: 0.3, kind: 'stone', prop: 'stone' },
  ],
  jets: [jet(-4, 1, 0), jet(-7.2, -1, 1.5), jet(-10.1, 1, 2.9)],
  water: rect(-3.4, -1.7, -2.6, -5.4),
  route: [[0, 0], [0.1, -11], [0.9, -14.2]],
}
// 2. Three crossings, three riders, zero eye contact.
const rider = (axis, x, z, reach, w, phase) => ({
  kind: 'scooter', axis, x, z, reach, r: 0.13, y0: 0, y1: 0.9, e: 0.75, pop: 1.5,
  at(t) {
    const s = Math.sin(t * w + phase) * reach, v = Math.cos(t * w + phase) * reach * w
    return axis === 'x'
      ? { ax: x + s - 0.5, az: z, bx: x + s + 0.5, bz: z, vx: v, vz: 0, s, v }
      : { ax: x, az: z + s - 0.5, bx: x, bz: z + s + 0.5, vx: 0, vz: v, s, v }
  },
})
const scooters = {
  id: 'scooter', name: 'Right of way', joke: 'They do not see you. They will never see you.', par: 3, hour: 17,
  tee: { x: 0, z: 0 }, cup: { x: 5.2, z: -16.1 }, base: -0.9,
  ruin: 'was run over by somebody texting', splash: 'Left campus on a scooter. +1',
  floors: [
    slope(rect(-1.5, 1.5, 1.2, -7), (x, z) => 0.07 * Math.exp(-(((z + 3.6) / 0.6) ** 2))),
    flat([[-1.5, -7], [6.5, -7], [6.5, -8.9], [5.4, -10], [-0.4, -10], [-1.5, -8.9]]),
    slope([[3.5, -10], [6.5, -10], [6.5, -16.4], [5.9, -17], [4.1, -17], [3.5, -16.4]], (x, z) => 0.07 * Math.exp(-(((z + 12.8) / 0.6) ** 2))),
    flat([[5.4, -10], [6.5, -8.9], [6.5, -10]]),
  ],
  rails: [
    { pts: [[-1.5, -3], [-1.5, 1.2], [1.5, 1.2], [1.5, -3]] },
    { pts: [[1.5, -4.2], [1.5, -7], [6.5, -7], [6.5, -12.2]] },
    { pts: [[6.5, -13.4], [6.5, -16.4], [5.9, -17], [4.1, -17], [3.5, -16.4], [3.5, -13.4]] },
    { pts: [[3.5, -12.2], [3.5, -10], [-0.4, -10], [-1.5, -8.9], [-1.5, -4.2]] },
    { pts: [[0.55, -5.7]], shut: true, w: 0.16, high: 0.5, kind: 'cone', prop: 'cone' },
    { pts: [[-0.6, -5.7]], shut: true, w: 0.16, high: 0.5, kind: 'cone', prop: 'cone' },
    { pts: [[2.9, -8]], shut: true, w: 0.16, high: 0.5, kind: 'cone', prop: 'cone' },
    { pts: [[4.9, -14.6]], shut: true, w: 0.16, high: 0.5, kind: 'cone', prop: 'cone' },
  ],
  movers: [rider('x', 0, -3.6, 2.7, 1, 0), rider('z', 1.7, -8.5, 0.72, 1.7, 1), rider('x', 5, -12.8, 2.7, 1.12, 2.2)],
  route: [[0, 0], [0, -8.2], [5, -8.4], [5.2, -16.1]],
}
// 3. The clip. Tee on a dorm roof, green on the far side of gravity.
const drop = 9
const roof = {
  id: 'roof', name: 'Roof closed', joke: 'Move-out day. The mattress is structural.', par: 3, hour: 17.35, slow: 0.6,
  tee: { x: 0, z: 0 }, cup: { x: 0.5, z: -18.5 }, base: -0.6, roof: drop,
  ruin: 'lost an argument with a roof', splash: 'Landed in somebody’s moving truck. +1',
  floors: [
    flat(rect(-1.7, 1.7, 1.4, -0.9), drop),
    // Just gentle enough that a full-power putt stays on the ramp, then a small kick at the lip.
    slope(rect(-1.7, 1.7, -0.9, -6.3), (x, z) => { const s = -0.9 - z, u = Math.max(0, s - 4); return drop - (u ? 0.8 + 0.4 * u - 0.179 * u * u : 0.05 * s * s) }),
    slope(round(0, -18, 4.6), (x, z) => 0.033 * Math.max(0, Math.hypot(x - 0.3, z + 18.3) - 0.3) ** 2, 'turf', { drag: 1.7 }),
    slope(rect(-1.3, 1.3, -9.6, -13.3), (x, z) => 0.42 + 0.05 * (z + 9.6), 'pad', { e: 0.88 }),
    slope(rect(2.4, 5.2, -9.2, -12.2), (x, z) => 3 + 0.3 * (z + 9.2), 'pad', { e: 0.62, awning: true }),
  ],
  rails: [
    { pts: [[-1.7, -6.3], [-1.7, 1.4], [1.7, 1.4], [1.7, -6.3]], high: 0.26 },
    { pts: round(0, -18, 4.6).filter(([, z]) => z < -15.4).sort((a, b) => Math.atan2(a[0], -a[1] - 18) - Math.atan2(b[0], -b[1] - 18)), high: 1.5, e: 0.35, kind: 'hedge', prop: 'hedge', w: 0.22 },
  ],
  route: [[0, 0], [0, -6.3], [0, -17], [0.5, -18.5]],
}
// 4. The dish return moves at the speed of finals week.
const dish = (phase) => ({
  kind: 'dish', r: 0.3, y0: 0, y1: 0.34, e: 0.55, pop: 0.5,
  at(t) { const x = -2.9 + wrap(t * 1.05 + phase, 6.3); return { ax: x, az: -6.1, bx: x, bz: -6.1, vx: Math.abs(x) < 2.85 ? 1.05 : 0, vz: 0, x } },
})
const spin = 0.95
const pick = (i) => ({
  kind: 'pick', r: 0.07, y0: 0, y1: 0.3, e: 0.5, pop: 0.35, w: spin, cx: 0, cz: -11.2,
  at(t) {
    const a = t * spin + (i * TAU) / 3, c = Math.cos(a), s = Math.sin(a)
    return { ax: c, az: -11.2 + s, bx: c * 2, bz: -11.2 + s * 2, vx: 0, vz: 0, w: spin, a }
  },
})
const dining = {
  id: 'dining', name: 'Dish return', joke: 'Today’s special: yesterday’s special.', par: 3, hour: 17.1,
  tee: { x: 0, z: 0 }, cup: { x: -0.5, z: -14.1 }, base: -0.9,
  ruin: 'got folded by a cheeseburger', splash: 'Went out with the dirty dishes. +1',
  floors: [
    flat(rect(-1.5, 1.5, 1.2, -4.6)),
    flat(rect(-1.5, 1.8, -4.6, -7.6), 0, 'belt', { flow: [1.05, 0] }),
    flat([[-1.5, -7.6], [1.5, -7.6], [3.1, -9.2], [3.1, -14.4], [2.2, -15.3], [-2.2, -15.3], [-3.1, -14.4], [-3.1, -9.2]]),
  ],
  sauce: { x: 1.5, z: -13.2, r: 0.75 },
  rails: [
    { pts: [[1.5, -4.6], [1.5, 1.2], [-1.5, 1.2], [-1.5, -5.65]], kind: 'fries' },
    { pts: [[-1.5, -6.55], [-1.5, -7.6], [-3.1, -9.2], [-3.1, -14.4], [-2.2, -15.3], [2.2, -15.3], [3.1, -14.4], [3.1, -9.2], [1.5, -7.6]], kind: 'fries' },
    { pts: [[0, -11.2]], shut: true, w: 1, high: 1.1, e: 0.7, kind: 'bun', prop: 'burger' },
    { pts: [[-2.1, -9.6]], shut: true, w: 0.3, high: 0.8, e: 1.05, kind: 'cup', prop: 'soda' },
    { pts: [[2.1, -9.6]], shut: true, w: 0.3, high: 0.8, e: 1.05, kind: 'cup', prop: 'soda' },
  ],
  movers: [dish(0), dish(2.1), dish(4.2), pick(0), pick(1), pick(2)],
  route: [[0, 0], [0, -7.8], [-1.6, -10.6], [-1.5, -12.4], [-0.5, -14.1]],
}
// 5. A barrier arm with a grudge, a ramp that gives refunds, and one very booted car.
const DECK = 1.2
const arm = {
  kind: 'arm', r: 0.06, e: 0.35, pop: 0, y0: 0, y1: 0.4,
  lift: (t) => { const k = wrap(t, 5); return k < 2.1 ? 0 : k < 2.7 ? smooth(2.1, 2.7, k) : k < 4.4 ? 1 : 1 - smooth(4.4, 5, k) },
  at(t) { const up = this.lift(t); return { ax: -1.6, az: -3, bx: 1.5 - 3 * up, bz: -3, vx: 0, vz: 0, up, off: up > 0.16 } },
}
const car = (x, z, a) => { // a parked car is a bumper-height box
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, z + u * s + v * c]
  return { pts: [at(-0.62, -1.35), at(0.62, -1.35), at(0.62, 1.35), at(-0.62, 1.35)], shut: true, y: DECK, high: 0.85, w: 0.1, e: 0.5, kind: 'car', prop: 'car', car: { x, z, a } }
}
const garage = {
  id: 'garage', name: 'Permit required', joke: 'First hour: one kidney. Lot full, spiritually.', par: 4, hour: 17.5,
  tee: { x: 0, z: 0 }, cup: { x: 6.9, z: -12.4 }, base: -0.9,
  ruin: 'got booted in the parking garage', splash: 'Towed at owner’s expense. +1',
  floors: [
    slope(rect(-1.6, 1.6, 1.2, -10.2), (x, z) => DECK * smooth(-4.4, -9.6, z)),
    slope([[-1.6, -10.2], [8.3, -10.2], [8.3, -13.9], [7.2, -15], [-0.4, -15], [-1.6, -13.8]], (x) => DECK + 0.05 * Math.exp(-(((x - 3.1) / 0.28) ** 2))),
  ],
  rails: [
    { pts: [[1.6, -10.2], [1.6, 1.2], [-1.6, 1.2], [-1.6, -13.8], [-0.4, -15], [7.2, -15], [8.3, -13.9], [8.3, -10.2], [1.6, -10.2]], kind: 'curb' },
    car(4.9, -11.4, 0.06), car(5.2, -14.3, Math.PI / 2),
  ],
  movers: [arm],
  route: [[0, 0], [0, -11.8], [1.4, -12.7], [5.6, -12.95], [6.9, -12.4]],
}
// 6. One full lap of a desert butte. The hill keeps receipts.
const R0 = 5.7, R1 = 3.05, SPAN = 5.35, WIDE = 0.95, TOP = 1.9, FAST = 0.6 // Baked-hard ground: a good hit carries, and a weak one keeps rolling back.
const track = (a) => R0 + (R1 - R0) * (a / SPAN)
const climb = (a) => TOP * (0.5 * smooth(0.35, 1.9, a) + 0.5 * smooth(2.75, 4.3, a))
const butte = {
  id: 'butte', name: 'Leg day', joke: 'Hit it softly. Meet it again at the bottom.', par: 5, hour: 17.8,
  tee: { x: R0, z: -2 }, cup: { x: -0.55, z: 0.2 }, base: -0.9, track, climb, span: SPAN, wide: WIDE, top: TOP,
  ruin: 'was sent back down the mountain', splash: 'Fell off a mountain. Respect. +1',
  floors: [
    flat(rect(R0 - WIDE, R0 + WIDE, 0.02, -3.1), 0, 'turf', { drag: FAST }),
    {
      kind: 'turf', drag: FAST, spiral: true, box: [-6.7, 6.7, -6.7, 6.7],
      in(x, z) { const a = wrap(Math.atan2(z, x), TAU); return a <= SPAN + 0.002 && Math.abs(Math.hypot(x, z) - track(a)) <= WIDE + 0.004 },
      h: (x, z) => climb(wrap(Math.atan2(z, x), TAU)),
    },
    flat(round(0, 0, 2.2, 40), TOP),
  ],
  rails: [],
  route: [],
}
{
  const ring = (side, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n, r = track(a) + side * WIDE; return [r * Math.cos(a), r * Math.sin(a)] })
  const inner = SPAN - 0.95
  // Outer timber all the way round, then a curl that turns a good shot onto the summit.
  const end = ring(1, SPAN, SPAN, 0)[0], from = Math.atan2(end[1], end[0]), curl = []
  for (let i = 1; i <= 10; i++) { const a = from + (i / 10) * (TAU - SPAN + 0.02), r = 4 - 1.75 * smooth(0, 7, i); curl.push([r * Math.cos(a), r * Math.sin(a)]) }
  butte.rails.push({ pts: [[R0 - WIDE, 0], [R0 - WIDE, -3.1], [R0 + WIDE, -3.1], [R0 + WIDE, 0], ...ring(1, 0, SPAN, 54).slice(1), ...curl], kind: 'wood', rub: 0.05 })
  butte.rails.push({ pts: ring(-1, 0, inner, 48), kind: 'rock', prop: 'rock', high: 0.5 })
  butte.rails.push({ pts: Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * inner; return [2.2 * Math.cos(a), 2.2 * Math.sin(a)] }), kind: 'rock', prop: 'rock', high: 0.2 })
  butte.floors.push(flat([[2.2 * Math.cos(SPAN - 0.05), 2.2 * Math.sin(SPAN - 0.05)], [3.9 * Math.cos(SPAN - 0.05), 3.9 * Math.sin(SPAN - 0.05)], [2.25, -0.02], [2.1, 0.02]], TOP))
  butte.route.push([R0, -2], ...Array.from({ length: 16 }, (_, i) => { const a = (i / 15) * (SPAN - 0.25), r = track(a); return [r * Math.cos(a), r * Math.sin(a)] }), [-0.55, 0.2])
}

export const holes = [sprinklers, scooters, roof, dining, garage, butte].map(finish)
// The roof is in every quick round. The other two change with each rematch.
export const quick = [[0, 2, 5], [3, 4, 2], [1, 2, 5]]
export const full = [0, 1, 3, 2, 4, 5]
