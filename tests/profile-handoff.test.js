import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Hub } from '../server/hub.js'
import { profiles } from '../server/identity.js'

const identity = 'shared-profile-identity'
function connect(hub, data) {
  const ws = {
    identity, readyState: 1, bufferedAmount: 0, messages: [],
    send(data) { this.messages.push(JSON.parse(data)) },
    close() { this.closed = true },
  }
  hub.join(ws, { name: 'Student', look: 0, ...data }, '::1')
  return ws
}
const welcome = (ws) => ws.messages.findLast((m) => m.t === 'welcome')
const player = (hub, ws) => hub.sessions.get(ws).p

test('the newest tab takes over, with everything the old one had, and the old one is told why', () => {
  const dir = mkdtempSync(join(tmpdir(), 'campus-profile-handoff-'))
  try {
    const db = profiles(dir), hub = new Hub(() => {}, undefined, db)
    const first = connect(hub)
    const ticket = welcome(first).ticket
    const a = player(hub, first)
    Object.assign(a, { chapter: 3, score: 270, cash: 260, gpa: 3.8, owned: ['hat:4'], hat: 4, aura: 420 })
    a.list.done.push('paint')
    a.auraLog.badges.push('contender')
    const second = connect(hub)
    assert.equal(welcome(second).saving, true)
    assert.match(first.messages.at(-1).text, /newer tab/)
    assert.ok(!hub.sessions.has(first) && first.closed)
    const moved = player(hub, second)
    assert.deepEqual([moved.chapter, moved.score, moved.cash, moved.gpa], [3, 270, 260, 3.8])
    assert.deepEqual(moved.owned, ['hat:4'])
    assert.equal(moved.hat, 4)
    assert.equal(moved.aura, 420)
    assert.deepEqual(moved.list.done, ['paint'])
    assert.deepEqual(moved.auraLog.badges, ['contender'])
    // The old tab reconnecting on a dead line does not take the session back.
    const stale = connect(hub, { ticket })
    assert.equal(stale.messages[0].t, 'reject')
    assert.ok(hub.sessions.has(second))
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
