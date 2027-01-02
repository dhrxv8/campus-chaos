import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import * as T from 'three'
import { cast } from '../client/core/story.js'
import { bodies } from '../client/core/bodies.js'
import { auraOutfits } from '../client/core/aura-rewards.js'
import { load, ready, person, lens } from '../client/three/people.js'
import { headwear } from '../client/three/gear.js'
import { npcPose } from '../client/core/npc-motion.js'
import { clips, SIT, STAND, BACK } from '../client/three/motion.js'
import { bones as order } from '../client/three/people/motion-data.js'
import { release, seatHeight } from '../client/three/geometry.js'
import { vehicle } from '../client/three/vehicles.js'
import { propStage } from '../client/three/props.js'

// The real packed bodies and the real animation, replacing only the browser's image decoder.
// Render checks in a browser decode the same WebP data.
const old = globalThis.Image, store = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
globalThis.Image = class {
  async decode() { assert.match(this.src.slice(0, 24), /^data:image\/webp;base64,/) }
}
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => 'high' } })
const models = await Promise.all(bodies.map((_, i) => load(i)))
if (old) globalThis.Image = old
else delete globalThis.Image
if (store) Object.defineProperty(globalThis, 'localStorage', store)
else delete globalThis.localStorage

const who = (body, more) => ({ look: body < 7 ? body : 0, body, id: 'npc0', hat: 0, extra: 0, pack: 4, ...more })
const need = ['hips', 'spine', 'chest', 'neck', 'head', ...['clavicle', 'shoulder', 'elbow', 'wrist', 'fingers', 'tips', 'thumb', 'hip', 'knee', 'ankle', 'toe'].flatMap((n) => [n + '1', n + '-1'])]
const skinned = (root) => root.children.filter((o) => o.isSkinnedMesh)

test('every body has the whole skeleton, unit weights, a human height and a moving face', () => {
  assert.equal(models.length, bodies.length)
  for (const [i, model] of models.entries()) {
    const [name, sex] = bodies[i]
    assert.ok(ready(i), name)
    assert.equal(model.sex, sex, name)
    assert.deepEqual(model.bones.map((b) => b[0]).sort(), [...need].sort(), name)
    const root = person(who(i))
    root.updateMatrixWorld(true)
    assert.ok(model.height > 1.5 && model.height < 2.05, name + ' is ' + model.height + ' m')
    const near = root.children.find((o) => o.userData.person)
    assert.deepEqual(Object.keys(near.morphTargetDictionary), ['blink', 'talk', 'smile', 'brow', 'lookX', 'lookY'])
    assert.equal(near.material.map.colorSpace, T.SRGBColorSpace)
    for (const mesh of skinned(root)) {
      const { index, attributes: { position, skinIndex, skinWeight } } = mesh.geometry
      assert.ok(index.count && !(index.count % 3))
      for (const id of index.array) assert.ok(id < position.count)
      for (let v = 0; v < position.count; v++) {
        const sum = skinWeight.getX(v) + skinWeight.getY(v) + skinWeight.getZ(v) + skinWeight.getW(v)
        assert.ok(Math.abs(1 - sum) < 0.001, name + ' weight ' + sum)
        for (let j = 0; j < 4; j++) assert.ok(skinIndex.getComponent(v, j) < model.bones.length)
      }
    }
    release(root)
  }
})

test('triangles and files stay within budget', () => {
  for (const [i, model] of models.entries()) {
    const [name] = bodies[i], tris = (k) => model.parts[k].index.count / 3
    assert.ok(tris('body') >= 5000 && tris('body') <= 10000, name + ' near ' + tris('body'))
    assert.ok(tris('mid') <= 2200, name + ' mid ' + tris('mid'))
    assert.ok(tris('lod') <= 550, name + ' far ' + tris('lod'))
    const size = statSync(new URL(`../client/three/people/b_${name}.js`, import.meta.url)).size
    assert.ok(size < 730e3, name + ' file ' + size)
  }
  assert.ok(statSync(new URL('../client/three/people/motion-data.js', import.meta.url)).size < 1e6)
})

test('the middle and far bodies are the near one with fewer triangles, and look like it', () => {
  for (const [i, model] of models.entries()) {
    const [name] = bodies[i], near = model.parts.body.attributes
    const head = model.bones.findIndex(([n]) => n === 'head'), onHead = (id) => near.skinIndex.getX(id) === head
    const box = ({ index }, pick = () => true) => {
      const out = new T.Box3(), at = new T.Vector3()
      for (const id of index.array) if (pick(id)) out.expandByPoint(at.fromBufferAttribute(near.position, id))
      return out
    }
    const apart = (a, b) => Math.max(a.min.distanceTo(b.min), a.max.distanceTo(b.max))
    // Height, reach and the shape of the head may not jump when someone steps back.
    for (const [level, most, against] of [['mid', 0.03, 0.025], ['lod', 0.05, 0.055]]) {
      const g = model.parts[level]
      for (const key of ['position', 'uv', 'skinIndex', 'skinWeight']) assert.equal(g.attributes[key], near[key], name + ' ' + level + ' has its own ' + key)
      assert.ok(apart(box(g), box(model.parts.body)) < most, name + ' ' + level + ' outline')
      assert.ok(apart(box(g, onHead), box(model.parts.body, onHead)) < most, name + ' ' + level + ' head')
      // A shoe that loses its ends is a point on the end of a leg.
      const shoe = (side) => (id) => /^(ankle|toe)/.test(model.bones[near.skinIndex.getX(id)][0]) && near.position.getX(id) * side > 0 && g.attributes.tint.getX(id) === 1
      for (const side of [1, -1]) {
        const full = box(model.parts.body, shoe(side)).getSize(new T.Vector3()), kept = box(g, shoe(side)).getSize(new T.Vector3())
        assert.ok(kept.x > full.x * 0.75 && kept.z > full.z * 0.85, name + ' ' + level + ' shoe is ' + (kept.x / full.x).toFixed(2) + ' as wide, ' + (kept.z / full.z).toFixed(2) + ' as long')
      }
      // A normal that faces away from its own triangle shades it dark: the fold of a hem did, across a whole panel.
      const corner = [new T.Vector3(), new T.Vector3(), new T.Vector3()], sum = new T.Vector3(), one = new T.Vector3()
      let wrong = 0, all = 0
      for (let j = 0; j < g.index.count; j += 3) {
        const ids = [0, 1, 2].map((k) => g.index.getX(j + k))
        if (g.attributes.tint.getX(ids[0]) !== 1) continue
        all++
        sum.set(0, 0, 0)
        for (const [k, id] of ids.entries()) { corner[k].fromBufferAttribute(near.position, id); sum.add(one.fromBufferAttribute(g.attributes.normal, id)) }
        if (corner[1].sub(corner[0]).cross(corner[2].sub(corner[0])).dot(sum) < 0) wrong++
      }
      assert.ok(wrong / all < against, name + ' ' + level + ' shades ' + wrong + ' of ' + all + ' from behind')
    }
  }
})

