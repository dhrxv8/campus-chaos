import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { Hub } from '../server/hub.js'
import { profiles } from '../server/identity.js'
import { Game } from '../client/core/game.js'
import { aura, auraState, auraTrail, awardMissionAura, tier } from '../client/core/aura.js'
import { cards } from '../client/core/facts.js'
import { delivery, scooterStepTime } from '../client/core/scooter.js'
import { sites } from '../client/core/world.js'
import { pack } from '../client/core/wire.js'
import { socket } from './socket.js'
const solo = () => { const sent = [], g = new Game((p, m) => sent.push(m)), p = g.add('a', { look: 0 }); g.tick(0); return { g, p, sent } }
const advance = (g, seconds) => { for (let i = 0; i < Math.ceil(seconds * 20); i++) g.tick(.05) }
test('repeating one trick fades out, another reason still pays, losses never shrink', () => {
  const { g, p, sent } = solo()
  const gains = Array.from({ length: 12 }, () => aura(g, p, 'win', { against: 'bob' }))
  assert.equal(gains[0], 300)
  assert.ok(gains.at(-1) < 15)
  assert.equal(aura(g, p, 'win', { against: 'cy' }), 300)
  for (let i = 0; i < 4; i++) assert.equal(aura(g, p, 'loss'), -80)
  assert.equal(sent.at(-1).total, p.aura)
  assert.equal(aura(g, p, 'nope'), 0)
  assert.equal(aura(g, p, { key: 'npc', amount: NaN }), 0)
  assert.equal(aura(g, p, { key: 'pranked', amount: -150, text: 'x' }), -150)
})
test('a day has a ceiling and debt has a floor', () => {
  const { g, p } = solo()
  for (let i = 0; i < 200; i++) aura(g, p, 'win', { against: String(i) })
  assert.equal(p.aura, 6000)
  for (let i = 0; i < 200; i++) aura(g, p, 'mogged')
  assert.equal(p.aura, -5000)
  assert.equal(tier(p.aura), 'Aura debt')
})
test('posing pays by crowd, holding on forever backfires, and an empty path pays nothing', () => {
  const { g, p, sent } = solo()
  const pose = (seconds) => { for (let i = 0; i < seconds * 20; i++) { if (i % 30 === 0) g.action(p, { t: 'emote', i: 2 }); g.tick(0.05) } }
  g.npcs = []
  const viewer = g.add('viewer', {})
  Object.assign(viewer, { x: p.x, y: p.y + 1.5 })
  pose(5)
  for (let i = 0; i < 80; i++) g.tick(0.05)
  assert.ok(p.aura > 40, 'banked ' + p.aura)
  p.farmRest = 0
  pose(60)
  assert.ok(sent.some((m) => m.t === 'aura' && m.text.includes('too long')))
  g.remove(viewer)
  p.farm = null
  const held = p.aura
  pose(5)
  for (let i = 0; i < 80; i++) g.tick(0.05)
  assert.equal(p.aura, held)
})
test('leaving and coming back does not reset the farm limits, and clients cannot award aura', () => {
  const hub = new Hub(), guest = 'z'.repeat(20)
  const here = (ws) => hub.sessions.get(ws)
  let ws = socket(hub, { guest }), s = here(ws)
  const first = aura(s.room.g, s.p, 'win')
  hub.message(ws, { t: 'aura', key: 'win', amount: 9999, d: 9999 })
  assert.equal(s.p.aura, first)
  hub.leave(ws)
  ws = socket(hub, { guest }); s = here(ws)
  assert.ok(aura(s.room.g, s.p, 'win') < first)
})

test('different activities build time-limited streaks, and repeats and losses do not extend them', () => {
  const { g, p, sent } = solo()
  let now = 1851100000
  g.auraNow = () => now
  assert.equal(aura(g, p, 'win', { against: 'bob' }), 300)
  now += 20
  assert.equal(aura(g, p, 'campus event', { unique: 'event:plaza' }), 144)
  now += 20
  assert.equal(aura(g, p, { key: 'helped', amount: 80, group: 'social' }), 120)
  assert.equal(sent.at(-1).multiplier, 1.5)
  assert.deepEqual(sent.at(-1).earned, ['momentum'])
  now += 20
  assert.equal(aura(g, p, { key: 'helped', amount: 80, group: 'social' }), 0, 'rapid repeats are blocked')
  assert.equal(aura(g, p, 'win', { against: 'sam' }), 300, 'same group pays without a streak bonus')
  now += 31
  assert.equal(auraState(g, p).streak, 0, 'the first action sets the window')
  assert.equal(aura(g, p, { key: 'discovery', amount: 25, group: 'exploration' }), 25)
  assert.equal(aura(g, p, 'loss'), -80)
  assert.equal(auraState(g, p).streak, 0)
  now += 86400
  assert.equal(aura(g, p, 'campus event', { unique: 'event:plaza' }), 0, 'a unique event stays credited')
})

test('competition credit is bounded across games and declines against the same guest', () => {
  const { g, p } = solo()
  g.keys.set(p, 'my key')
  assert.equal(aura(g, p, 'win', { against: 'golf|my key', rival: 'my key' }), 0)
  const results = ['golf', 'pong', 'pool', 'hoops', 'mogoff'].map((name) =>
    aura(g, p, 'win', { against: name + '|rival', rival: 'rival' }))
  assert.deepEqual(results, [300, 186, 115, 0, 0])
  assert.equal(aura(g, p, 'win', { against: 'golf|other', rival: 'other' }), 300)
})

