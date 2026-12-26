// Pedestrian bridges over University Drive: the 1960s concrete arch on Palm Walk and the
// 2022 bridge beside Rural Road. The simulation has one position per point on the map, so
// this file also decides, for drawing only, who is on a deck and who passes underneath.
import * as T from 'three'
import { elevation as terrain } from '../../geo/navigation.js'
import { spans } from '../../geo/lake-bridges.js'
import { names } from '../../geo/names.js'
import { mesh, painted, unit } from '../geometry.js'
import { lettering } from '../materials.js'
export const owns = []
export const looks = []

// ---------------------------------------------------------------- layout
// Paths run along the deck: points [x, z], half = walkable half width, thick = girder depth,
// level = [distance along the path, height] in game units.
const LOW = 1.8 // below this rise nobody fits underneath, so the space is a solid abutment
const metres = (rows) => rows.map(([s, y]) => [s, y / unit])
const PALM = 875.95,
  NORTH = 921.2
// USGS lidar along the deck (metres above the 355 m datum). A tree hides z 955 to 965 from
// the scanner, so 958 and 962 are interpolated.
const arch = metres(
  [
    [921.2, 1.8], [923, 2.25], [925, 2.95], [927, 3.7], [930, 4.86], [934, 6.48], [938, 7.6], [942, 8.15], [945, 8.25],
    [948, 8.02], [950, 7.75], [952, 7.3], [954, 6.55], [958, 5.15], [962, 3.75], [966, 2.4], [967.5, 2.08],
  ].map(([z, y]) => [z - NORTH, y]),
)
// The bridge is newer than the lidar survey. Its height is an estimate: about 5.3 m clear over the road.
const TOP = 5.75
const deck2 = [[1154.75, 922.75], [1156.85, 924.87], [1165.33, 933.46], [1165.99, 955.28], [1171.94, 962.81]]
const foot = (x, z) => terrain(x, z)
const stairNorth = [[1156.85, 924.87], [1161.04, 921.34], [1166.61, 919.44], [1172, 911.75]]
const stairSouth = [[1165.99, 955.6], [1153.9, 956.4]]
function flights(points, breaks) {
  // breaks: fractions of the climb reached at distances along the path. The rest are landings.
  const low = foot(...points.at(-1))
  return breaks.map(([s, f]) => [s, TOP - 0.012 + (low - TOP) * f])
}
const path = (id, points, half, thick, level) => {
  const at = [0]
  for (let i = 1; i < points.length; i++)
    at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  return { id, points, at, length: at.at(-1), half, thick, level }
}
const palm = path('palm', [[PALM, NORTH], [PALM, 967.5]], 1.44, 0.55, arch)
const main = path('main', deck2, 1.72, 0.95, [[0, TOP], [60, TOP]])
const north = path('north', stairNorth, 1.2, 0.45, flights(stairNorth, [[0, 0], [2, 0], [5.3, 0.27], [7.6, 0.27], [10.3, 0.5], [12.6, 0.5], [18.6, 0.97], [20.7, 1]]))
const south = path('south', stairSouth, 1.2, 0.45, flights(stairSouth, [[0, 0], [2.1, 0], [6, 0.47], [7.4, 0.47], [11.8, 1], [12.2, 1]]))
const paths = [palm, main, north, south]
// Road decks over the lake, modelled in lake-bridges.js. Cars and people both belong on them.
const lake = spans.filter((s) => s.road).map((s) => ({ ...path(s.id, s.points, s.half + 0.1, 0.9, s.level), road: true }))
const groups = [[palm], [main, north, south], ...lake.map((p) => [p])].map((list) => {
  const all = list.flatMap((p) => p.points),
    xs = all.map((p) => p[0]),
    zs = all.map((p) => p[1])
  return { list, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }
})
// Raked supports, shared by the models and the camera test: [foot, head, foot half width, head half width, thickness, across]
const legs = []