test('near, middle and far levels take turns, and the face moves up close', () => {
  const root = person(who(0)), [near, mid, far] = skinned(root)
  lens.set(0, 1.6, 2)
  root.userData.glad = true
  for (let j = 1; j <= 36; j++) root.userData.animate(j / 24, 0, 0, 0)
  assert.ok(near.visible && !mid.visible && !far.visible)
  assert.ok(near.morphTargetInfluences[2] > 0.5)
  lens.z = 14
  root.userData.animate(2, 1, 0, 0)
  assert.ok(!near.visible && mid.visible)
  lens.z = 32
  for (let j = 0; j < 4; j++) root.userData.animate(2.1 + j / 24, 1, 0, 0)
  assert.ok(!mid.visible && far.visible)
  lens.set(0, -1e4, 0)
  release(root)
})

test('a bag and a hat stay on from across the lawn, in fewer triangles', () => {
  const root = person(who(1, { npc: true, pack: 1, hat: 3, extra: 1 })), gear = root.children.filter((o) => o.userData.gear)
  const worn = (away) => {
    lens.set(0, 1.6, away)
    for (let j = 0; j < 8; j++) root.userData.animate(away + j / 24, 1, 0, 0)
    const box = new T.Box3(), at = new T.Vector3()
    let triangles = 0
    for (const { visible, geometry } of gear) {
      if (!visible) continue
      triangles += geometry.index.count / 3
      for (let v = 0; v < geometry.attributes.position.count; v++) box.expandByPoint(at.fromBufferAttribute(geometry.attributes.position, v))
    }
    return { box, triangles }
  }
  const near = worn(2)
  for (const away of [14, 32]) {
    const { box, triangles } = worn(away)
    assert.ok(Math.max(box.min.distanceTo(near.box.min), box.max.distanceTo(near.box.max)) < 0.03, 'the outline changes at ' + away + ' m')
    assert.ok(triangles < near.triangles * 0.4, triangles + ' of ' + near.triangles + ' triangles at ' + away + ' m')
  }
  lens.set(0, -1e4, 0)
  release(root)
})

test('all a student carries is one draw, and spectacle frames are left off from far away', () => {
  const root = person(who(1, { npc: true, pack: 0, hat: 0, extra: 1 })), gear = root.children.filter((o) => o.userData.gear)
  assert.equal(gear.length, 2, 'one piece up close and one for further off')
  for (const [away, frames] of [[2, true], [14, true], [32, false], [14, true]]) {
    lens.set(0, 1.6, away)
    for (let j = 0; j < 8; j++) root.userData.animate(away + j / 24, 1, 0, 0)
    const [shown, ...more] = gear.filter((o) => o.visible)
    assert.ok(shown && !more.length, 'one draw at ' + away + ' m')
    const { drawRange, index } = shown.geometry
    assert.equal(Math.min(drawRange.count, index.count) === index.count, frames, 'frames at ' + away + ' m')
  }
  lens.set(0, -1e4, 0)
  release(root)
})

// Heel, ball and toe tip of one shoe, in the world. Measured from the standing pose the scan came in.
function soles(root, model) {
  const at = Object.fromEntries(model.bones.map((b) => [b[0], b.slice(5, 8)]))
  return (k) => {
    const ankle = root.userData.bones['ankle' + k], toe = root.userData.bones['toe' + k], h = at['ankle' + k][1], b = at['toe' + k][1]
    return [ankle.localToWorld(new T.Vector3(0, -h, -0.06)), toe.localToWorld(new T.Vector3(0, -b, 0)), toe.localToWorld(new T.Vector3(0, -b, 0.07))]
  }
}