test('mission results reward performance and cap fast replays of the same mission', () => {
  const { g, p, sent } = solo()
  let now = 1851100000
  g.auraNow = () => now
  g.action(p, { t: 'story' })
  Object.assign(p, { x: sites.hall.x, y: sites.hall.y })
  g.tick(.05)
  assert.equal(sent.find((m) => m.t === 'result').aura, 340, 'story chapter and A+ both add Aura')
  assert.equal(p.chapter, 1)
  assert.ok(auraState(g, p).badges.includes('first-clear'))
  assert.equal(awardMissionAura(g, p, 0, { ok: true, grade: 'B' }), 90)
  assert.equal(awardMissionAura(g, p, 0, { ok: true, grade: 'B' }), 0)
  now += 151
  assert.ok(awardMissionAura(g, p, 0, { ok: true, grade: 'A' }) < 120)
  assert.equal(awardMissionAura(g, p, 0, { ok: false }), -120)
  for (const i of [2, 5]) awardMissionAura(g, p, i, { ok: true, grade: 'A+' })
  assert.ok(auraState(g, p).badges.includes('honor-roll'))
})

test('tier unlocks survive losses, and Hidden Tempe requires live visits in the right order', () => {
  const { g, p, sent } = solo()
  const visit = (id) => {
    const { x, y } = cards.get(id)
    Object.assign(p, { x, y })
    advance(g, .55)
  }
  const outfit = () => g.action(p, { t: 'dress', key: 'outfit', i: 8 })
  const trail = () => g.action(p, { t: 'aura', op: 'trail', step: 3, amount: 9000 })
  outfit()
  trail()
  assert.equal(p.outfit, 0)
  assert.equal(auraState(g, p).trail, -1)
  aura(g, p, 'win', { against: 'player1' })
  aura(g, p, 'win', { against: 'player2' })
  assert.deepEqual(sent.at(-1).unlocked, ['Prickly Pear outfit', 'Hidden Tempe trail'])
  aura(g, p, 'mogged')
  outfit()
  assert.equal(p.aura, 350)
  assert.equal(p.outfit, 8)
  trail()
  assert.equal(auraState(g, p).trail, 0)
  visit(auraTrail[1].id)
  assert.equal(auraState(g, p).trail, 0)
  for (const stop of auraTrail) visit(stop.id)
  assert.equal(auraState(g, p).trail, 3)
  assert.ok(auraState(g, p).badges.includes('hidden-tempe'))
  const after = p.aura
  for (const stop of auraTrail) visit(stop.id)
  assert.equal(p.aura, after, 'visited locations and the trail cannot pay again')
  assert.equal(sent.filter((m) => m.text === 'Hidden Tempe trail complete').length, 1)
})

test('a genuine summoned ride, two turns and braking earn slalom Aura once', () => {
  const { g, p, sent } = solo()
  g.action(p, { t: 'summon', look: Math.PI })
  const ride = g.summons.get(p.id).ride
  Object.assign(p, { x: ride.x - Math.sin(ride.angle) * .75, y: ride.y - Math.cos(ride.angle) * .75 })
  advance(g, delivery.ready + .1)
  g.action(p, { t: 'use' })
  advance(g, scooterStepTime + .12)
  assert.equal(p.summonRide, ride.id)
  const drive = (a, run = false) => g.action(p, { t: 'input', x: Math.sin(a), y: Math.cos(a), run })
  drive(Math.PI, true)
  advance(g, .5)
  assert.ok(!auraState(g, p).badges.includes('smooth-stop'), 'braking in place earns nothing')
  drive(Math.PI)
  advance(g, 1.2)
  drive(Math.PI - .8)
  advance(g, .28)
  drive(Math.PI + .8)
  advance(g, .47)
  drive(Math.PI)
  advance(g, 6)
  drive(Math.PI, true)
  advance(g, .6)
  const paid = sent.find((m) => m.text === 'Fast slalom and a clean stop')
  assert.equal(paid.d, 150)
  assert.deepEqual(paid.earned, ['slalom', 'smooth-stop'])
  drive(Math.PI)
  advance(g, .5)
  drive(Math.PI, true)
  advance(g, .6)
  assert.equal(sent.filter((m) => m.text === paid.text).length, 1)
})

test('authoritative Aura survives campus travel and process restart without exposing rates', () => {
  const dir = mkdtempSync(tmpdir() + '/campus-aura-')
  try {
    const db = profiles(dir), hub = new Hub(() => {}, undefined, db)
    const guest = 'stable guest identity'
    const join = (h) => {
      const ws = { identity: guest, readyState: 1, bufferedAmount: 0, send() {} }
      h.join(ws, { name: 'Student' }, '::1')
      return ws
    }
    const ws = join(hub), { p, room: { g } } = hub.sessions.get(ws)
    aura(g, p, 'win', { against: 'pool|alpha', rival: 'alpha' })
    aura(g, p, 'win', { against: 'pool|beta', rival: 'beta' })
    aura(g, p, 'loss')
    hub.message(ws, { t: 'campus', private: true })
    const moved = hub.sessions.get(ws)
    assert.equal(moved.p.aura, 520)
    assert.equal(auraState(moved.room.g, moved.p).peak, 600)
    assert.ok(moved.p.auraLog.badges.includes('contender'))
    db.flush()
    const restarted = new Hub(() => {}, undefined, profiles(dir)), again = join(restarted)
    const { p: q, room: { g: game } } = restarted.sessions.get(again)
    const cache = {}
    const first = pack(game.snapshot(q), cache)
    assert.deepEqual(first.auraProgress.badges, ['contender'])
    assert.ok(!Object.hasOwn(first.me, 'auraLog'))
    assert.ok(!JSON.stringify(first).includes('pool|alpha'))
    assert.ok(!Object.hasOwn(pack(game.snapshot(q), cache), 'auraProgress'))
    assert.equal(q.aura, 520)
    assert.ok(aura(game, q, 'win', { against: 'golf|alpha', rival: 'alpha' }) < 300)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