function levelAt(p, s) {
  const r = p.level
  let i = 1
  while (i < r.length - 1 && s > r[i][0]) i++
  const [a, b] = [r[i - 1], r[i]],
    t = T.MathUtils.clamp((s - a[0]) / (b[0] - a[0]), 0, 1)
  if (p !== palm) return a[1] + (b[1] - a[1]) * t
  // Catmull-Rom keeps the arch smooth under the feet.
  const slope = (j) => {
    const u = r[Math.max(0, j - 1)],
      v = r[Math.min(r.length - 1, j + 1)]
    return ((v[1] - u[1]) / (v[0] - u[0])) * (b[0] - a[0])
  }
  const k = t * t * (3 - 2 * t)
  return a[1] + (b[1] - a[1]) * k + slope(i - 1) * t * (1 - t) ** 2 - slope(i) * t * t * (1 - t)
}
function project(p, x, z) {
  let best = null
  for (let i = 1; i < p.points.length; i++) {
    const [a, b] = [p.points[i - 1], p.points[i]],
      n = p.at[i] - p.at[i - 1],
      ux = (b[0] - a[0]) / n,
      uz = (b[1] - a[1]) / n
    const raw = (x - a[0]) * ux + (z - a[1]) * uz,
      t = T.MathUtils.clamp(raw, 0, n)
    const past = i === 1 && raw < 0 ? -raw : i === p.points.length - 1 && raw > n ? raw - n : 0
    const off = past ? Math.abs((z - a[1]) * ux - (x - a[0]) * uz) : Math.hypot(x - a[0] - t * ux, z - a[1] - t * uz)
    if (!best || Math.max(off - p.half, past) < Math.max(best.off - p.half, best.past)) best = { s: p.at[i - 1] + t, off, past, ux, uz }
  }
  return best
}
// Highest deck over a point: read only, for the camera and for things without a history.
export function deckAt(x, z, pad = 0) {
  let best = null
  for (const { list, box } of groups) {
    const r = pad + 2
    if (x < box[0] - r || z < box[1] - r || x > box[2] + r || z > box[3] + r) continue
    for (const p of list) {
      const hit = project(p, x, z)
      if (hit.off > p.half + pad || hit.past > pad) continue
      const y = levelAt(p, hit.s)
      if (!best || y > best.y) best = { ...hit, y, path: p }
    }
  }
  return best
}

// ---------------------------------------------------------------- who is on the deck
// Snapshots replace their objects, so history is kept by id. Only characters near a bridge are stored.
const history = new Map()
export const tracked = () => history.size
const now = () => globalThis.performance.now()
function appears(q, hit, x, z) {
  // First sight of a character that is already over or under the span.
  const vx = q?.vx || 0,
    vz = q?.vy || 0
  if (Math.hypot(vx, vz) > 0.2) return Math.abs(vx * hit.ux + vz * hit.uz) > Math.abs(vx * hit.uz - vz * hit.ux)
  if (q?.mode !== undefined) {
    // A vehicle that was just parked stays on the level of whoever left it.
    let near = null
    for (const h of history.values()) {
      const d = Math.hypot(h.x - x, h.z - z)
      if (!h.parked && h.inside && d < 1.2 && (!near || d < near.d)) near = { d, over: h.over }
    }
    if (near) return near.over
  }
  return (q?.mode ?? q?.vehicle ?? 0) < 4 // cars belong to the road, people to the walk
}
// Height of q at a point. base is the ground there, in the same game units as the result.
// q needs a stable id. vx and vy, vehicle or mode only help when it appears in mid span.
export function deckHeight(q, x, z, base) {
  const parked = q?.mode !== undefined,
    raw = typeof q === 'object' ? q?.id : q,
    id = raw == null ? null : (parked ? 'parked:' : '') + raw
  let h = id === null ? undefined : history.get(id)
  if (!deckAt(x, z, 5)) {
    if (h) history.delete(id)
    return base
  }
  const t = now()
  // A teleport, or a return after a while out of sight, counts as a new arrival.
  if (h && (Math.hypot(h.x - x, h.z - z) > 4 || (t - h.seen > 3000 && Math.hypot(h.x - x, h.z - z) > 1))) h = undefined
  // Someone on the deck keeps it until clearly past the railing.
  const hit = deckAt(x, z, h?.over ? 0.2 : 0),
    y = hit && Math.max(hit.y, base)
  let over = false
  if (hit) {
    if (y - base < LOW) over = true
    else if (h) over = h.over
    else if (hit.path.road && base < -5) over = true // nobody starts out on the lake bed
    else over = appears(typeof q === 'object' ? q : null, hit, x, z)
  }
  if (id !== null) {
    if (history.size > 400) for (const [k, v] of history) if (t - v.seen > 10000) history.delete(k)
    history.set(id, { x, z, over, inside: !!hit, parked, seen: t })
  }
  return over ? y : base
}

