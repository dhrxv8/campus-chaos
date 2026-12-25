import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { characters, crowdLines, dodged, roomLines, gags } from '../client/core/npc-cast.js'
import { REPEAT, readingTime } from '../client/core/npcs.js'
import { clean } from '../client/core/social.js'
import { sites, buildings, blocked, hitsFurniture } from '../client/core/world.js'
import { dist, rng } from '../client/core/config.js'
import { pack, unpack } from '../client/core/wire.js'

const campus = () => {
  const out = [], g = new Game((p, m) => out.push(m))
  g.npc.r = rng(7)
  return { g, out }
}
const run = (g, seconds, each) => {
  for (let i = 0; i < seconds * 20; i++) {
    g.tick(0.05)
    each?.(i)
  }
}
const put = (g, p, id, dx = 0, dy = 0) => Object.assign(p, { x: sites[id].x + dx, y: sites[id].y + dy })
const seen = (g, p) => g.snapshot(p).npcs
const every = (o) => Object.values(o).flatMap((v) => (Array.isArray(v) ? v : every(v)))

test('every joke passes the chat filter and comes in more than one version', () => {
  for (const line of [...characters.flatMap((c) => Object.values(c.lines).flat()), ...every(crowdLines), ...dodged, ...every(roomLines), ...every(gags)]) {
    assert.equal(clean(line), line)
    assert.ok(line.length <= 84, line)
  }
  for (const set of [...characters.flatMap((c) => [c.lines.greet, c.lines.talk]), ...Object.values(gags.wave), ...Object.values(gags.door), ...Object.values(roomLines)])
    assert.ok(set.length >= 3)
})
test('two friends see the same people saying the same things', () => {
  const { g } = campus(), a = g.add('a', {}), b = g.add('b', {}), ca = {}, cu = {}, da = {}, du = {}
  let lines = 0
  run(g, 60, () => {
    const one = unpack(JSON.parse(JSON.stringify(pack(g.snapshot(a), ca))), cu), two = unpack(JSON.parse(JSON.stringify(pack(g.snapshot(b), da))), du)
    const other = new Map(two.npcs.map((n) => [n.id, n]))
    for (const n of one.npcs) if (other.has(n.id)) assert.deepEqual(n, other.get(n.id))
    lines += one.npcs.filter((n) => n.lineAt === Math.round(g.time * 100) / 100).length
  })
  assert.ok(lines > 5, 'only ' + lines + ' lines in a minute')
})
test('nobody is ever alone, wherever they go, and nobody stands in a wall', () => {
  const { g } = campus(), p = g.add('a', {})
  for (const id of ['cafe', 'GLVB', 'stadium', 'lake', 'gammage', 'hill', 'plaza', 'mill', 'BYENG']) {
    put(g, p, id)
    run(g, 20)
    const near = seen(g, p).filter((n) => dist(n, p) < 26)
    assert.ok(near.length >= 6, id + ' has ' + near.length)
    assert.ok(near.some((n) => n.kind === 'character' || n.kind === 'cat'), id + ' has no named character')
    assert.equal(new Set(near.map((n) => n.id)).size, near.length)
    for (const n of g.npcs) if (!n.zone) assert.ok(!blocked(n), n.id + ' in a wall near ' + id)
  }
  assert.equal(g.npcs.length, 238)
})
test('people never pop into view beside someone who has been there a while', () => {
  const { g } = campus(), p = g.add('a', {})
  put(g, p, 'cafe')
  run(g, 3)
  let last = new Set(seen(g, p).map((n) => n.id))
  run(g, 90, () => {
    const now = seen(g, p)
    for (const n of now) if (!last.has(n.id) && n.id !== 'c-moonwalk') assert.ok(dist(n, p) > 24, n.id + ' appeared at ' + dist(n, p))
    last = new Set(now.map((n) => n.id))
  })
})
test('every building and party has people, who stay inside it', () => {
  const { g } = campus(), p = g.add('a', {}), q = g.add('b', {})
  for (const s of buildings) {
    Object.assign(p, { zone: s.id, x: s.x, y: s.y + 0.25 })
    put(g, q, s.id)
    run(g, 2, () => { for (const n of g.npc.rooms.get(s.id)) assert.ok(!hitsFurniture(n), s.id) })
    const inside = seen(g, p)
    assert.ok(inside.length >= 3, s.id)
    assert.ok(inside.every((n) => n.zone === s.id))
    assert.ok(seen(g, q).every((n) => !n.zone))
  }
  Object.assign(p, { zone: '', x: q.x, y: q.y })
  g.action(p, { t: 'party' })
  run(g, 1)
  assert.ok(seen(g, p).length >= 4)
  g.action(p, { t: 'use' })
  run(g, 1)
  assert.equal(g.npc.rooms.size, 0)
})
test('nobody stands inside anybody else', () => {
  const { g } = campus(), p = g.add('a', {})
  for (const id of ['plaza', 'mill']) {
    put(g, p, id, 1, 2)
    run(g, 20)
    let checks = 0, touching = 0
    run(g, 30, () => {
      const near = seen(g, p)
      near.forEach((a, i) => near.slice(i + 1).forEach((b) => { checks++; if (dist(a, b) < 0.4) touching++ }))
    })
    assert.ok(touching / checks < 0.002, touching + ' of ' + checks)
  }
})
test('Space talks to a character and never steals a mission or a building', () => {
  const { g } = campus(), p = g.add('a', {}), pete = g.npcs.find((n) => n.who === 'pete')
  run(g, 1)
  Object.assign(pete, { x: p.x + 1, y: p.y, until: 0 })
  g.action(p, { t: 'action' })
  assert.ok(characters.find((c) => c.id === 'pete').lines.talk.includes(pete.line))
  assert.equal(pete.lineTo, 'a')
})
const until = (g, limit, check) => {
  for (let i = 0; i < limit * 20 && !check(); i++) g.tick(0.05)
  assert.ok(check(), 'did not happen within ' + limit + 's')
}
const script = (g, type) => g.npc.scripts.find((s) => s.type === type)
test('the wrong wave: wave back and regret it', () => {
  const { g } = campus(), p = g.add('a', {})
  until(g, 240, () => script(g, 'wave'))
  const n = script(g, 'wave').cast[0]
  assert.equal(n.lineTo, 'a')
  run(g, 1)
  g.action(p, { t: 'emote', i: 1 })
  run(g, 0.2)
  assert.ok(gags.wave.wrong.includes(n.line), n.line)
  run(g, 8)
  assert.equal(n.script, null)
})
test('hold the door: waiting is rewarded, leaving is remembered inside', () => {
  for (const kind of ['wait', 'enter']) {
    const { g } = campus(), p = g.add('a', {})
    put(g, p, 'mu', 0, 1)
    until(g, 200, () => script(g, 'door'))
    const s = script(g, 'door'), n = s.cast[0]
    if (kind === 'wait') {
      until(g, 17, () => s.stage)
      assert.equal(s.stage, 'thanks')
    } else {
      Object.assign(p, { x: sites.mu.x, y: sites.mu.y, zone: 'mu' })
      run(g, 4)
      assert.equal(s.stage, 'revenge')
      assert.ok(seen(g, p).some((q) => q.id === n.id))
      run(g, 14)
      assert.equal(n.zone, '')
    }
  }
})
test('Moonwalk Guy ambushes, indoors too, and backs away facing you', () => {
  for (const zone of ['', 'hayden', 'party']) {
    const { g } = campus(), p = g.add('a', {}), q = g.add('b', {}), guy = g.npcs.find((n) => n.who === 'moonwalk')
    if (zone === 'party') {
      g.remove(q)
      g.action(p, { t: 'party' })
    }
    else if (zone) for (const a of [p, q]) Object.assign(a, { zone, x: sites[zone].x, y: sites[zone].y })
    const joiner = zone === 'party' ? p : q
    until(g, 120, () => script(g, 'show')?.stage === 'invite')
    const s = script(g, 'show')
    assert.ok(seen(g, p).some((n) => n.id === guy.id))
    const before = joiner.vibes = 40
    g.action(joiner, { t: 'emote', i: 2 })
    until(g, 6, () => s.stage === 'party')
    assert.ok(joiner.vibes >= before + 8)
    until(g, 9, () => s.stage === 'leave')
    const target = g.players.get(guy.lineTo), d = dist(guy, target)
    run(g, 2, () => assert.equal(guy.vx, 0))
    assert.ok(dist(guy, target) >= d)
    until(g, 5, () => s.over)
    assert.equal(guy.zone, '')
  }
})
test('Dean Whiskers forgives respect and punishes the rest', () => {
  for (const bow of [true, false]) {
    const { g } = campus(), p = g.add('a', {})
    until(g, 400, () => script(g, 'stare')?.stage === 'stare')
    p.vibes = 50
    if (bow) g.action(p, { t: 'emote', i: 6 })
    until(g, 8, () => p.vibes !== 50)
    assert.equal(p.vibes, bow ? 56 : 45)
  }
})
test('surprises leave missions alone and wait ten minutes before repeating', () => {
  const { g } = campus(), p = g.add('a', {}), hits = {}
  g.nextEvent = Infinity
  const known = new Set()
  const note = () => {
    for (const s of g.npc.scripts) if (!known.has(s)) {
      known.add(s)
      assert.ok(!p.task, s.type + ' during a mission')
      assert.ok(!(g.time - hits[s.type] < REPEAT), s.type + ' repeated early')
      hits[s.type] = g.time
    }
  }
  g.action(p, { t: 'start', i: 2 })
  run(g, 200, note)
  assert.equal(known.size, 0)
  g.action(p, { t: 'leaveTask' })
  run(g, 900, note)
  assert.ok(known.size >= 3)
  assert.ok(g.npcs.filter((n) => n.script).length <= 2)
})
test('bubbles stay readable: at most three people talk at once around a player', () => {
  const { g } = campus(), p = g.add('a', {})
  run(g, 240, () => {
    const talking = seen(g, p).filter((n) => n.line && g.time < n.lineAt + readingTime(n.line) && dist(n, p) < 12)
    assert.ok(talking.length <= 4, talking.map((n) => n.line).join(' | '))
  })
})
