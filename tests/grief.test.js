// Things one player could do to spoil it for another.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { TICK } from '../client/core/config.js'
import { socket } from './socket.js'

const p = (hub, ws) => hub.sessions.get(ws).p
const run = (hub, seconds, each) => { for (let i = 0; i < seconds * TICK; i++) (each?.(), hub.tick()) }

test('Mom pays once in five minutes, across rejoins and campuses', () => {
  const hub = new Hub(), ring = (ws) => hub.message(ws, { t: 'phone', op: 'call', to: 'mom' })
  const call = () => {
    const ws = socket(hub, { guest: 'the-same-guest-key-123' })
    const before = p(hub, ws).cash
    ring(ws)
    const got = p(hub, ws).cash - before
    ws.close()
    return got
  }
  assert.equal(call(), 20)
  assert.equal(call(), 0)
  hub.frame += 200 * TICK
  assert.equal(call(), 0)
  hub.frame += 101 * TICK
  assert.equal(call(), 20)
})
test('starting and leaving a mission in a loop announces it once', () => {
  const hub = new Hub(), bystander = socket(hub), pest = socket(hub)
  for (let i = 0; i < 45; i++) {
    hub.message(pest, { t: 'start', i: 1 })
    hub.message(pest, { t: 'leaveTask' })
  }
  assert.equal(bystander.msgs.filter((m) => m.t === 'news').length, 1)
})
test('a crew member who never arrives holds the party for half a minute, not for good', () => {
  const hub = new Hub(), host = socket(hub), idle = socket(hub)
  hub.message(host, { t: 'start', i: 1 })
  const task = () => p(hub, host).task
  hub.message(idle, { t: 'joinTask', id: task().id })
  const walk = () => { const t = task(); if (t?.mark) Object.assign(p(hub, host), { x: t.mark.x, y: t.mark.y, zone: '' }) }
  run(hub, 10, walk)
  const run1 = () => hub.sessions.get(host).room.g.runs.get(task().id)
  assert.equal(run1().stage, 1)
  run(hub, 20, walk)
  assert.equal(run1().stage, 1, 'still waiting')
  run(hub, 12, walk)
  assert.equal(run1().stage, 2)
})
test('blocking someone takes them off your mission', () => {
  const hub = new Hub(), host = socket(hub), troll = socket(hub)
  hub.message(host, { t: 'start', i: 1 })
  hub.message(troll, { t: 'joinTask', id: p(hub, host).task.id })
  assert.ok(p(hub, troll).task)
  hub.message(host, { t: 'block', id: p(hub, troll).id })
  run(hub, 1)
  assert.equal(p(hub, troll).task, null)
  assert.ok(p(hub, host).task)
})
