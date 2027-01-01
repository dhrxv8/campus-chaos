// Renders the campus sounds offline in a real browser and checks their levels. Nothing is played:
// the browser is muted and every sound goes into a buffer.
//   node tests/sound-browser.js
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { respond } from '../server/static.js'

const http = createServer((req, res) => (req.url === '/blank' ? res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>sound</title>') : respond(req, res)))
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const base = 'http://localhost:' + http.address().port
const browser = await chromium.launch({ args: ['--mute-audio'] })
const page = await browser.newPage(), errors = []
page.on('pageerror', (e) => errors.push(e.stack || String(e)))

// Each place is a fresh page, so that the game's modules take the offline context as their own.
async function render(what) {
  await page.goto(base + '/blank')
  return page.evaluate(async (what) => {
    const seconds = 4, off = new OfflineAudioContext(2, seconds * 44100, 44100)
    Object.defineProperty(off, 'state', { get: () => 'running' })
    off.resume = async () => {}
    window.AudioContext = class { constructor() { return off } }
    const { ambience } = await import('/soundscape.js'), kit = await import('/sound-kit.js')
    const { sites, fountain } = await import('/core/world.js'), { LAWN } = await import('/core/config.js')
    const spots = { lawn: LAWN, fountain: { x: fountain.x + 2, y: fountain.z }, mill: sites.mill, hayden: sites.hayden, mu: sites.mu }
    if (what.sound) {
      const { vocal } = await import('/dialogue-sounds.js'), { playBar } = await import('/soundtrack.js')
      const { sfx } = await import('/arcade-audio.js'), { busVolume } = await import('/audio.js')
      const make = {
        footstep: () => kit.footstep(off, off.destination, what.arg, 0.15, 0, 0.1),
        tramBell: () => kit.tramBell(off, off.destination, 0.085, 0, 0.1),
        bikeBell: () => kit.bikeBell(off, off.destination, 0.05, 0, 0.1),
        door: () => kit.door(off, off.destination, 0.16, 0.1),
        plane: () => kit.plane(off, off.destination, 0.085, 3.8, 0.1),
        bird: () => kit.bird(off, off.destination, what.arg, 0.02, 0, 0.1),
        page: () => kit.page(off, off.destination, 0.018, 0, 0.1),
        keys: () => kit.keys(off, off.destination, 0.012, 0, 0.1),
        clink: () => kit.clink(off, off.destination, 0.012, 0, 0.1),
        vocal: () => vocal(off, off.destination, what.arg, { level: 0.085, at: 0.1 }),
        party: () => playBar(off, off.destination, 0, 0.05, true),
        title: () => playBar(off, off.destination, 0, 0.05, false),
        wheels: () => kit.wheels(off, off.destination).set({ level: 0.05, pan: 0, speed: 4, motor: true }, 0),
        // A mini game song, with the Music slider where `arg` says.
        minigameSong: () => {
          busVolume('music', what.arg)
          sfx.music.tone(220, { at: 0.1, v: 0.2 })
        },
      }
      make[what.sound]()
    } else {
      const me = { id: 'me', ...spots[what.place], zone: what.zone || '', vx: 0, vy: 0 }
      const state = { me, time: 100, hour: what.hour, weather: {}, players: [], npcs: [], yaw: 0 }
      ambience(state, what.talking)
      // The palm recording arrives a moment later.
      await new Promise((done) => setTimeout(done, 700))
    }
    const buffer = await off.startRendering()
    let peak = 0, sum = 0
    // The beds fade in, so the level is read from the last second and a half.
    const from = what.sound ? 0 : Math.floor(2.5 * 44100)
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c)
      for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]))
      for (let i = from; i < data.length; i++) sum += data[i] * data[i]
    }
    return { peak, rms: Math.sqrt(sum / (2 * (buffer.length - from))) }
  }, what)
}

const dB = (x) => (20 * Math.log10(x || 1e-9)).toFixed(1)
const rows = {}
const check = async (name, what) => {
  const { peak, rms } = await render(what)
  rows[name] = { peak: +dB(peak), rms: +dB(rms) }
  assert.ok(peak > 0.002, name + ' is silent: ' + dB(peak) + ' dB')
  assert.ok(peak < 0.8, name + ' is near clipping: ' + dB(peak) + ' dB')
  return rms
}
try {
  for (const name of ['brick', 'concrete', 'asphalt', 'grass', 'dirt', 'gravel', 'wood', 'water', 'court', 'tile', 'carpet']) await check('step ' + name, { sound: 'footstep', arg: name })
  for (const name of ['tramBell', 'bikeBell', 'door', 'plane', 'page', 'keys', 'clink', 'wheels', 'title', 'party']) await check(name, { sound: name })
  for (const i of [0, 1, 2]) await check('bird ' + i, { sound: 'bird', arg: i })
  for (const kind of ['huh', 'laugh', 'gasp', 'oof', 'hm']) await check('voice ' + kind, { sound: 'vocal', arg: kind })
  const noon = await check('lawn at noon', { place: 'lawn', hour: 13 })
  await check('lawn at night', { place: 'lawn', hour: 23 })
  const fountain = await check('by the fountain', { place: 'fountain', hour: 13 })
  await check('Mill at night', { place: 'mill', hour: 22 })
  const library = await check('library', { place: 'hayden', zone: 'hayden', hour: 13 })
  const food = await check('food hall', { place: 'mu', zone: 'mu', hour: 13 })
  const talking = await check('lawn while talking', { place: 'lawn', hour: 13, talking: true })
  await check('mini game song', { sound: 'minigameSong', arg: 1 })
  assert.ok((await render({ sound: 'minigameSong', arg: 0 })).peak < 0.0005, 'the Music slider does not reach the mini game song')
  assert.ok(library < noon * 0.6, 'the library is not hushed')
  assert.ok(food > library, 'the food hall is quieter than the library')
  assert.ok(fountain > noon * 1.2, 'the fountain cannot be heard')
  assert.ok(talking < noon * 0.7, 'ambience does not duck under speech')
  console.table(rows)
  assert.deepEqual(errors, [])
  console.log('PASS sound levels')
} finally {
  await browser.close()
  http.close()
}
