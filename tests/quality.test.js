import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { chosen, pace, preference, presets } from '../client/three/grading.js'
import { terrain } from '../client/three/terrain.js'
import { geo } from '../client/geo/tempe.js'

function play(gap, seconds, quality) {
  const sample = pace()
  for (let t = 0; t < seconds; t += gap) {
    const lower = sample(t, quality)
    if (lower) return lower
  }
}

test('computers start on High', () => assert.equal(preference(), 'high'))
test('slow computers step down one setting and quick ones never do', () => {
  assert.equal(play(1 / 20, 10, 'high'), 'medium')
  assert.equal(play(1 / 20, 10, 'medium'), 'low')
  assert.equal(play(1 / 20, 10, 'low'), undefined)
  assert.equal(play(1 / 40, 6, 'high'), undefined, 'a short drop does not count')
  assert.equal(play(1 / 40, 10, 'high'), 'medium')
  assert.equal(play(1 / 60, 60, 'high'), undefined)
  assert.equal(play(1, 60, 'high'), undefined, 'loading pauses do not count')
})

test('a valid quality selection survives an invalid URL override', () => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => 'medium' } })
  globalThis.location = { search: '?quality=ultra' }
  try {
    assert.equal(chosen(), 'medium')
    assert.equal(preference(), 'medium')
    location.search = '?quality=low'
    assert.equal(chosen(), 'low')
    location.search = '?quality=auto'
    assert.equal(chosen(), 'auto')
    assert.equal(preference(), 'high')
  } finally {
    delete globalThis.location
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved)
    else delete globalThis.localStorage
  }
})

test('terrain starts with complete near coverage and repaints its existing mesh when details change', () => {
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  try {
    const root = new Group(), update = terrain(root)
    const [x, z] = geo.spawn
    update(x, z, presets.high.terrain)
    const near = root.children.filter((o) => o.name === 'USGS terrain')
    assert.equal(near.length, 9)
    assert.ok(near.every((o) => o.material.map.image.width === 256))
    const center = near.find((o) => Math.abs(o.position.x - x) <= 32 && Math.abs(o.position.z - z) <= 32)
    const initialGeometry = center.geometry
    update(x, z, presets.high.terrain)
    assert.equal(center.material.map.image.width, 2048)
    let released = false
    center.material.map.addEventListener('dispose', () => { released = true })
    update(x, z, presets.low.terrain)
    update(x, z, presets.low.terrain)
    assert.equal(center.material.map.image.width, 768)
    assert.equal(center.geometry, initialGeometry)
    assert.ok(released)
  } finally {
    delete globalThis.document
  }
})
