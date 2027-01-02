import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { types, valid } from '../server/validate.js'

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(dir + '/' + f).isDirectory() ? files(dir + '/' + f) : f.endsWith('.js') ? [dir + '/' + f] : []))
test('the server knows every kind of message the page sends', () => {
  const sent = new Set()
  for (const f of files('client').filter((f) => !/client\/(core|geo)\//.test(f)))
    for (const [, t] of readFileSync(f, 'utf8').matchAll(/\bsend\(\s*'(\w+)'/g)) sent.add(t)
  assert.ok(sent.size > 20, 'found only ' + sent.size)
  assert.deepEqual([...sent].filter((t) => !Object.hasOwn(types, t)), [])
})
test('a quiz answer is a yes, a no or a choice', () => {
  for (const value of [true, false, 0, 2]) assert.ok(valid({ t: 'answer', value }))
  for (const value of ['1', [1], {}]) assert.ok(!valid({ t: 'answer', value }))
})
