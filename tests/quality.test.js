import test from 'node:test'
import assert from 'node:assert/strict'
import { pace, preference } from '../client/three/grading.js'
const play = (gap, seconds, quality, limit) => { const go = pace(limit); let out; for (let t = 0; t < seconds; t += gap) out ??= go(t, quality); return out }
test('computers start on High', () => assert.equal(preference(), 'high'))
test('slow computers step down one setting and quick ones never do', () => {
  assert.equal(play(1 / 20, 10, 'high'), 'medium')
  assert.equal(play(1 / 20, 10, 'medium'), 'low')
  assert.equal(play(1 / 20, 10, 'low'), undefined)
  assert.equal(play(1 / 40, 60, 'high'), undefined)
  assert.equal(play(1, 60, 'high'), undefined, 'loading pauses do not count')
})
