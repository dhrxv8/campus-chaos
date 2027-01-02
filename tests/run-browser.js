// Every browser check with one command: npm run test:browser
//   npm run test:browser -- pool golf     only the checks whose names contain one of these words
// At most two run at once (BROWSERS=1 for a small machine). The browser is always muted.
// PLAYWRIGHT_CHROMIUM names another Chromium to use. Logs go to test-results/browser/.
import { spawn } from 'node:child_process'
import { createWriteStream, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The file is tests/<file or name>.js. Checks marked with `lock` share one machine-wide lock, so never run together.
const checks = [
  { name: 'browser' }, { name: 'story', file: 'story-browser' }, { name: 'summon', file: 'summon-browser' },
  { name: 'couch', file: 'couch-browser' }, { name: 'layout', file: 'layout-browser' }, { name: 'bridge', file: 'bridge-browser' },
  { name: 'aura', file: 'aura-browser' }, { name: 'errors', file: 'errors-browser' }, { name: 'voice', file: 'voice-live' }, { name: 'phone', file: 'phone-live' },
  { name: 'phone-games', file: 'phone-games-live' }, { name: 'challenge', file: 'challenge-browser' },
  { name: 'arcade', file: 'arcade-browser' }, { name: 'duo-golf', file: 'duo-browser', args: ['golf'] },
  { name: 'duo-pong', file: 'duo-browser', args: ['pong'] }, { name: 'pong', file: 'pong-browser' }, { name: 'pong-pair', file: 'pong-browser', args: ['pair'] },
  { name: 'mogoff', file: 'mogoff-browser' }, { name: 'graphics', file: 'graphics-browser' }, { name: 'dye', file: 'dye-browser' },
  { name: 'pool', file: 'pool-browser', lock: true }, { name: 'golf', file: 'golf-browser', lock: true }, { name: 'golf-duo', file: 'golf-browser', args: ['duo'], lock: true }, { name: 'hoops', file: 'hoops-browser', lock: true },
]
const words = process.argv.slice(2)
const queue = checks.filter((c) => !words.length || words.some((w) => c.name.includes(w)))
if (!queue.length) {
  console.log('No such check. There are: ' + checks.map((c) => c.name).join(', '))
  process.exit(1)
}
const root = fileURLToPath(new URL('..', import.meta.url)), logs = join(root, 'test-results/browser')
const limit = Number(process.env.LIMIT || 600), width = Math.max(1, Math.min(2, Number(process.env.BROWSERS) || 2))
const lock = '/tmp/campus-chaos-browser.lock'
mkdirSync(logs, { recursive: true })
const running = new Map()
const stop = (child) => { try { process.kill(-child.pid, 'SIGKILL') } catch {} }
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { for (const child of running.keys()) stop(child); process.exit(1) })

function run(check) {
  const data = mkdtempSync(join(tmpdir(), 'chaos-check-')), log = createWriteStream(join(logs, check.name + '.log'))
  const started = Date.now()
  // Its own process group, so a check that hangs takes its server and browser with it.
  const child = spawn(process.execPath, ['--import', './tests/chromium.js', `tests/${check.file || check.name}.js`, ...(check.args || [])], {
    cwd: root, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'],
    env: { WEATHER: 'off', LIMIT: String(limit - 10), ...process.env, DATA_DIR: data },
  })
  running.set(child, check)
  child.stdout.pipe(log, { end: false })
  child.stderr.pipe(log, { end: false })
  let late = false
  const timer = setTimeout(() => { late = true; stop(child) }, limit * 1000)
  return new Promise((done) => child.on('close', (code) => {
    clearTimeout(timer)
    running.delete(child)
    log.end(() => {
      // A killed check cannot give its lock back.
      if (late && check.lock) try { if (statSync(lock).mtimeMs >= started) rmSync(lock, { recursive: true }) } catch {}
      rmSync(data, { recursive: true, force: true })
      const result = { name: check.name, ok: code === 0 && !late, why: late ? 'timed out' : code ? 'exit ' + code : '', seconds: Math.round((Date.now() - started) / 1000) }
      console.log(`${result.ok ? 'pass' : 'FAIL'}  ${result.name}  ${result.seconds} s`)
      if (!result.ok) console.log(readFileSync(join(logs, check.name + '.log'), 'utf8').trim().split('\n').slice(-15).map((l) => '      ' + l).join('\n'))
      done(result)
    })
  }))
}

const results = []
await Promise.all(Array.from({ length: width }, async () => {
  for (;;) {
    const locked = [...running.values()].some((c) => c.lock)
    const i = queue.findIndex((c) => !(c.lock && locked))
    if (!queue.length) return
    if (i < 0) await new Promise((done) => setTimeout(done, 1000))
    else results.push(await run(queue.splice(i, 1)[0]))
  }
}))
console.log('\n' + 'Check'.padEnd(14) + 'Result'.padEnd(20) + 'Seconds')
for (const c of checks) {
  const r = results.find((x) => x.name === c.name)
  if (r) console.log(r.name.padEnd(14) + (r.ok ? 'pass' : 'FAIL (' + r.why + ')').padEnd(20) + r.seconds)
}
const failed = results.filter((r) => !r.ok).length
console.log(failed ? `\n${failed} of ${results.length} failed. Logs are in test-results/browser/.` : `\nAll ${results.length} passed.`)
process.exit(failed ? 1 : 0)
