import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../client/core/spatial.js'
test('falloff, pan, muffling and private party', () => {
  const a = { id: '1', x: 0, y: 0, zone: '' },
    b = { id: '2', x: 2, y: 0, zone: '' }
  assert.equal(levels(a, b).volume, 1)
  b.x = -7
  assert.equal(levels(a, b).volume, 0.5)
  assert.ok(levels(a, b).pan < 0)
  b.x = 12
  assert.equal(levels(a, b).volume, 0)
  b.zone = 'main'
  b.x = 1
  assert.ok(levels(a, b).hz < 1000)
  b.zone = 'party:a'
  assert.equal(levels(a, b).volume, 0)
  a.zone = b.zone
  b.x = 14
  assert.equal(levels(a, b).volume, 1)
})
test('voice stays on the correct side when turning in 3D', () => {
  const a = { id: 'a', x: 0, y: 0, zone: '' },
    b = { id: 'b', x: 3, y: 0, zone: '' }
  assert.ok(levels(a, b).pan > 0)
  assert.ok(levels(a, b, Math.PI).pan < 0)
})
test('push-to-talk disables track on release, open mic and mute override', async () => {
  const { Voice } = await import('../client/voice.js')
  const v = new Voice(() => {})
  v.track = { enabled: false }
  v.press(true)
  assert.equal(v.track.enabled, true)
  v.press(false)
  assert.equal(v.track.enabled, false)
  v.open = true
  v.update()
  assert.equal(v.track.enabled, true)
  v.mute = true
  v.press(true)
  assert.equal(v.track.enabled, false)
})
test('receiver applies pan, filter and gain ramps with immediate per-peer opt out', async () => {
  const { Voice } = await import('../client/voice.js')
  const v = new Voice(() => {}),
    values = {}
  const param = (name) => ({
    setTargetAtTime(value, when, fade) {
      values[name] = value
      assert.ok(fade > 0 && fade < 0.1)
    },
  })
  v.stream = {}
  v.ctx = { currentTime: 0 }
  v.track = { enabled: false }
  v.analyser = { getFloatTimeDomainData() {} }
  v.people.set('b', {
    low: { frequency: param('hz') },
    gain: { gain: param('gain') },
    pan: { pan: param('pan') },
  })
  const state = { me: { id: 'a', x: 1, y: 0, zone: '' }, players: [{ id: 'b', x: 8, y: 0, zone: 'mu' }] }
  v.tick(state)
  assert.equal(values.gain, 0.5)
  assert.equal(values.hz, 850)
  assert.ok(values.pan > 0)
  v.settings('b').volume = 0.5
  v.tick(state)
  assert.equal(values.gain, 0.25)
  v.settings('b').muted = true
  v.tick(state)
  assert.equal(values.gain, 0)
})
