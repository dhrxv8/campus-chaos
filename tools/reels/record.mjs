// Records takes from the running game into MP4 files.
//   node tools/reels/record.mjs <take>[,<take>...] [--out dir] [--every n] [--width 1080] [--height 1920]
// --every n keeps one picture in n, for quick storyboards. take@2-4.5 paints only those seconds.
import { createServer } from 'node:http'
import { readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import { respond } from '../../server/static.js'
import { skipPainting } from '../../tests/no-gpu.js'

const args = process.argv.slice(2)
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1] }
const outDir = flag('out', '/tmp/reels'), every = +flag('every', 1), width = +flag('width', 1080), height = +flag('height', 1920)
const names = args[0]?.split(',')
if (!names) throw Error('Name a take')

const here = (f) => new URL(f, import.meta.url)
// The camera hook and bigger lettering are added as the page is served, so the game is untouched.
function patched() {
  let code = readFileSync(here('../../client/three/view.js'), 'utf8')
  const swap = (find, put) => {
    if (!code.includes(find)) throw Error('view.js changed, cannot patch: ' + find)
    code = code.replace(find, put)
  }
  swap('framed.length = 0\n      camera.updateMatrixWorld()', 'window.reelCamera?.(camera, focus, { t, p, height })\n      framed.length = 0\n      camera.updateMatrixWorld()')
  // The opening scene places its own camera, on another path.
  swap('stage.frame(t,intro,camera,focus)', 'stage.frame(t,intro,camera,focus)\n      window.reelCamera?.(camera, focus, { t })')
  swap(`function label(ctx, x, y, text, fg = '#fff', bg = '#0e111cde', size = 13) {`, `function label(ctx, x, y, text, fg = '#fff', bg = '#0e111cde', size = 13) {
  const s = window.reelScale || 1
  // Big lettering must stay on a narrow screen.
  ctx.font = 'bold ' + size + 'px Arial'
  const half = (ctx.measureText(text).width + 16) * s / 2 + 12
  x = half * 2 > innerWidth ? innerWidth / 2 : Math.max(half, Math.min(innerWidth - half, x))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.translate(-x, -y)
  labelAt(ctx, x, y, text, fg, bg, size)
  ctx.restore()
}
function labelAt(ctx, x, y, text, fg, bg, size) {`)
  swap('if ((!q.npc && q !== p) || q.guide', 'if (window.reelNames && ((!q.npc && q !== p) || q.guide')
  swap(`(named(q) && dist(p, q) < (speechOf(q) ? 13 : 7)))`, `(named(q) && dist(p, q) < (speechOf(q) ? 13 : 7))))`)
  swap('if (speech?.end > t || (q.emote && !q.npc)) {', 'if (speech?.end > t || (window.reelEmoteText && q.emote && !q.npc)) {')
  swap('- 8 - (lines.length - j) * 21, s,', '- 8 - (lines.length - j) * 21 * (window.reelScale || 1), s,')
  return code
}
const view = patched()
// Name tags make room for each other, so the room has to grow with the lettering.
function spaced() {
  let code = readFileSync(here('../../client/three/tags.js'), 'utf8')
  const swap = (find, put) => {
    if (!code.includes(find)) throw Error('tags.js changed, cannot patch: ' + find)
    code = code.replaceAll(find, put)
  }
  swap('let y = tag.y, over', 'const s = globalThis.reelScale || 1, line = 23 * s\n    let y = tag.y, over')
  swap('< LINE - 1', '< line - 1')
  swap('(o.w + tag.w) / 2', '((o.w + tag.w) * s) / 2')
  swap('2.5 * LINE', '2.5 * line')
  swap('over.y - LINE', 'over.y - line')
  return code
}
const tags = spaced()

const http = createServer((q, r) => {
  const path = new URL(q.url, 'http://x').pathname
  const send = (type, body) => { r.setHeader('Content-Type', type + '; charset=utf-8'); r.end(body) }
  if (path === '/reels/') return send('text/html', readFileSync(here('director.html')))
  if (path === '/three/view.js') return send('text/javascript', view)
  if (path === '/three/tags.js') return send('text/javascript', tags)
  if (/^\/reels\/[\w-]+\.js$/.test(path)) return send('text/javascript', readFileSync(here('.' + path.slice(6))))
  return respond(q, r)
})
await new Promise((done) => http.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--mute-audio', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--disable-background-timer-throttling'],
})
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(900000)
  await skipPainting(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.stack || e)))
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/404|GPU stall|WebGL/.test(m.text())) errors.push(m.text()) })
  await page.goto(`http://127.0.0.1:${http.address().port}/reels/`)
  await page.waitForFunction(() => window.ready)
  for (const spec of names) {
    const [name, range] = spec.split('@')
    errors.length = 0
    let info
    try { info = await page.evaluate((n) => window.reel.open(n), name) } catch (e) { console.error(name, e.message, errors.slice(0, 5)); continue }
    const dir = `${outDir}/${name}`
    // A painted stretch replaces just those frames of an earlier recording.
    if (!range) rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    console.log(name, JSON.stringify(info))
    const began = Date.now()
    let n = 0
    const [first, last] = range ? range.split('-').map((s) => Math.round(s * info.fps)) : [0, info.frames]
    for (let i = 0; i < Math.min(last, info.frames); i++) {
      const keep = i >= first && i % every === 0
      const data = await page.evaluate((d) => window.reel.frame(d), keep)
      // Full recordings keep each frame's place in the shot, so the cut list can ask by time.
      if (keep) writeFileSync(`${dir}/f${String(every === 1 ? i : n++).padStart(4, '0')}.jpg`, Buffer.from(data.split(',')[1], 'base64'))
      if (i % 30 === 29) console.log(name, i + 1, 'of', info.frames, ((Date.now() - began) / 1000 / (i + 1)).toFixed(2), 's a frame')
    }
    writeFileSync(`${dir}/peek.json`, JSON.stringify(await page.evaluate(() => window.reel.peek()), null, 1))
    if (every === 1 && !range) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(info.fps), '-i', `${dir}/f%04d.jpg`, '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-pix_fmt', 'yuv420p', `${outDir}/${name}.mp4`])
    if (errors.length) console.log(name, 'page messages:', errors.slice(0, 6))
    console.log(name, 'done in', Math.round((Date.now() - began) / 1000), 's')
  }
} finally {
  await browser.close()
  http.close()
}
