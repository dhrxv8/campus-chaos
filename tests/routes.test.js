// A bot walks every mission for real: same collisions, speeds and timers as a player on foot.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { sites } from '../client/core/world.js'
import { missions } from '../client/core/missions.js'
import { TIMERS, SPEED } from '../client/core/config.js'
import { blocked } from '../client/geo/navigation.js'
import { geo } from '../client/geo/tempe.js'

const W = Math.ceil(geo.W), H = Math.ceil(geo.H), wall = new Int8Array(W * H).fill(-1)
const solid = (i, j) => {
  if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1) return 1
  const k = i + j * W
  if (wall[k] < 0) wall[k] = [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([a, b]) => blocked({ x: i + a, y: j + b })) ? 1 : 0
  return wall[k]
}
const nearest = (p) => {
  for (let r = 0; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
    const i = Math.round(p.x) + a, j = Math.round(p.y) + b
    if (Math.max(Math.abs(a), Math.abs(b)) === r && !solid(i, j)) return [i, j]
  }
}
// Shortest walk between two points, as a list of grid points.
export function route(from, to) {
  const s = nearest(from), e = nearest(to)
  if (!s || !e) return null
  const cost = new Map(), prev = new Map(), start = s[0] + s[1] * W, end = e[0] + e[1] * W
  const far = (k) => Math.hypot((k % W) - e[0], Math.floor(k / W) - e[1]), queue = []
  const push = (k, c) => { const b = Math.floor((c + far(k)) * 2); (queue[b] ??= []).push(k) }
  cost.set(start, 0); push(start, 0)
  for (let b = 0; b < queue.length; b++) while (queue[b]?.length) {
    const k = queue[b].pop()
    if (k === end) { const out = []; for (let q = end; q !== undefined; q = prev.get(q)) out.push({ x: q % W, y: Math.floor(q / W) }); return out.reverse() }
    const i = k % W, j = Math.floor(k / W), c = cost.get(k)
    for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (solid(i + a, j + d) || (a && d && (solid(i + a, j) || solid(i, j + d)))) continue
      const n = i + a + (j + d) * W, m = c + Math.hypot(a, d)
      if (m < (cost.get(n) ?? Infinity) - 1e-6) { cost.set(n, m); prev.set(n, k); push(n, m) }
    }
  }
  return null
}
const setup = () => {
  const log = [], g = new Game((p, m) => log.push(m)), p = g.add('bot', { name: 'Bot' })
  // Traffic and hunger are part of the challenge, but not of this check.
  return { g, p, act: (t, o = {}) => g.action(p, { t, ...o }), results: () => log.filter((m) => m.t === 'result') }
}
// Walks to a site and returns the seconds it took.
function walk({ g, p, act }, id, limit, done) {
  const path = route(p, sites[id])
  assert.ok(path, 'no way on foot to ' + sites[id].name)
  const from = g.time
  let k = 0, still = 0, last = { x: p.x, y: p.y }
  while (!done()) {
    while (k < path.length - 1 && Math.hypot(path[k].x - p.x, path[k].y - p.y) < 0.7) k++
    const q = k === path.length - 1 ? sites[id] : path[k], a = q.x - p.x, b = q.y - p.y, l = Math.hypot(a, b) || 1
    act('input', { x: a / l, y: b / l, run: !p.vehicle })
    g.tick(0.05)
    still = Math.hypot(p.x - last.x, p.y - last.y) < 0.01 ? still + 1 : 0
    last = { x: p.x, y: p.y }
    assert.ok(still < 60, `stuck on the way to ${sites[id].name} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`)
    assert.ok(g.time - from < limit, `too slow to ${sites[id].name}: still ${Math.hypot(sites[id].x - p.x, sites[id].y - p.y).toFixed(0)} units away`)
  }
  act('input', { x: 0, y: 0 })
  return g.time - from
}
for (const [i, stops] of [[0, ['hall']], [1, ['mu', 'taco', 'loft']], [2, ['taco', 'dorm']], [4, ['mu', 'palm', 'dorm', 'hall', 'plaza']]]) test('a player can really travel: ' + missions[i][0], (t) => {
  const s = setup(), { g, p, act, results } = s
  act('start', { i })
  // The taco run is out of reach on foot, so the bot rides a scooter as players do.
  if (i === 2) Object.assign(p, { vehicle: 1, speed: SPEED[1] })
  if (i === 4) while (g.runs.get(p.task.id).elapsed < 9.1) g.tick(0.05)
  for (const id of stops) {
    const step = p.task.step, near = i === 4 ? () => !p.task || p.task.step > step : () => !p.task || p.zone || p.task.goal !== null && Math.hypot(p.x - sites[id].x, p.y - sites[id].y) < 1.9
    const took = walk(s, id, TIMERS[i], near)
    t.diagnostic(`${sites[id].name}: ${took.toFixed(0)} s, ${p.task ? p.task.left.toFixed(0) + ' s left' : 'mission over'}`)
    g.tick(0.05)
  }
  if (i === 1) {
    assert.ok(p.zone.startsWith('party:'))
    for (let k = 0; k < 31 && p.task; k++) { act('action'); for (let n = 0; n < 20; n++) g.tick(0.05) }
  }
  assert.equal(results().length, 1)
  assert.notEqual(results()[0].grade, 'D')
})
test('the banner mission can be finished alone on foot', (t) => {
  const s = setup(), { g, p, act, results } = s
  act('start', { i: 3 })
  g.tick(0.05)
  assert.ok(!blocked(p), 'starts inside a wall')
  for (let k = 0; k < 6000 && p.task; k++) {
    const r = g.runs.get(p.task.id), lured = r.distracted > r.elapsed, main = sites.main, d = Math.hypot(p.x - main.x, p.y - main.y)
    const safe = lured || Math.hypot(r.guard.x - p.x, r.guard.y - p.y) >= 3.6
    const to = lured || d < 2.3 ? main : { x: main.x, y: main.y - 2.9 }, a = to.x - p.x, b = to.y - p.y, l = Math.hypot(a, b)
    act('input', l > 0.4 ? { x: a / l, y: b / l, run: true } : { x: 0, y: 0 })
    if (d < 2.4 ? safe : !lured) act('action')
    g.tick(0.05)
  }
  t.diagnostic(results()[0]?.grade)
  assert.equal(results()[0]?.reward, 95)
})
test('the exam ring is open ground', () => {
  for (let a = 0; a < 6.28; a += 0.1) for (const r of [1.5, 3, 4.5]) {
    const q = { x: sites.plaza.x + Math.sin(a) * r, y: sites.plaza.y + Math.cos(a) * r }
    assert.ok(route(sites.plaza, q)?.length < 14, 'cut off at ' + q.x.toFixed(1) + ', ' + q.y.toFixed(1))
  }
})
test('every place on the map can be reached on foot', () => {
  // Flood the open ground from the middle of campus once, then look every place up.
  const seen = new Uint8Array(W * H), first = nearest(sites.plaza), todo = [first[0] + first[1] * W]
  seen[todo[0]] = 1
  while (todo.length) {
    const k = todo.pop(), i = k % W, j = Math.floor(k / W)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = i + a + (j + b) * W; if (!solid(i + a, j + b) && !seen[n]) { seen[n] = 1; todo.push(n) } }
  }
  const open = (x, y) => { const c = nearest({ x, y }); return c && seen[c[0] + c[1] * W] }
  const lost = Object.values(sites).filter((s) => !open(s.x, s.y))
  if (process.env.PINS) for (const s of lost) {
    let best = null
    for (let a = -45; a <= 45; a++) for (let b = -45; b <= 45; b++) { const x = Math.round(s.x) + a, y = Math.round(s.y) + b, d = Math.hypot(a, b); if ((!best || d < best[2]) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([p, q]) => seen[x + p + (y + q) * W])) best = [x, y, d] }
    console.log('PIN', s.id, s.name, best)
  }
  assert.deepEqual(lost.map((s) => s.name), [])
})
