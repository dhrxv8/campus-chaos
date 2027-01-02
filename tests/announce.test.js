import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'

test('a campus event says which key or button to use, not "with 2"', () => {
  const news = [], g = new Game((p, m) => m.t === 'news' && news.push(m.text))
  g.add('a', { name: 'Ann' })
  for (let i = 0; i < 3; i++) {
    g.event = null
    g.nextEvent = g.time
    g.tick(0.05)
  }
  assert.equal(news.length, 3)
  assert.match(news[0], /Flash mob at .*! Press 2 to dance$/)
  assert.match(news[1], /! Press Space for a slice$/)
  assert.match(news[2], /! Press 1 to wave$/)
})

test('a finger is told to use the emote or the button instead of a key', async (t) => {
  globalThis.matchMedia = () => ({ matches: true })
  t.after(() => delete globalThis.matchMedia)
  const { plain } = await import('../client/ui.js')
  assert.equal(plain('Press 2 to dance'), 'Emote: Dance')
  assert.equal(plain('Press 1 to wave'), 'Emote: Wave')
  assert.equal(plain('Press Space for a slice'), 'Tap Act for a slice')
})

test('whoever starts a mission is not invited to join it', () => {
  const news = [], g = new Game((p, m) => m.t === 'news' && news.push(p.id))
  const a = g.add('a', { name: 'Ann' })
  g.add('b', { name: 'Bo' })
  g.action(a, { t: 'start', i: 6 })
  assert.deepEqual(news, ['b'])
})
