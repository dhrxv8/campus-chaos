import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, ShaderChunk, ShaderLib } from 'three'
import { chosen, pace, preference, presets } from '../client/three/grading.js'
import { terrain } from '../client/three/terrain.js'
import { weathered } from '../client/three/surfaces.js'
import { painted } from '../client/three/geometry.js'
import { shareCars } from '../client/three/places/streetscape.js'
import { geo } from '../client/geo/tempe.js'

// Feeds a steady frame time for a while and returns every step taken.
function play(sample, gap, seconds, from = 0) {
  const steps = []
  for (let t = from; t < from + seconds; t += gap) {
    const step = sample(t)
    if (step) steps.push(step.quality + ' ' + step.scale)
  }
  return steps
}

test('only High reads the shadow map sixteen times for each pixel', () => {
  assert.deepEqual(Object.keys(presets).filter((name) => presets[name].rich), ['high'])
  assert.match(ShaderChunk.shadowmap_pars_fragment, /SHADOWMAP_TYPE_PCF_SOFT \)\s*if \(shadowRadius < 0\.5\) \{/)
})
test('walls are patchy, and the colour vehicles share with them is not', () => {
  assert.ok(ShaderLib.standard.fragmentShader.includes('#include <emissivemap_fragment>'), 'three.js changed its shader')
  const shader = { fragmentShader: '#include <emissivemap_fragment>', uniforms: {} }
  const wall = weathered(new MeshStandardMaterial(), 0.3)
  wall.onBeforeCompile(shader)
  // Only High pays for it, through a number the card reads.
  assert.match(shader.fragmentShader, /if\(rich>\.5\)\{[\s\S]*wetNoise[\s\S]*0\.30/)
  assert.ok(shader.uniforms.rich)
  // Two strengths must not share one compiled program.
  assert.notEqual(wall.customProgramCacheKey(), weathered(new MeshStandardMaterial(), 0.5).customProgramCacheKey())
  assert.doesNotMatch(painted.customProgramCacheKey(), /weathered/)
})
test('computers start on High', () => assert.equal(preference(), 'high'))
test('slow computers step down to a floor, fewer pixels first', () => {
  assert.deepEqual(play(pace('high'), 1 / 20, 120), ['high 0.72', 'medium 1', 'medium 0.72', 'low 1', 'low 0.8'])
  assert.deepEqual(play(pace('medium'), 1 / 40, 18), ['medium 0.72'])
  assert.deepEqual(play(pace('low'), 1 / 20, 120), ['low 0.8'])
  assert.deepEqual(play(pace('high'), 1 / 40, 10), [], 'a short drop does not count')
  assert.deepEqual(play(pace('high'), 1, 60), [], 'loading pauses do not count')
})
test('a browser that holds frames at thirty is not taken for a slow card', () => {
  const sample = pace('high')
  assert.deepEqual(play(sample, 1 / 30, 14), ['high 0.72'], 'it steps down within seconds')
  assert.deepEqual(play(sample, 1 / 30, 80, 14), ['medium 1', 'medium 0.72', 'low 1', 'low 0.8', 'high 1'])
  assert.deepEqual(play(sample, 1 / 30, 300, 94), [], 'then it stays')
  assert.equal(play(sample, 1 / 20, 30, 394)[0], 'high 0.72', 'a real slowdown still counts')
  const slow = pace('low')
  assert.deepEqual(play(slow, 1 / 30, 120), ['low 0.8', 'low 1'], 'from any setting')
})
test('a steady computer tries a step up, and leaves a step that fails alone for longer', () => {
  assert.deepEqual(play(pace('high'), 1 / 60, 120), [], 'there is nothing above the top')
  const sample = pace('medium')
  assert.deepEqual(play(sample, 1 / 60, 45), ['high 0.72'])
  assert.deepEqual(play(sample, 1 / 30, 15, 45), ['medium 1'], 'it did not hold')
  assert.deepEqual(play(sample, 1 / 60, 60, 60), [], 'not tried again at once')
  assert.deepEqual(play(sample, 1 / 60, 90, 120), ['high 0.72'])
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
    // The far sheet is in pieces, so that those off screen are left out. Together they are the whole of it.
    const far = root.children.filter((o) => o.name === 'Distant ground')
    assert.equal(far.length, 16)
    assert.equal(far.reduce((sum, o) => sum + o.geometry.index.count, 0), 150 * 158 * 6)
    assert.ok(far.every((o) => o.geometry.index.array.every((i) => i < o.geometry.attributes.position.count)))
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

test('a parked car has its full shape only when it is close, and keeps its place and colour', () => {
  const list = [[0, 0], [30, 0], [60, 0]], light = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), list.length)
  list.forEach(([x, z], i) => { light.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, z)); light.setColorAt(i, new Color(i / 2, 0, 0)) })
  const full = new InstancedMesh(new BoxGeometry(), light.material, list.length)
  full.instanceColor = new InstancedBufferAttribute(new Float32Array(list.length * 3), 3)
  light.userData.cars = { full, list, places: light.instanceMatrix.array.slice(), tones: light.instanceColor.array.slice() }
  // [how far along, red] of each car a mesh draws.
  const shown = (mesh) => Array.from({ length: mesh.count }, (_, i) => [mesh.instanceMatrix.array[i * 16 + 12], mesh.instanceColor.array[i * 3]])
  shareCars(light, 0, 0)
  assert.deepEqual([shown(full), shown(light)], [[[0, 0]], [[30, 0.5], [60, 1]]])
  shareCars(light, 55, 0)
  assert.deepEqual([shown(full), shown(light)], [[[60, 1]], [[0, 0], [30, 0.5]]])
  shareCars(light, 500, 0)
  assert.equal(full.count, 0)
  assert.equal(light.count, 3)
})
