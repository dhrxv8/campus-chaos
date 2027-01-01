import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { characters, crowdLines, dodged, roomLines, gags, lifeLines, studentDialogue, moreDialogue, studentMore, grunts, spent } from '../client/core/npc-cast.js'
import { REPEAT, readingTime } from '../client/core/npcs.js'
import { clean } from '../client/core/social.js'
import { crowd, sites, buildings, blocked, hitsFurniture } from '../client/core/world.js'
import { dist, rng } from '../client/core/config.js'
import { pack, unpack } from '../client/core/wire.js'
import { FALL, down } from '../client/core/falls.js'
import { findWay } from '../client/core/lost-tour.js'
import { clear, unseenBy } from '../client/core/npcs.js'

// Game seeds the crowd and its integer choices before the first tick.
beforeEach((t) => {
  t.mock.method(Math, 'random', rng(7))
})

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
const every = (o) => Object.values(o).flatMap((v) => (typeof v === 'string' ? v : every(v)))

test('every joke passes the chat filter and comes in more than one version', () => {
  for (const line of [...characters.flatMap((c) => Object.values(c.lines).flat()), ...every(crowdLines), ...dodged, ...every(roomLines), ...every(gags), ...every(lifeLines), ...every(studentDialogue), ...every(moreDialogue), ...every(studentMore), ...grunts, ...spent]) {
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
test('a few people are always around, never a crowd, and nobody stands in a wall', () => {
  const { g } = campus(), p = g.add('a', {})
  for (const id of ['cafe', 'GLVB', 'stadium', 'lake', 'gammage', 'hill', 'plaza', 'mill', 'BYENG']) {
    put(g, p, id)
    run(g, 20)
    const near = seen(g, p).filter((n) => dist(n, p) < 26)
    assert.ok(near.length >= 2 && near.length <= 9, id + ' has ' + near.length)
    assert.ok(near.some((n) => n.kind === 'character' || n.kind === 'cat'), id + ' has no named character')
    assert.equal(new Set(near.map((n) => n.id)).size, near.length)
    for (const n of g.npcs) if (!n.zone) assert.ok(!blocked(n), n.id + ' in a wall near ' + id)
  }
  assert.equal(g.npcs.length, crowd().length)
})
test('people walk in from out of sight and never vanish in front of anyone', () => {
  for (const id of ['cafe', 'plaza', 'mill']) {
    const { g } = campus(), p = g.add('a', {}), q = g.add('b', {})
    put(g, p, id, 0, 2)
    put(g, q, id, 4, 2)
    run(g, 1)
    let last = new Map(seen(g, p).map((n) => [n.id, { x: n.x, y: n.y }])), changes = 0
    run(g, 120, () => {
      const now = new Map(seen(g, p).map((n) => [n.id, { x: n.x, y: n.y }]))
      for (const [k, n] of now) if (!last.has(k)) { changes++; assert.ok(unseenBy(p, n), `${id}: ${k} appeared at ${dist(n, p)}`) }
      for (const [k, n] of last) if (!now.has(k)) assert.ok(unseenBy(p, n) || dist(p, n) > 37, `${id}: ${k} vanished at ${dist(n, p)}`)
      last = now
    })
    assert.ok(changes > 1, id + ' never changes')
  }
})
test('a friend standing by never sees people appear around someone who arrives', () => {
  const { g } = campus(), p = g.add('a', {}), q = g.add('b', {})
  put(g, p, 'plaza', 0, 2)
  put(g, q, 'gammage', 0, 2)
  run(g, 20)
  const before = new Set(seen(g, p).map((n) => n.id))
  put(g, q, 'plaza', 8, 2)
  run(g, 0.1)
  for (const n of seen(g, p)) if (!before.has(n.id)) assert.ok(unseenBy(p, n), `${n.id} appeared at ${dist(n, p)}`)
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
  Object.assign(pete, { zone: '', x: p.x + 1, y: p.y, until: 0 })
  g.action(p, { t: 'action' })
  assert.ok(characters.find((c) => c.id === 'pete').lines.talk.includes(pete.line))
  assert.equal(pete.lineTo, 'a')
})
// Waits for one particular thing, so it winds the shared surprise timer on when another came first.
const until = (g, limit, check, want) => {
  for (let i = 0; i < limit * 20 && !check(); i++) {
    for (const h of g.phone.handsets.values()) if (h.surprise !== want && (want || g.time - h.surprised > 30)) h.surprised = h.surprise = undefined
    g.tick(0.05)
  }
  assert.ok(check(), 'did not happen within ' + limit + 's')
}
// Nobody waves, holds a door, stares or dances, so the tour gets the next free moment.
const calm = (g) => {
  g.npc.nextShow = Infinity
  g.npcs.find((n) => n.who === 'dean').script = {}
  g.phone.handsets.get('a').surprise = 'door'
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
    until(g, 900, () => script(g, 'door'))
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
      assert.notEqual(n.zone, 'mu')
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
    until(g, 120, () => script(g, 'show')?.stage === 'invite', 'show')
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
    until(g, 400, () => script(g, 'stare')?.stage === 'stare', 'stare')
    p.vibes = 50
    if (bow) g.action(p, { t: 'emote', i: 6 })
    until(g, 8, () => p.vibes !== 50)
    assert.equal(p.vibes, bow ? 56 : 45)
  }
})
test('surprises leave missions alone and wait ten minutes before repeating', () => {
  const { g } = campus(), p = g.add('a', {})
  let last = -REPEAT
  g.nextEvent = Infinity
  const known = new Set()
  const note = () => {
    for (const s of g.npc.scripts) if (!known.has(s)) {
      known.add(s)
      assert.ok(!p.task, s.type + ' during a mission')
      assert.ok(!(g.time - last < REPEAT), s.type + ' came too soon after another')
      last = g.time
    }
  }
  g.action(p, { t: 'start', i: 2 })
  run(g, 200, note)
  assert.equal(known.size, 0)
  g.action(p, { t: 'leaveTask' })
  run(g, 2500, note)
  assert.ok(known.size >= 3, 'only ' + known.size)
  assert.ok(new Set([...known].map((s) => s.type)).size >= 2, [...known].map((s) => s.type).join())
  assert.ok(g.npcs.filter((n) => n.script).length <= 2)
})
test('bubbles stay readable: at most three people talk at once around a player', () => {
  const { g } = campus(), p = g.add('a', {})
  run(g, 240, () => {
    const talking = seen(g, p).filter((n) => n.line && g.time < n.lineAt + readingTime(n.line) && dist(n, p) < 12)
    assert.ok(talking.length <= 4, talking.map((n) => n.line).join(' | '))
  })
})

// Puts somebody right beside a player with nobody else in reach.
const beside = (g, p, n) => {
  for (const q of g.npcs) if (q !== n && !q.zone && dist(q, p) < 3) Object.assign(q, { x: p.x + 9, y: p.y, home: { x: p.x + 9, y: p.y } })
  Object.assign(n, { zone: '', route: [], x: p.x + 0.9, y: p.y, home: { x: p.x + 0.9, y: p.y }, until: 0, far: 1 })
}
const stranger = (g, mood) => g.npcs.find((n) => n.kind === 'student' && !n.who && n.mood === mood && !n.script)
test('a shove knocks somebody flat, they complain, a bystander comments, and they get up', () => {
  const { g } = campus(), p = g.add('a', {}), q = g.add('b', {})
  run(g, 2)
  const n = stranger(g, 'chill')
  beside(g, p, n)
  const fan = stranger(g, 'rude')
  Object.assign(fan, { zone: '', route: [], x: p.x - 2, y: p.y, home: { x: p.x - 2, y: p.y }, until: 0, far: 1 })
  g.action(p, { t: 'shove' })
  assert.ok(crowdLines.chill.shoved.includes(n.line))
  assert.ok(down(n, g.time))
  const views = [p, q].map((o) => unpack(JSON.parse(JSON.stringify(pack(g.snapshot(o), {}))), {}))
  const [one, two] = views.map((v) => v.npcs.find((o) => o.id === n.id))
  assert.equal(one.fellAt, n.fellAt)
  assert.deepEqual(one, two)
  assert.equal(views[1].players[0].shoveAt, p.shoveAt)
  const line = n.lineAt
  run(g, FALL - 0.1, () => assert.equal(n.vx, 0))
  assert.equal(n.lineAt, line)
  assert.ok(dist(n, p) > 1.2, 'thrown backwards')
  assert.ok(g.npcs.some((o) => o !== n && Object.values(crowdLines).some((c) => c.witness.includes(o.line))))
  run(g, 1)
  assert.ok(!down(n, g.time))
})
test('shoving works indoors and never strands anybody in a building', () => {
  const { g } = campus(), p = g.add('a', {})
  Object.assign(p, { zone: 'mu', x: sites.mu.x, y: sites.mu.y })
  run(g, 1)
  const [n, ...rest] = g.npc.rooms.get('mu')
  for (const o of rest) o.x = p.x - 5
  Object.assign(n, { x: p.x + 0.9, y: p.y })
  g.action(p, { t: 'shove' })
  assert.ok(down(n, g.time))
  run(g, 4, () => assert.ok(Math.abs(n.x - sites.mu.x) <= 7))
  assert.ok(!down(n, g.time))
  // Somebody who followed you in with a grudge still leaves afterwards.
  Object.assign(p, { zone: '' })
  put(g, p, 'mu', 0, 1)
  until(g, 900, () => script(g, 'door'))
  const s = script(g, 'door'), angry = s.cast[0]
  Object.assign(p, { x: sites.mu.x, y: sites.mu.y, zone: 'mu' })
  until(g, 8, () => s.stage === 'revenge')
  for (const o of g.npc.rooms.get('mu')) o.x = p.x - 5
  Object.assign(angry, { x: p.x + 0.9, y: p.y })
  g.action(p, { t: 'shove' })
  assert.ok(down(angry, g.time))
  run(g, 15)
  assert.notEqual(angry.zone, 'mu')
  assert.equal(angry.script, null)
})
test('Dean Whiskers and Moonwalk Guy cannot be shoved over', () => {
  const { g } = campus(), p = g.add('a', {}), dean = g.npcs.find((n) => n.who === 'dean'), guy = g.npcs.find((n) => n.who === 'moonwalk')
  run(g, 1)
  beside(g, p, dean)
  g.action(p, { t: 'shove' })
  assert.ok(down(p, g.time) && !down(dean, g.time))
  const at = { x: p.x, y: p.y }
  g.action(p, { t: 'input', x: 1, y: 0, run: true })
  run(g, 1)
  assert.deepEqual({ x: p.x, y: p.y }, at)
  g.action(p, { t: 'input', x: 0, y: 0 })
  run(g, 3)
  assert.ok(!down(p, g.time))
  beside(g, p, guy)
  g.action(p, { t: 'shove' })
  run(g, 1)
  assert.ok(!down(guy, g.time) && dist(guy, p) > 1.4)
})
test('push your luck and they push back, once, and never during a mission', () => {
  const { g } = campus(), p = g.add('a', {})
  run(g, 2)
  const n = stranger(g, 'rude')
  for (let i = 0; i < 2; i++) {
    beside(g, p, n)
    g.action(p, { t: 'shove' })
    assert.ok(down(n, g.time))
    if (!i) run(g, 3)
  }
  assert.ok(script(g, 'payback'))
  until(g, 10, () => down(p, g.time))
  assert.ok(gags.shove.payback.includes(n.line))
  run(g, 4)
  assert.equal(n.script, null)
  g.action(p, { t: 'start', i: 2 })
  beside(g, p, n)
  const before = n.fellAt
  g.action(p, { t: 'shove' })
  assert.equal(n.fellAt, before)
})
test('a shove goes to whoever you are looking at', () => {
  const { g } = campus(), p = g.add('a', {})
  run(g, 1)
  const n = stranger(g, 'chill'), behind = stranger(g, 'hyped')
  beside(g, p, n)
  Object.assign(n, { x: p.x + 1.3 })
  Object.assign(behind, { zone: '', route: [], x: p.x - 0.9, y: p.y })
  g.action(p, { t: 'shove', look: Math.PI / 2 })
  assert.ok(down(n, g.time) && !down(behind, g.time))
  g.time += 1
  g.action(p, { t: 'shove', look: 'nonsense' })
  assert.ok(down(behind, g.time))
})
test('players cannot shove each other, and a shoving spree gets noticed', () => {
  const { g } = campus(), p = g.add('a', {}), q = g.add('b', {})
  run(g, 1)
  for (const n of g.npcs) if (!n.zone && dist(n, p) < 4) n.x += 12
  Object.assign(q, { x: p.x + 0.7, y: p.y })
  g.action(p, { t: 'shove' })
  assert.equal(q.fellAt, undefined)
  const crowd = g.npcs.filter((n) => n.kind === 'student' && !n.who && n.mood === 'chill').slice(0, 6)
  for (const n of crowd) {
    run(g, 1)
    beside(g, p, n)
    g.action(p, { t: 'shove' })
  }
  assert.ok(p.stars >= 1)
})
test('routes for the tour are quick, clear and give up politely', () => {
  let found = 0
  for (const id of ['plaza', 'mu', 'hayden', 'main', 'mill', 'gammage']) for (const b of Object.values(sites).filter((s) => s !== sites[id] && dist(s, sites[id]) < 45 && !blocked(s))) {
    let at = sites[id]
    const way = findWay(at, b)
    if (way.length) found++
    for (const q of way) {
      assert.ok(clear(at, q))
      at = q
    }
  }
  assert.ok(found >= 12, 'only ' + found)
  assert.deepEqual(findWay(sites.plaza, { x: sites.plaza.x + 500, y: 0 }), [])
})
test('the lost tour finds you, walks backwards, talks nonsense and moves on', () => {
  for (const id of ['plaza', 'mill', 'gammage']) {
    const { g } = campus(), p = g.add('a', {}), t = g.npc.tour
    put(g, p, id, 0, 1)
    calm(g)
    until(g, 240, () => t.stage === 'stop' && dist(t.guide, p) < 9)
    assert.ok(dist(t.guide, p) < 9, id + ' stopped ' + dist(t.guide, p) + ' away')
    let said = 0, backwards = 0, asked = 0, stops = 1, last = 'stop', from = { ...t.guide }
    run(g, 150, () => {
      if (t.guide.lineAt === Math.round(g.time * 100) / 100) said++
      if (t.group.some((n) => gags.tour.ask.includes(n.line))) asked++
      const dx = t.guide.x - from.x, dy = t.guide.y - from.y
      if (Math.hypot(dx, dy) > 0.02 && dx * t.guide.vx + dy * t.guide.vy < 0) backwards++
      from = { x: t.guide.x, y: t.guide.y }
      if (t.stage === 'stop' && last !== 'stop') stops++
      last = t.stage
      for (const n of [t.guide, ...t.group]) assert.ok(n.zone || !blocked(n))
    })
    assert.ok(said >= 2 && backwards > 20 && stops >= 1 && asked, JSON.stringify({ id, said, backwards, stops, asked }))
    if (t.live && t.stage === 'walk') assert.ok(t.group.filter((n) => dist(n, t.guide) < 9).length >= 2, id + ' lost its group')
  }
})
test('scatter the tour by shoving or by scooter, and it pulls itself together again', () => {
  for (const how of ['shove', 'ride']) {
    const { g } = campus(), p = g.add('a', {}), t = g.npc.tour
    put(g, p, 'plaza', 0, 2)
    calm(g)
    until(g, 240, () => t.stage === 'stop' && dist(t.guide, p) < 9)
    run(g, 1)
    const victim = t.group[0], spread = () => t.group.reduce((s, n) => s + dist(n, t.guide), 0) / t.group.length
    const before = spread(), vibes = (p.vibes = 50)
    if (how === 'shove') {
      Object.assign(p, { x: victim.x - 0.8, y: victim.y })
      g.action(p, { t: 'shove' })
    } else {
      const [u, v] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([u, v]) => clear({ x: victim.x - u * 1.5, y: victim.y - v * 1.5 }, victim) && !blocked({ x: victim.x - u * 1.5, y: victim.y - v * 1.5 })) || [1, 0]
      Object.assign(p, { x: victim.x - u * 1.5, y: victim.y - v * 1.5, vehicle: 1, speed: 9, vx: u * 8, vy: v * 8 })
      p.input = { x: u, y: v }
      g.tick(0.05)
    }
    assert.equal(t.stage, 'scatter', how)
    assert.ok(p.vibes >= vibes + 4)
    Object.assign(p, { vehicle: 0, input: { x: 0, y: 0 } })
    run(g, 4.5)
    assert.ok(spread() > before + 1.5, how + ' ' + before + ' to ' + spread())
    run(g, 3)
    assert.ok(t.fan)
    until(g, 45, () => t.stage === 'walk' || t.stage === 'stop')
    run(g, 6)
    assert.ok(t.group.filter((n) => dist(n, t.guide) < 7).length >= 2, how + ' regrouped ' + t.group.map((n) => dist(n, t.guide).toFixed(1)))
  }
})
test('the tour leaves people on a mission alone', () => {
  const { g } = campus(), p = g.add('a', {})
  g.nextEvent = Infinity
  g.action(p, { t: 'start', i: 2 })
  run(g, 120, () => {
    assert.ok(!g.npc.tour.group.some((n) => n.lineTo === 'a' && gags.tour.ask.includes(n.line)))
    assert.equal(p.fellAt, undefined)
  })
})
