import { test } from 'node:test'
import assert from 'node:assert/strict'
import { light, lightPeople, lampsNear, glow } from '../client/three/people-light.js'

const sum = () => light.faceFill.value.x + light.faceFill.value.y + light.faceFill.value.z
const strengths = () => light.faceLamps.value.map((v) => v.w)
const noon = { night: 0, glow: 0 }, dusk = { night: 0.2, glow: 1 }, midnight = { night: 1, glow: 0 }

test('the fill reaches the eye about as bright whatever the exposure, and rooms get none', () => {
  // The sky opens the exposure up after dark, so the fill has to come down to match.
  lightPeople(2, noon)
  const day = sum() * 2
  lightPeople(3.55, midnight)
  // A little dimmer than noon, never a different order of brightness.
  assert.ok(sum() * 3.55 < day && sum() * 3.55 > day * 0.75)
  assert.ok(light.faceFill.value.z > light.faceFill.value.x, 'cool after dark')
  lightPeople(2.4, dusk)
  assert.ok(light.faceFill.value.x > light.faceFill.value.z, 'warm at sunset')
  lightPeople()
  assert.equal(sum(), 0)
})

test('only the nearest lamps light people, and only after dark', () => {
  const posts = Array.from({ length: 12 }, (_, i) => [(11 - i) * 2, 5, 0]).concat([[500, 5, 0]])
  lampsNear(posts, { x: 0, z: 0 }, 0, 3.55)
  assert.deepEqual(light.faceLamps.value.map((v) => v.x), [0, 2, 4, 6, 8, 10])
  assert.ok(strengths().every((w) => w > 0))
  lampsNear([[500, 5, 0]], { x: 0, z: 0 }, 0, 3.55)
  assert.ok(strengths().every((w) => w === 0), 'a lamp across campus lights nobody here')
  lampsNear(posts, { x: 0, z: 0 }, 1, 2)
  assert.ok(strengths().every((w) => w === 0), 'off by day')
})

test('skin, eyes and gear all take the same light', () => {
  for (const code of [glow(), glow('fleshy', 'eyeball')]) {
    assert.ok(code.includes('faceFill') && code.includes('faceLamps'))
    assert.ok(code.includes('outgoingLight+='))
  }
})
