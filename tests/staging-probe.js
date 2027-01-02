import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { on, once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { test } from 'node:test'
import { WebSocket } from 'ws'
import { unpack } from '../client/core/wire.js'

const origin = 'https://campus-chaos-staging.example'

async function withServer(t, dataDir, check) {
  const server = spawn(process.execPath, ['server/index.js'], {
    cwd: new URL('../', import.meta.url),
    env: {
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: '0',
      DATA_DIR: dataDir,
      ALLOWED_ORIGINS: origin,
      WEATHER: 'off',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const exit = once(server, 'close')
  server.stderr.pipe(process.stderr, { end: false })
  const lines = createInterface({ input: server.stdout })
  let passed = false
  try {
    const earlyExit = exit.then(([code, signal]) => {
      throw new Error(`Server exited before listening (${signal || code})`)
    })
    const [line] = await Promise.race([once(lines, 'line', { signal: t.signal }), earlyExit])
    const port = /^Campus Chaos • http:\/\/localhost:(\d+)$/.exec(line)?.[1]
    assert.ok(port, 'The server must announce its loopback port')
    await check(`http://127.0.0.1:${port}`, `ws://127.0.0.1:${port}/play`)
    passed = true
  } finally {
    lines.close()
    server.kill('SIGTERM')
    const force = setTimeout(() => server.kill('SIGKILL'), 5000).unref()
    try {
      const status = await exit
      if (passed) assert.deepEqual(status, [0, null], 'Server should exit cleanly on SIGTERM')
    } finally {
      clearTimeout(force)
    }
  }
}

function dial(t, url, requestOrigin, cookie) {
  const headers = cookie ? { Cookie: cookie } : undefined
  const socket = new WebSocket(url, { origin: requestOrigin, headers, handshakeTimeout: 5000 })
  // Waiters surface errors. Cleanup can also terminate a handshake that is still pending.
  socket.on('error', () => {})
  t.after(() => socket.terminate())
  return socket
}

async function joinCampus(t, url, cookie, profile) {
  const socket = dial(t, url, origin, cookie)
  await once(socket, 'open', { signal: t.signal })
  const inbox = on(socket, 'message', { signal: t.signal, close: ['close'] })
  const cache = {}
  const send = (message) => socket.send(JSON.stringify(message))
  async function receive(type, matches = () => true) {
    while (true) {
      const frame = await inbox.next()
      assert.ok(!frame.done, `Connection closed while waiting for ${type}`)
      const packet = JSON.parse(frame.value[0])
      if (packet.t === 'reject') throw new Error(packet.text)
      const message = packet.t === 'state' ? unpack(packet, cache) : packet
      if (message.t === type && matches(message)) return message
    }
  }
  send({ t: 'join', look: 0, ...profile })
  const welcome = await receive('welcome')
  assert.equal(welcome.saving, true)
  return { send, receive, welcome }
}

async function home(t, base) {
  const response = await fetch(base, { signal: t.signal })
  assert.equal(response.status, 200)
  const cookie = response.headers.get('set-cookie') ?? ''
  assert.ok(/^tempe_guest=[a-f0-9]{64}\.[\w-]{43};/.test(cookie), 'Page should issue a guest cookie')
  assert.ok(cookie.includes('; HttpOnly') && cookie.includes('; Secure') && cookie.includes('; SameSite=Lax'),
    'Guest cookie should have its production protections')
  return { cookie: cookie.split(';')[0], html: await response.text() }
}

test('production entry point serves the game, joins two guests and saves progress across a restart',
  { timeout: 30000 }, async (t) => {
    const dataDir = await mkdtemp(join(tmpdir(), 'campus-chaos-staging-'))
    try {
      let returningCookie, savedCash
      await withServer(t, dataDir, async (base, play) => {
        const health = await fetch(base + '/health', { signal: t.signal })
        assert.equal(health.status, 200)
        assert.equal(await health.text(), 'ok')

        const first = await home(t, base)
        const second = await home(t, base)
        assert.ok(first.cookie !== second.cookie, 'Each guest should have an independent cookie')
        returningCookie = first.cookie
        const scriptPath = first.html.match(/"(\/v\/[a-f0-9]{12}\/main\.js)"/)?.[1]
        assert.ok(scriptPath, 'Page should reference a versioned entry script')
        const script = await fetch(base + scriptPath, { signal: t.signal })
        assert.equal(script.status, 200)
        assert.match(script.headers.get('cache-control') ?? '', /\bimmutable\b/)
        assert.ok((await script.text()).length > 0)

        const refused = dial(t, play, 'https://other.example', first.cookie)
        await assert.rejects(once(refused, 'open', { signal: t.signal }), /Unexpected server response: 401/)

        // A browser sends its Secure cookie over public WSS. This local client forwards it explicitly.
        const host = await joinCampus(t, play, first.cookie, { name: 'Probe Host', private: true })
        const peer = await joinCampus(t, play, second.cookie, { name: 'Probe Guest', room: host.welcome.room })
        assert.equal(host.welcome.private, true)
        assert.equal(peer.welcome.room, host.welcome.room)
        assert.notEqual(peer.welcome.id, host.welcome.id)
        const together = await host.receive('state', (s) => s.count === 2)
        assert.ok(together.players.some((p) => p.id === peer.welcome.id))
        host.send({ t: 'chat', text: 'Hello from the staging probe' })
        const chat = await peer.receive('chat')
        assert.equal(chat.id, host.welcome.id)
        assert.equal(chat.text, 'Hello from the staging probe')
        host.send({ t: 'input', seq: 1, x: 1, y: 0 })
        await host.receive('state', (s) => s.me.seq === 1)

        host.send({ t: 'dress', key: 'hat', i: 4 })
        const dressed = await host.receive('state', (s) => s.me.hat === 4)
        savedCash = dressed.me.cash
        assert.equal(savedCash, together.me.cash - 45)
        assert.ok(dressed.me.owned.includes('hat-4'))
        // Keep the buyer connected through shutdown to cover an active guest.
      })

      await withServer(t, dataDir, async (_, play) => {
        const returning = await joinCampus(t, play, returningCookie, { name: 'Probe Host' })
        const restored = await returning.receive('state')
        assert.equal(restored.me.cash, savedCash)
        assert.equal(restored.me.hat, 4)
        assert.ok(restored.me.owned.includes('hat-4'))
      })
    } finally {
      await rm(dataDir, { recursive: true, force: true })
    }
  })
