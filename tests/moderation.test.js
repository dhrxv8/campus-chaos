import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Hub } from '../server/hub.js'
import { moderation } from '../server/moderation.js'
import { admin } from '../server/admin.js'
import { rude, staffish } from '../client/core/safety.js'
import { TICK } from '../client/core/config.js'

const client = (hub, identity, ip = identity, name = identity) => {
  const msgs = [], ws = { msgs, identity, readyState: 1, bufferedAmount: 0, send: (s) => msgs.push(JSON.parse(s)), close: () => hub.leave(ws) }
  hub.message(ws, { t: 'join', name }, ip)
  ws.p = hub.sessions.get(ws)?.p
  return ws
}
const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'chaos-mod-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
const heard = (ws) => ws.msgs.filter((m) => m.t === 'chat').map((m) => m.text)

test('reports are stored, and three different addresses mute the player', async (t) => {
  const dir = temp(t), mod = moderation(dir), hub = new Hub(undefined, undefined, undefined, { mod })
  const troll = client(hub, 'troll'), a = client(hub, 'ann'), b = client(hub, 'bob'), twin = client(hub, 'bobtoo', 'bob'), c = client(hub, 'cat')
  const report = (ws) => hub.message(ws, { t: 'report', id: troll.p.id, why: 'messages' })
  hub.message(troll, { t: 'chat', text: 'first words', global: true })
  for (const ws of [a, b, twin]) report(ws)
  assert.equal(mod.muted('troll'), false, 'two addresses are not enough')
  report(c)
  assert.ok(mod.muted('troll'))
  hub.frame += 30 * TICK
  troll.p.nextChat = 0
  hub.message(troll, { t: 'chat', text: 'second words', global: true })
  hub.message(troll, { t: 'voice', on: true })
  assert.deepEqual(heard(a), ['first words'])
  assert.ok(!troll.p.voice)
  await mod.persist()
  const stored = JSON.parse(readFileSync(join(dir, 'reports.json'), 'utf8'))
  assert.equal(stored.length, 4)
  assert.equal(stored[0].key, 'troll')
  assert.deepEqual(stored[0].said, ['first words'])
})
test('a ban ends the connection, holds after a restart and can be lifted', (t) => {
  const dir = temp(t), mod = moderation(dir), hub = new Hub(undefined, undefined, undefined, { mod })
  const troll = client(hub, 'troll')
  assert.equal(hub.ban('troll', 'spam'), 1)
  assert.ok(!hub.sessions.has(troll))
  mod.flush()
  const again = new Hub(undefined, undefined, undefined, { mod: moderation(dir) })
  assert.equal(client(again, 'troll').msgs[0].t, 'reject')
  assert.ok(again.moderation.unban('troll'))
  assert.equal(client(again, 'troll').msgs[0].t, 'welcome')
})
test('names are not shared and nobody passes for staff', () => {
  const hub = new Hub()
  const names = ['Ann', 'ann', 'Аnn', 'Campus Moderator', 'admin', 'Adm1n', 'Badminton fan', 'Modern Art'].map((n, i) => client(hub, 'g' + i, 'g' + i, n).p.name)
  assert.deepEqual(names, ['Ann', 'ann 2', 'Аnn 3', 'Guest', 'Guest', 'Guest', 'Badminton fan', 'Modern Art'])
  assert.ok(!staffish('Modesto') && staffish('mod') && staffish('STAFF bob'))
})
test('look-alike letters do not get past the word filter', () => {
  for (const text of ['k\u0456ll yourself', 'kill y\u043eurself', 'sh\u0456t']) assert.ok(rude(text), text)
  for (const text of ['\u043f\u0440\u0438\u0432\u0435\u0442', 'class is in session', 'caf\u00e9 at noon']) assert.ok(!rude(text), text)
})
test('the admin routes are off without a token and refuse a wrong one', () => {
  const hub = new Hub(), ask = (route, path, { method = 'GET', token } = {}) => {
    const out = {}
    const hit = route({ url: path, method, headers: token ? { authorization: 'Bearer ' + token } : {}, socket: { remoteAddress: '203.0.113.2' } },
      { writeHead: (status) => (out.status = status), end: (body) => (out.body = JSON.parse(body)) })
    return hit ? out : null
  }
  const token = 'a-long-operator-token'
  assert.equal(ask(admin(hub, undefined), '/admin/reports', { token }), null)
  assert.equal(ask(admin(hub, 'short'), '/admin/reports', { token: 'short' }), null)
  const route = admin(hub, token)
  assert.equal(ask(route, '/admin/reports', { token: 'wrong' }).status, 401)
  assert.equal(ask(route, '/admin/ban?key=troll', { method: 'POST', token }).body.banned, 'troll')
  assert.ok('troll' in ask(route, '/admin/reports', { token }).body.bans)
  assert.equal(ask(route, '/admin/unban?key=troll', { method: 'POST', token }).body.unbanned, true)
  for (let i = 0; i < 10; i++) ask(route, '/admin/reports', { token: 'wrong' })
  assert.equal(ask(route, '/admin/reports', { token }).status, 429)
})
