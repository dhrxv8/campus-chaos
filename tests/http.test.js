import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { WebSocket } from 'ws'
import { serving } from './serve.js'
import { unpack } from '../client/core/wire.js'

// Sends the path exactly as written; fetch would tidy away the dots.
const ask = (port, path, { method = 'GET', headers, body } = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, method, headers }, (res) => {
    let text = ''
    res.on('data', (d) => (text += d))
    res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }))
  })
  req.on('error', reject)
  req.end(body)
})

test('headers, methods, sizes and paths', { timeout: 20000 }, async (t) => {
  const { port } = await serving(t)
  const home = await ask(port, '/')
  assert.equal(home.status, 200)
  assert.equal(home.headers['x-content-type-options'], 'nosniff')
  assert.equal(home.headers['x-frame-options'], 'DENY')
  assert.ok(home.headers['referrer-policy'])
  const csp = home.headers['content-security-policy']
  assert.match(csp, /frame-ancestors 'none'/)
  assert.doesNotMatch(csp, /script-src[^;]*unsafe/)
  // Every script written into the page is allowed by name.
  const inline = [...home.text.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
  assert.equal(inline.length, 2)
  for (const [, code] of inline) assert.ok(csp.includes(createHash('sha256').update(code).digest('base64')))
  for (const path of ['/../server/hub.js', '/%2e%2e/server/hub.js', '/..%2fserver%2fhub.js', '/vendor/../../package.json', '//etc/passwd', '/geo/..%5c..%5cpackage.json', '/admin/reports'])
    assert.equal((await ask(port, path)).status, 404, path)
  assert.equal((await ask(port, '/', { method: 'DELETE' })).status, 405)
  assert.equal((await ask(port, '/', { method: 'POST', body: 'x' })).status, 405)
  assert.equal((await ask(port, '/', { headers: { 'Content-Length': '5' }, body: 'hello' })).status, 413)
  assert.equal((await ask(port, '/' + 'a'.repeat(3000))).status, 414)
  assert.equal((await ask(port, '/health')).text, 'ok')
})
test('stopping the server saves and tells players to come back', { timeout: 20000 }, async (t) => {
  const { proc, port, play, dir } = await serving(t)
  const cookie = (await ask(port, '/')).headers['set-cookie'][0].split(';')[0]
  const ws = new WebSocket(play, { headers: { Cookie: cookie } })
  t.after(() => ws.terminate())
  await once(ws, 'open')
  const cache = {}
  const state = new Promise((resolve) => ws.on('message', (d) => {
    const m = JSON.parse(d)
    if (m.t === 'state') resolve(unpack(m, cache))
  }))
  ws.send(JSON.stringify({ t: 'join', name: 'Saver' }))
  await state
  const closed = once(ws, 'close'), exit = once(proc, 'exit')
  proc.kill('SIGINT')
  assert.equal((await closed)[0], 1012)
  assert.deepEqual(await exit, [0, null])
  assert.equal(JSON.parse(readFileSync(join(dir, 'guests.json'), 'utf8')).length, 1)
})
