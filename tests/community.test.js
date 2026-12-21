import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { joinParty } from '../client/core/community.js'
test('tour, two-way friends, vote, pin moderation, party access and removal', () => {
  const log = [],
    g = new Game((p, m) => log.push(m)),
    a = g.add('a', {}),
    b = g.add('b', {}),
    c = g.add('c', {})
  g.action(a, { t: 'friend', id: b.id })
  assert.deepEqual(a.friends, [])
  g.action(b, { t: 'friend', id: a.id })
  assert.deepEqual(a.friends, ['b'])
  g.action(a, { t: 'guide' })
  g.action(b, { t: 'follow', id: 'a' })
  g.tick(0.05)
  assert.equal(log.filter((m) => m.t === 'trivia').length, 2)
  g.action(a, { t: 'pin', text: 'The coolest palm' })
  g.action(b, { t: 'vote', site: 'hill' })
  g.tick(0.05)
  assert.equal(g.snapshot(b).pins.length, 1)
  assert.equal(g.snapshot(c).votes.hill, 1)
  g.action(b, { t: 'pinReport', id: '1' })
  assert.equal(g.snapshot(b).pins.length, 0)
  g.action(a, { t: 'party' })
  const key = a.zone.slice(6)
  assert.ok(key)
  g.action(b, { t: 'teleport', id: 'a' })
  assert.equal(b.zone, '')
  joinParty(g, b, key)
  assert.equal(a.zone, b.zone)
  g.action(b, { t: 'music' })
  assert.equal(g.snapshot(b).music, 1)
  g.action(a, { t: 'music' })
  assert.equal(g.snapshot(b).music, 2)
  assert.equal(g.snapshot(c).players.length, 0)
  g.remove(a)
  assert.equal(b.zone, '')
  assert.equal(g.parties.size, 0)
})
