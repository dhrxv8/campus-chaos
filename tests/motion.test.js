import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { motion, clips } from '../client/three/motion.js'
import { bones as order } from '../client/three/people/motion-data.js'

const people = await Promise.all([0, 1, 2, 3, 4, 5, 6].map(async (n) => (await import(`../client/three/people/${n === 6 ? 't' : 'p'}${n}.js`)).default))
const person = people[Number(process.env.PERSON || 0)]
test('every body has the bones that emotes, mini games and vehicles move', () => {
  for (const p of people) {
    const names = p.meta.bones.map((b) => b[0])
    for (const n of ['spine', 'neck', ...['shoulder', 'elbow', 'hip', 'knee'].flatMap((k) => [k + '1', k + '-1'])]) assert.ok(names.includes(n), n)
  }
})

// The skeleton alone, as people.js builds it. `scale` makes a shorter or taller person.
function body(options, scale = 1) {
  const root = new T.Group(), bones = []
  for (const [name, parent, x, y, z] of person.meta.bones) {
    const b = new T.Bone()
    b.name = name; b.position.set(x, y, z).multiplyScalar(scale); b.userData.rest = b.position.clone()
    ;(parent < 0 ? root : bones[parent]).add(b); bones.push(b)
  }
  root.userData.bones = Object.fromEntries(bones.map((b) => [b.name, b]))
  const at = (n, x = 0, y = 0, z = 0) => root.userData.bones[n].localToWorld(new T.Vector3(x, y, z))
  root.updateMatrixWorld(true)
  const sole = at('ankle1').y, ball = root.userData.bones.toe1.position.y
  const soles = (k) => [at('ankle' + k, 0, -sole, -0.06), at('toe' + k, 0, -sole - ball, 0), at('toe' + k, 0, -sole - ball, 0.07)]
  const go = motion(root, { seed: 3, ...options })
  let t = 0
  const run = (state, seconds, each) => { for (let n = 0; n < Math.round(seconds * 60); n++) { t += 1 / 60; go.update(t, state); root.updateMatrixWorld(true); each?.(t) } }
  return { root, bones, at, soles, run, go }
}
const near = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 180 / Math.PI
const finite = (o) => { for (const b of o.bones) assert.ok([...b.quaternion.toArray(), ...b.position.toArray()].every(Number.isFinite) && Math.abs(b.quaternion.length() - 1) < 1e-3, b.name) }
const lowest = (o) => Math.min(...[1, -1].flatMap((k) => o.soles(k).map((p) => p.y)))

