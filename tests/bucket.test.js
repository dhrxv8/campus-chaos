import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Game } from '../client/core/game.js'
import { blocked, sites } from '../client/core/world.js'
import { arrival, card, cards, spots } from '../client/core/facts.js'
import { errandDay, errandOf, errands, items, level, levelAt, pointsFor, restore, spotOf, streakOf, suggest, total, vehicleLevels } from '../client/core/bucket.js'
import { jokes, mood, readWeather, weatherLine, heatRate } from '../client/core/weather.js'
import { pack, unpack } from '../client/core/wire.js'
import { load, parse, weather } from '../server/weather.js'
import { profiles } from '../server/identity.js'
import { aim } from '../client/three/weather.js'
function setup(n = 1) {
  const log = [], g = new Game((p, m) => log.push({ to: p.id, ...m }))
  const all = Array.from({ length: n }, (_, k) => g.add('p' + k, { name: 'P' + k }))
  // Today's errand is already done, so the money and aura these tests count never depend on the date.
  for (const q of all) q.list.daily = { day: errandDay(), streak: 1 }
  const put = (p, spot) => Object.assign(p, { x: spot.x, y: spot.y, vx: 0, vy: 0, zone: '' })
  const tick = (sec = 0.6) => { for (let k = 0; k < Math.round(sec * 20); k++) g.tick(0.05) }
  return { g, all, p: all[0], log, put, tick, act: (p, t, a = {}) => g.action(p, { t, ...a }), sent: (t) => log.filter((m) => m.t === t) }
}
const done = (p, id) => p.list.done.includes(id)
test('every place card opens where you can stand, with a line that fits the card', () => {
  assert.ok(cards.size > 150)
  for (const s of spots) assert.ok(arrival(s), s.id)
  for (const c of cards.values()) {
    assert.ok(!blocked(c), c.id + ' marker is on open ground')
    assert.equal(arrival(c)?.id, c.id, c.id + ' is reachable at its own marker')
    for (let i = 0; i < c.lines.length; i++) {
      const { text } = card(c.id, i)
      assert.ok(text.length > 3 && text.length < 125 && !/[!]|\u2014/.test(text[0]), text)
    }
  }
})
test('a place greets you once, not every time you shuffle at its edge', () => {
  const { p, put, tick, sent, log } = setup()
  const a = cards.get('gammage')
  put(p, a); tick()
  assert.equal(sent('arrive').length, 1)
  assert.equal(sent('arrive')[0].first, true)
  for (let i = 0; i < 12; i++) { put(p, { x: a.x, y: a.y + (i % 2 ? 11 : 13) }); tick() }
  put(p, sites.lake); tick(); put(p, a); tick()
  assert.equal(sent('arrive').filter((m) => m.id === 'gammage').length, 1)
  tick(610); put(p, sites.lake); tick(); log.length = 0; put(p, a); tick()
  assert.equal(sent('arrive')[0].first, false)
})
test('no card interrupts a mission, and the place still counts afterwards', () => {
  const { p, put, tick, sent, act, g } = setup()
  g.weather = readWeather({ f: 112 })
  tick(1)
  act(p, 'start', { i: 2 })
  put(p, sites.hayden); tick(60)
  assert.equal(sent('arrive').filter((m) => m.id === 'hayden').length, 0)
  assert.equal(sent('weather').length, 0)
  act(p, 'leaveTask'); tick()
  assert.ok(p.list.seen.includes('hayden') && done(p, 'see-hayden'))
})
test('list items are complete, reachable and unique, and levels follow the points', () => {
  assert.equal(new Set(items.map((a) => a.id)).size, items.length)
  for (const a of items) {
    assert.ok(a.points > 0 && a.points <= 250 && a.name && a.how, a.id)
    assert.ok(Object.keys(a.rule).length, a.id)
    if (a.site) assert.ok(!blocked(spotOf(a)), a.id)
    if (a.rule.see) assert.ok(cards.has(a.rule.see), a.id)
  }
  for (let l = 1; l < 14; l++) {
    assert.equal(levelAt(pointsFor(l)), l)
    if (l > 1) assert.equal(levelAt(pointsFor(l) - 1), l - 1)
  }
})
test('traditions and campus life tick off by doing them, and pay aura once', () => {
  const { g, p, put, tick, act } = setup(), paid = []
  g.aura = (q, r) => paid.push(r)
  put(p, cards.get('hill'))
  for (let i = 0; i < 5; i++) act(p, 'action')
  assert.ok(!done(p, 'paint'))
  act(p, 'action')
  assert.ok(done(p, 'paint'))
  act(p, 'action')
  put(p, sites.stadium)
  act(p, 'emote', { i: 2 })
  assert.ok(!done(p, 'forks'))
  act(p, 'emote', { i: 3 })
  assert.ok(done(p, 'forks'))
  for (let i = 0; i < 7; i++) { p.energy = 90; act(p, 'jump'); act(p, 'jump'); tick(1) }
  assert.ok(done(p, 'pushups'))
  // Buying food without money is not eating.
  p.cash = 2
  put(p, sites.taco); p.zone = 'taco'
  act(p, 'action')
  assert.ok(!done(p, 'taco'))
  tick(2); p.cash = 50; act(p, 'action')
  assert.ok(done(p, 'taco'))
  p.zone = 'hayden'; tick(2); act(p, 'action'); p.gpa = 4
  act(p, 'study', {})
  assert.ok(!done(p, 'study'), 'an empty answer is not a right answer')
  tick(2); act(p, 'action'); act(p, 'study', { value: p.quiz.answer })
  assert.ok(done(p, 'study'))
  assert.equal(new Set(paid.map((r) => r.key)).size, paid.length)
  assert.equal(paid.reduce((n, r) => n + r.amount, 0), total(p.list))
  assert.equal(level(p), levelAt(total(p.list)))
})
test('Palm Walk counts end to end on foot, not in pieces or on wheels', () => {
  const { p, put, tick } = setup(), walk = (from, to) => { for (let y = from; from < to ? y <= to : y >= to; y += from < to ? 15 : -15) { put(p, { x: 877, y }); tick() } }
  walk(1200, 1335); walk(1335, 1200)
  put(p, { x: 700, y: 1200 }); tick()
  walk(1200, 950)
  assert.ok(!done(p, 'palmwalk'))
  walk(950, 1340)
  assert.ok(done(p, 'palmwalk'))
})
test('missions, the patrol, friends and quiet moments report to the list', () => {
  const { g, all: [p, q], put, tick, act } = setup(2)
  act(p, 'start', { i: 0 }); put(p, sites.hall); tick()
  assert.ok(done(p, 'mission') && !done(p, 'flop'))
  act(p, 'start', { i: 0 }); put(p, sites.lake); g.runs.get(p.task.id).left = 0.01; tick()
  assert.ok(done(p, 'flop'))
  put(p, sites.palm); put(q, sites.palm)
  act(p, 'friend', { id: q.id }); act(q, 'friend', { id: p.id }); tick()
  assert.ok(done(p, 'friend') && done(q, 'friend'))
  put(p, sites.CHAPL); tick(10); assert.ok(!done(p, 'quiet')); tick(7); assert.ok(done(p, 'quiet'))
})
test('the list survives a save, and a damaged save cannot invent progress', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bucket-')), { p, put, tick } = setup()
  const a = profiles(dir)
  a.attach('guest', p)
  put(p, sites.main); tick(); a.flush()
  put(p, sites.gammage); tick(); a.flush()
  const again = setup().p
  profiles(dir).attach('guest', again)
  assert.deepEqual(again.list.seen.filter((id) => ['main', 'gammage'].includes(id)), ['main', 'gammage'])
  assert.equal(total(again.list), total(p.list))
  const bad = restore({ done: ['see-main', 'see-main', 'nope', 7], seen: 'x', rides: [1, 9], n: { paint: 99, pushups: 3, constructor: 2 } })
  assert.deepEqual(bad, { done: ['see-main'], seen: [], rides: [1], n: { pushups: 3 }, daily: { day: 0, streak: 0 } })
  assert.deepEqual(restore(undefined).done, [])
  assert.ok(suggest(p.list, p))
})
test('progress and weather travel once, and nobody receives another player’s list', () => {
  const { g, all: [p], tick } = setup(2)
  g.weather = readWeather({ f: 70, text: 'Clear' })
  tick()
  const cache = {}, first = pack(g.snapshot(p), cache), second = pack(g.snapshot(p), cache)
  assert.ok(first.bucket && first.weather && !('bucket' in second) && !('weather' in second))
  assert.ok(!('list' in first.me) && !JSON.stringify(first.players).includes('rides'))
  const mem = {}
  unpack(JSON.parse(JSON.stringify(first)), mem)
  assert.equal(unpack(JSON.parse(JSON.stringify(second)), mem).weather.f, 70)
})
const row = (min, c, more = {}) => ({ properties: { timestamp: new Date(Date.UTC(2026, 6, 1, 20, min)).toISOString(), temperature: { value: c }, textDescription: '', cloudLayers: [], presentWeather: [], windSpeed: { value: 16 }, ...more } })
test('the feed gives a real temperature with tenths, clouds and rain', () => {
  const now = Date.UTC(2026, 6, 1, 20, 58)
  const hot = parse({ features: [row(55, 43), row(51, 43.3, { textDescription: 'Mostly Clear', cloudLayers: [{ amount: 'FEW' }] }), row(50, null)] }, now)
  assert.equal(hot.f, 110)
  assert.equal(hot.cloud, 0.2)
  const wet = parse({ features: [row(51, 20, { textDescription: 'Light Rain', cloudLayers: [{ amount: 'SCT' }, { amount: 'OVC' }], presentWeather: [{ intensity: 'light', weather: 'rain' }] })] }, now)
  assert.deepEqual([wet.rain, wet.cloud, wet.storm, mood(wet)], [1, 1, false, 'rain'])
  const far = parse({ features: [row(51, 20, { textDescription: 'Thunderstorms in Vicinity', presentWeather: [{ intensity: null, weather: 'thunderstorms', inVicinity: true }] })] }, now)
  assert.equal(far.rain, 0)
  assert.equal(parse({ features: [row(1, 20)] }, now + 5 * 3600000), null)
  assert.equal(parse({}, now), null)
})
test('a dead feed leaves the game on its usual sunny day', async () => {
  const warn = console.warn
  console.warn = () => {}
  await load(async () => { throw Error('no network') })
  await load(async () => ({ ok: false, status: 503 }))
  console.warn = warn
  assert.equal(weather.now(), null)
  assert.equal(heatRate(null), 1)
  assert.deepEqual(aim(null), { shift: 0, grey: 0, dust: 0, haze: 1, rain: 0, wet: 0, dim: 1 })
  const dry = { cloud: 0.4, rain: 0, dust: false, fog: false, storm: false }
  assert.equal(aim(dry).wet, 0)
  assert.ok(aim({ ...dry, rain: 1 }).wet > 0.5 && aim({ ...dry, rain: 1, storm: true }).dim < aim({ ...dry, rain: 1 }).dim)
  for (const bad of [null, {}, { f: 'hot' }, { f: 900 }]) assert.equal(readWeather(bad), null)
})
test('110 degrees gets its joke, once in a while, with a new line each time', () => {
  const { g, p, tick, sent } = setup()
  g.weather = readWeather({ f: 110 })
  tick(30); assert.equal(sent('weather').length, 0)
  tick(15); assert.equal(sent('weather')[0].kind, '110')
  tick(900); assert.equal(sent('weather').length, 1)
  tick(1000); assert.equal(sent('weather').length, 2)
  const [a, b] = sent('weather').map((m) => weatherLine(m.kind, m.n, m.f))
  assert.notEqual(a, b)
  assert.match(a, /110°/)
  assert.ok(jokes[110].length >= 5)
  assert.ok(heatRate({ f: 110 }) > 1 && heatRate({ f: 55 }) === 0)
  assert.ok(done(p, 'hot'))
})
test('a vehicle can be kept for a level, and everything is open by default', () => {
  const { g, p, act, sent } = setup(), car = g.parked.find((v) => v.mode === 5)
  Object.assign(p, { x: car.x, y: car.y })
  vehicleLevels[5] = 2
  try {
    act(p, 'use')
    assert.equal(p.vehicle, 0)
    assert.match(sent('tip').at(-1).text, /level 2/)
    p.list.done.push('see-lake')
    act(p, 'use')
    assert.equal(p.vehicle, 5)
  } finally { delete vehicleLevels[5] }
})
test('one errand a day for everyone, paid once, with a streak that a missed day ends', () => {
  const noon = Date.UTC(2027, 0, 1, 19)
  assert.equal(errandDay(Date.UTC(2027, 0, 2, 6, 59)), errandDay(noon))
  assert.equal(errandDay(Date.UTC(2027, 0, 2, 7)), errandDay(noon) + 1)
  assert.equal(new Set(errands.map((a, k) => errandOf(k).id)).size, errands.length)
  const { g, p, put, tick, sent, log } = setup(), real = Date.now
  try {
    // A day whose errand is a place to visit.
    let day = errandDay()
    while (!errandOf(day).rule.see) day++
    Date.now = () => day * 86400000 + 19 * 3600000
    const visit = () => { put(p, sites.gym); tick(700); put(p, cards.get(errandOf(day).rule.see)); tick() }
    p.list.daily = { day: day - 1, streak: 2 }
    const cash = p.cash
    log.length = 0
    visit()
    assert.deepEqual(p.list.daily, { day, streak: 3 })
    assert.equal(p.cash, cash + 10)
    assert.equal(sent('bucket').filter((m) => m.id === 'daily').length, 1)
    visit()
    assert.equal(sent('bucket').filter((m) => m.id === 'daily').length, 1)
    assert.equal(streakOf(p.list, day + 1), 3)
    assert.equal(streakOf(p.list, day + 2), 0)
    assert.deepEqual(restore(JSON.parse(JSON.stringify(p.list))).daily, p.list.daily)
    assert.deepEqual(restore({ daily: { day: 'x', streak: -1 } }).daily, { day: 0, streak: 0 })
    assert.equal(g.players.size, 1)
  } finally { Date.now = real }
})
test('every errand can be done again by somebody who has finished the whole list', () => {
  for (const a of errands) {
    const { job, see, act, on } = a.rule
    assert.ok(job || see || act || on, a.id)
    assert.ok((act?.times || 1) === 1, a.id + ' is one step')
  }
})
