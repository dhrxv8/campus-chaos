import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { rng, LAWN, dist } from '../client/core/config.js'
import { npcTick, relocate, recall, say, chat, talk, FRESH } from '../client/core/npcs.js'
import { byId, grunts, spent, lifeLines } from '../client/core/npc-cast.js'

beforeEach((t) => {
  t.mock.method(Math, 'random', rng(11))
})

const dt = 0.05
const advance = (g, seconds) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    g.time += dt
    npcTick(g, dt)
  }
}
function scene() {
  const g = new Game(() => {}), p = g.add('a', {})
  Object.assign(p, { x: LAWN.x, y: LAWN.y })
  const m = recall(g, p)
  Object.assign(m, { nextGreet: Infinity, nextIdle: Infinity, fresh: false })
  g.npc.nextLook = g.npc.nextShow = g.npc.life.nextWave = Infinity
  g.npc.tour.guide.zone = 'away'
  const n = g.npcs.find((n) => n.kind === 'student' && n.zone === 'away' && !n.who)
  relocate(g, n, { x: LAWN.x + 2, y: LAWN.y })
  Object.assign(n, { far: 2, nextRoute: Infinity, mood: 'chill' })
  return { g, p, n, m }
}

test('nobody in earshot hears the same line twice in ten minutes', () => {
  const { g, n } = scene(), list = ['one', 'two', 'three']
  const said = []
  while (chat(g, n, list)) said.push(n.line)
  assert.deepEqual(said.sort(), ['one', 'three', 'two'])
  assert.equal(chat(g, n, 'two'), false)
  g.time += FRESH - 1
  assert.equal(chat(g, n, list), false)
  g.time += 2
  assert.equal(chat(g, n, list), true)
})

test('somebody across campus has not heard it, and an asked-for line is always answered', () => {
  const { g, p, n } = scene(), list = ['only line']
  assert.ok(chat(g, n, list))
  Object.assign(p, { x: n.x + 60 })
  assert.ok(chat(g, n, list), 'nobody near to have heard it')
  Object.assign(p, { x: n.x })
  say(g, n, list)
  assert.equal(n.line, 'only line')
})

test('a named character who has run out of things to say shrugs', () => {
  const { g, p } = scene(), id = 'nate', c = g.npcs.find((n) => n.who === id)
  relocate(g, c, { x: LAWN.x, y: LAWN.y + 1 })
  c.far = 1
  const said = []
  for (let i = 0; i < byId[id].lines.talk.length + 3; i++) {
    recall(g, p).nextTalk = 0
    c.until = 0
    assert.ok(talk(g, p))
    said.push(c.line)
  }
  const real = said.filter((line) => !spent.includes(line))
  assert.equal(new Set(real).size, real.length)
  assert.equal(real.length, byId[id].lines.talk.length)
  assert.equal(said.length - real.length, 3)
})

test('a quarter of an hour on the lawn: no line comes round again within ten minutes', () => {
  const g = new Game(() => {}), p = g.add('a', { start: 'lawn' })
  const said = new Map(), repeats = []
  const noises = new Set([...grunts, ...spent])
  let lines = 0
  for (let i = 0; i < 20 * 900; i++) {
    g.tick(dt)
    for (const n of g.npcs) {
      if (!n.line || n.lineAt !== Math.round(g.time * 100) / 100 || n.zone || dist(n, p) > 20) continue
      lines++
      const before = said.get(n.line)
      if (before != null && g.time - before < FRESH && !noises.has(n.line)) repeats.push([n.line, Math.round(g.time - before)])
      said.set(n.line, g.time)
    }
  }
  assert.ok(lines > 20, lines + ' lines')
  assert.deepEqual(repeats, [])
})

test('somebody asks after you when you go over', () => {
  const { g, p, n } = scene()
  advance(g, dt)
  p.fellAt = g.time
  advance(g, 0.6)
  assert.ok(lifeLines.down.includes(n.line), 'said ' + n.line)
})