test('clips decode to unit rotations and loops close', () => {
  for (const c of Object.values(clips)) {
    for (let i = 0; i < c.q.length; i += 4) assert.ok(Math.abs(Math.hypot(...c.q.subarray(i, i + 4)) - 1) < 1e-3, c.name)
    if (!c.loop) continue
    const n = order.length * 4, q = (f, b) => new T.Quaternion().fromArray(c.q, f * n + b * 4)
    order.forEach((name, b) => {
      // The step over the seam is no larger than the steps the clip takes anyway, give or take a few degrees.
      let most = 0
      for (let f = 1; f < c.n; f++) most = Math.max(most, near(q(f, b), q(f - 1, b)))
      assert.ok(near(q(0, b), q(c.n - 1, b)) < most + 4, `${c.name} ${name} ${near(q(0, b), q(c.n - 1, b))} against ${most}`)
    })
  }
})
test('planted feet keep pace with the ground at every speed', () => {
  for (const style of [0, 1, 2, 3, 4, 5]) for (const [speed, scale] of [[1, 1], [1.6, 1], [1.6, 0.9], [2.32, 1], [3.5, 1], [5.52, 1.06]]) {
    const o = body({ style }, scale), slide = []
    o.run({ speed }, 1.5)
    let was
    o.run({ speed }, 3, () => {
      const now = [1, -1].map((k) => o.soles(k))
      if (was) now.forEach((p, k) => p.forEach((c, i) => { if (c.y < 0.012 && was[k][i].y < 0.012) slide.push((was[k][i].z - c.z) * 60 - speed) }))
      was = now
      assert.ok(lowest(o) > -0.02, `style ${style} sinks ${lowest(o)}`)
    })
    slide.sort((a, b) => a - b)
    const mid = slide[slide.length >> 1], off = slide.map(Math.abs).sort((a, b) => a - b)[Math.floor(slide.length * 0.8)]
    if (process.env.VERBOSE) console.log(style, speed, scale, 'median', mid.toFixed(3), 'p80', off.toFixed(3), slide.length)
    assert.ok(slide.length > 15, `style ${style} at ${speed} touches the ground`)
    assert.ok(Math.abs(mid) < 0.1 + speed * 0.06, `style ${style} at ${speed}: ${mid}`)
  }
})
test('standing and gesturing leave the feet where they are', () => {
  for (const emote of [0, 1, 3, 4, 5, 6, 7]) for (const look of emote === 7 ? [1, 2, 3, 4] : [0, 4]) {
    const o = body({ look }), from = {}
    o.run({ speed: 0, emote, look }, 1)
    for (const k of [1, -1]) from[k] = o.at('ankle' + k)
    let most = 0, prev = { 1: from[1], '-1': from[-1] }
    o.run({ speed: 0, emote, look }, 6, () => { for (const k of [1, -1]) { const p = o.at('ankle' + k); most = Math.max(most, p.distanceTo(prev[k]) * 60); prev[k] = p }; assert.ok(Math.abs(lowest(o)) < 0.02, `emote ${emote} ${lowest(o)}`) })
    if (process.env.VERBOSE) console.log('emote', emote, look, 'fastest ankle m/s', most.toFixed(3))
    assert.ok(most < 0.25, `emote ${emote} look ${look} slides ${most}`)
  }
})
test('every activity is finite, stays above ground and changes smoothly', () => {
  for (const look of [0, 1, 2, 3, 4, 5]) for (const scale of [0.9, 1.07]) {
    const o = body({ look }, scale)
    let was
    const each = (floor) => () => {
      finite(o)
      assert.ok(lowest(o) > floor - 0.022, `look ${look} at ${lowest(o)} ${now}`)
      const q = o.bones.map((b) => b.quaternion.clone())
      if (was) q.forEach((a, i) => assert.ok(near(a, was[i]) < (/emote (8|9|1.)/.test(now) ? 100 : 48), `${o.bones[i].name} jumps ${near(a, was[i])} look ${look} ${now}`))
      was = q
    }
    let now
    for (const emote of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 17, 19, 0]) { now = 'emote ' + emote; o.run({ speed: 0, emote, look }, 2.7, each(0)) }
    now = 'walk wave'; o.run({ speed: 1.6, emote: 1, look }, 1, each(0))
    now = 'cheer'; o.run({ speed: 0, cheer: true, look }, 5, each(0))
    now = 'run'; o.run({ speed: 5.5, look }, 1, each(0))
    now = 'stop'; o.run({ speed: 0, look }, 1, each(0))
    now = 'sit'; o.run({ speed: 0, sitting: true, look }, 3, each(0))
    for (const mode of [1, 2, 3, 4, 5, 6, 7, 8]) { now = 'mode ' + mode; o.run({ speed: 8, mode, look }, 2, each(0)) }
    now = 'jump'
    for (let a = 0; a < 0.74; a += 1 / 60) o.run({ speed: 0, lift: 4.905 * a * (0.74 - a), look }, 1 / 60, each(-9))
    o.run({ speed: 0, look }, 1, each(0))
  }
})
test('far people update less often but keep their pose', () => {
  const o = body({ style: 0 })
  o.run({ speed: 1.6, detail: 2 }, 1)
  const b = o.root.userData.bones.spine
  let changes = 0, prev = b.quaternion.clone()
  o.run({ speed: 1.6, detail: 2 }, 1, () => { if (near(prev, b.quaternion) > 1e-4) changes++; prev = b.quaternion.clone(); b.rotation.x += 0.5 })
  assert.ok(changes >= 8 && changes <= 60)
  assert.ok(near(prev, new T.Quaternion()) < 40, 'poses added afterwards do not pile up')
})
test('forty people are cheap', () => {
  const all = Array.from({ length: 40 }, (_, i) => body({ look: i % 6, seed: i }).go), state = { speed: 1.6, emote: 0, mode: 0, sitting: false, lift: 0 }
  for (let n = 0; n < 200; n++) for (const g of all) g.update(n / 60, state)
  const t = performance.now()
  for (let n = 200; n < 500; n++) for (const g of all) g.update(n / 60, state)
  const each = (performance.now() - t) / 300 / 40
  console.log('ms per person', each.toFixed(4))
  assert.ok(each < 0.25)
})
