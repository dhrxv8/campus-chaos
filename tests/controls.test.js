// Gamepad and touch stick: analogue speed, A to jump, triggers for rides.
import test from 'node:test'
import assert from 'node:assert/strict'
import { analogue, controls } from '../client/controls.js'

test('sticks have a dead centre and then the whole range', () => {
  assert.deepEqual(analogue(0.1, -0.1), [0, 0])
  assert.ok(Math.abs(Math.hypot(...analogue(0, -0.6)) - 0.545) < 0.01)
  assert.equal(Math.hypot(...analogue(0.8, 0.8)), 1)
})
test('a gamepad walks, jumps, gets on and drives', () => {
  const sent = [], nub = { style: {} }, button = () => ({ pressed: false, value: 0 })
  const pad = { axes: [0, -0.5, 0, 0], buttons: Array.from({ length: 17 }, button) }
  const had = { document: globalThis.document, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') }
  globalThis.document = { querySelector: () => ({ firstElementChild: nub }), querySelectorAll: () => [] }
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [null, pad] }, configurable: true })
  try {
    let mode = 0
    const axes = controls((t) => sent.push(t), { press() {} }, () => {}, () => {}, () => false), camera = { riding: () => mode }
    let input = axes(new Set(), camera)
    assert.ok(input.y < 0 && input.y > -0.5 && !input.run, 'half a push is a walk')
    for (const i of [0, 1, 2]) Object.assign(pad.buttons[i], { pressed: true })
    axes(new Set(), camera)
    axes(new Set(), camera)
    assert.deepEqual(sent, ['jump', 'use', 'action'], 'once a press')
    pad.axes[1] = 0
    pad.buttons[7] = { pressed: true, value: 1 }
    assert.equal(axes(new Set(), camera).y, 0, 'the trigger does nothing on foot')
    mode = 4
    assert.equal(axes(new Set(), camera).y, -1)
    pad.buttons[6] = { pressed: true, value: 1 }
    assert.ok(axes(new Set(), camera).run, 'left trigger brakes')
  } finally {
    globalThis.document = had.document
    Object.defineProperty(globalThis, 'navigator', had.navigator)
  }
})