test('steps match the ground at walking, jogging and sprinting pace: a planted foot stays put', () => {
  for (const body of [0, 1, 2, 3, 4, 5, 15]) for (const speed of [1.4, 3, 6.6]) {
    const root = person(who(body)), points = soles(root, models[body]), stance = {}
    let worst = 0, stances = 0
    for (let f = 0; f < 360; f++) {
      const t = f / 60
      root.position.z = speed * t
      root.updateMatrixWorld(true)
      root.userData.animate(t, speed / 1.6, 0, 0)
      root.updateMatrixWorld(true)
      if (f < 150) continue
      for (const k of [1, -1]) {
        const p = points(k), low = p[0].y <= p[1].y && p[0].y <= p[2].y ? 0 : p[1].y <= p[2].y ? 1 : 2, s = stance[k]
        if (p[low].y > 0.006) { delete stance[k]; continue }
        // Rolling from heel to toe moves the point of contact; each point is followed on its own.
        if (s?.low === low) worst = Math.max(worst, Math.hypot(p[low].x - s.from.x, p[low].z - s.from.z))
        else { stance[k] = { low, from: p[low].clone() }; stances++ }
      }
    }
    assert.ok(stances > 4, bodies[body][0] + ' never lands at ' + speed)
    assert.ok(worst < 0.03, `${bodies[body][0]} slides ${(worst * 100).toFixed(1)} cm at ${speed} m/s`)
    release(root)
  }
})

test('feet rest on slopes and cross-slopes', () => {
  for (const [gx, gz] of [[0.25, 0], [-0.25, 0], [0, 0.2], [0, -0.2]]) for (const body of [0, 3, 6]) {
    const root = person(who(body)), points = soles(root, models[body])
    root.userData.ground = (x, z) => gx * x + gz * z
    for (let f = 0; f < 90; f++) {
      root.userData.animate(f / 60, 0, 0, 0)
      root.updateMatrixWorld(true)
    }
    for (const k of [1, -1]) {
      const gap = Math.min(...points(k).map((p) => p.y - (gx * p.x + gz * p.z)))
      assert.ok(Math.abs(gap) < 0.02, `${bodies[body][0]} foot ${k} is ${(gap * 100).toFixed(1)} cm off a ${gx},${gz} slope`)
    }
    release(root)
  }
})

// Bones rest straight with identity rotations, so a local rotation is the joint's own angle.
const down = new T.Vector3(), q = new T.Quaternion(), DEG = Math.PI / 180
const most = { spine: 60, chest: 50, neck: 65, head: 55, knee: 160, elbow: 155, wrist: 95, hip: 140, ankle: 70, toe: 75 }
function human(quat, name, where) {
  const joint = name.replace(/-?1$/, '')
  if (!most[joint]) return
  q.copy(quat)
  // How far the bone below the joint has swung; rolling about its own length is not a bend.
  const along = joint === 'toe' ? down.set(0, 0, 1) : down.set(0, /spine|chest|neck|head/.test(joint) ? 1 : -1, 0)
  const was = along.clone(), angle = along.applyQuaternion(q).angleTo(was) / DEG
  assert.ok(angle <= most[joint], `${where}: ${name} bent ${angle.toFixed(0)} degrees`)
  // Knees fold back and elbows forward, never the other way.
  if (joint === 'knee') assert.ok(along.z < 0.22, `${where}: ${name} bends forwards`)
  if (joint === 'elbow') assert.ok(along.z > -0.22, `${where}: ${name} bends backwards`)
}

// The lowest cloth under the thighs and the lowest point of the shoes, in the drawn mesh.
function contact(root, model) {
  root.updateMatrixWorld(true)
  const near = root.children.find((o) => o.userData.person), { position, tint, skinIndex } = near.geometry.attributes
  const bone = model.bones.map((b) => b[0]), at = new T.Vector3(), front = root.userData.bones.hips.position.z + 0.08
  near.skeleton.update()
  let seat = Infinity, shoes = Infinity
  for (let i = 0; i < position.count; i++) {
    if (tint.getX(i) !== 1) continue
    const name = bone[skinIndex.getX(i)]
    if (!/^(hip|knee|ankle|toe)-?1/.test(name)) continue
    const { y, z } = near.getVertexPosition(i, at)
    if (/ankle|toe/.test(name)) shoes = Math.min(shoes, y)
    else if (z < front) seat = Math.min(seat, y)
  }
  return { seat, shoes }
}
// A skirt or an open coat drapes over the edge of a seat instead of resting on it.
const draped = ['f03', 'f06', 'md01', 'fp02', 'sec']
test('everyone rests on the bench and on the grass, shoes at ground level', () => {
  lens.set(0, 1.6, 2)
  for (const [i, model] of models.entries()) {
    const root = person(who(i, { npc: i > 6 })), [name] = bodies[i]
    let frame = 0
    for (const pose of [true, 'grass', true]) {
      for (let j = 0; j < 60; j++) root.userData.animate(++frame / 30, 0, 0, 0, pose)
      const { seat, shoes } = contact(root, model), height = pose === 'grass' ? 0 : seatHeight
      if (!draped.includes(name)) assert.ok(Math.abs(seat - height) < 0.025, `${name} sits ${((seat - height) * 100).toFixed(1)} cm off ${pose === true ? 'the bench' : 'the grass'}`)
      assert.ok(Math.abs(shoes) < 0.02, `${name} has shoes at ${shoes.toFixed(3)} m`)
    }
    release(root)
  }
  lens.set(0, -1e4, 0)
})

