import {SPAWN} from '../client/core/config.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Duplex } from 'node:stream'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { Hub } from '../server/hub.js'
import { respond } from '../server/static.js'
import { unpack } from '../client/core/wire.js'
function pair() {
  const streams = [0, 1].map(
    (i) =>
      new Duplex({
        read() {},
        write(chunk, encoding, done) {
          streams[1 - i].push(chunk)
          done()
        },
      }),
  )
  const opts = { autoPong: true, maxPayload: 65536, allowSynchronousEvents: true }
  const result = streams.map((s, i) => {
    const ws = new WebSocket(null, undefined, { autoPong: true })
    ws._isServer = Boolean(i)
    ws.setSocket(s, Buffer.alloc(0), opts)
    return ws
  })
  return result
}
test('real ws frames over paired memory streams, join, snapshots, input and chat', async () => {
  const h = new Hub(),
    [client, server] = pair(),
    cache = {}
  server.on('message', (m) => h.message(server, JSON.parse(m)))
  const next = async () => JSON.parse((await once(client, 'message'))[0])
  const first = next()
  client.send(JSON.stringify({ t: 'join', name: 'Student' }))
  assert.equal((await first).t, 'welcome')
  for (let j = 1; j < 4; j++) {
    const accepted = once(server, 'message')
    client.send(JSON.stringify({ t: 'input', seq: j, x: 1, y: 0 }))
    await accepted
    const read = next()
    h.tick()
    const state = unpack(await read, cache)
    assert.equal(state.me.seq, j)
    assert.ok(state.me.x > SPAWN.x)
    assert.ok(state.npcs.every((n) => n.kind))
    assert.ok(state.parked.length > 0)
  }
  const read = next()
  client.send(JSON.stringify({ t: 'chat', text: 'hey' }))
  assert.equal((await read).text, 'hey')
  h.leave(server)
  client.terminate()
  server.terminate()
})
test('all local JS imports and both Three.js dependencies are served', async () => {
  const queue = [
      '/',
      '/style.css',
      '/main.js',
      '/vendor/three.module.min.js',
      '/vendor/three.core.min.js',
      '/health',
    ],
    seen = new Set()
  while (queue.length) {
    const url = queue.shift()
    if (seen.has(url)) continue
    seen.add(url)
    let body,
      status = 200
    await respond(
      { url },
      { writeHead: (n) => (status = n), setHeader: () => {}, end: (s) => (body = s) },
    )
    assert.equal(status, 200, url)
    assert.ok(body.length)
    if (url.endsWith('.js')) {
      for (const m of body.toString().matchAll(/from\s*['"](\.[^'"]+)['"]/g))
        queue.push(new URL(m[1], 'http://localhost' + url).pathname)
    }
  }
  assert.ok(seen.size >= 22)
})
