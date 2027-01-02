import * as T from 'three'
import { clamp, dist, rng } from '../core/config.js'
import { callSign, delivery, scooterStepTime, stepProgress } from '../core/scooter.js'
import { bake, ball, box, cyl, group, release, rod, unit } from './geometry.js'
import { vehicle } from './vehicles.js'

const teal = 0x1a5b65, night = 0x14242f, bronze = 0xc88b55, amber = 0xffac63
const ivory = 0xe3ddc3, cyan = 0x81fbff, sky = 0x41acd9
const visor = new T.MeshStandardMaterial({ color: 0x102335, metalness: 0.68, roughness: 0.18 })
const glow = new T.MeshBasicMaterial({ color: cyan, toneMapped: false })
const pulse = new T.MeshBasicMaterial({ color: amber, toneMapped: false })
const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const range = (t, a, b) => clamp((t - a) / (b - a), 0, 1)
const smooth = (t, a, b) => { const u = range(t, a, b); return u * u * (3 - 2 * u) }

export function monsoonScooter() {
  const scooter = vehicle(1, 0x16788a)
  scooter.name = 'Monsoon scooter'
  box(scooter, -0.1, 0.222, -0.05, 0.008, 0.008, 0.37, glow)
  box(scooter, 0.1, 0.222, -0.05, 0.008, 0.008, 0.37, glow)
  return scooter
}

function courier(parent) {
  const flight = group(parent), body = group(flight), torso = group(body, 0, 1.08)
  flight.name = callSign
  ball(torso, 0, 0.21, 0, 0.224, 0.315, 0.139, teal)
  ball(torso, 0, 0.29, 0.08, 0.2, 0.175, 0.082, night)
  box(torso, 0, 0.105, 0.015, 0.375, 0.087, 0.23, bronze)
  for (const sign of [-1, 1]) {
    rod(torso, [sign * .052, .235, .157], [sign * .143, .324, .135], .013, bronze)
    rod(torso, [sign * .035, .34, .161], [sign * .019, .267, .163], .012, bronze)
  }
  cyl(torso, 0, .262, .162, .039, .053, .024, bronze, 6).rotation.x = Math.PI / 2
  box(torso, 0, .264, .18, .036, .041, .013, glow)
  bake(torso)

  const head = group(torso, 0, .63)
  cyl(head, 0, -.109, 0, .087, .104, .098, night)
  ball(head, 0, .018, 0, .135, .152, .13, ivory)
  rod(head, [-.102, .036, .135], [.102, .036, .135], .01, glow)
  ball(head, 0, -.079, .076, .079, .038, .06, bronze)
  for (const sign of [-1, 1]) {
    cyl(head, sign * .129, .024, -.025, .048, .054, .031, bronze, 12).rotation.z = Math.PI / 2
  }
  bake(head)
  ball(head, 0, .007, .087, .125, .073, .067, visor)

  const arms = [], legs = [], cape = []
  for (const sign of [-1, 1]) {
    const shoulder = group(torso, sign * .215, .391)
    ball(shoulder, sign * .027, -.029, 0, .105, .123, .106, ivory)
    rod(shoulder, [0, -.047, 0], [0, -.262, 0], .075, teal, .06)
    bake(shoulder)
    const elbow = group(shoulder, 0, -.25)
    rod(elbow, [0, -.015, 0], [0, -.21, 0], .068, bronze, .049)
    ball(elbow, 0, -.228, .008, .054, .077, .052, night)
    box(elbow, sign * .058, -.09, .009, .008, .081, .027, glow)
    bake(elbow)
    arms.push([shoulder, elbow])
    const hip = group(body, sign * .113, 1.073)
    rod(hip, [0, .023, 0], [0, -.468, 0], .103, teal, .082)
    bake(hip)
    const knee = group(hip, 0, -.47)
    ball(knee, 0, -.014, .04, .077, .078, .078, bronze)
    rod(knee, [0, -.024, 0], [0, -.388, 0], .074, night, .062)
    ball(knee, 0, -.407, .045, .07, .075, .13, ivory)
    box(knee, 0, -.36, .068, .055, .014, .008, pulse)
    bake(knee)
    legs.push([hip, knee])
    const anchor = group(torso, sign * .088, .444, -.105)
    box(anchor, sign * .038, -.17, -.01, .19, .36, .026, ivory).rotation.z = sign * -.15
    bake(anchor)
    const flap = group(anchor, 0, -.37, -.064)
    box(flap, sign * .081, -.194, 0, .22, .42, .023, teal).rotation.z = sign * -.23
    box(flap, sign * .109, -.378, .004, .2, .023, .03, bronze).rotation.z = sign * -.23
    bake(flap)
    cape.push([anchor, flap])
  }
  return { flight, body, torso, head, arms, legs, cape }
}