// ---------------------------------------------------------------- camera
const canopy = { a: deck2[2], b: deck2[3], from: 2.3, to: 16.6, wide: 2.35, low: -1.2, high: 2.75, skew: 1.05, lean: 0.62 }
function inCanopy(x, y, z) {
  const hit = project(main, x, z),
    s = hit.s - main.at[2]
  if (s < canopy.from || s > canopy.to) return null
  return hit.off < 1.95 && y > TOP - 0.2 && y < TOP + canopy.high - 0.3
}
function solid(x, y, z) {
  const hit = deckAt(x, z, 0.45)
  if (hit) {
    const ground = terrain(x, z),
      top = Math.max(hit.y, ground) + (hit.off > hit.path.half - 0.2 ? 0.66 : 0.22)
    const under = hit.y - ground < LOW ? -Infinity : hit.y - hit.path.thick - 0.25
    if (y < top && y > under) return true
  }
  for (const { foot: a, head: b, reach } of legs) {
    if (Math.abs(x - a[0]) > 5 || Math.abs(z - a[2]) > 6) continue
    const t = T.MathUtils.clamp((y - a[1]) / (b[1] - a[1]), 0, 1)
    if (y < b[1] && Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[2] - (b[2] - a[2]) * t) < reach + 0.2) return true
  }
  return false
}
// How far back the camera may go (metres) before a deck, a support or the canopy is in the way.
export function cameraReach(focus, eye, yaw, pitch, reach) {
  const x = focus.x / unit,
    y = (focus.y + eye) / unit,
    z = focus.z / unit
  if (!deckAt(x, z, 8)) return reach
  const inside = inCanopy(x, y, z)
  for (let k = 0.15; k <= reach / unit; k += 0.1) {
    const px = x + Math.sin(yaw) * k,
      py = y + Math.tan(pitch) * k,
      pz = z + Math.cos(yaw) * k
    if (solid(px, py, pz) || (inside && inCanopy(px, py, pz) === false)) return Math.max(0.19, (k - 0.15) * unit)
  }
  return reach
}

// ---------------------------------------------------------------- modelling
const steel = 0xb9bcbd,
  white = 0xe9e6dd,
  tan = 0xc9a881,
  tanLight = 0xd9bd98,
  tanDark = 0xa98a68,
  dark = 0x3b3836,
  seam = 0x7f6a52
