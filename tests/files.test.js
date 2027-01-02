import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'
import { existsSync, readFileSync } from 'node:fs'
import { respond } from '../server/static.js'
import { build, locate, warm } from '../server/files.js'
const server = createServer(respond)
await new Promise((r) => server.listen(0, '127.0.0.1', r))
test.after(() => server.close())
// Plain requests, so nothing is unpacked behind the test's back.
import { request } from 'node:http'
const get = (path, headers = {}) =>
  new Promise((done, fail) =>
    request({ host: '127.0.0.1', port: server.address().port, path, headers }, (res) => {
      const parts = []
      res.on('data', (b) => parts.push(b)).on('end', () => done({ status: res.statusCode, headers: res.headers, body: Buffer.concat(parts) }))
    }).on('error', fail).end())

test('scripts are packed for browsers that can unpack them, and never changed', async () => {
  const raw = readFileSync('client/three/view.js')
  const plain = await get('/three/view.js')
  assert.deepEqual(plain.body, raw)
  assert.equal(plain.headers['content-encoding'], undefined)
  const b = await get('/three/view.js', { 'accept-encoding': 'gzip, deflate, br, zstd' }), g = await get('/three/view.js', { 'accept-encoding': 'gzip' })
  assert.deepEqual([b.headers['content-encoding'], g.headers['content-encoding']], ['br', 'gzip'])
  assert.deepEqual(brotliDecompressSync(b.body), raw)
  assert.deepEqual(gunzipSync(g.body), raw)
  assert.ok(b.body.length < raw.length / 2 && Number(b.headers['content-length']) === b.body.length)
  for (const r of [plain, b, g]) assert.equal(r.headers.vary, 'Accept-Encoding')
})
test('a file under its build name is kept for good, any other path is checked each time', async () => {
  const { name } = await build(), kept = await get('/v/' + name + '/main.js'), old = await get('/v/000000000000/main.js'), bare = await get('/main.js')
  assert.match(kept.headers['cache-control'], /immutable/)
  for (const r of [old, bare]) assert.equal(r.headers['cache-control'], 'no-cache')
  assert.deepEqual(old.body, kept.body)
  const again = await get('/main.js', { 'if-none-match': bare.headers.etag })
  assert.equal(again.status, 304)
  assert.equal(again.body.length, 0)
  assert.equal((await get('/main.js', { 'if-none-match': '"something else"' })).status, 200)
})
test('the page points at this build and lists every script it needs at once', async () => {
  const { name, scripts } = await build(), home = await get('/'), html = home.body.toString()
  assert.equal(home.headers['cache-control'], 'private, no-store') // a new guest gets a cookie
  assert.ok(html.includes(`src="/v/${name}/main.js"`) && html.includes(`"three":"/v/${name}/vendor/three.module.min.js"`))
  const map = html.indexOf('type="importmap"')
  assert.ok(map >= 0 && map < html.indexOf('rel="modulepreload"'), 'Three.js must resolve before any module starts loading')
  for (const css of ['style', 'start', 'phone']) assert.ok(html.includes(`/v/${name}/${css}.css`), css)
  assert.ok(!/(?<![\w-])(?:href|src)="\.\//.test(html), 'nothing loaded with the page uses an unnamed path')
  const listed = [...html.matchAll(/modulepreload" href="([^"]+)"/g)].map((m) => m[1])
  assert.equal(listed.length, scripts.length)
  assert.ok(listed.length > 120)
  for (const path of listed) assert.equal((await get(path)).status, 200, path)
  assert.ok(!scripts.some((s) => s.includes('/people/b_')), 'files fetched later are not listed')
  // A returning guest keeps the cookie and only checks the page.
  const cookie = home.headers['set-cookie'][0].split(';')[0]
  assert.equal((await get('/', { cookie })).headers['cache-control'], 'no-cache')
})
test('nothing outside the game folder can be read', async () => {
  const { name } = await build()
  for (const path of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', `/v/${name}/../../../server/index.js`, `/v/${name}/%2e%2e/%2e%2e/server/index.js`, '/v/' + name + '/', '/three', '/vendor/other.js', '/server/index.js', '/package.json'])
    assert.equal((await get(path)).status, 404, path)
  assert.equal(locate('/../server/index.js'), null)
})
test('the opening film is streamed in ranges, never packed, and checked by tag', async (t) => {
  const film = 'client/assets/arrival.mp4'
  if (!existsSync(film)) return t.skip('no film in this checkout')
  const bytes = readFileSync(film), br = { 'accept-encoding': 'br, gzip' }
  const part = await get('/assets/arrival.mp4', { ...br, range: 'bytes=100-199' })
  assert.equal(part.status, 206)
  assert.equal(part.headers['content-encoding'], undefined)
  assert.equal(part.headers['content-range'], 'bytes 100-199/' + bytes.length)
  assert.deepEqual(part.body, bytes.subarray(100, 200))
  assert.equal(part.headers['cache-control'], 'no-cache')
  assert.equal(part.headers['x-content-type-options'], 'nosniff')
  const tag = part.headers.etag
  assert.equal((await get('/assets/arrival.mp4', { 'if-none-match': tag })).status, 304)
  const stale = await get('/assets/arrival.mp4', { range: 'bytes=0-1', 'if-range': '"an older copy"' })
  assert.equal(stale.status, 200)
  assert.equal(stale.body.length, bytes.length)
  assert.equal((await get('/assets/arrival.mp4', { range: 'bytes=0-1', 'if-range': tag })).status, 206)
  assert.ok((await get('/')).body.toString().includes('data-src="./assets/arrival.mp4"'))
})
test('every file is packed ahead of the first visitor', async () => {
  assert.ok((await warm()) > 200)
})
test('the link preview picture loads, with its full address when the host is known', async () => {
  const r = await get('/assets/share.jpg')
  assert.deepEqual([r.status, r.headers['content-type']], [200, 'image/jpeg'])
  process.env.PUBLIC_URL = 'https://play.example/'
  const html = (await get('/')).body.toString()
  delete process.env.PUBLIC_URL
  assert.ok(html.includes('content="https://play.example/assets/share.jpg"'))
})