function ring(parent, color, opacity, radius, width, segments) {
  const mat = new T.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false,
    side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false,
  })
  const mesh = new T.Mesh(new T.RingGeometry(radius - width, radius, segments), mat)
  mesh.userData.temporary = true
  mesh.rotation.x = -Math.PI / 2
  parent.add(mesh)
  return mesh
}

function thunder(parent, seed) {
  const random = rng(seed)
  const trunk = new T.MeshBasicMaterial({ color: 0xc9fdff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })
  const tips = new T.LineBasicMaterial({ color: sky, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })
  const points = [[0, .12, 0]]
  for (let i = 1; i < 12; i++) {
    const width = .8 + i * .11
    points.push([(random() - .5) * width, .7 + i * .88, (random() - .5) * width])
  }
  const bolt = group(parent), branches = []
  bolt.name = 'Monsoon lightning'
  for (let i = 1; i < points.length; i++) {
    rod(bolt, points[i - 1], points[i], .043 - i * .0015, trunk, .031, 5).castShadow = false
    if (i < 3 || i % 2) continue
    let [x, y, z] = points[i]
    const dx = random() < .5 ? -.53 : .53, dz = (random() - .5) * .85
    for (let j = 0; j < 4; j++) {
      const nx = x + dx * (.65 + random()), ny = y - (.3 + random() * .66), nz = z + dz * random()
      branches.push(x, y, z, nx, ny, nz)
      x = nx; y = ny; z = nz
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(branches, 3))
  const forks = new T.LineSegments(geo, tips)
  forks.userData.temporary = true
  bolt.userData.free = () => trunk.dispose()
  bolt.add(forks)
  return { bolt, trunk, tips }
}

const count = 68
function sparks(parent, seed) {
  const random = rng(seed)
  const data = Array.from({ length: count }, () => [random() * Math.PI * 2, .25 + random() * 3.2, random() * 3.5, random() * .22])
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage))
  const hues = new Float32Array(count * 3)
  const color = new T.Color()
  for (let i = 0; i < count; i++) color.set(i % 3 ? cyan : amber).toArray(hues, i * 3)
  geometry.setAttribute('color', new T.BufferAttribute(hues, 3))
  const material = new T.PointsMaterial({
    size: .096, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
  })
  const cloud = new T.Points(geometry, material)
  cloud.frustumCulled = false
  cloud.userData.temporary = true
  parent.add(cloud)
  return { cloud, data }
}

function arrival(parent, event, height) {
  const root = group(parent, event.x * unit, height(event.x, event.y, event), event.y * unit)
  const pad = group(root, 0, .035), over = group(root)
  const waves = [ring(pad, cyan, .75, 1, .04, 48), ring(pad, amber, .8, 1, .12, 6), ring(pad, sky, .3, 1, .21, 60)]
  const portal = [ring(over, cyan, .65, 1.26, .035, 58), ring(over, sky, .3, 1.2, .23, 58), ring(over, amber, .65, 1.28, .056, 6)]
  portal[1].position.y = .035
  portal[2].position.y = .14
  const hero = courier(root)
  const hx = (event.hx - event.x) * unit, hz = (event.hy - event.y) * unit
  const floor = height(event.hx, event.hy, event) - root.position.y
  const scooter = monsoonScooter()
  const lightning = thunder(root, event.n * 431)
  const drift = sparks(root, event.n * 917)
  root.add(scooter)
  return { root, pad, over, waves, portal, hero, scooter, lightning, drift, hx, hz, floor }
}