// Collects flat faces for one material, so that a whole bridge is a handful of draw calls.
class Sheet {
  pos = []
  norm = []
  uv = []
  col = []
  tint = new T.Color(1, 1, 1)
  span = 3.8
  color(c) {
    this.tint.set(c)
    return this
  }
  tri(a, b, c, na, nb, nc) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      l = Math.hypot(...n)
    if (l < 1e-9) return
    for (let i = 0; i < 3; i++) n[i] /= l
    for (const [p, m] of [[a, na], [b, nb], [c, nc]]) {
      this.pos.push(...p)
      this.norm.push(...(m || n))
      this.col.push(this.tint.r, this.tint.g, this.tint.b)
      if (Math.abs(n[1]) > 0.71) this.uv.push(p[0] / this.span, -p[2] / this.span)
      else this.uv.push((Math.abs(n[2]) > 0.65 ? p[0] : p[2]) / this.span, p[1] / this.span)
    }
  }
  quad(a, b, c, d, n) {
    this.tri(a, b, c, n?.[0], n?.[1], n?.[2])
    this.tri(a, c, d, n?.[0], n?.[2], n?.[3])
  }
  // A quad turned to face the given direction, whatever order its corners are in.
  face(out, a, b, c, d) {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]
    const dot = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2]
    if (dot < 0) this.quad(d, c, b, a)
    else this.quad(a, b, c, d)
  }
  // Six faces from two rings of four matching corners.
  block(a, b) {
    const mean = (list) => [0, 1, 2].map((k) => list.reduce((n, q) => n + q[k], 0) / list.length),
      heart = mean([...a, ...b])
    const side = (...q) => this.face(mean(q).map((v, k) => v - heart[k]), ...q)
    for (let i = 0; i < 4; i++) side(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])
    side(...a)
    side(...b)
  }
  tube(a, b, r, n = 6) {
    const A = new T.Vector3(...a),
      w = new T.Vector3(...b).sub(A).normalize()
    const u = new T.Vector3(0, 1, 0)
    if (Math.abs(w.y) > 0.9) u.set(1, 0, 0)
    u.cross(w).normalize()
    const v = w.clone().cross(u),
      ring = []
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2
      ring.push(u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)).toArray())
    }
    const off = (p, d) => p.map((q, k) => q + d[k] * r)
    for (let i = 0; i < n; i++)
      this.quad(off(a, ring[i]), off(a, ring[i + 1]), off(b, ring[i + 1]), off(b, ring[i]), [ring[i], ring[i + 1], ring[i + 1], ring[i]])
  }
  // Sweep an open cross-section [[across, height]...] along stations.
  loft(stations, section) {
    let prev = null
    for (const st of stations) {
      const row = section(st).map(([d, y]) => [st.x + st.nx * d, y, st.z + st.nz * d])
      if (prev) for (let i = 1; i < row.length; i++) this.quad(prev[i - 1], row[i - 1], row[i], prev[i])
      prev = row
    }
  }
  build(root, mat) {
    if (!this.pos.length) return null
    const g = new T.BufferGeometry()
    for (const [k, v, n] of [['position', this.pos, 3], ['normal', this.norm, 3], ['uv', this.uv, 2], ['color', this.col, 3]])
      g.setAttribute(k, new T.Float32BufferAttribute(v, n))
    return mesh(root, g, mat, 0, 0, 0)
  }
}
// Position, sideways direction (mitred at corners) and height at a distance along a path.
function station(p, s) {
  let i = 1
  while (i < p.points.length - 1 && s > p.at[i] + 1e-6) i++
  const dir = (j) => {
    const [a, b] = [p.points[j - 1], p.points[j]],
      n = p.at[j] - p.at[j - 1]
    return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]
  }
  const [a] = [p.points[i - 1]],
    d = dir(i),
    t = s - p.at[i - 1]
  const x = a[0] + d[0] * t,
    z = a[1] + d[1] * t
  let nx = -d[1],
    nz = d[0]
  if (Math.abs(s - p.at[i]) < 1e-6 && i < p.points.length - 1) {
    const e = dir(i + 1),
      mx = nx - e[1],
      mz = nz + e[0],
      k = 2 / (mx * mx + mz * mz)
    nx = mx * k
    nz = mz * k
  }
  const ground = terrain(x, z)
  return { s, x, z, nx, nz, ground, y: Math.max(levelAt(p, s), ground + 0.015) }
}
function stations(p, from = 0, to = p.length, step = 0.8, extra = []) {
  const all = new Set([from, to, ...p.at.filter((s) => s > from && s < to), ...extra.filter((s) => s > from && s < to)])
  for (let s = from + step; s < to - 0.05; s += step) all.add(+s.toFixed(4))
  return [...all].sort((a, b) => a - b).map((s) => station(p, s))
}
const at = (st, d, y) => [st.x + st.nx * d, y, st.z + st.nz * d]
// Treads follow the walking surface; each riser is about 13 cm.
function steps(sheet, p, from, to, left, right, riser = 0.083) {
  const cuts = [from]
  let last = levelAt(p, from)
  for (let s = from; s < to; s += 0.02) {
    const y = levelAt(p, s)
    if (Math.abs(y - last) >= riser) {
      cuts.push(s)
      last = y
    }
  }
  cuts.push(to)
  const all = [...new Set([...cuts, ...p.at.filter((s) => s > from && s < to)])].sort((a, b) => a - b)
  let prev = null
  for (let i = 1; i < all.length; i++) {
    const a = station(p, all[i - 1] + 1e-7),
      b = station(p, all[i]),
      join = p.at.includes(all[i - 1]) ? station(p, all[i - 1]) : a
    // A long flat part is a landing. Do not cut it in two at a corner.
    const y = Math.max((levelAt(p, all[i - 1]) + levelAt(p, all[i])) / 2, (a.ground + b.ground) / 2 + 0.02)
    sheet.face([0, 1, 0], at(join, right, y), at(b, right, y), at(b, left, y), at(join, left, y))
    if (prev !== null && Math.abs(prev - y) > 0.003)
      sheet.face([(a.x - b.x) * (y - prev), 0, (a.z - b.z) * (y - prev)], at(join, left, prev), at(join, right, prev), at(join, right, y), at(join, left, y))
    prev = y
  }
}
// Solid wall below a girder wherever nobody could walk under it.
function abutments(sheet, p, half, depth) {
  const all = stations(p, 0, p.length, 0.4),
    low = all.map((s) => s.y - s.ground < LOW)
  for (let i = 1; i < all.length; i++) {
    if (!low[i] && !low[i - 1]) continue
    const [a, b] = [all[i - 1], all[i]]
    for (const k of [-half, half]) sheet.face([a.nx * k, 0, a.nz * k], at(a, k, a.ground - 0.35), at(b, k, b.ground - 0.35), at(b, k, b.y - 0.05), at(a, k, a.y - 0.05))
    if (low[i] !== low[i - 1]) {
      const f = low[i] ? a : b,
        e = low[i] ? -1 : 1
      sheet.face([(b.x - a.x) * e, 0, (b.z - a.z) * e], at(f, -half, f.ground - 0.35), at(f, half, f.ground - 0.35), at(f, half, f.y - depth), at(f, -half, f.y - depth))
    }
  }
}
// Tapered raked support between two points [x, y, z]. across is the unit vector of its wide face.
function leg(sheet, a, b, wa, wb, ta, tb, across) {
  const along = [-across[1], across[0]]
  const ring = (p, w, t) =>
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [p[0] + across[0] * w * i + along[0] * t * j, p[1], p[2] + across[1] * w * i + along[1] * t * j])
  sheet.block(ring(a, wa, ta), ring(b, wb, tb))
  legs.push({ foot: a, head: b, reach: Math.max(ta, tb) + 0.15 })
}