test('sitting down and getting up move the body without a jump and keep the feet in place', () => {
  for (const i of [0, 3]) {
    const root = person(who(i)), { hips, 'ankle1': left } = root.userData.bones, was = new T.Vector3(), foot = new T.Vector3(), now = new T.Vector3()
    let slide = 0
    for (let f = 0; f < 60 * 6; f++) {
      const t = f / 60, sit = t > 1 && t < 3.5
      root.userData.animate(t, 0, 0, 0, sit)
      root.updateMatrixWorld(true)
      left.getWorldPosition(now)
      if (f) {
        assert.ok(hips.position.distanceTo(was) < 0.035, `hips jump ${(hips.position.distanceTo(was) * 100).toFixed(1)} cm at ${t.toFixed(2)} s`)
        slide = Math.max(slide, now.distanceTo(foot))
      }
      was.copy(hips.position); foot.copy(now)
      if (Math.abs(t - 1 - SIT) < 0.01) assert.ok(Math.abs(hips.position.z + BACK) < 0.03, 'not back on the seat after the clip')
    }
    assert.ok(Math.abs(hips.position.z) < 0.05, 'still behind the standing spot')
    assert.ok(slide < 0.02, `a foot slides ${(slide * 100).toFixed(1)} cm in one frame`)
    release(root)
  }
  assert.ok(STAND > 0.5)
})

test('no recorded clip takes a joint past what a person can do', () => {
  const quat = new T.Quaternion()
  for (const [name, clip] of Object.entries(clips)) for (let f = 0; f < clip.n; f++)
    order.forEach((bone, b) => human(quat.fromArray(clip.q, (f * order.length + b) * 4), bone, name + ' frame ' + f))
})

test('riding, jumping, sitting and emotes stay within human joints', () => {
  const run = (label, args, seconds = 4) => {
    const root = person(who(0))
    for (let f = 0; f < seconds * 30; f++) {
      const t = f / 30
      root.userData.animate(t, ...args(t))
      for (const b of root.children[0] ? Object.values(root.userData.bones) : []) {
        assert.ok(b.quaternion.toArray().every(Number.isFinite), label)
        human(b.quaternion, b.name, `${label} at ${t.toFixed(2)} s`)
      }
    }
    release(root)
  }
  for (let mode = 1; mode <= 8; mode++) run('mode ' + mode, () => [3, 0, mode, false, mode === 6 ? 1 : 0])
  for (let emote = 1; emote <= 15; emote++) run('emote ' + emote, () => [0, emote, 0])
  for (const hands of ['carry', 'reach', 'type']) run(hands, () => [0, 0, 0, false, 0, hands])
  run('sit', (t) => [0, 0, 0, t > 0.5 && t < 2.5])
  run('jump', (t) => [2, 0, 0, false, Math.max(0, 4.905 * (t - 1) * (1.74 - t))])
})

test('wardrobe colours reach the shirt, and hair dye only the hair', () => {
  const uniforms = (p) => {
    const root = person(p), u = {}
    root.children.find((o) => o.userData.person).material.onBeforeCompile({ uniforms: u, vertexShader: '', fragmentShader: '' })
    release(root)
    return u
  }
  for (const { index, color } of auraOutfits) {
    const u = uniforms({ look: 0, outfit: index })
    assert.deepEqual(u.shirt.value.toArray(), [...new T.Color(color).toArray(), 1])
    assert.equal(u.dye.value.w, 0)
    assert.equal(u.soles.value.w, 0)
  }
  assert.equal(uniforms({ look: 2, outfit: 1, dye: 3 }).dye.value.w, 1)
  // Named characters and officers keep the clothes they were scanned in.
  assert.equal(uniforms({ look: 1, outfit: 1, npc: true, kind: 'character' }).shirt.value.w, 0)
})

