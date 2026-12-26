// Debug helper: node tests/studio/probe.js "<studio query>" "<js run in page>" name
import { createServer } from 'node:http'
import { readFileSync, mkdirSync, rmdirSync } from 'node:fs'
import { respond } from '../../server/static.js'
import { chromium } from 'playwright-core'
for (;;) try { mkdirSync('/tmp/campus-chaos-browser.lock'); break } catch { await new Promise(r => setTimeout(r, 2000)) }
const html = readFileSync(new URL('./studio.html', import.meta.url))
const s = createServer((q, r) => q.url.startsWith('/studio') ? (r.setHeader('Content-Type', 'text/html'), r.end(html)) : respond(q, r))
await new Promise(r => s.listen(0, r))
const b = await chromium.launch({ args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } })
  p.on('console', m => console.log(m.text())); p.on('pageerror', e => console.log(String(e)))
  await p.goto(`http://localhost:${s.address().port}/studio?${process.argv[2]}`)
  await p.waitForFunction('window.ready', null, { timeout: 60000 })
  console.log(JSON.stringify(await p.evaluate(process.argv[3])))
  await p.screenshot({ path: process.argv[4] })
} finally { await b.close(); s.close(); rmdirSync('/tmp/campus-chaos-browser.lock') }
