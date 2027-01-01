import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync, statSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { issue, visitor, profiles, useSecret } from '../server/identity.js'

const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'chaos-id-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
const req = (cookie, from = '203.0.113.1') => ({ headers: cookie ? { cookie } : {}, socket: { remoteAddress: from } })
const visit = (cookie, book, from) => {
  const headers = {}
  issue(req(cookie, from), { setHeader: (k, v) => (headers[k] = v) }, book)
  return headers['Set-Cookie']?.split(';')[0]
}
const player = (more) => ({ chapter: 0, look: 0, cash: 75, gpa: 3.2, score: 0, owned: [], ...more })

test('only a cookie the server signed names a guest, and the key outlives a restart', (t) => {
  const dir = temp(t)
  useSecret(dir)
  const cookie = visit(), id = visitor(req(cookie))
  assert.equal(id.length, 64)
  assert.equal(visit(cookie), undefined)
  assert.equal(statSync(join(dir, 'secret')).mode & 0o777, 0o600)
  assert.equal(visitor(req('tempe_guest=' + randomBytes(32).toString('hex'))), null)
  assert.equal(visitor(req(cookie.slice(0, -2) + (cookie.endsWith('AA') ? 'BB' : 'AA'))), null)
  useSecret(dir)
  assert.equal(visitor(req(cookie)), id)
})
test('an unsigned save from before moves over once', (t) => {
  const dir = temp(t), token = randomBytes(32).toString('hex')
  const id = createHash('sha256').update(token).digest('hex'), old = 'tempe_guest=' + token
  writeFileSync(join(dir, 'guests.json'), JSON.stringify([[id, player({ cash: 400 })]]))
  const book = profiles(dir), signed = visit(old, book)
  assert.equal(visitor(req(signed)), id)
  const p = player()
  assert.ok(book.attach(id, p))
  assert.equal(p.cash, 400)
  book.release(id, p)
  book.flush()
  // The browser has the signed cookie now, so the unsigned one is just another stranger.
  assert.notEqual(visitor(req(visit(old, profiles(dir)))), id)
})
test('new guests are limited per address', () => {
  let given = 0
  for (let i = 0; i < 200; i++) if (visit(undefined, undefined, '198.51.100.7')) given++
  assert.equal(given, 60)
  assert.ok(visit(undefined, undefined, '198.51.100.8'))
})
test('saves are capped and expire, and an unhurried write lands whole', async (t) => {
  const dir = temp(t)
  let day = 0
  const book = profiles(dir, { max: 20, clock: () => day * 86400000 })
  const add = (id, more) => {
    const p = player(more)
    book.attach(id, p)
    book.release(id, p)
  }
  add('keeper', { score: 50 })
  for (let i = 0; i < 60; i++, day++) add('idle' + i)
  await book.persist()
  const rows = () => JSON.parse(readFileSync(join(dir, 'guests.json'), 'utf8')).map(([id]) => id)
  assert.ok(rows().length <= 20)
  assert.ok(rows().includes('keeper'), 'progress outlasts empty visits')
  assert.ok(rows().includes('idle59') && !rows().includes('idle0'))
  day += 500
  profiles(dir, { clock: () => day * 86400000 }).flush()
  assert.deepEqual(rows(), [])
})