test('hats press the hair without touching the mesh others share', () => {
  for (const [look] of cast.entries()) {
    const model = models[look], before = model.parts.body.attributes.position.array.slice()
    for (const hat of [1, 3]) {
      const root = person({ look, hat, extra: 1, pack: 0 })
      const near = root.children.find((o) => o.userData.person)
      assert.notEqual(near.geometry, model.parts.body)
      assert.ok(near.geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(root.children.some((o) => o.userData.gear))
      release(root)
    }
    assert.deepEqual(model.parts.body.attributes.position.array, before)
  }
})

test('no hat goes over a hood, a headscarf or a uniform cap', () => {
  for (const [i, model] of models.entries()) {
    const [name] = bodies[i]
    assert.equal(headwear({ look: 0, hat: 1 }, model), ['m18', 'f06', 'sec'].includes(name) ? null : 'cap', name)
  }
})

test('backpack straps lie on the clothes and stay put when the head turns', () => {
  const ray = new T.Raycaster(), both = new T.MeshBasicMaterial({ side: T.DoubleSide })
  let all = 0, under = 0
  for (const [i, model] of models.entries()) {
    const [name] = bodies[i], root = person(who(i, { npc: true, pack: 0 }))
    const neck = model.bones.find(([n]) => n === 'neck')[6], cloth = new T.Mesh(model.parts.body, both)
    let seen = 0, sunk = 0, adrift = 0
    for (const { geometry } of root.children.filter((o) => o.userData.gear)) {
      const { position, skinIndex, skinWeight } = geometry.attributes
      for (let v = 0; v < position.count; v++) {
        for (let j = 0; j < 4; j++) if (skinWeight.getComponent(v, j) > 0.05) assert.doesNotMatch(model.bones[skinIndex.getComponent(v, j)][0], /^(head|neck)$/, name)
        const x = position.getX(v), y = position.getY(v), z = position.getZ(v)
        // The front of the chest, where the cloth faces forward.
        if (z < 0.04 || y > neck - 0.08 || y < neck - 0.3 || Math.abs(x) > 0.11) continue
        ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
        const hit = ray.intersectObject(cloth)[0]
        if (!hit) continue
        seen++
        if (z < hit.point.z - 0.01) sunk++
        if (z > hit.point.z + 0.03) adrift++
      }
    }
    release(root)
    // A headscarf hangs over the straps, as it would.
    if (name === 'f06') continue
    assert.ok(seen > 60, name + ': only ' + seen + ' strap points on the chest')
    assert.ok(adrift < seen * 0.05, name + ': ' + adrift + ' of ' + seen + ' strap points stand off the cloth')
    assert.ok(sunk < seen * 0.2, name + ': ' + sunk + ' of ' + seen + ' strap points are under the cloth')
    all += seen
    under += sunk
  }
  assert.ok(under < all * 0.05, under + ' of ' + all + ' strap points are under the cloth')
})

// How far each hand hangs from the trunk or leg beside it, in the drawn mesh. Negative is inside.
function handGaps(root, model) {
  root.updateMatrixWorld(true)
  const near = root.children.find((o) => o.userData.person), { position, skinIndex } = near.geometry.attributes
  near.skeleton.update()
  const name = model.bones.map((b) => b[0]), hands = { 1: [], '-1': [] }, body = []
  for (let i = 0; i < position.count; i++) {
    const bone = name[skinIndex.getX(i)], hand = bone.match(/^(?:wrist|fingers|tips|thumb)(-?1)$/)
    if (hand) hands[hand[1]].push(near.getVertexPosition(i, new T.Vector3()))
    else if (/^(hips|spine|chest|hip-?1|knee-?1)$/.test(bone)) body.push(near.getVertexPosition(i, new T.Vector3()))
  }
  return [1, -1].map((k) => {
    let gap = Infinity
    for (const p of hands[k]) {
      let edge = -Infinity
      for (const q of body) if (Math.abs(q.y - p.y) < 0.02 && Math.abs(q.z - p.z) < 0.025 && q.x * k > 0) edge = Math.max(edge, q.x * k)
      if (edge > -Infinity) gap = Math.min(gap, p.x * k - edge)
    }
    return gap
  })
}

// Standing at ease, before the first idle glance. Loose cloth may touch; broad bodies get more air.
const broad = ['sm04', 'sec']
test('resting hands hang beside the legs, never far out like a shop dummy and never inside', (t) => {
  const thumb = new T.Vector3(), finger = new T.Vector3()
  const random = Math.random
  t.after(() => { Math.random = random })
  for (const seed of [0.05, 0.37, 0.73]) for (const [i, model] of models.entries()) {
    Math.random = () => seed
    const [name] = bodies[i], root = person(who(i, { npc: i > 6 }))
    let f = 0
    for (let seconds = 1; seconds < 3.9; seconds += 0.4) {
      for (; f <= seconds * 30; f++) root.userData.animate(f / 30, 0, 0, 0)
      for (const gap of handGaps(root, model)) {
        assert.ok(gap > -0.02, `${name} has a hand ${(-gap * 100).toFixed(1)} cm inside the body at ${seconds.toFixed(1)} s`)
        assert.ok(gap < (broad.includes(name) ? 0.14 : 0.085), `${name} holds a hand ${(gap * 100).toFixed(1)} cm out at ${seconds.toFixed(1)} s`)
      }
    }
    const { bones } = root.userData
    for (const k of [1, -1]) {
      // The scan's thumb points forward and out; at rest it lies beside the first finger.
      thumb.set(0.06 * k, -0.84, 0.54).normalize().applyQuaternion(bones['thumb' + k].quaternion)
      finger.set(0, -1, 0).applyQuaternion(bones['fingers' + k].quaternion)
      assert.ok(thumb.angleTo(finger) < 35 * DEG, `${name} sticks out thumb ${k}: ${(thumb.angleTo(finger) / DEG).toFixed(0)} degrees`)
      const curl = (bones['fingers' + k].quaternion.angleTo(q.identity()) + bones['tips' + k].quaternion.angleTo(q)) / DEG
      assert.ok(curl > 20 && curl < 65, `${name} curls fingers ${k} by ${curl.toFixed(0)} degrees at rest`)
    }
    release(root)
  }
})

const still = (t) => {
  const random = Math.random
  Math.random = () => 0.37
  t.after(() => { Math.random = random })
}
const at = (root, name) => root.userData.bones[name].getWorldPosition(new T.Vector3())

test('a passer-by pose comes and goes without a snap and leaves the ordinary stance behind', (t) => {
  still(t)
  const posed = person(who(1, { npc: true })), plain = person(who(1, { npc: true }))
  const was = {}, quat = new T.Quaternion()
  let nodded = 0, worst = 0
  for (let f = 0; f < 60 * 7; f++) {
    const s = f / 60
    posed.userData.pose = s < 1 ? 0 : s < 2 ? npcPose.nod : s < 3 ? npcPose.explain : s < 4 ? npcPose.wave : s < 5 ? npcPose.recover : 0
    posed.userData.animate(s, 0, 0, 0)
    plain.userData.animate(s, 0, 0, 0)
    for (const b of Object.values(posed.userData.bones)) {
      if (was[b.name]) worst = Math.max(worst, b.quaternion.angleTo(was[b.name]) / DEG)
      else was[b.name] = quat.clone()
      was[b.name].copy(b.quaternion)
    }
    if (s > 1 && s < 2) nodded = Math.max(nodded, posed.userData.bones.head.quaternion.angleTo(plain.userData.bones.head.quaternion) / DEG)
  }
  assert.ok(nodded > 6, `the nod is only ${nodded.toFixed(0)} degrees`)
  assert.ok(worst < 20, `a joint jumps ${worst.toFixed(0)} degrees in one frame`)
  for (const b of Object.values(posed.userData.bones))
    assert.ok(b.quaternion.angleTo(plain.userData.bones[b.name].quaternion) < 2 * DEG, `${b.name} is still posed after the pose ended`)
  release(posed)
  release(plain)
})

test('every passer-by pose is a thing a person does: human joints, feet down, hands where they belong', (t) => {
  still(t)
  const names = Object.fromEntries(Object.entries(npcPose).map(([n, i]) => [i, n]))
  for (const i of [1, 2, 4, 14]) for (const pose of Object.values(npcPose)) {
    const root = person(who(i, { npc: true })), points = soles(root, models[i]), grass = pose === npcPose.lounge
    const label = `${bodies[i][0]} ${names[pose]}`
    for (let f = 0; f <= 30 * 2; f++) {
      root.userData.pose = pose
      root.userData.animate(f / 30, 0, 0, 0, grass && 'grass')
      for (const b of Object.values(root.userData.bones)) human(b.quaternion, b.name, `${label} at ${(f / 30).toFixed(2)} s`)
    }
    root.updateMatrixWorld(true)
    for (const k of [1, -1]) {
      const low = Math.min(...points(k).map((p) => p.y))
      assert.ok(low > -0.02 && low < 0.04, `${label}: a shoe is ${(low * 100).toFixed(1)} cm off the ground`)
    }
    const wrists = [at(root, 'wrist1'), at(root, 'wrist-1')], up = wrists[0].y > wrists[1].y ? wrists[0] : wrists[1]
    const head = at(root, 'head'), chest = at(root, 'chest'), hips = at(root, 'hips'), shoulder = at(root, 'shoulder1').y
    if (pose === npcPose.explain) assert.ok(up.y > hips.y - 0.02 && up.y < shoulder - 0.15 && up.z > chest.z + 0.1, `${label}: forearm not up at the waist`)
    if (pose === npcPose.check) {
      const eyes = new T.Vector3(0, 0, 1).applyQuaternion(root.userData.bones.head.getWorldQuaternion(new T.Quaternion()))
      assert.ok(wrists[1].z > chest.z + 0.12 && wrists[1].y > hips.y && wrists[1].y < shoulder, `${label}: no phone in front of the chest`)
      assert.ok(eyes.y < -0.25, `${label}: not looking down at it`)
    }
    if (pose === npcPose.wave) assert.ok(Math.abs(up.y - shoulder) < 0.14, `${label}: the hand is ${((up.y - shoulder) * 100).toFixed(0)} cm from shoulder height`)
    if (pose === npcPose.stretch) for (const w of wrists) assert.ok(w.y > head.y + 0.12, `${label}: arms not overhead`)
    if (pose === npcPose.brace) for (const w of wrists) assert.ok(w.y > hips.y + 0.1 && w.z > chest.z + 0.1, `${label}: guard not up`)
    if (pose === npcPose.recover) for (const [n, k] of [1, -1].entries()) {
      const thigh = new T.Line3(at(root, 'hip' + k), at(root, 'knee' + k))
      const near = thigh.closestPointToPoint(wrists[n], true, new T.Vector3())
      assert.ok(wrists[n].distanceTo(near) < 0.2, `${label}: hand ${k} is ${(wrists[n].distanceTo(near) * 100).toFixed(0)} cm from its thigh`)
    }
    if (grass) for (const w of wrists) assert.ok(w.y < 0.16 && w.z < hips.z - 0.15, `${label}: not leaning back on the hands`)
    release(root)
  }
})

// How far a point is from the nearest surface of a drawn thing.
const tri = new T.Triangle(), near = new T.Vector3()
function from(thing, point) {
  let best = Infinity
  thing.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return
    const { position } = o.geometry.attributes, { index } = o.geometry, n = index ? index.count : position.count
    for (let i = 0; i < n; i += 3) {
      for (const [j, corner] of [tri.a, tri.b, tri.c].entries()) corner.fromBufferAttribute(position, index ? index.getX(i + j) : i + j).applyMatrix4(o.matrixWorld)
      const d = tri.closestPointToPoint(point, near).distanceTo(point)
      if (d < best) best = d // a flat triangle gives NaN, which is never nearer
    }
  })
  return best
}

