// Renders the game's own sound effects to WAV files, offline, for the reel mixes.
//   node tools/reels/sounds.mjs /tmp/reels/sfx
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { respond } from '../../server/static.js'

const dir = process.argv[2] || '/tmp/reels/sfx', RATE = 48000
mkdirSync(dir, { recursive: true })
const http = createServer((req, res) => (req.url === '/blank' ? res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>sound</title>') : respond(req, res)))
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--mute-audio'] })
const page = await browser.newPage()
page.on('pageerror', (e) => console.error(String(e)))
const wav = (samples) => {
  const b = Buffer.alloc(44 + samples.length * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24)
  b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2))
  return b
}
const names = ['bonk', 'oof', 'gasp', 'laugh', 'lightning', 'brick', 'concrete', 'motor', 'win', 'bikeBell', 'tramBell', 'campus', 'mill']
for (const name of names) {
  await page.goto(`http://localhost:${http.address().port}/blank`)
  const samples = await page.evaluate(async ({ name, RATE }) => {
    const seconds = ['campus', 'mill'].includes(name) ? 12 : name === 'motor' ? 4 : 3
    const off = new OfflineAudioContext(1, seconds * RATE, RATE)
    Object.defineProperty(off, 'state', { get: () => 'running' })
    const resume = off.resume.bind(off)
    off.resume = async () => {}
    window.AudioContext = class { constructor() { return off } }
    const audio = await import('/audio.js'), kit = await import('/sound-kit.js')
    if (!audio.sound()) audio.toggle()
    const out = () => audio.bus('effects')
    if (name === 'bonk') audio.bonk(1)
    else if (name === 'win') audio.win()
    else if (['oof', 'gasp', 'laugh'].includes(name)) (await import('/dialogue-sounds.js')).vocal(off, off.destination, name, { level: 0.2, at: 0.01 })
    else if (name === 'brick' || name === 'concrete') for (let i = 0; i < 8; i++) kit.footstep(off, off.destination, name, 0.2, 0, 0.02 + i * 0.29)
    else if (name === 'bikeBell') kit.bikeBell(off, off.destination, 0.1, 0, 0.02)
    else if (name === 'tramBell') kit.tramBell(off, off.destination, 0.12, 0, 0.02)
    else if (name === 'motor') {
      const w = kit.wheels(off, off.destination)
      w.set({ level: 0.16, pan: 0, speed: 4, motor: true }, 0)
      w.set({ level: 0.2, pan: 0, speed: 13, motor: true }, 0.4)
    } else if (name === 'lightning') {
      // The scooter delivery's own cues, at the moments the game plays them.
      const { summonSounds } = await import('/summon-audio.js'), { delivery } = await import('/core/scooter.js')
      const play = summonSounds()
      const event = { id: 'x', start: 10, x: 1, y: 1 }
      for (const at of [delivery.strike, delivery.land, delivery.ready, delivery.fly + 0.08]) {
        off.suspend(at).then(() => { play({ time: 10 + at + 0.01, me: { id: 'me', x: 1, y: 1, zone: '' }, summons: [event] }); resume() })
      }
    } else {
      const { ambience } = await import('/soundscape.js')
      const { sites } = await import('/core/world.js'), { LAWN } = await import('/core/config.js')
      const me = { id: 'me', ...(name === 'mill' ? sites.mill : LAWN), zone: '', vx: 0, vy: 0 }
      ambience({ me, time: 100, hour: name === 'mill' ? 21 : 16, weather: {}, players: [], npcs: [], yaw: 0 }, false)
      await new Promise((done) => setTimeout(done, 900))
    }
    const buffer = await off.startRendering()
    return Array.from(buffer.getChannelData(0))
  }, { name, RATE })
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v))
  writeFileSync(`${dir}/${name}.wav`, wav(samples))
  console.log(name, 'peak', peak.toFixed(3))
}
await browser.close()
http.close()
