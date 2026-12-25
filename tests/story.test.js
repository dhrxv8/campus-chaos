import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import * as T from 'three'
import { Game } from '../client/core/game.js'
import { sites } from '../client/core/world.js'
import { cast, chapters, ranks, chapterIndex, speech, beats, duration, lessons } from '../client/core/story.js'
import { pack, unpack } from '../client/core/wire.js'
import { profiles } from '../server/identity.js'
function world() {
  const log = [], g = new Game((p, m) => log.push({ to: p.id, ...m }))
  const act = (p, t, props = {}) => g.action(p, { t, ...props })
  const tick = (sec = .05) => { for (let i = 0; i < Math.round(sec * 20); i++) g.tick(.05) }
  const go = (p, id) => Object.assign(p, { x: sites[id].x, y: sites[id].y })
  return { g, log, act, tick, go }
}
test('the whole story runs from lost freshman to campus legend', () => {
  const { g, log, act, tick, go } = world(), p = g.add('a', { look: 1 })
  assert.equal(ranks[p.chapter], 'Lost Freshman')
  act(p, 'story'); go(p, 'hall'); tick()
  assert.equal(p.chapter, 1)
  act(p, 'story'); assert.equal(p.task.i, chapters[1].mission)
  act(p, 'leaveTask'); assert.equal(p.chapter, 1, 'leaving does not advance')
  act(p, 'story'); tick(); act(p, 'action'); go(p, 'main')
  for (let i = 0; i < 3; i++) { act(p, 'action'); tick(1.3) }
  assert.equal(p.chapter, 2)
  act(p, 'story')
  for (const id of ['mu', 'taco', 'loft']) { go(p, id); tick() }
  assert.ok(p.zone.startsWith('party:'))
  for (let i = 0; i < 31; i++) { act(p, 'action'); tick(1) }
  assert.equal(p.chapter, 3)
  act(p, 'story'); tick()
  // The exam's own dodging and answers are covered in missions.test.js.
  g.runs.get(p.task.id).correct = 6; tick()
  assert.equal(ranks[p.chapter], 'Campus Legend')
  act(p, 'story'); assert.equal(p.task, null)
  assert.deepEqual(log.filter(m => m.t === 'result').map(m => [m.story, m.chapter]), [[0, 1], [1, 2], [2, 3], [3, 4]])
})
test('replays and losses never move the story', () => {
  const { g, act, tick, go } = world(), p = g.add('a', {})
  p.chapter = 1
  act(p, 'start', { i: 0 }); go(p, 'hall'); tick()
  assert.equal(p.chapter, 1)
  p.chapter = 0
  act(p, 'story'); Object.assign(p, { x: sites.plaza.x, y: sites.plaza.y }); tick(91)
  assert.equal(p.task, null); assert.equal(p.chapter, 0)
})
test('hosting the current chapter from the mission list also counts', () => {
  const { g, act, tick, go } = world(), p = g.add('a', {})
  act(p, 'start', { i: 0 }); go(p, 'hall'); tick()
  assert.equal(p.chapter, 1)
})
test('friends on the same chapter progress together, others just help', () => {
  const { g, act, tick, go } = world(), [a, b, c] = ['a', 'b', 'c'].map(id => g.add(id, {}))
  a.chapter = b.chapter = 1; c.chapter = 0
  act(a, 'story'); act(b, 'joinTask', { id: a.task.id }); act(c, 'joinTask', { id: a.task.id })
  tick(); act(a, 'action'); go(b, 'main')
  for (let i = 0; i < 3; i++) { act(b, 'action'); tick(1.3) }
  assert.deepEqual([a.chapter, b.chapter, c.chapter], [2, 2, 0])
})
test('chapter survives a return visit and bad saves are ignored', () => {
  const dir = mkdtempSync(tmpdir() + '/campus-story-')
  try {
    const db = profiles(dir), { g } = world(), p = g.add('a', { look: 2 })
    db.attach('guest', p); p.chapter = 3; db.release('guest', p); db.flush()
    const q = g.add('b', { look: 2 })
    profiles(dir).attach('guest', q)
    assert.equal(q.chapter, 3)
  } finally { rmSync(dir, { recursive: true, force: true }) }
  for (const bad of [-1, 5, 1.5, '2', null, undefined, NaN]) assert.equal(chapterIndex(bad), 0)
})
test('every character has a complete identity and each perk works', () => {
  assert.equal(new Set(cast.map(c => c.signature)).size, 6)
  assert.equal(new Set(cast.map(c => JSON.stringify(c.style))).size, 6)
  for (const c of cast) assert.ok(c.lines.length >= 4 && c.perk && Object.keys(c.mods).length)
  const { g, act, tick, go } = world(), p = cast.map((_, look) => g.add('p' + look, { look }))
  for (const q of p) { q.vibes = 50; act(q, 'emote', { i: 7 }) }
  assert.deepEqual(p.map(q => q.vibes), [54, 50, 50, 50, 50, 50])
  act(p[0], 'emote', { i: 2 }); assert.equal(p[0].vibes, 54, 'dance perk has a cooldown')
  for (const q of p) { q.zone = 'eng'; Object.assign(q, { x: sites.eng.x, y: sites.eng.y, cash: 0, energy: 90 }); act(q, 'action') }
  assert.deepEqual(p.map(q => q.cash), [22, 22, 22, 22, 25, 22])
  for (const q of p) { q.gpa = 3; q.quiz = { answer: 1, end: 1e9 }; act(q, 'study', { value: 1 }) }
  assert.deepEqual(p.map(q => +q.gpa.toFixed(3)), [3.075, 3.075, 3.075, 3.1, 3.075, 3.075])
  const run = look => { const w = world(), q = w.g.add('r', { look }); q.heat = 0; w.act(q, 'input', { x: 0, y: -1, run: true }); w.tick(2); return 95 - q.energy }
  assert.ok(run(2) < run(1) * .85)
  const ride = look => { const w = world(), q = w.g.add('r', { look }); Object.assign(q, { vehicle: 1, speed: 9 }); w.act(q, 'input', { x: 0, y: -1 }); w.tick(.4); return Math.hypot(q.vx, q.vy) }
  assert.ok(ride(5) > ride(0) * 1.05)
  const hype = look => { const w = world(), q = w.g.add('r', { look }); w.act(q, 'start', { i: 1 }); for (const id of ['mu', 'taco', 'loft']) { w.go(q, id); w.tick() } const r = w.g.runs.get(q.task.id), before = r.partyVibe; w.act(q, 'action'); return r.partyVibe - before }
  assert.equal(hype(1), 8); assert.equal(hype(0), 6)
})
test('friends in earshot hear the same voice line, blocked and distant players do not', () => {
  const { g, log, act, tick } = world(), [a, b, c, d] = ['a', 'b', 'c', 'd'].map(id => g.add(id, { look: 4 }))
  c.blocks.add('a'); d.x += 25
  act(a, 'emote', { i: 7 }); act(a, 'emote', { i: 7 })
  const lines = log.filter(m => m.t === 'quip')
  assert.deepEqual(lines.map(m => m.to).sort(), ['a', 'b'], 'one line, two listeners, no spam')
  assert.equal(new Set(lines.map(m => m.line)).size, 1)
  tick(2); act(a, 'emote', { i: 7 })
  assert.equal(log.filter(m => m.t === 'quip').at(-1).line, 1)
})
test('signature pose and talking state fit the wire format together', () => {
  const { g } = world(), a = g.add('a', {}), b = g.add('b', {})
  Object.assign(b, { emote: 7, speaking: true })
  const got = unpack(JSON.parse(JSON.stringify(pack(g.snapshot(a), {}))), {}).players[0]
  assert.equal(got.emote, 7); assert.equal(got.speaking, true)
})
test('speech, lessons and camera cuts stay in order at every beat', async () => {
  assert.ok(speech.every(([t], i) => !i || t > speech[i - 1][0]) && speech.at(-1)[0] < duration)
  assert.equal(new Set(lessons.map(l => l.key)).size, lessons.length)
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  const { opening } = await import('../client/three/opening.js')
  for (const aspect of [16 / 9, .46]) {
    const camera = new T.PerspectiveCamera(55, aspect), focus = new T.Vector3(), stage = opening(new T.Scene(), () => 0)
    for (const s of [-1, 0, ...Object.values(beats), beats.crash - .1, beats.crash + .1, beats.crash + 3.5]) {
      stage.frame(Math.max(0, s), s, camera, focus)
      stage.root.updateMatrixWorld(true)
      const eye = stage.root.worldToLocal(camera.position.clone())
      assert.ok(eye.toArray().every(Number.isFinite) && eye.z > .7 && eye.y > .5, 'camera at ' + s)
    }
  }
})
