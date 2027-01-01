// Every clock in the game against how long its route takes an average player, with a quarter to spare.
import test from 'node:test'
import assert from 'node:assert/strict'
import { missions } from '../client/core/missions.js'
import { TIMERS, SPAWN, LAWN, dist } from '../client/core/config.js'
import { sites } from '../client/core/world.js'
import { lane } from '../client/core/crew.js'
import { loads } from '../client/core/carry.js'
import { canSummonDuring } from '../client/core/scooter.js'
import { safePoint } from '../client/geo/navigation.js'
import { markerRoute } from '../client/geo/walks.js'

// Units a second. On foot you sprint until the bar is empty (1.6 a second) and walk while it
// refills (1 a second). The summoned scooter tops out at 5.65, and bends cost a fifth of that.
const FOOT = (1 * 1.6 + 3.45 * 1) / 2.6, SCOOTER = 5.65 * .8, SPARE = 1.25
const at = (id) => safePoint(sites[id].x, sites[id].y)
function route(...stops) {
  let length = 0
  for (let i = 1; i < stops.length; i++) {
    const way = markerRoute(stops[i - 1], stops[i])
    assert.ok(way.length >= 2, 'there is a way between stops')
    length += way.reduce((sum, p, j) => sum + (j ? dist(way[j - 1], p) : 0), 0)
  }
  return length
}
const ride = (task) => (canSummonDuring(task) ? SCOOTER : FOOT)
// Both ways round the two pickups, since the order depends on where you start.
const party = (from) => Math.max(...[['mu', 'taco'], ['taco', 'mu']]
  .filter(([first]) => from !== SPAWN || first === 'mu')
  .map(([a, b]) => route(from, at(a), at(b), at('loft'))))
const grid = at('plaza')
const needs = [
  // Roll call starts everyone at Palm Walk.
  () => route(SPAWN, at('hall')) / FOOT,
  // Two pickups, the meeting, then the half minute on the floor. Chapter 3 follows the banners.
  () => Math.max(party(SPAWN), party(safePoint(LAWN.x, LAWN.y))) / ride({ i: 1, done: 0 }) + 30,
  () => route(SPAWN, at('taco'), at('dorm')) / ride({ i: 2 }),
  // Three stands a few steps apart, each after one round of the monitor's beat.
  () => 12 / FOOT + 3 * (2 * Math.PI / .75),
  // The race scooter is quicker, and gates take a little hunting.
  () => route(grid, at('mu'), at('palm'), at('dorm'), at('hall'), at('plaza')) / 6,
  // Six answers, and three rounds to get wrong.
  () => 9 * 11,
  // The couch at a careful pace, plus grabbing it, six heaves and three shoves.
  () => (sites.palm.y + 32 - (sites.palm.y - 172)) / (loads.couch.speed * .7) + 40,
  // Twenty slides of 5.5 seconds between four, and the walk between desks.
  () => (20 / 4) * (5.5 + 4),
  // Four tour stops at the visitors' walk, each with its pick, set-up, turn and reaction.
  () => (26 + 28 + 30) / 1 + 4 * (12 + 13 + 2 + 4),
]
test('every timed mission can be finished by an average player', () => {
  assert.equal(needs.length, missions.length)
  assert.equal(TIMERS.length, missions.length)
  assert.ok(lane(sites.palm.y), 'Palm Walk is still there')
  needs.forEach((need, i) => {
    const seconds = need() * SPARE
    assert.ok(seconds <= TIMERS[i], missions[i][0] + ' needs ' + Math.round(seconds) + ' s of ' + TIMERS[i])
    console.log(missions[i][0].padEnd(28), Math.round(seconds), '/', TIMERS[i])
  })
})
test('a scooter can be summoned where the long commutes begin', async () => {
  const { Game } = await import('../client/core/game.js')
  for (const [i, from] of [[1, SPAWN], [1, LAWN], [2, SPAWN]]) {
    const g = new Game(() => {}), p = g.add('rider', {})
    g.action(p, { t: 'start', i })
    Object.assign(p, safePoint(from.x, from.y))
    g.action(p, { t: 'summon', look: 0 })
    for (let n = 0; n < 60; n++) g.tick(.05)
    assert.ok(g.summons.has(p.id), missions[i][0] + ': the courier answers')
  }
})
