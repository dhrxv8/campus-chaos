// The real server on a temporary loopback port, for tests that need the wire.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function serving(t, env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'chaos-server-'))
  const proc = spawn(process.execPath, ['server/index.js'], {
    cwd: new URL('../', import.meta.url),
    env: { PATH: process.env.PATH, PORT: '0', WEATHER: 'off', DATA_DIR: dir, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let errors = ''
  proc.stderr.on('data', (d) => (errors += d))
  t.after(() => {
    proc.kill('SIGKILL')
    rmSync(dir, { recursive: true, force: true })
  })
  const [line] = await Promise.race([once(proc.stdout, 'data'), once(proc, 'exit').then(() => [Buffer.from(errors)])])
  const port = /localhost:(\d+)/.exec(line)?.[1]
  if (!port) throw Error('Server did not start: ' + errors)
  return { proc, dir, port: +port, url: 'http://127.0.0.1:' + port, play: 'ws://127.0.0.1:' + port + '/play', errors: () => errors }
}