// Where view.js's rig() puts the driver of each vehicle.
const saddle = { 1: [0, 0.23, 0], 3: [0, 0.07, -0.216], 4: [-0.336, -0.016, 0], 6: [0, 0, 0], 7: [0.36, 0, 0.2], 8: [0.36, 0, -0.1] }

test('every rider has their hands on the handlebar, the wheel or the stick that is drawn', (t) => {
  still(t)
  for (const [mode, place] of Object.entries(saddle)) {
    const ride = vehicle(+mode)
    ride.updateMatrixWorld(true)
    for (const [i, [name]] of bodies.entries()) {
      const root = person(who(i)), hold = new T.Group()
      hold.add(root)
      root.position.set(...place)
      for (let f = 0; f <= 60; f++) root.userData.animate(f / 30, 0, 0, +mode, false, +mode === 6 ? 0.5 : 0)
      hold.updateMatrixWorld(true)
      for (const k of [1, -1]) {
        const gap = from(ride, at(root, 'fingers' + k))
        assert.ok(gap < 0.025, `${name} on vehicle ${mode}: hand ${k} is ${(gap * 100).toFixed(1)} cm off what it holds`)
      }
      release(root)
    }
  }
})

test('carriers and typists have their hands on the couch and over the keys', (t) => {
  still(t)
  for (const hands of ['carry', 'reach', 'type']) {
    const desk = hands === 'type', stage = new T.Group(), props = propStage(stage)
    const prop = desk ? { id: 'd', kind: 'desk', x: 0, y: 0, angle: 0, n: 1 } : { id: 'c', kind: 'couch', x: 0, y: 0, angle: 0, up: hands === 'carry', condition: 100 }
    props.draw({ props: [prop] }, '', () => 0, 0, 1, () => {})
    stage.updateMatrixWorld(true)
    // A classmate stands where project.js sends them, a carrier on a grip from carry.js.
    const [x, z] = desk ? [0, 0.88] : [1.856, 0.384]
    for (const i of [0, 2, 3, 4, 14, 22]) {
      const root = person(who(i)), hold = new T.Group(), points = soles(root, models[i]), name = `${bodies[i][0]} ${hands}`
      hold.add(root)
      hold.position.set(x, 0, z)
      hold.rotation.y = Math.atan2(-x, -z)
      root.userData.far = Math.hypot(x, z)
      for (let f = 0; f <= 60; f++) root.userData.animate(f / 30, 0, 0, 0, false, 0, hands)
      hold.updateMatrixWorld(true)
      for (const k of [1, -1]) {
        const gap = from(stage, at(root, 'tips' + k))
        assert.ok(gap < (desk ? 0.07 : 0.05), `${name}: fingertips ${k} are ${(gap * 100).toFixed(1)} cm from it`)
        const low = Math.min(...points(k).map((p) => p.y))
        assert.ok(low > -0.02 && low < 0.04, `${name}: a shoe is ${(low * 100).toFixed(1)} cm off the ground`)
      }
      release(root)
    }
    props.clear()
  }
})

