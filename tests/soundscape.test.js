import test from 'node:test'
import assert from 'node:assert/strict'
import { byId, studentDialogue } from '../client/core/npc-cast.js'
import { stride, surface, ambience, scene, inside, occluded } from '../client/soundscape.js'
import { SURFACES } from '../client/sound-kit.js'
import { kindFor, KINDS } from '../client/dialogue-sounds.js'
import { sites, fountain } from '../client/core/world.js'
import { roofAt } from '../client/geo/navigation.js'
import { LAWN } from '../client/core/config.js'
import { takes } from '../client/dialogue-takes.js'
import { palmLoop, PALMS } from '../client/palm-loop.js'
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

test('the palm ambience made in code is steady, quiet, stereo and repeats without a seam', () => {
  const ctx = { createBuffer: (count, length, rate) => {
    const channels = Array.from({ length: count }, () => new Float32Array(length))
    return { duration: length / rate, sampleRate: rate, getChannelData: (i) => channels[i] }
  } }
  const a = palmLoop(ctx), [left, right] = [a.getChannelData(0), a.getChannelData(1)]
  assert.equal(a.duration, PALMS)
  assert.deepEqual(palmLoop(ctx).getChannelData(0).slice(0, 2000), left.slice(0, 2000))
  assert.notDeepEqual(left.slice(0, 2000), right.slice(0, 2000))
  const level = (from, to) => {
    let power = 0
    for (let i = from; i < to; i++) power += left[i] ** 2 + right[i] ** 2
    return 10 * Math.log10(power / (2 * (to - from)))
  }
  assert.ok(Math.abs(level(0, left.length) + 25.5) < 0.5, 'as loud as the recording it replaces')
  for (let i = 0; i < left.length; i += a.sampleRate) assert.ok(Math.abs(level(i, i + a.sampleRate) + 26) < 5, 'no second drops out or jumps')
  assert.ok(left.every((v) => Math.abs(v) < 0.5))
  for (const side of [left, right]) assert.ok(Math.abs(side[0] - side[side.length - 1]) < 0.08)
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
  assert.notDeepEqual(surface(3), surface(3, 'mu'))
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

test('each ground and floor has its own footstep', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((c) => surface(c)), ['grass', 'dirt', 'gravel', 'brick', 'concrete', 'asphalt', 'water', 'court'])
  assert.equal(surface(0), 'concrete')
  assert.equal(surface(1, 'hayden'), 'carpet')
  assert.equal(surface(1, 'mu'), 'tile')
  assert.equal(surface(1, 'party:abc'), 'wood')
  for (const name of [...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => surface(c)), 'wood', 'tile', 'carpet']) assert.ok(SURFACES[name], name)
})

test('the campus sounds different by place, hour and weather', () => {
  const at = (x, y, hour, extra) => scene({ me: { id: 'me', x, y, zone: '' }, hour, ...extra })
  const noon = at(LAWN.x, LAWN.y, 13), night = at(LAWN.x, LAWN.y, 23), morning = at(LAWN.x, LAWN.y, 7)
  assert.ok(noon.cicadas > 0.5 && noon.crickets === 0)
  assert.ok(night.crickets > 0.5 && night.cicadas === 0 && night.birds === 0)
  assert.equal(morning.birds, 1)
  assert.ok(at(fountain.x + 3, fountain.z, 13).fountain > 0.8)
  assert.equal(at(fountain.x + 60, fountain.z, 13).fountain, 0)
  assert.ok(at(sites.mill.x, sites.mill.y, 22).street > 0.9)
  assert.equal(at(LAWN.x, LAWN.y, 22).street, 0)
  assert.ok(at(sites.palm.x, sites.palm.y, 13).wind > noon.wind)
  const wet = at(LAWN.x, LAWN.y, 13, { weather: { rain: 0.8, temp: 70 } })
  assert.ok(wet.rain > 0.5 && wet.cicadas === 0 && wet.birds === 0)
  assert.equal(at(LAWN.x, LAWN.y, 13, { weather: { temp: 60 } }).cicadas, 0)
  const crowd = Array.from({ length: 8 }, (_, i) => ({ id: 'n' + i, x: LAWN.x + i * 0.5, y: LAWN.y }))
  assert.ok(at(LAWN.x, LAWN.y, 13, { npcs: crowd }).murmur > 0.9)
  assert.equal(noon.murmur, 0)
})

test('indoors the outside goes away, and the library hushes', () => {
  const room = (zone) => scene({ me: { id: 'me', x: sites.mu.x, y: sites.mu.y, zone }, hour: 13 })
  assert.equal(inside('hayden'), 'library')
  assert.equal(inside('mu'), 'food')
  assert.equal(inside('party:x'), 'party')
  assert.equal(inside(''), null)
  assert.ok(room('hayden').murmur < 0.1 && room('mu').murmur >= 0.6)
  for (const zone of ['hayden', 'mu', 'gym', 'party:x']) {
    const r = room(zone)
    assert.equal(r.cicadas + r.crickets + r.wind + r.rain + r.birds + r.palms, 0, zone)
  }
})

test('a building between two people is heard', () => {
  let b
  for (let x = sites.mu.x - 40; !b && x < sites.mu.x + 40; x++) if (roofAt(x, sites.mu.y + 23) > 4) b = { x, y: sites.mu.y + 23 }
  assert.ok(occluded({ x: b.x - 5, y: b.y }, { x: b.x + 5, y: b.y }))
  assert.ok(!occluded({ x: LAWN.x - 3, y: LAWN.y }, { x: LAWN.x + 3, y: LAWN.y }))
})

test('short noises fit what was said', () => {
  assert.equal(kindFor('Oof. You good?'), 'oof')
  assert.equal(kindFor('Is this the way to Wexler?'), 'huh')
  assert.equal(kindFor('AAAAH! AGAIN! AGAIN!'), 'gasp')
  assert.equal(kindFor('And THAT’S the curve! HA!'), 'laugh')
  assert.equal(kindFor('Wave received.'), 'hm')
  for (const text of ['Okay.', 'Oh! Hi!', 'Hey, you! Person!']) assert.ok(KINDS.includes(kindFor(text)))
})