function palmWalk(root, m) {
  const concrete = new Sheet(),
    paint = new Sheet(),
    glow = new Sheet()
  const all = stations(palm, 0, palm.length, 0.62)
  const z0 = (s) => s + NORTH
  // The slab is slender at the crown and deepens where the raked legs meet it.
  const haunch = (z) => 0.5 + 0.34 * Math.exp(-(((z - 936.3) / 3.4) ** 2)) + 0.34 * Math.exp(-(((z - 953.1) / 3.4) ** 2))
  const wall = (st) => 0.5 * T.MathUtils.smoothstep(Math.min(st.s, palm.length - st.s), 0.1, 1.9) + 0.06
  for (const k of [-1, 1])
    concrete.loft(k < 0 ? all : [...all].reverse(), (st) => {
      const h = wall(st),
        d = haunch(z0(st.s))
      return [
        [k * 1.44, st.y - 0.05], [k * 1.44, st.y + h - 0.03], [k * 1.47, st.y + h], [k * 1.61, st.y + h], [k * 1.64, st.y + h - 0.03],
        [k * 1.64, st.y - 0.3], [k * 1.56, st.y - 0.42], [k * 1.28, st.y - d], [0, st.y - d],
      ]
    })
  for (const st of [all[0], all.at(-1)])
    for (const k of [-1, 1]) {
      const h = wall(st)
      concrete.face([0, 0, st.s ? 1 : -1], at(st, k * 1.44, st.y + h), at(st, k * 1.64, st.y + h), at(st, k * 1.64, st.y - 0.3), at(st, k * 1.44, st.y - 0.3))
    }
  abutments(concrete, palm, 1.57, 0.4)
  // Both approaches are half steps, half smooth ramp, divided by a kerb with its own handrail.
  const cut = 0.52,
    rise = [[0.35, 14.6], [31.4, palm.length - 0.35]]
  for (const [a, b] of rise) {
    steps(concrete, palm, a, b, -1.44, cut)
    const lane = stations(palm, a, b, 0.6)
    concrete.loft(lane, (st) => [[1.44, st.y], [cut + 0.1, st.y]])
    concrete.loft(lane, (st) => [[cut + 0.1, st.y - 0.1], [cut + 0.1, st.y + 0.1], [cut, st.y + 0.1], [cut, st.y - 0.1]])
    paint.color(white)
    const post = stations(palm, a + 0.5, b - 0.5, 1.5)
    for (let i = 0; i < post.length; i++) {
      const p = at(post[i], cut + 0.05, post[i].y + 0.62)
      paint.tube(at(post[i], cut + 0.05, post[i].y), p, 0.018, 5)
      if (i) paint.tube(at(post[i - 1], cut + 0.05, post[i - 1].y + 0.62), p, 0.024, 6)
    }
  }
  for (const [a, b] of [[0, 0.35], [14.6, 31.4], [palm.length - 0.35, palm.length]])
    concrete.loft(stations(palm, a, b, 0.6), (st) => [[1.44, st.y], [-1.44, st.y]])
  // Two pipe rails on the parapet, turned down at the ends.
  const post = stations(palm, 1.1, palm.length - 1.1, 1.23)
  for (const k of [-1, 1]) {
    paint.color(white)
    for (let i = 0; i < post.length; i++) {
      const st = post[i],
        top = at(st, k * 1.54, st.y + 0.76)
      paint.tube(at(st, k * 1.54, st.y + wall(st) - 0.02), top, 0.017, 5)
      if (i) {
        const o = post[i - 1]
        paint.tube(at(o, k * 1.54, o.y + 0.76), top, 0.027, 7)
        paint.tube(at(o, k * 1.54, o.y + 0.655), at(st, k * 1.54, st.y + 0.655), 0.014, 5)
      }
    }
    for (const [i, s] of [[0, 0.45], [post.length - 1, palm.length - 0.45]]) {
      const o = post[i],
        e = station(palm, s)
      paint.tube(at(o, k * 1.54, o.y + 0.76), at(e, k * 1.54, e.y + 0.6), 0.027, 7)
      paint.tube(at(e, k * 1.54, e.y + 0.6), at(e, k * 1.54, e.y), 0.027, 7)
    }
    // Recessed step lights in the parapet.
    for (const st of stations(palm, 2, palm.length - 2, 2.6)) {
      const a = station(palm, Math.min(palm.length, st.s + 0.26)),
        d = k * 1.432
      glow.quad(at(st, d, st.y + 0.2), at(a, d, a.y + 0.2), at(a, d, a.y + 0.26), at(st, d, st.y + 0.26))
    }
  }
  // One raked leg behind each kerb carries the span. No pier stands in the road.
  for (const [foot, head] of [[931.2, 936.2], [958.2, 953.2]]) {
    const top = station(palm, head - NORTH)
    leg(concrete, [PALM, terrain(PALM, foot) - 0.25, foot], [PALM, top.y - haunch(head) + 0.12, head], 0.85, 1.25, 0.24, 0.42, [1, 0])
  }
  // Paving from the lawn circle to the first step.
  const lawn = [917.5, 918.6, 919.8, 921, 922].map((z) => ({ x: PALM, z, nx: -1, nz: 0, y: terrain(PALM, z) + 0.012 }))
  concrete.loft(lawn, (st) => [[2.3, st.y], [-2.3, st.y]])
  concrete.build(root, m.concrete)
  paint.build(root, painted)
  for (const k of [-1, 1]) {
    const y = station(palm, 945 - NORTH).y
    const t = lettering(root, names.w28740161.toUpperCase(), PALM + k * 1.655, y + 0.09, 945, 4.1, 0.6, '#5b2a30')
    t.rotation.y = (k * Math.PI) / 2
  }
  return glow
}