function animate(a, event, t, parked, low) {
  const { pad, over, waves, portal, hero, scooter, lightning, drift, hx, hz, floor } = a
  const land = smooth(t, delivery.strike, delivery.land), drop = smooth(t, .72, delivery.ready)
  const fly = range(t, delivery.fly, delivery.end - .04)
  const arrivalGlow = (1 - smooth(t, delivery.land, 1.31)) * smooth(t, .10, .33)
  const exitGlow = smooth(t, delivery.fly - .18, delivery.fly + .15) * (1 - smooth(t, 2.16, delivery.end))
  const ringGlow = Math.max(arrivalGlow, exitGlow)
  const flash = .74 * Math.max(0, 1 - Math.abs(t - delivery.strike - .035) / .105) +
    .46 * Math.max(0, 1 - Math.abs(t - delivery.land - .022) / .082)
  const exitFlash = .57 * Math.max(0, 1 - Math.abs(t - 2.19) / .12)

  lightning.bolt.visible = flash + exitFlash > .012
  lightning.bolt.rotation.y = t < 1 ? 0 : 2.01
  lightning.bolt.position.set(hx, 0, hz)
  lightning.trunk.opacity = (flash + exitFlash) * (reduced?.matches ? .65 : 1)
  lightning.tips.opacity = lightning.trunk.opacity

  pad.rotation.y = t * 0.6
  waves.forEach((wave, i) => {
    const ripple = smooth(t, .11 + i * .035, 1.17)
    wave.material.opacity = ringGlow * (.86 - i * .19)
    wave.scale.setScalar(.5 + ripple * (2.3 + .34 * i))
    wave.position.y = i * .012
    wave.visible = ringGlow > .012
  })
  const portalGlow = Math.max(smooth(t, .08, .26) * (1 - smooth(t, .42, .65)), exitGlow)
  over.position.set(hx, fly ? 1.9 + 4.6 * fly : 6.5 - 1.5 * land, hz)
  over.rotation.y = .7 + t * 1.7
  over.scale.setScalar(.62 + portalGlow * .56)
  for (const p of portal) {
    p.material.opacity = portalGlow * .72
    p.visible = portalGlow > .012
  }

  const { flight, body, torso, head, arms, legs, cape } = hero
  flight.visible = t > delivery.strike && fly < .99
  flight.scale.setScalar(smooth(t, delivery.strike, delivery.strike + .10) * (1 - smooth(fly, .72, 1)))
  flight.position.set(hx + (1 - land) * .65 - .5 * fly, floor + 6.6 * (1 - land) ** 1.7 + 7.2 * fly ** 1.45, hz)
  flight.rotation.y = event.angle + Math.PI + (1 - land) * .92 - fly * 1.12
  const crouch = smooth(t, .48, .61) * (1 - smooth(t, .66, .88))
  const salute = smooth(t, 1.17, 1.35) * (1 - smooth(t, 1.69, 1.87))
  body.position.y = -.23 * crouch + .065 * Math.sin(t * 7) * salute
  torso.rotation.x = .29 * crouch - .21 * fly
  torso.rotation.y = .18 * salute
  head.rotation.x = .24 * (1 - drop) - .13 * salute
  head.rotation.z = .12 * salute
  arms.forEach(([shoulder, elbow], i) => {
    const side = i ? 1 : -1
    shoulder.rotation.x = -.74 * (1 - drop) + .35 * crouch - (i ? 1.86 * salute : 0) + .39 * fly
    shoulder.rotation.z = side * (.17 + .67 * (1 - land) + .55 * fly + (i ? .4 * salute : 0))
    elbow.rotation.x = -.54 * (1 - drop) - (i ? .94 * salute : .12 * drop) + side * salute * .13 * Math.sin(t * 31)
  })
  legs.forEach(([hip, knee], i) => {
    hip.rotation.x = -.54 * crouch + (i ? .55 : -.34) * (1 - land) - (.38 + i * .36) * fly
    hip.rotation.z = (i ? 1 : -1) * (.06 + .17 * crouch)
    knee.rotation.x = 1.09 * crouch + (i ? .2 : .61) * (1 - land) + .44 * fly
  })
  cape.forEach(([anchor, flap], i) => {
    anchor.rotation.x = .25 + .98 * (1 - land) + 1.01 * fly + .14 * Math.sin(t * 16 + i)
    flap.rotation.x = .19 + .31 * Math.sin(t * 19 - i)
    flap.rotation.z = (i ? .13 : -.13) * Math.sin(t * 15)
  })

  // The courier's scooter hands off to the authoritative parked vehicle at touchdown.
  scooter.visible = t > delivery.strike && !parked && t < delivery.ready + .07
  scooter.rotation.set((1 - drop) * .4, event.angle + (1 - drop) * .71, (1 - drop) * -.27)
  scooter.position.set(hx * (1 - drop) * .7, (1 - drop) * (.95 + flight.position.y), hz * (1 - drop) * .7)
  scooter.scale.setScalar(Math.max(.001, smooth(t, delivery.strike, .38)))

  const launch = t > delivery.fly, clock = t - (launch ? delivery.fly : delivery.land - .065)
  const { cloud, data } = drift, coords = cloud.geometry.attributes.position
  cloud.visible = clock >= 0 && clock < .78
  if (cloud.visible) {
    const size = low ? 20 : count
    for (let i = 0; i < size; i++) {
      const [angle, speed, up, delay] = data[i]
      const move = Math.max(0, clock - delay)
      const distance = move * speed * (launch ? .77 : 1.25)
      coords.setXYZ(i, hx + Math.cos(angle) * distance, .08 + Math.max(0, up * move - move ** 2 * 2.7) + (launch ? 1.08 + move * 4.9 : 0), hz + Math.sin(angle) * distance)
    }
    coords.needsUpdate = true
    cloud.geometry.setDrawRange(0, size)
    cloud.material.opacity = (1 - smooth(clock, .2, .78)) * .78
  }
  return flash + exitFlash + .32 * ringGlow
}

