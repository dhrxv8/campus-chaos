import test from 'node:test'
import assert from 'node:assert/strict'
import { byId, studentDialogue } from '../client/core/npc-cast.js'
import { stride, surface, ambience } from '../client/soundscape.js'
import { takes } from '../client/dialogue-takes.js'
import { audible, hushCrowd, npcVoice, pronounce, say, silence, speaking } from '../client/dialogue.js'
import { sound, toggle } from '../client/audio.js'

test('all 56 recordings match different in-game captions across four voices', async () => {
  const students = Object.values(studentDialogue).flat(Infinity)
  assert.equal(students.length, 34)
  for (const text of students) assert.ok(takes.has(text), text)
  const cast = JSON.stringify([byId.moonwalk, byId.casey])
  const used = new Set(), banks = new Set()
  for (const [text, [load, i]] of takes) {
    assert.ok(students.includes(text) || cast.includes(JSON.stringify(text)), text)
    const bank = (await load()).default, clip = bank[i]
    banks.add(bank)
    assert.ok(clip?.length > 1000 && atob(clip).startsWith('ID3'), text)
    used.add(clip)
  }
  assert.deepEqual(Array.from(banks, b => b.length).sort(), [11, 11, 17, 17])
  assert.equal(used.size, 56)
  const bed = (await import('../client/voices/palms.js')).default
  assert.ok(atob(bed).length > 100000)
  assert.equal(pronounce('ASU (Tempe) *sigh* MU GPA'), 'A S U Tem pee M U G P A')
})

test('alternating footsteps follow travel and reset after a seat, ride, jump, fall or discontinuity', () => {
  const p = { x: 8, y: 8, zone: '' }
  let f = stride(null, p, 10)
  const sides = []
  for (let i = 1; i <= 12; i++) {
    p.x += .2
    f = stride(f, p, 10 + i / 10)
    if (f.step) sides.push(f.side)
  }
  assert.deepEqual(sides, [-1, 1, -1])
  for (const patch of [{}, { seated: 0 }, { vehicle: 1 }, { ride: 'b' }, { jumpAt: 11 },
    { fellAt: 11 }, { zone: 'mu' }, { x: 14 }]) {
    const q = { ...p, x: p.x + .6, ...patch }
    if (!Object.keys(patch).length) q.x = p.x
    assert.ok(!stride({ ...f, distance: .75 }, q, 11.3).step)
  }
  for (const t of [11, 12]) assert.equal(stride(f, p, t).distance, 0)
  assert.notDeepEqual(surface(1), surface(6))
  assert.notDeepEqual(surface(3), surface(3, true))
})

test('a stale decode cannot speak after a mute, a new line, or a switch to voice chat', async t => {
  // Disconnected test doubles only. No audio device is created.
  const events = [], waiting = []
  let pan
  class Fake {
    state = 'running'
    decodeAudioData() { return new Promise(resolve => waiting.push(resolve)) }
    createGain() { return { gain: {}, connect: x => x } }
    createStereoPanner() { return { pan: pan = {}, connect() {} } }
    createBufferSource() {
      return { connect() {}, disconnect() {}, start() { events.push('start') }, stop() { events.push('stop') } }
    }
  }
  globalThis.window = {}
  globalThis.AudioContext = Fake
  globalThis.document = { hidden: false }
  t.after(() => {
    silence()
    if (!sound()) toggle()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.AudioContext
  })
  const text = studentDialogue.walk[0][0]
  const tick = () => new Promise(resolve => setImmediate(resolve))
  toggle()
  assert.equal(audible(), false)
  assert.equal(npcVoice(text, {}, 1), false)
  ambience({})
  await say(text)
  assert.deepEqual(waiting, [])
  toggle()
  assert.ok(npcVoice(text, {}, .8, .37))
  assert.ok(speaking())
  assert.equal(npcVoice(text, {}, 1), false)
  await tick()
  silence()
  waiting.shift()({})
  await tick()
  assert.deepEqual(events, [])
  assert.ok(npcVoice(text, {}, .8, .37))
  await tick()
  waiting.shift()({})
  await tick()
  assert.equal(pan.value, .37)
  hushCrowd()
  assert.deepEqual(events, ['start', 'stop'])
  const call = say(text)
  await tick()
  document.hidden = true
  waiting.shift()({})
  await call
  assert.ok(!speaking())
  assert.deepEqual(events, ['start', 'stop'])
})
