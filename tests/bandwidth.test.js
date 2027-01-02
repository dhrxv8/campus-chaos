import test from 'node:test'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { serving } from './serve.js'

test('snapshots travel compressed, at well under half their size', { timeout: 20000 }, async (t) => {
  const { play } = await serving(t)
  const ws = new WebSocket(play)
  t.after(() => ws.terminate())
  let raw = 0, frames = 0
  const opened = new Promise((resolve) => ws.once('upgrade', (res) => resolve(res.socket)))
  ws.once('open', () => ws.send(JSON.stringify({ t: 'join', name: 'Probe' })))
  const socket = await opened
  await new Promise((resolve) => ws.on('message', (data) => {
    raw += data.length
    if (++frames === 60) resolve()
  }))
  assert.match(ws.extensions, /permessage-deflate/)
  assert.ok(socket.bytesRead < raw / 2, socket.bytesRead + ' bytes on the wire for ' + raw)
})