export function summonStage(scene) {
  const root = group(scene), live = new Map()
  const lamp = new T.PointLight(cyan, 0, 12, 2)
  scene.add(lamp)
  return (state, height, low) => {
    let peak = 0, held = 0
    const seen = new Set()
    for (const event of state?.summons || []) {
      if (held >= 5 || dist(event, state.me) > 24) continue
      const age = state.time - event.start
      if (age < 0 || age >= delivery.end) continue
      const actor = live.get(event.id) || arrival(root, event, height)
      const parked = state.parked?.some((ride) => ride.id === event.id) ||
        [state.me, ...state.players].some((p) => p.summonRide === event.id)
      const light = animate(actor, event, age, parked, low)
      if (light > peak) {
        peak = light
        lamp.position.copy(actor.root.position)
        lamp.position.y += 2.6
      }
      live.set(event.id, actor)
      seen.add(event.id)
      held++
    }
    for (const [id, actor] of live) if (!seen.has(id)) {
      release(actor.root)
      live.delete(id)
    }
    lamp.intensity = peak * (reduced?.matches ? 16 : 38)
  }
}

export function summonCamera(state) {
  if (reduced?.matches || state.me.summonRide || state.me.scooterStep) return
  const own = state.summons?.find((event) => event.owner === state.me.id)
  if (!own || dist(state.me, own) > 6.5) return
  const age = state.time - own.start
  const mix = smooth(age, .05, .34) * (1 - smooth(age, .93, 1.62)) *
    (1 - .73 * clamp(Math.hypot(state.me.vx, state.me.vy) / 3.5, 0, 1))
  if (mix <= 0) return
  return { event: own, mix, shake: Math.max(0, .07 - Math.abs(age - delivery.land) * .35) }
}

export function scooterPose(wrap, person, q, time, yaw) {
  const step = q.scooterStep
  if (!step) return
  const progress = stepProgress(step, time), left = 1 - progress
  const dx = step[2] * left * unit, dz = step[3] * left * unit
  wrap.position.set(dx * Math.cos(yaw) - dz * Math.sin(yaw), 0, dx * Math.sin(yaw) + dz * Math.cos(yaw))
  const onDeck = step[1] ? progress : left
  person.position.y = .23 * onDeck + Math.sin(progress * Math.PI) * .12
  person.rotation.z = Math.sin(progress * Math.PI) * (step[1] ? -.12 : .12)
}

export const mountPose = (p, time) => p.scooterStep && p.scooterStep[1] && time - p.scooterStep[0] < scooterStepTime * .46 ? 0 : 1
