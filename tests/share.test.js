import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { roomLink, brag, missionBrag, gameBrag } from '../client/camera.js'

const file = (p) => new URL('../client/' + p, import.meta.url)
const set = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })

test('the page carries share tags and a real 1200x630 picture under 200 KB', () => {
  const head = readFileSync(file('index.html'), 'utf8').split('</head>')[0]
  for (const tag of ['name="description"', 'og:title', 'og:description', 'og:image', 'twitter:card', 'rel="icon" href="data:image/svg']) assert.ok(head.includes(tag), tag)
  const jpg = readFileSync(file('assets/share.jpg'))
  assert.ok(statSync(file('assets/share.jpg')).size < 200 * 1024)
  let i = 2
  while (![0xc0, 0xc2].includes(jpg[i + 1])) i += 2 + jpg.readUInt16BE(i + 2)
  assert.deepEqual([jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)], [1200, 630])
})
test('a shared line carries the room, copies when it cannot share, and keeps private codes home', async () => {
  set('location', new URL('https://game.example/?flat=1&party=secret'))
  assert.equal(roomLink({ online: true, room: 'ABCD' }), 'https://game.example/?room=ABCD')
  assert.equal(roomLink({ online: true, room: 'ABCD', private: true }), 'https://game.example/')
  assert.equal(roomLink({ online: false }), 'https://game.example/')
  const sent = []
  set('navigator', { share: async (d) => sent.push(d) })
  await brag(missionBrag('Be On Time', 'A'), { online: true, room: 'ABCD' })
  assert.match(sent[0].text, /Be On Time/)
  assert.equal(sent[0].url, 'https://game.example/?room=ABCD')
  set('navigator', { clipboard: { writeText: async (t) => sent.push(t) } })
  set('document', { querySelector: () => null })
  set('window', { prompt: (_, t) => sent.push(t) })
  await brag(gameBrag('Cup Pong'), { online: false }).catch(() => {})
  assert.match(sent[1], /Cup Pong.* https:\/\/game\.example\/$/)
})
