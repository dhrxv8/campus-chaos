import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { BACK } from '../client/three/motion.js'
import { emotes } from '../client/core/emotes.js'
import { EMOTES } from '../client/core/config.js'
import { Game } from '../client/core/game.js'
import { pack, unpack } from '../client/core/wire.js'
import { seatHeight } from '../client/three/geometry.js'
import { student } from '../client/three/actors.js'
import { apply, first, joints, names, pose, sketch } from '../client/three/emotes.js'
const gags = emotes.filter((e) => e.i > 7)
const near = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b))))
const turn = (r) => new T.Quaternion().setFromEuler(new T.Euler(r.x, r.y, r.z))
// The four corners of a sole, in the space of the knee it is attached to.
const soles = [-0.073, 0.073].flatMap((x) => [-0.088, 0.174].map((z) => new T.Vector3(x, -0.507, z)))
const feet = (o) => [1, -1].map((k) => Math.min(...soles.map((c) => o.getObjectByName('knee' + k).localToWorld(c.clone()).y)))

test('emote numbers and ids are unique and never move', () => {
  assert.deepEqual(emotes.map((e) => e.id), ['wave', 'dance', 'forks', 'shrug', 'facepalm', 'heart', 'signature', 'aura-farm', 'frame-check', 'locked-in', 'cooked', 'nonchalant', 'grindset-jog', 'main-character', 'buffering', 'group-project', 'parking-rage', 'npc-mode', 'key-shake'])
  emotes.forEach((e, n) => {
    assert.equal(e.i, n + 1)
    assert.ok(e.seconds > 1 && typeof e.loop === 'boolean')
    assert.equal(EMOTES[e.i - 1], e.name)
  })
  assert.deepEqual(EMOTES.slice(0, 7), ['Wave', 'Dance', 'Forks up', 'Shrug', 'Facepalm', 'Heart', 'Signature'])
  assert.equal(new Set(EMOTES).size, 19)
})
test('every emote crosses the wire with and without speech', () => {
  const g = new Game(() => {}), a = g.add('a', {}), b = g.add('b', {})
  for (const i of [0, ...emotes.map((e) => e.i)])
    for (const speaking of [false, true]) {
      Object.assign(b, { emote: i, speaking })
      const got = unpack(JSON.parse(JSON.stringify(pack(g.snapshot(a), {}))), {}).players[0]
      assert.equal(got.emote, i)
      assert.equal(got.speaking, speaking)
    }
})
test('the server accepts 1 to 19, times each one, and ends long ones on the move', () => {
  const g = new Game(() => {}), p = g.add('p', {})
  const run = (s) => { g.time += s - 0.05; g.tick(0.05) }
  for (const { i, seconds } of emotes) {
    p.emote = p.poseEnd = 0
    g.action(p, { t: 'emote', i })
    assert.equal(p.emote, i)
    run(seconds - 0.15)
    assert.equal(p.emote, i, 'held')
    run(0.3)
    assert.equal(p.emote, 0, 'released')
  }
  for (const i of [0, 20, -1, 7.5, '8', null, NaN, undefined]) {
    g.action(p, { t: 'emote', i })
    assert.equal(p.emote, 0, String(i))
  }
  g.action(p, { t: 'emote', i: 8 })
  run(1)
  for (let n = 0; n < 9; n++) g.action(p, { t: 'emote', i: 8 })
  assert.ok(Math.abs(p.poseEnd - g.time - 9) < 1e-6, 'a repeat queues one more run, not nine')
  g.action(p, { t: 'input', x: 0, y: -1, run: true })
  run(0.05)
  run(0.05)
  assert.equal(p.emote, 0)
})
test('poses are finite, start and finish standing idle, and move in between', () => {
  const idle = pose(1, 0, joints())
  for (const { i, id, seconds } of gags) {
    let most = 0
    for (let t = 0; t <= seconds + 0.5; t += 1 / 30) {
      const j = pose(i, t, joints())
      for (const n of names) for (const v of Object.values(j[n])) assert.ok(Number.isFinite(v), id + ' ' + n)
      most = Math.max(most, ...names.map((n) => near(turn(j[n]), turn(idle[n]))))
    }
    assert.ok(most > 0.6, id)
    for (const t of [0, seconds, seconds + 1]) {
      const j = pose(i, t, joints())
      for (const n of names) assert.ok(near(turn(j[n]), turn(idle[n])) < 0.02, `${id} ${n} at ${t}`)
      assert.ok(Math.hypot(j.hips.px, j.hips.py - idle.hips.py, j.hips.pz) < 0.01, id)
    }
    assert.doesNotMatch(sketch(i, 1).path, /NaN/)
  }
})
test('feet stay on the ground on the real body, through a cancel as well', () => {
  // These lift a foot, or both, on purpose.
  const airborne = { 'aura-farm': 0.09, 'key-shake': 0.2, 'grindset-jog': 0.06 }
  for (const { i, id, seconds } of gags) {
    const actor = student({ look: 0 }), run = actor.userData.animate
    let t = 0, before
    const step = (emote, speed = 0) => {
      run((t += 1 / 60), speed, emote, 0)
      actor.updateMatrixWorld(true)
      const y = feet(actor)
      assert.ok(Math.min(...y) > -0.015, `${id} sinks to ${Math.min(...y).toFixed(3)} at ${t.toFixed(2)}`)
      assert.ok(Math.min(...y) < 0.04 + (airborne[id] || 0), `${id} hovers at ${Math.min(...y).toFixed(3)}, ${t.toFixed(2)}`)
      const now = actor.getObjectByName('spine').quaternion.clone()
      if (before) assert.ok(near(now, before) < 0.75, id + ' jumps at ' + t.toFixed(2))
      before = now
    }
    for (let n = 0; n < 30; n++) step(0)
    for (let n = 0; n < seconds * 60; n++) step(i)
    for (let n = 0; n < 30; n++) step(0)
    for (let n = 0; n < seconds * 30; n++) step(i)
    for (let n = 0; n < 40; n++) step(0)
    const hip = actor.getObjectByName('hip1')
    assert.deepEqual(hip.position.toArray(), [0.092, 0.925, 0], 'bones go home')
    for (const args of [[0, i, 1], [0, i, 0, true], [0, i, 0, 'grass'], [4, i, 0]]) {
      for (let n = 0; n < 20; n++) run((t += 1 / 60), ...args)
      const y = args[3] === 'grass' ? 0.104 : args[3] ? seatHeight + 0.104 : 0.925
      assert.ok(hip.position.distanceTo(new T.Vector3(0.092, y, args[3] === true ? -BACK : 0)) < 1e-6, id + ' yields to riding, sitting and running')
    }
  }
})
test('taller bodies with hips, chest, wrists and ankles keep their soles flat', () => {
  const tall = { ...first, waist: 1.001, hip: 0.115, thigh: 0.4495, shin: 0.487, sole: 0.077, across: 0.2152, shoulder: 1.484, upper: 0.268, fore: 0.36 }
  for (const size of [first, tall]) {
    const bones = {}, add = (n, up, x, y, z = 0) => { const b = (bones[n] = new T.Bone()); b.position.set(x, y, z); up && bones[up].add(b) }
    add('hips', null, 0, size.waist); add('spine', 'hips', 0, 0); add('chest', 'spine', 0, 0.2); add('neck', 'chest', 0, 0.4)
    for (const k of [1, -1]) {
      add('shoulder' + k, 'chest', k * size.across, size.shoulder - size.waist - 0.2); add('elbow' + k, 'shoulder' + k, 0, -size.upper); add('wrist' + k, 'elbow' + k, 0, -0.26)
      add('hip' + k, 'hips', k * size.hip, 0); add('knee' + k, 'hip' + k, 0, -size.thigh, size.knee); add('ankle' + k, 'knee' + k, 0, -size.shin)
    }
    const home = bones.hips.position.clone()
    for (const { i, id, seconds } of gags)
      for (let t = 0; t < seconds; t += 1 / 30) {
        apply(pose(i, t, joints(), size), bones, home, size)
        bones.hips.updateMatrixWorld(true)
        const y = [1, -1].map((k) => Math.min(...soles.map((c) => bones['ankle' + k].localToWorld(new T.Vector3(c.x, -size.sole, c.z)).y)))
        assert.ok(Math.min(...y) > -0.012 && Math.min(...y) < (id === 'key-shake' ? 0.24 : 0.05), `${id} ${t} ${y}`)
      }
  }
})