test('emotes are what they say on every body: a palm over the eyes, a shrug you can see, a seat on the ground', (t) => {
  still(t)
  const spot = new T.Vector3(), quat = new T.Quaternion()
  for (const [i, [name]] of bodies.entries()) {
    const play = (emote, until) => {
      const root = person(who(i))
      for (let f = 0; f <= until * 30; f++) root.userData.animate(f / 30, 0, emote, 0)
      root.updateMatrixWorld(true)
      return root
    }
    const facepalm = play(5, 1.6)
    // The middle of the palm, against a point just in front of the eyes, in the head's own frame.
    const eyes = at(facepalm, 'head').add(spot.set(0, 0.05, 0.12).applyQuaternion(facepalm.userData.bones.head.getWorldQuaternion(quat)))
    const palm = at(facepalm, 'wrist1').lerp(at(facepalm, 'fingers1'), 0.6)
    assert.ok(palm.distanceTo(eyes) < 0.1, `${name}: the facepalm misses the face by ${(palm.distanceTo(eyes) * 100).toFixed(0)} cm`)
    const shrug = play(4, 1.2), rest = play(0, 1.2)
    for (const k of [1, -1]) {
      const moved = at(shrug, 'wrist' + k).distanceTo(at(rest, 'wrist' + k))
      assert.ok(moved > 0.18, `${name}: the shrug moves hand ${k} only ${(moved * 100).toFixed(0)} cm`)
    }
    const cooked = play(11, 2.9), near = cooked.children.find((o) => o.userData.person), { position, skinIndex } = near.geometry.attributes
    near.skeleton.update()
    let seat = Infinity
    for (let v = 0; v < position.count; v++)
      if (/^hips$|^hip-?1$/.test(models[i].bones[skinIndex.getX(v)][0])) seat = Math.min(seat, near.getVertexPosition(v, spot).y)
    if (!draped.includes(name)) assert.ok(seat < 0.05, `${name}: cooked sits ${(seat * 100).toFixed(0)} cm above the ground`)
    for (const root of [facepalm, shrug, rest, cooked]) release(root)
  }
})

test('the clap and flex dances hit every beat, with human joints and hands clear of the head', (t) => {
  still(t)
  for (const [i, [name]] of bodies.entries()) for (const look of [1, 2]) {
    const root = person(who(i, { look })), spot = (bone) => at(root, bone), seen = []
    for (let f = 0; f <= 180; f++) {
      root.userData.animate(f / 60, 0, 2, 0)
      root.updateMatrixWorld(true)
      for (const bone of need) human(root.userData.bones[bone].quaternion, bone, `${name} dance ${look} at ${(f / 60).toFixed(2)}`)
      const a = spot('wrist1'), b = spot('wrist-1'), head = spot('head')
      for (const w of [a, b]) assert.ok(w.distanceTo(head) > 0.13, `${name} dance ${look}: a hand is in the head at ${(f / 60).toFixed(2)}`)
      seen[f] = { apart: a.distanceTo(b), one: a.y - spot('shoulder1').y, other: b.y - spot('shoulder-1').y, low: Math.min(spot('ankle1').y, spot('ankle-1').y) }
      if (f > 60) assert.ok(seen[f].low < 0.2, `${name} dance ${look} leaves the ground`)
    }
    // Two beats a second: on the beat, and half way to the next one.
    if (look === 1) for (const f of [120, 150]) {
      assert.ok(seen[f].apart < 0.2 && seen[f].one > 0.25 && seen[f].other > 0.25, `${name} does not clap overhead: ${seen[f].apart.toFixed(2)} apart`)
      assert.ok(seen[f + 15].apart > 0.7, `${name} does not open out between claps: ${seen[f + 15].apart.toFixed(2)}`)
    }
    else for (const [f, up, down] of [[135, 'one', 'other'], [165, 'other', 'one']])
      assert.ok(seen[f][up] > 0.05 && seen[f][down] < -0.15, `${name} does not flex one arm at a time: ${seen[f][up].toFixed(2)}, ${seen[f][down].toFixed(2)}`)
    release(root)
  }
})

