// Loading time, memory and draw work of the real page, per graphics setting. Not a pass or fail check.
// node tests/measure.js [low medium high]    Frame rates mean nothing without a graphics card.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { arena } from './arcade-kit.js'
import { skipPainting, slowPaint } from './no-gpu.js'

// The software runner can measure submitted work without rasterizing. Never
// report frame timing for this path. The Mac always runs the full renderer.
const sceneOnly = slowPaint && process.env.SCENE_ONLY === '1'

const MBIT = +(process.env.MBIT || 20), SIZE = { width: 1920, height: 1080 }
const levels = process.argv.slice(2).length ? process.argv.slice(2) : ['low', 'medium', 'high']
const run = await arena({ shots: true })

// Memory of every process this browser started, by what the process is for.
function processes(root) {
  const parent = new Map(), info = new Map()
  if (process.platform === 'darwin') {
    // Read resident sizes only for this browser's process tree. Never log the command lines.
    const listing = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=,command='], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    for (const line of listing.trim().split('\n')) {
      const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.+)/.exec(line)
      if (!match) continue
      const [, pid, ppid, rss, command] = match
      parent.set(+pid, +ppid)
      info.set(+pid, { mb: +rss / 1024, kind: /--type=([\w-]+)/.exec(command)?.[1] || 'browser' })
    }
  } else if (process.platform !== 'linux') return null
  else for (const pid of readdirSync('/proc').filter((p) => /^\d+$/.test(p))) {
    try {
      const status = readFileSync(`/proc/${pid}/status`, 'utf8'), cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8')
      parent.set(+pid, +/PPid:\s+(\d+)/.exec(status)[1])
      info.set(+pid, { mb: +(/VmRSS:\s+(\d+)/.exec(status)?.[1] || 0) / 1024, kind: /--type=([\w-]+)/.exec(cmd)?.[1] || 'browser' })
    } catch {}
  }
  const out = {}
  for (const [pid, { mb, kind }] of info) {
    let at = pid
    while (at > 1 && at !== root) at = parent.get(at)
    if (at === root) out[kind] = Math.max(out[kind] || 0, Math.round(mb))
  }
  return out
}

for (const quality of levels) {
  const context = await run.browser.newContext({ viewport: SIZE })
  const page = await context.newPage()
  page.setDefaultTimeout(sceneOnly ? 80000 : 240000)
  if (sceneOnly) await skipPainting(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.stack || e)))
  await page.addInitScript((q) => localStorage.setItem('cc:quality', q), quality)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  let bytes = 0
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength))
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (MBIT * 1e6) / 8, uploadThroughput: 1e6 })
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage')
    return { heap: Math.round(usedSize / 1048576), buffers: Math.round((backingStorageSize || 0) / 1048576) }
  }
  let began = Date.now()
  console.log('Opening', quality, sceneOnly ? 'scene counters' : 'with painting')
  await page.goto(run.base + '/?stats&muted&solo', { waitUntil: 'domcontentloaded' })
  await page.locator('body.three').waitFor({ state: 'attached' })
  await page.locator('#loading').waitFor({ state: 'hidden' })
  const menu = Date.now() - began, menuBytes = bytes
  await page.click('#bypass')
  await page.locator('#nick').fill('Meter')
  began = Date.now()
  await page.click('#play')
  await page.locator('#loading').waitFor({ state: 'hidden' })
  await page.locator('body.gaming, #campus:visible').first().waitFor({ state: 'attached' })
  const playing = Date.now() - began
  console.log('Joined', quality, 'free roam')
  await page.waitForTimeout(+(process.env.SETTLE || 20000))
  // One snapshot can be a cached frame or an expensive cascade refresh.
  // Observe whole cycles after settling. Skip duplicate animation callbacks
  // and only do a full memory walk at the end.
  const stats = await page.evaluate(async () => {
    const values = [], deadline = performance.now() + 20000
    let last = window.ccView.stats({ held: false }).frames
    while (values.length < 48 && performance.now() < deadline) {
      await new Promise(resolve => requestAnimationFrame(resolve))
      const current = window.ccView.stats({ held: false })
      if (current.frames === last) continue
      last = current.frames
      values.push(current)
    }
    if (values.length < 16) throw Error('Too few rendered frames to measure scene work')
    const sample = window.ccStats()
    sample.samples = values.length
    for (const key of ['calls', 'triangles']) {
      const list = values.map(v => v[key]).sort((a, b) => a - b)
      for (const pct of [50, 95, 100]) sample[key + 'P' + pct] = list[Math.ceil(list.length * pct / 100) - 1]
      sample[key + 'Mean'] = Math.round(list.reduce((sum, n) => sum + n) / list.length)
    }
    return sample
  })
  if (!stats?.calls || !stats?.triangles || errors.length) throw Error('Invalid rendering sample ' + JSON.stringify({ stats, errors }))
  if (sceneOnly) for (const field of ['fps', 'frame', 'slowest', 'script']) delete stats[field]
  const memory = await heap()
  const server = await run.browser.newBrowserCDPSession(), { processInfo } = await server.send('SystemInfo.getProcessInfo')
  let rss
  try { rss = processes(processInfo.find((p) => p.type === 'browser').id) }
  catch { rss = null }
  const round = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(k === 'triangles' || k === 'calls' ? 0 : 1) : v]))
  console.log(JSON.stringify({ quality, sceneOnly, mbit: MBIT, menuMs: menu, menuMB: +(menuBytes / 1e6).toFixed(2), playMs: playing, totalMB: +(bytes / 1e6).toFixed(2), ...memory, rss, stats: round(stats), errors }))
  await context.close()
}
await run.close()
process.exit(0)
