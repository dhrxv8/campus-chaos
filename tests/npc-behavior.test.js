import test from 'node:test'
import assert from 'node:assert/strict'
import { Bone, Group } from 'three'
import { Game } from '../client/core/game.js'
import { dist, LAWN, rng } from '../client/core/config.js'
import { blocked, hitsFurniture, sites } from '../client/core/world.js'
import { studentDialogue, studentVoiceSlot, chats } from '../client/core/npc-cast.js'
import { npcTick, pick, readingTime, recall, relocate } from '../client/core/npcs.js'
import { movePedestrian, npcPose, roomWalk } from '../client/core/npc-motion.js'
import { pack, unpack } from '../client/core/wire.js'
import { applyNpcGesture, restoreNpcGesture } from '../client/three/npc-gestures.js'

const dt = 0.05
function advance(g, seconds, each) {
  for (let i = 0; i < Math.ceil(seconds / dt); i++) {
    g.time += dt
    npcTick(g, dt)
    each?.()
  }
}

function scene(t) {
  t.mock.method(Math, 'random', rng(7))
  const g = new Game(() => {}), p = g.add('player', {})
  const memory = recall(g, p)
  Object.assign(memory, { nextGreet: Infinity, nextIdle: Infinity })
  g.npc.nextLook = g.npc.nextShow = Infinity
  return { g, p, memory }
}

function placeStudent(g, mood, x = LAWN.x, y = LAWN.y) {
  const n = g.npcs.find((q) => q.kind === 'student' && q.mood === mood && q.zone)
  relocate(g, n, { x, y })
  n.far = 4
  return n
}

test('daily routines produce different measured walking speeds without clipping', (t) => {
  const { g, p } = scene(t)
  Object.assign(p, { x: LAWN.x + 18, y: LAWN.y + 12 })
  const slow = placeStudent(g, 'cooked'), fast = placeStudent(g, 'rude', LAWN.x, LAWN.y + 2.5)
  for (const n of [slow, fast]) n.route = [{ x: n.x + 7, y: n.y }]
  advance(g, 1.3, () => assert.ok(!blocked(slow) && !blocked(fast)))
  assert.ok(fast.x - slow.x > 0.38)
  assert.ok(Math.hypot(fast.vx, fast.vy) > Math.hypot(slow.vx, slow.vy) + 0.3)
})

test('pedestrians steer around a person in their path and resume toward the destination', () => {
  const n = { x: LAWN.x, y: LAWN.y, vx: 0, vy: 0, zone: '', npc: true }
  const player = { x: n.x + 2, y: n.y, vx: 0, vy: 0 }
  const goal = { x: n.x + 5, y: n.y }
  let nearest = Infinity
  for (let i = 0; i < 150; i++) {
    movePedestrian(n, goal, 0.24, dt, 1, [player])
    nearest = Math.min(nearest, dist(n, player))
    assert.ok(!blocked(n))
  }
  assert.ok(nearest > 0.7, `passed at ${nearest.toFixed(2)} metres`)
  assert.ok(dist(n, goal) < 0.28)
})

test('a room pedestrian can reach the far side of a cafe table without entering furniture', () => {
  const at = sites.cafe
  const n = { x: at.x - 4.9, y: at.y - 1.38, vx: 0, vy: 0, zone: 'cafe', npc: true }
  const goal = { x: at.x - 2.2, y: at.y - 1.38 }
  const route = roomWalk(n, goal)
  assert.ok(route.length > 1)
  for (let i = 0; i < 220 && route.length; i++) {
    if (movePedestrian(n, route[0], 0.16, dt, 0.95)) route.shift()
    assert.ok(!hitsFurniture(n))
  }
  assert.ok(dist(n, goal) < 0.4, `stopped ${dist(n, goal).toFixed(2)} metres away`)
})

test('a scooter causes an early sidestep on approach and stays quiet when departing', (t) => {
  const { g, p } = scene(t), n = placeStudent(g, 'chill')
  Object.assign(p, { x: n.x - 3.6, y: n.y, vehicle: 1, vx: -8, vy: 0 })
  advance(g, 0.15)
  assert.equal(n.yielding, null)
  p.vx = 8
  advance(g, 0.1)
  assert.equal(n.yielding.event, 'scooter')
  assert.ok(n.y > LAWN.y + 0.05)
  assert.equal(n.lineTo, p.id)
  assert.equal(n.line, studentDialogue.scooter[studentVoiceSlot(n)])
  const first = n.lineAt
  advance(g, 0.4, () => { p.x += p.vx * dt })
  assert.ok(n.y > LAWN.y + 0.5)
  assert.equal(n.lineAt, first)
})

