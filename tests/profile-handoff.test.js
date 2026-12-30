import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Hub } from '../server/hub.js'
import { profiles } from '../server/identity.js'

const identity = 'shared-profile-identity'
function connect(hub) {
  const ws = {
    identity, readyState: 1, bufferedAmount: 0, messages: [],
    send(data) { this.messages.push(JSON.parse(data)) },
  }
  hub.join(ws, { name: 'Student', look: 0 }, '::1')
  return ws
}
const welcome = (ws) => ws.messages.findLast((m) => m.t === 'welcome')
const player = (hub, ws) => hub.sessions.get(ws).p

test('a second tab adopts saved progress when the saving tab closes before campus travel', () => {
  const dir = mkdtempSync(join(tmpdir(), 'campus-profile-handoff-'))
  try {
    const db = profiles(dir), hub = new Hub(() => {}, undefined, db)
    const first = connect(hub), second = connect(hub)
    assert.equal(welcome(first).saving, true)
    assert.equal(welcome(second).saving, false)
    const a = player(hub, first), b = player(hub, second)
    Object.assign(a, { chapter: 3, score: 270, cash: 260, gpa: 3.8, owned: ['hat:4'], hat: 4, aura: 420 })
    a.list.done.push('paint')
    a.auraLog.badges.push('contender')
    Object.assign(b, { energy: 43, hunger: 51, vibes: 62 })
    hub.leave(first)
    hub.message(second, { t: 'campus', private: true })
    const moved = player(hub, second)
    assert.equal(welcome(second).saving, true)
    assert.deepEqual([moved.chapter, moved.score, moved.cash, moved.gpa], [3, 270, 260, 3.8])
    assert.deepEqual(moved.owned, ['hat:4'])
    assert.equal(moved.hat, 4)
    assert.equal(moved.aura, 420)
    assert.deepEqual(moved.list.done, ['paint'])
    assert.deepEqual(moved.auraLog.badges, ['contender'])
    assert.deepEqual([moved.energy, moved.hunger, moved.vibes], [43, 51, 62])
    db.flush()
    const restarted = new Hub(() => {}, undefined, profiles(dir)), again = connect(restarted)
    const loaded = player(restarted, again)
    assert.deepEqual([loaded.chapter, loaded.score, loaded.cash, loaded.gpa, loaded.aura], [3, 270, 260, 3.8, 420])
    assert.deepEqual(loaded.list.done, ['paint'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('travel without a saved profile keeps the current progress and needs', () => {
  const hub = new Hub(), ws = connect(hub), p = player(hub, ws)
  Object.assign(p, { chapter: 2, score: 150, cash: 123, energy: 31, hunger: 41, vibes: 52, hat: 2 })
  p.list.done.push('paint')
  p.aura = 215
  hub.message(ws, { t: 'campus', private: true })
  const moved = player(hub, ws)
  assert.deepEqual([moved.chapter, moved.score, moved.cash, moved.energy, moved.hunger, moved.vibes, moved.hat, moved.aura],
    [2, 150, 123, 31, 41, 52, 2, 215])
  assert.deepEqual(moved.list.done, ['paint'])
})
