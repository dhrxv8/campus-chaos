// Replay the displayed gold lines using game movement. Default to the two
// starting points. Additional origins can be checked by key, e.g. STADS VDSB.
import assert from 'node:assert/strict'
import { SPAWN, LAWN, TICK, dist } from '../client/core/config.js'
import { sites, move } from '../client/core/world.js'
import { facilities } from '../client/geo/facilities.js'
import { markerRoute } from '../client/geo/walks.js'

function walk(p, waypoint) {
  const d = dist(p, waypoint)
  if (d < 1e-6) return true
  const input = { x: (waypoint.x - p.x) / d, y: (waypoint.y - p.y) / d }
  for (let remaining = d; remaining > 1e-7; remaining -= 1 / TICK) move(p, input, Math.min(remaining, 1 / TICK))
  return dist(p, waypoint) < 1e-5
}
const origins = { spawn: SPAWN, lawn: LAWN }
for (const key of process.argv.slice(2)) {
  assert.ok(sites[key], 'Unknown site ' + key)
  origins[key] = sites[key]
}
for (const [name, start] of Object.entries(origins)) {
  const missed = []
  for (const id of Object.keys(facilities)) {
    const target = sites[id], route = markerRoute(start, target), p = { x: start.x, y: start.y }
    if (!route.length || !route.every((waypoint) => walk(p, waypoint)) || dist(p, target) > 1e-5) {
      missed.push({ id, reason: route.length ? 'obstruction' : 'missing route', x: p.x, y: p.y })
    }
  }
  assert.deepEqual(missed, [], 'Failed walks from ' + name + ' to ' + missed.map((s) => s.id).join(', '))
  console.log('Walked the gold line from', name, 'to all', Object.keys(facilities).length, 'ASU markers')
}