test('running close and an actual bump use distinct reactions without another voice trigger', (t) => {
  const { g, p } = scene(t), n = placeStudent(g, 'hyped')
  Object.assign(p, { x: n.x - 1.06, y: n.y, vehicle: 0, vx: 3.4, vy: 0, input: { run: true } })
  advance(g, 0.1)
  assert.equal(n.yielding.event, 'sprint')
  assert.equal(n.line, studentDialogue.sprint[studentVoiceSlot(n)])
  const lineAt = n.lineAt
  Object.assign(p, { x: n.x - 0.4, y: n.y, vx: 1.0, input: { run: false } })
  advance(g, 0.05)
  assert.equal(n.yielding.event, 'bump')
  assert.equal(n.act, npcPose.recover)
  assert.equal(n.lineAt, lineAt)
})

test('one nearby student acknowledges a wave after a human response delay', (t) => {
  const { g, p } = scene(t), n = placeStudent(g, 'chill'), q = placeStudent(g, 'hyped', LAWN.x + 0.5, LAWN.y + 2)
  Object.assign(p, { x: n.x - 1.2, y: n.y })
  g.action(p, { t: 'emote', i: 1 })
  advance(g, 0.15)
  assert.equal(n.line, undefined)
  advance(g, 0.4)
  assert.equal(n.line, studentDialogue.wave[studentVoiceSlot(n)])
  assert.equal(n.act, npcPose.wave)
  assert.equal(q.line, undefined)
})

test('nearby students take timed turns, keep their voices and share compact actor state', (t) => {
  const { g, p, memory } = scene(t), { x, y } = sites.hayden
  Object.assign(p, { zone: 'hayden', x, y: y + 2.9 })
  advance(g, dt)
  const [a, b, c] = g.npc.rooms.get('hayden')
  Object.assign(a, { x: x - 1.5, y: y + 1.1 })
  Object.assign(b, { x: x + 0.3, y: y + 1.1 })
  Object.assign(c, { x: x + 4.5, y: y + 1.1 })
  const secondPlayer = g.add('peer', {})
  Object.assign(secondPlayer, { zone: p.zone, x: x - 2.6, y: p.y })
  recall(g, secondPlayer).nextIdle = g.time
  g.npc.nextLook = Infinity
  memory.nextIdle = g.time
  advance(g, dt)
  assert.equal(g.npc.conversations.length, 1)
  const [first, reply] = g.npc.conversations[0].pair
  assert.equal(studentVoiceSlot(first), 0)
  assert.equal(studentVoiceSlot(reply), 1)
  assert.ok(chats.study.some(([line]) => line === first.line))
  assert.equal(first.lineTo, reply.id)
  assert.equal(reply.line, undefined)
  assert.ok(Math.abs(first.heading - reply.heading) > 2.9)
  const cache = {}, incoming = {}
  const firstSnapshot = unpack(pack(g.snapshot(p), cache), incoming)
  assert.deepEqual(firstSnapshot.npcs.find((n) => n.id === first.id), unpack(pack(g.snapshot(secondPlayer), {}), {}).npcs.find((n) => n.id === first.id))
  const nextSnapshot = pack(g.snapshot(p), cache)
  assert.equal(nextSnapshot.npcs.find((row) => row[0] === first.id).length, 6)
  advance(g, readingTime(first.line), () => assert.equal(reply.line, undefined))
  advance(g, 0.8)
  assert.equal(reply.lineTo, first.id)
  assert.ok(chats.study.some(([line, answer]) => line === first.line && answer === reply.line))
  assert.ok(reply.lineAt > first.lineAt + readingTime(first.line) + 0.34)
})

test('a shuffled conversation bank does not repeat a line at the refill boundary', (t) => {
  const { g } = scene(t), list = studentDialogue.walk
  const heard = Array.from({ length: 15 }, () => pick(g, list))
  for (let i = 0; i < heard.length; i += list.length) {
    const round = heard.slice(i, i + list.length)
    assert.equal(new Set(round).size, round.length)
  }
  for (let i = 1; i < heard.length; i++) assert.notEqual(heard[i], heard[i - 1])
})

test('NPC gesture animation applies and restores the ordinary rig pose frame by frame', () => {
  const person = new Group(), neck = new Bone()
  neck.name = 'neck'
  person.add(neck)
  const neutral = neck.quaternion.clone()
  for (let i = 1; i < 42; i++) {
    restoreNpcGesture(person)
    assert.ok(neck.quaternion.equals(neutral))
    applyNpcGesture(person, 'npc1', npcPose.nod, i / 60, 0)
  }
  assert.ok(neck.quaternion.angleTo(neutral) > 0.1)
  restoreNpcGesture(person)
  assert.ok(neck.quaternion.equals(neutral))
})
