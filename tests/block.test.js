import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { SPAWN, SPEED, TICK, TIMERS } from '../client/core/config.js'
import { move } from '../client/core/world.js'
import { renderPlayer } from '../client/network.js'
import { blocked, benches, bikeStands, elevation, walkLamps } from '../client/geo/navigation.js'
import { student } from '../client/three/actors.js'
import { release } from '../client/three/geometry.js'
import { approach } from '../client/geo/landmark-plans.js'
import { presets } from '../client/three/grading.js'

test('all avatar meshes have normalized weights, continuous emotes and blend back to idle', () => {
  for (let look = 0; look < 6; look++) {
    const actor = student({ look })
    let body,
      count = 0
    actor.traverse((o) => {
      if (o.isSkinnedMesh) {
        body = o
        count++
      }
    })
    assert.equal(count, 1)
    assert.equal(body.skeleton.bones.length, 10)
    const { skinIndex: ids, skinWeight: w } = body.geometry.attributes
    let joints = 0
    for (let i = 0; i < w.count; i++) {
      assert.ok(ids.getX(i) < 10 && ids.getY(i) < 10)
      assert.ok(Math.abs(w.getX(i) + w.getY(i) - 1) < 1e-6)
      if (w.getY(i) > 0) joints++
    }
    assert.ok(joints > 100)
    const animate = actor.userData.animate,
      arm = actor.getObjectByName('shoulder1')
    const before = arm.quaternion.clone()
    animate(1, 0, 1, 0)
    assert.ok(arm.quaternion.angleTo(before) < 1)
    for (let i = 1; i <= 30; i++) animate(1 + i / 60, 0, 1, 0)
    assert.ok(arm.quaternion.angleTo(before) > 1.68)
    for (let i = 31; i <= 80; i++) animate(1 + i / 60, 0, 0, 0)
    assert.ok(arm.quaternion.angleTo(before) < 0.28)
    release(actor)
  }
})
test('render-only prediction is bounded to one tick, including race starts and rides', () => {
  const player = { ...SPAWN, energy: 90, hunger: 88, vx: 0, vy: 0, vehicle: 0 }
  const go = { x: 0, y: -1, run: true }
  const a = renderPlayer(player, go, 0.5),
    b = renderPlayer(player, go, 12)
  // Moved as the server moves a player: half a tick for half a tick, and never more than one.
  const moved = (ticks) => { const p = { ...player, input: go }; move(p, go, ticks / TICK); return p.y }
  assert.ok(a.y < SPAWN.y && Math.abs(a.y - moved(0.5)) < 1e-6)
  assert.ok(Math.abs(b.y - moved(1)) < 1e-6)
  assert.equal(player.y, SPAWN.y)
  // The race clock starts on GO, so the first gate may have full time left.
  const racing = { ...player, task: { i: 4, left: TIMERS[4], done: 0, mark: { ...SPAWN, y: SPAWN.y - 10 } } }
  assert.ok(renderPlayer(racing, go, 1).y < SPAWN.y)
  for (const pose of [
    { ride: 'friend' },
    { task: { i: 4, left: TIMERS[4] } },
    { task: { hp: 0 } },
    { seated: 0 },
  ])
    assert.equal(renderPlayer({ ...player, ...pose }, go, 1).y, SPAWN.y)
})
test('all five vehicles gain speed, shed lateral velocity and brake faster than they coast', () => {
  for (let mode = 1; mode < 6; mode++) {
    const p = { ...SPAWN, vehicle: mode, speed: SPEED[mode], vx: 0, vy: 0 }
    for (let i = 0; i < 6; i++) move(p, { x: 0, y: -1 }, 1 / TICK)
    assert.ok(-p.vy > 0 && -p.vy < p.speed)
    const coasting = { ...p },
      turn = { ...p }
    move(coasting, { x: 0, y: 0 }, 1 / TICK)
    move(turn, { x: 1, y: 0 }, 1 / TICK)
    assert.ok(turn.vx > 0 && turn.vy > p.vy)
    move(p, { x: 0, y: -1, run: true }, 1 / TICK)
    assert.ok(Math.abs(p.vy) < Math.abs(coasting.vy))
  }
})
test('intersections remain clear and added furniture participates in the shared simulation', () => {
  for (const { x, y } of bikeStands) assert.ok(blocked({ x, y }))
  for (const [x, y] of walkLamps) assert.ok(blocked({ x, y }))
  for (let i = -6; i <= 6; i++) assert.ok(!blocked({ x: SPAWN.x + i, y: 1195.72 }))
  const seat = benches.at(-1),
    g = new Game(() => {}),
    p = g.add('p', {})
  Object.assign(p, { x: seat.x, y: seat.y + 0.6 })
  g.action(p, { t: 'sit' })
  for (let i = 0; i < 120 && p.seated == null; i++) g.tick(0.05)
  assert.equal(p.seated, seat.index)
  assert.ok(!blocked(p))
})
test('entrances lift feet onto the visible steps and the presets retain their pixel budgets', () => {
  assert.ok(approach(802.1, 1031.4, elevation) > elevation(802.1, 1031.4) + 0.24)
  // Hayden's main steps are part of the ground itself.
  assert.ok(elevation(768.4, 1184.6) > elevation(768.4, 1186.6) + 0.45)
  assert.equal(approach(SPAWN.x, SPAWN.y, elevation), elevation(SPAWN.x, SPAWN.y))
  assert.equal(presets.medium.pixels, 1920 * 1080)
  assert.equal(presets.high.pixels, 1920 * 1080)
  assert.equal(presets.low.pixels, 1280 * 720)
})

test('motor pitch follows acceleration and the engine bus fades when muted or off the ride', async () => {
  const { context, motor, toggle } = await import('../client/audio.js')
  const param = () => ({
    value: 0,
    setTargetAtTime(v) {
      this.value = v
    },
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
  })
  const parts = []
  const node = () => ({
    gain: param(),
    frequency: param(),
    Q: param(),
    connect(to) {
      return to
    },
    start() {},
    stop() {},
  })
  const prev = {
    AudioContext: globalThis.AudioContext,
    document: globalThis.document,
    window: globalThis.window,
  }
  try {
    globalThis.document = { hidden: false }
    globalThis.window = {}
    globalThis.AudioContext = class {
      sampleRate = 48000
      currentTime = 0
      destination = {}
      createGain() {
        const n = node()
        parts.push(n)
        return n
      }
      createOscillator() {
        const n = node()
        parts.push(n)
        return n
      }
      createBiquadFilter = node
      createBufferSource = node
      createBuffer(ch, n) {
        return { getChannelData: () => new Float32Array(n) }
      }
    }
    context()
    const p = { vehicle: 5, speed: SPEED[5], vx: 0, vy: 0 }
    motor(p)
    const [out, wind, gas, osc] = parts
    const idle = osc.frequency.value
    assert.ok(idle > 0 && gas.gain.value > 0 && out.gain.value > 0)
    p.vy = 7
    motor(p)
    assert.ok(osc.frequency.value > idle && wind.gain.value > 0)
    toggle()
    motor(p)
    assert.equal(out.gain.value, 0)
    toggle()
    motor(p)
    motor(null)
    assert.equal(out.gain.value, 0)
  } finally {
    for (const [key, value] of Object.entries(prev)) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  }
})
