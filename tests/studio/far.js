// How much a longer view costs: node tests/studio/far.js OUT_DIR far [far ...]
import { createServer } from 'node:http'
import { readFileSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { respond } from '../../server/static.js'
const [out, ...fars] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const server = createServer((q, r) => q.url.startsWith('/atlas') ? (r.setHeader('Content-Type', 'text/html'), r.end(readFileSync('tests/atlas.html', 'utf8').replace("if(clear&&", "if(window.far&&scene.fog&&camera.isPerspectiveCamera){scene.fog.density=.0064*(288/window.far)**.78;air.airShape.value.z=window.far*.83;camera.far=window.far;camera.updateProjectionMatrix()}if(clear&&"))) : respond(q, r))
await new Promise((d) => server.listen(0, '127.0.0.1', d))
const all = JSON.parse(readFileSync('tests/atlas-views.json', 'utf8')), ids = (process.env.VIEWS || 'n-univ,n-walk,gp-lake').split(',')
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] })
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  await page.goto('http://127.0.0.1:' + server.address().port + '/atlas?openmap')
  await page.waitForFunction('window.ready', null, { timeout: 60000 })
  for (const id of ids) for (const far of fars) {
    const v = all.find((s) => s.id === id)
    const info = await page.evaluate(([s, far]) => { window.far = far; return window.shoot(s, 90) }, [{ ...v, clear: false }, +far])
    await page.screenshot({ path: `${out}/${id}-${far}.jpg`, type: 'jpeg', quality: 88 })
    console.log(id, far, JSON.stringify(info))
  }
} finally { await browser.close(); server.close() }