// A person driven about as view.js drives them: the body goes where the speed says, and comes
// round quickly on the move and at an easy rate when standing.
function drive(body, seconds, script, each) {
  const random = Math.random
  Math.random = () => 0.35
  const root = person(who(body))
  Math.random = random
  for (let f = 0; f <= seconds * 60; f++) {
    const t = f / 60, { speed = 0, way = 0, jump } = script(t)
    const turn = Math.atan2(Math.sin(way - root.rotation.y), Math.cos(way - root.rotation.y)), most = (speed > 0.21 ? 12 : 3.8) / 60
    root.rotation.y += Math.max(-most, Math.min(most, turn * (1 - Math.exp(-16 / 60))))
    root.position.x += Math.sin(way) * speed * 1.6 / 60
    root.position.z += Math.cos(way) * speed * 1.6 / 60
    const age = jump == null ? -1 : t - jump, lift = age >= 0 && age < 0.74 ? 4.905 * age * (0.74 - age) : 0
    root.updateMatrixWorld(true)
    root.userData.animate(t, speed, 0, 0, false, lift)
    root.position.y = lift
    root.updateMatrixWorld(true)
    each?.(t, root)
  }
  release(root)
}
test('starting, stopping, turning and jumping leave a planted shoe where it is', (t) => {
  still(t)
  const changes = {
    walk: [0.08, (t) => ({ speed: t > 1 && t < 3 ? 0.875 : 0 })],
    jog: [0.08, (t) => ({ speed: t > 1 && t < 3 ? 1.9 : 0 })],
    sprint: [0.08, (t) => ({ speed: t > 1 && t < 3 ? 4.1 : 0 })],
    corner: [0.08, (t) => ({ speed: 1.9, way: t > 2 ? Math.PI / 2 : 0 })],
    'about turn': [0.3, (t) => ({ way: t > 1 ? Math.PI : 0 })],
    'running jump': [0.08, (t) => ({ speed: t > 0.5 && t < 3 ? 1.9 : 0, jump: 1.5 })],
  }
  for (const body of [0, 2, 4, 15]) for (const [name, [most, script]] of Object.entries(changes)) {
    let points, was, slid = 0
    drive(body, 4.5, script, (t, root) => {
      points ||= soles(root, models[body])
      const now = [1, -1].flatMap(points)
      // Anything a grounded point of a shoe covers faster than a creep is sliding.
      if (was && t > 0.4) now.forEach((p, i) => { const d = Math.hypot(p.x - was[i].x, p.z - was[i].z); if (p.y < 0.012 && was[i].y < 0.012 && d > 0.25 / 60) slid += d / 2 })
      was = now
    })
    assert.ok(slid < most, `${bodies[body][0]} slides ${(slid * 100).toFixed(0)} cm in the ${name}`)
  }
})
test('a shove takes a skater off the board and onto the ground', (t) => {
  still(t)
  const root = person(who(2))
  for (let f = 0; f < 60; f++) root.userData.animate(f / 60, 3, 0, 2)
  for (let f = 0; f <= 52; f++) {
    root.userData.fall = { age: f / 60, back: false, pack: false }
    root.userData.animate(1 + f / 60, 3, 0, 2)
  }
  root.updateMatrixWorld(true)
  assert.ok(at(root, 'hips').y < 0.25, `still riding, hips ${at(root, 'hips').y.toFixed(2)}`)
  release(root)
})

test('a shove puts them on the ground and they get up again like a person', (t) => {
  still(t)
  for (const [i, [name]] of bodies.entries()) for (const back of [true, false]) {
    const root = person(who(i)), spot = (bone) => at(root, bone)
    for (let f = 0; f < 60; f++) { root.userData.animate(f / 60, 0, 0, 0); root.updateMatrixWorld(true) }
    const stood = spot('hips').y
    let was, lowest = Infinity, most = 0, where
    for (let f = 0; f <= 200; f++) {
      const age = f / 60
      root.userData.fall = age < 2.6 ? { age, back, pack: false } : null
      root.userData.animate(1 + age, 0, 0, 0)
      root.updateMatrixWorld(true)
      const now = need.map((n) => root.userData.bones[n].quaternion.clone())
      now.forEach((a, b) => {
        human(a, need[b], `${name} ${back ? 'on their back' : 'on their face'} at ${age.toFixed(2)}`)
        const deg = was ? 2 * Math.acos(Math.min(1, Math.abs(a.dot(was[b])))) / DEG : 0
        if (deg > most && !/fingers|tips|thumb|wrist/.test(need[b])) { most = deg; where = `${need[b]} at ${age.toFixed(2)}` }
      })
      was = now
      for (const bone of ['head', 'hips', 'knee1', 'knee-1', 'ankle1', 'ankle-1', 'wrist1', 'wrist-1']) lowest = Math.min(lowest, spot(bone).y)
      if (age > 0.86 && age < 0.9) assert.ok(spot('hips').y < 0.25 && spot('head').y < 0.65, `${name} is not down: hips ${spot('hips').y.toFixed(2)}, head ${spot('head').y.toFixed(2)}`)
    }
    assert.ok(lowest > 0.02, `${name} ${back} goes ${(-lowest * 100).toFixed(0)} cm into the ground`)
    assert.ok(most < 40, `${name} ${back}: ${where} jumps ${most.toFixed(0)} degrees in a frame`)
    assert.ok(Math.abs(spot('hips').y - stood) < 0.04, `${name} does not stand up again`)
    release(root)
  }
})
