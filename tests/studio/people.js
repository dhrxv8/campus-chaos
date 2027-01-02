// Pictures of the students in a plain studio with the campus light, about 10 s each without a
// graphics card:   node tests/studio/people.js jobs.json
// jobs.json is a list of { out, w, h, cam: [x,y,z], look: [x,y,z], fov, hour, night, sun, line, people }.
// With `hour` (0 to 24) the light is the campus outdoors at that time; without it, a bright room.
// `lamps` are campus lamp heads [x, y, z] in metres, which only light people.
// Each of `people` is { p: { look, body, npc, id, outfit, dye, hat, extra, pack, shoes }, x, z, r } with
//   t      seconds of movement to run before the picture (1.5)
//   speed, emote, mode (vehicle 1 to 8), hands, talk, phone, pose (npcPose 20 to 28)
//   jump   seconds since take-off; sit (true or 'grass') with sitAt and upAt in seconds
//   fall   seconds since being pushed over, with back true or false; shove seconds since pushing
//   go     [[until, speed, heading], ...] to walk the person about, from x and z
//   far    metres to the desk being typed on
//   ride (a passenger), seat (1 to 3), lift (metres off the ground on leaf blowers)
// `props` lists couches and desks in game units, as a snapshot carries them.
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { respond } from '../../server/static.js'
const jobs = JSON.parse(readFileSync(process.argv[2])), html = readFileSync(new URL('./people.html', import.meta.url))
const http = createServer((q, r) => (q.url === '/studio' ? r.setHeader('Content-Type', 'text/html').end(html) : respond(q, r)))
await new Promise((done) => http.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {}),
  args: ['--mute-audio', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(180000)
  page.on('pageerror', (e) => { console.error(String(e.stack || e)); process.exitCode = 1 })
  await page.goto(`http://127.0.0.1:${http.address().port}/studio`)
  await page.waitForFunction(() => window.ready)
  for (const job of jobs) {
    await page.setViewportSize({ width: job.w || 1100, height: job.h || 800 })
    const info = await page.evaluate((spec) => window.draw(spec), job)
    await page.screenshot({ path: job.out })
    console.log(job.out, JSON.stringify(info))
  }
} finally {
  await browser.close()
  http.close()
}
