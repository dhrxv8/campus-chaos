import test from 'node:test'
import assert from 'node:assert/strict'
import { missionHud, whereTo } from '../client/story-ui.js'

const mark = { x: 760, y: 1120, name: 'Roll call' }

test('a mission marker never points an arrow at the spot the player stands on', () => {
  for (const yaw of [0, 0.8, 2.4, -2.4])
    for (const off of [0, 0.2, 0.9]) assert.equal(whereTo({ x: mark.x + off, y: mark.y }, mark, yaw), 'Roll call · here')
})

test('a mission marker a few steps off still says which way and how far', () => {
  assert.equal(whereTo({ x: mark.x, y: mark.y + 1.5 }, mark, 0), '↑ Roll call · 3 m')
  assert.equal(whereTo({ x: mark.x, y: mark.y + 1.5, zone: 'hall' }, mark, 0), 'Roll call')
})

test('the mission panel draws for the scooter errand too', (t) => {
  const els = {}
  globalThis.document = { querySelector: (id) => (els[id] ??= { textContent: '', innerHTML: '', hidden: false }) }
  t.after(() => delete globalThis.document)
  const task = { i: 2, id: 'a', left: 60, done: 0, total: 1, mark: { ...mark, x: mark.x + 200 }, objective: 'Go' }
  missionHud({ me: { x: mark.x, y: mark.y, task }, yaw: 0 }, 0)
  assert.match(els['#questWhere'].textContent, /Roll call · \d+ m$/)
  assert.match(els['#questHelp'].textContent, /Too far to walk/)
})
