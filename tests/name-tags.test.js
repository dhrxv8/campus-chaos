import test from 'node:test'
import assert from 'node:assert/strict'
import { placeTags, besideCard, LINE } from '../client/three/tags.js'

const tag = (name, x, y, far, w = 80) => ({ name, x, y, w, far })
const over = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - a.lift - (b.y - b.lift)) < 22

test('name tags of people side by side do not cover each other: the farther one moves up', () => {
  const sam = tag('Sam', 100, 200, 3), chloe = tag('Clipboard Chloe', 130, 203, 5, 120), far = tag('Ann', 500, 201, 9)
  const drawn = placeTags([sam, chloe, far])
  assert.deepEqual([sam.lift, far.lift], [0, 0])
  assert.equal(chloe.y - chloe.lift, sam.y - LINE)
  assert.ok(!over(sam, chloe) && !sam.faint && !chloe.faint)
  assert.deepEqual(drawn.map((t) => t.name), ['Ann', 'Clipboard Chloe', 'Sam'])
})

test('in a knot of people the ones with no line left are faint, behind the others', () => {
  const crowd = [1, 2, 3, 4, 5].map((i) => tag('N' + i, 100, 200, i))
  placeTags(crowd)
  assert.deepEqual(crowd.map((t) => t.faint), [false, false, false, true, true])
  for (const a of crowd.slice(0, 3)) for (const b of crowd.slice(0, 3)) if (a !== b) assert.ok(!over(a, b))
})

test('the goal label moves out from behind the quest card', () => {
  const card = { left: 16, right: 326, top: 84, bottom: 245 }
  assert.deepEqual(besideCard(117, 176, 95, card, 720, 1280), [117, 264])
  assert.deepEqual(besideCard(900, 176, 95, card, 720, 1280), [900, 176])
  assert.deepEqual(besideCard(117, 400, 95, card, 720, 1280), [117, 400])
  assert.deepEqual(besideCard(117, 176, 95, null, 720, 1280), [117, 176])
  // A short screen the card nearly fills: beside it.
  assert.deepEqual(besideCard(110, 90, 95, { left: 8, right: 240, top: 60, bottom: 260 }, 320, 667), [341, 90])
})