function rural(root, m) {
  const concrete = new Sheet(),
    paint = new Sheet(),
    glass = new Sheet(),
    glow = new Sheet()
  const reach = stations(main, 0, main.length, 1.55)
  // The deck runs into the parking structure and the second floor of the laboratory building.
  const first = { ...reach[0] },
    end = { ...reach.at(-1) }
  first.x -= 0.9; first.z -= 0.9
  end.x += 1.1; end.z += 1.4
  const deck = [first, ...reach, end]
  concrete.loft(deck, () => [[1.75, TOP], [-1.75, TOP]])
  // Faceted girder: light upper band, darker lower band folded back to a narrow black soffit.
  for (const k of [-1, 1]) {
    const run = k < 0 ? deck : [...deck].reverse()
    paint.color(tanLight).loft(run, () => [[k * 1.72, TOP + 0.1], [k * 1.86, TOP + 0.1], [k * 2.02, TOP - 0.34]])
    paint.color(tan).loft(run, () => [[k * 2.02, TOP - 0.34], [k * 1.4, TOP - 0.86]])
    paint.color(dark).loft(run, () => [[k * 1.4, TOP - 0.86], [k * 1.3, TOP - 0.95], [0, TOP - 0.95]])
    paint.color(seam)
    for (const st of reach) {
      paint.tube(at(st, k * 1.862, TOP + 0.1), at(st, k * 2.022, TOP - 0.34), 0.012, 4)
      paint.tube(at(st, k * 2.022, TOP - 0.34), at(st, k * 1.402, TOP - 0.86), 0.012, 4)
    }
  }
  // Is this railing segment in another walkway's opening?
  const open = (p, a, b, d) => {
    const x = (at(a, d, 0)[0] + at(b, d, 0)[0]) / 2,
      z = (at(a, d, 0)[2] + at(b, d, 0)[2]) / 2
    return [main, north, south].some((o) => {
      if (o === p) return false
      const hit = project(o, x, z)
      return hit.off < o.half + 0.03 && hit.past < 0.02 && levelAt(o, hit.s) > TOP - 0.5
    })
  }
  const shaded = (s) => s > main.at[2] + canopy.from + 0.9 && s < main.at[2] + canopy.to - 1.1
  function balustrade(p, d, list) {
    for (const k of [-1, 1])
      for (let i = 1; i < list.length; i++) {
        const [a, b] = [list[i - 1], list[i]],
          e = k * d
        if (open(p, a, b, e)) continue
        const mid = (a.s + b.s) / 2
        // Curb, light line, then glass or, inside the canopy, a solid tan panel.
        paint.color(tanLight)
        paint.quad(at(a, e, a.y - 0.03), at(b, e, b.y - 0.03), at(b, e, b.y + 0.1), at(a, e, a.y + 0.1))
        glow.quad(at(a, e - k * 0.008, a.y + 0.05), at(b, e - k * 0.008, b.y + 0.05), at(b, e - k * 0.008, b.y + 0.085), at(a, e - k * 0.008, a.y + 0.085))
        if (p === main && shaded(mid)) {
          const o = k * (d + 0.17)
          paint.color(tan).quad(at(a, e, a.y + 0.1), at(b, e, b.y + 0.1), at(b, o, b.y + 0.8), at(a, o, a.y + 0.8))
          paint.color(tanLight).tube(at(a, o, a.y + 0.8), at(b, o, b.y + 0.8), 0.03, 5)
        } else {
          glass.quad(at(a, e, a.y + 0.1), at(b, e, b.y + 0.1), at(b, e, b.y + 0.7), at(a, e, a.y + 0.7))
          paint.color(steel).tube(at(a, e, a.y + 0.7), at(b, e, b.y + 0.7), 0.018, 5)
          for (const y of [0.18, 0.6]) paint.tube(at(b, e + k * 0.02, b.y + y - 0.03), at(b, e + k * 0.02, b.y + y + 0.03), 0.026, 5)
        }
        paint.color(steel).tube(at(a, e - k * 0.07, a.y + 0.56), at(b, e - k * 0.07, b.y + 0.56), 0.016, 5)
      }
  }
  balustrade(main, 1.72, stations(main, 0, main.length, 0.78))
  for (const p of [north, south]) {
    const list = stations(p, 0, p.length, 0.7, p.level.map((l) => l[0]))
    steps(concrete, p, 0, p.length, -1.2, 1.2)
    for (const k of [-1, 1])
      concrete.loft(k < 0 ? list : [...list].reverse(), (st) => [[k * 1.18, st.y + 0.1], [k * 1.32, st.y + 0.1], [k * 1.32, st.y - 0.34], [k * 0.9, st.y - 0.45], [0, st.y - 0.45]])
    abutments(concrete, p, 1.25, 0.4)
    balustrade(p, 1.2, list)
    // Centre handrail on the wide flights.
    paint.color(steel)
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]]
      if (Math.abs(a.y - b.y) < 0.05) continue
      paint.tube(at(a, 0.45, a.y + 0.56), at(b, 0.45, b.y + 0.56), 0.018, 5)
      if (i % 2) paint.tube(at(a, 0.45, a.y - 0.03), at(a, 0.45, a.y + 0.56), 0.014, 5)
    }
  }
  // Pairs of raked blades each side of the road, plus one below the head of the stairs.
  const pier = (s, base, spread, wide = 0.62) => {
    const st = station(main, s),
      n = Math.hypot(st.nx, st.nz),
      across = [st.nx / n, st.nz / n],
      dir = [across[1], -across[0]]
    for (const k of [-1, 1]) {
      const p = (d, y) => [st.x + dir[0] * d * k, y, st.z + dir[1] * d * k]
      const a = p(base, 0),
        b = p(spread, TOP - 0.9)
      a[1] = terrain(a[0], a[2]) - 0.25
      paint.color(k > 0 ? tanDark : dark)
      leg(paint, a, b, wide * 0.72, wide * 1.35, 0.2, 0.32, across)
    }
    const g = st.ground
    concrete.block(
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [st.x + across[0] * 0.7 * i + dir[0] * (base + 0.42) * j, g - 0.3, st.z + across[1] * 0.7 * i + dir[1] * (base + 0.42) * j]),
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [st.x + across[0] * 0.62 * i + dir[0] * (base + 0.34) * j, g + 0.12, st.z + across[1] * 0.62 * i + dir[1] * (base + 0.34) * j]),
    )
  }
  pier(main.at[2] - 2.9, 0.3, 1.5)
  pier(main.at[3] + 1.6, 0.3, 1.5)
  pier(main.at[1] + 0.7, 0.2, 0.6, 0.5)
  shade(paint)
  concrete.build(root, m.concrete)
  paint.build(root, painted)
  const pane = new T.MeshStandardMaterial({ color: 0xa9d3cf, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.1, side: T.DoubleSide, depthWrite: false })
  const panes = glass.build(root, pane)
  panes.castShadow = false
  return glow
}
// Steel sunshade over the road: skewed rounded hoops with fine slats between them.
function shade(paint) {
  const { a, b, from, to, wide, low, high, skew, lean } = canopy,
    n = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n],
    mid = (low + high) / 2,
    tall = (high - low) / 2,
    N = 36
  const round = (v) => Math.sign(v) * Math.abs(v) ** 0.62
  // d runs east, s along the deck. Hoops reach further south on the east side and at the top.
  const place = (t, scale, s, sk, ln) => {
    const d = round(Math.cos(t)) * wide * scale,
      h = round(Math.sin(t)) * tall * scale
    return { s: s + (d * sk) / 1.35 + h * ln, d, h }
  }
  const world = ({ s, d, h }) => [a[0] + u[0] * s + u[1] * d, TOP + mid + h, a[1] + u[1] * s - u[0] * d]
  const hoop = (s, sk, ln, outer, inner, width, clip) => {
    let prev = null
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2,
        o = place(t, outer, s, sk, ln),
        q = place(t, inner, s, sk, ln)
      const k = o.s - (o.d * skew) / 1.35 - o.h * lean
      const row = clip && (k < from || k > to) ? null : [world({ ...o, s: o.s - width }), world({ ...o, s: o.s + width }), world({ ...q, s: q.s + width }), world({ ...q, s: q.s - width })]
      if (row && prev) for (let j = 0; j < 4; j++) paint.quad(prev[j], prev[(j + 1) % 4], row[(j + 1) % 4], row[j])
      prev = row
    }
  }
  paint.color(0xd2d3d0)
  hoop(from, skew, lean, 1.05, 0.95, 0.09, false)
  hoop(to, skew, lean, 1.05, 0.95, 0.09, false)
  paint.color(0xb3b7b8)
  for (let i = 1; i < 10; i++) hoop(from + ((to - from) * i) / 10, skew, lean, 1.035, 0.965, 0.035, true)
  paint.color(0xc3c6c5)
  for (let s = from - 4.5; s < to + 4.5; s += 0.4) hoop(s, skew * 0.6, -0.95, 1, 0.925, 0.012, true)
}

// root is in game units (1 unit = 1.6 m), y up.
export function build(root, { m }) {
  legs.length = 0
  const light = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })
  const day0 = new T.Color(0xb9a78b),
    night = new T.Color(0xffd9a0)
  for (const [name, make] of [[names.w28740161, palmWalk], ['University Drive bridge', rural]]) {
    const o = new T.Group()
    o.name = name
    root.add(o)
    const strip = make(o, m).build(o, light)
    strip.castShadow = strip.receiveShadow = false
  }
  return (t, day) => light.color.lerpColors(night, day0, day)
}
