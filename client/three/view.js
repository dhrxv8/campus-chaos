import { propStage } from './props.js'
import { rise } from '../core/carry.js'
import { GAIT, library as isLibrary } from '../core/world.js'
import {opening, runaway} from './opening.js'
import { lobby, lobbyHour } from './lobby.js'
import {cast} from '../core/story.js'
import { chosen, direct, grading, isQuality, pace, preference, presets } from './grading.js'
import { houseName } from '../core/houses.js'
import { imagery } from '../geo/imagery.js'
import { tram } from '../geo/navigation.js'
import { guidePoint } from '../geo/walks.js'
import * as T from 'three'
import { skyDome } from './sky.js'
import { weatherStage } from './weather.js'
import { arcadeStage } from './arcade.js'
import { readingRoom } from './reading-room.js'
import { wipe } from './wipe.js'
import { meter } from './meter.js'
import { roomStage, sunWindow, hush, SUN } from './rooms.js'
import { createBoom, roomFor, settle } from './boom.js'
import { approach } from '../geo/landmark-plans.js'
import { deckHeight } from './places/bridges.js'
import { lift } from './places/medians.js'
import { lights } from './district.js'
import { sites, door } from '../core/world.js'
import { dist, clamp, EMOTES } from '../core/config.js'
import { group, unit, release, texture } from './geometry.js'
import { buildCampus, elevation } from './campus.js'
import { batch } from './batch.js'
import { culler } from './cull.js'
import { slim } from './slim.js'
import { student, vehicle } from './actors.js'
import { lens as sight } from './people.js'
import { lampsNear } from './people-light.js'
import { cat } from './cat.js'
import { flag } from './flag.js'
import { sprawl, straighten } from './flop.js'
import { down, FALL } from '../core/falls.js'
import { npcPose } from '../core/npc-motion.js'
import { readingTime } from '../core/npcs.js'
import { named } from '../npc-ui.js'
import { placeTags, besideCard } from './tags.js'
import { patrolCart } from './patrol-cart.js'
import { monsoonScooter, mountPose, scooterPose, summonCamera, summonStage } from './summon.js'
export const cameraSettings = { distance: 4.42, pitch: 0.125, fov: 56, shadows: 2048, maxDPR: 1.55 }
// How far the view tilts: up to about 55 degrees of sky, for a palm or a tower from close by, down to nearly overhead. Below LEVEL the lens goes no
// lower, which would only put it in the pavement: it comes nearer, so you stay in the picture, and looks up.
const LOOK_UP = -1, LEVEL = -0.08, LOOK_DOWN = 1.23
export const cameraSensitivity = { min: 50, max: 175, initial: 100 }
export { cameraDistance } from './boom.js'
export function rotateInput(x, y, angle) {
  return { x: x * Math.cos(angle) + y * Math.sin(angle), y: y * Math.cos(angle) - x * Math.sin(angle) }
}
// What the player chose in the settings. cc:sens is a multiplier, or a percentage.
function preferred(name) {
  try { return JSON.parse(localStorage.getItem('cc:' + name)) } catch { return null }
}
// How far a stick is pushed past its dead zone, finer near the middle.
const nudge = (v = 0) => (Math.abs(v) < 0.15 ? 0 : Math.sign(v) * ((Math.abs(v) - 0.15) / 0.85) ** 1.6)
// Follows a moving target the same way at any frame rate: the exact answer for one that moved evenly.
export function glide(value, from, to, rate, dt) {
  if (!dt) return value
  const lag = (to - from) / dt / rate
  return to - lag + (value - from + lag) * Math.exp(-rate * dt)
}
// Your own character turns see-through when the camera is on top of it.
export function fade(root, alpha) {
  const k = alpha > 0.97 ? 1 : Math.round(alpha * 20) / 20
  if ((root.userData.fade ?? 1) === k) return
  root.userData.fade = k
  const copy = (m) => {
    const c = m.clone()
    // clone() leaves the shader hooks behind.
    c.onBeforeCompile = m.onBeforeCompile
    c.customProgramCacheKey = m.customProgramCacheKey
    c.userData.from = m
    return c
  }
  root.traverse((o) => {
    if (!o.isMesh) return
    const solid = o.userData.solid
    if (k === 1) {
      if (!solid) return
      for (const m of [o.material].flat()) m.dispose()
      o.material = solid
      delete o.userData.solid
      return
    }
    if (!solid) {
      o.userData.solid = o.material
      o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material)
    }
    for (const m of [o.material].flat()) {
      m.transparent = true
      m.opacity = (m.userData.from?.opacity ?? 1) * k
    }
  })
}
// Big things on wheels or rotors, as posts the camera stops short of. Girth and height by ride.
const bulk = [, , , , [0.95, 2], [1.35, 1.9], , [1.7, 3], [1.35, 1.5]]
const STANDING_TURN = 3.8 // radians a second: half way round in just under a second
function obstacles(state, p, height) {
  const out = [], add = (q, r, h, soft) => out.push({ x: q.x * unit, y: height(q.x, q.y, q), z: q.y * unit, r, h, soft })
  for (const list of [state.players, state.npcs, state.chasers || [], state.parked || []])
    for (const q of list) {
      if ((q.zone || '') !== p.zone || q === p || q.id === p.ride || q.ride === p.id || dist(p, q) > 12) continue
      const big = bulk[q.mode ?? (q.ride ? 0 : q.vehicle)]
      if (big) add(q, ...big)
      else if (q.mode === undefined && dist(p, q) > 0.5) add(q, 0.36, q.kind === 'cat' ? 0.6 : 1.9, true)
    }
  if (!p.zone) {
    const t = tram(state.time)
    for (let k = -2; k < 14.5; k += 1.2) {
      const q = { x: t.x + Math.cos(t.angle) * k, y: t.y - Math.sin(t.angle) * k }
      if (dist(p, q) < 12) add(q, 1.25, 3)
    }
  }
  return out
}
function glowMap(stops = [[0, 'ff'], [0.4, '88'], [1, '00']]) {
  return texture(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [at, alpha] of stops) grad.addColorStop(at, '#ffffff' + alpha)
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 128)
  })
}
function nightLights(campus) {
  const layer = group(campus)
  const map = glowMap()
  const warm = new T.SpriteMaterial({
    map: glowMap([[0, 'ff'], [0.1, '90'], [0.25, '30'], [0.5, '0c'], [0.8, '02'], [1, '00']]),
    color: 0xffb349,
    toneMapped: false,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const pavement = new T.MeshBasicMaterial({
    map,
    color: 0xffc16a,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  // A broader pool for Low, whose glows miss the night exposure that stretches Medium's outwards.
  const wide = glowMap([[0, 'ff'], [0.55, 'b8'], [0.8, '50'], [1, '00']])
  const pool = new T.PlaneGeometry(7, 7)
  for (const [x, z] of lights) {
    const light = new T.Sprite(warm)
    light.position.set(x, elevation(x, z) + 3.24, z)
    light.scale.setScalar(2.2)
    layer.add(light)
    const floor = new T.Mesh(pool, pavement)
    floor.position.set(x, elevation(x, z) + 0.045, z)
    floor.rotation.x = -Math.PI / 2
    layer.add(floor)
  }
  const neon = new T.MeshBasicMaterial({
    map,
    color: 0xff457d,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  for (const id of ['bar', 'loft', 'taco', 'cafe', 'pizza', 'GLVA', 'GLVCC', 'GLVB']) {
    const a = sites[id],
      floor = new T.Mesh(pool, neon)
    floor.position.set(a.x, elevation(a.x, a.y) + 0.038, a.y)
    floor.rotation.x = -Math.PI / 2
    layer.add(floor)
  }
  return (day, t) => {
    const glow = 1 - T.MathUtils.smoothstep(day, 0.03, 0.96)
    layer.visible = glow > 0.001
    if (!layer.visible) return
    // Low draws straight to the screen, where the night exposure does not reach these layers.
    const lift = direct.value ? 1.5 : 1
    pavement.map = direct.value ? wide : map
    pavement.color.set(direct.value ? 0xffac55 : 0xffc16a)
    warm.opacity = glow * 0.57
    pavement.opacity = glow * 0.46 * lift
    neon.opacity = glow * (0.5 + 0.11 * Math.sin(t * 4)) * lift
  }
}
function ring(color, r = 1, width = 0.07) {
  const o = new T.Mesh(
    new T.RingGeometry(r - width, r, 64),
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.86, side: T.DoubleSide }),
  )
  o.rotation.x = -Math.PI / 2
  return o
}
function rig(p) {
  const root = group(),
    wrap = group(root),
    person = p.kind === 'cat' ? cat() : student(p)
  wrap.add(person)
  if (p.id === 'c-bailey') wrap.add(flag())
  const halo = ring(0x63ffd2, 0.76, 0.055)
  halo.userData.temporary = true
  root.add(halo)
  halo.position.y = 0.04
  const mode = p.kind === 'skater' ? 2 : p.vehicle || 0
  let board
  if (mode && !p.ride) {
    const v = p.summonRide ? monsoonScooter() : p.kind === 'security' && mode === 4 ? patrolCart() : vehicle(mode)
    root.add(v)
    root.userData.flash = v.userData.flash
    if (mode === 2) board = v
  }
  if (mode === 2) person.rotation.y = 1.17
  if (mode === 5) person.visible = false
  if (mode === 3) person.position.z = -0.216
  person.position.y = [0, 0.23, 0.134, 0.07, -0.016, 0, 0, 0, 0][mode]
  if (mode > 6) {
    // Driver on the left, then front right and the two seats behind.
    const seat = p.ride ? p.seat || 1 : 0
    person.position.set(seat % 2 ? -0.36 : 0.36, 0, (mode === 7 ? 0.2 : -0.1) - (seat > 1 ? (mode === 7 ? 0.92 : 0.86) : 0))
  } else if (p.ride) {
    person.position.x = mode >= 4 ? 0.32 : 0
    person.position.z = mode >= 4 ? 0 : -0.587
  }
  if (mode === 4 && !p.ride) person.position.x = -0.336
  return { root, wrap, person, halo, mode, board }
}
function key(p) {
  return [
    p.look,
    p.body,
    p.dye,
    p.shoes,
    p.pack,
    p.outfit,
    p.hat,
    p.hair,
    p.extra,
    p.vehicle,
    p.summonRide,
    p.ride,
    p.seat,
    p.kind,
  ].join(':')
}
function label(ctx, x, y, text, fg = '#fff', bg = '#0e111cde', size = 13) {
  ctx.font = 'bold ' + size + 'px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const w = ctx.measureText(text).width + 16
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.roundRect(x - w / 2, y - 11, w, 22, 5)
  ctx.fill()
  ctx.fillStyle = fg
  ctx.fillText(text, x, y + 0.5)
}
export function view(canvas, overlay, createRenderer = (options) => new T.WebGLRenderer(options)) {
  const webgl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  if (!webgl) return null
  const renderer = createRenderer({ canvas, context: webgl, antialias: true })
  // Asking after every shader stalls the first frame. The checks, which drive the page, still ask.
  if (renderer.debug) renderer.debug.checkShaderErrors = !!globalThis.navigator?.webdriver
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.055, 390)
  let mode = chosen(),
    quality = preference(mode),
    steer = pace(quality, mode === 'auto' ? undefined : null),
    scale = mode === 'auto' ? steer.scale() : 1,
    sensitivity = cameraSensitivity.initial,
    fov = 56,
    zoom = cameraSettings.distance
  const weather = weatherStage(scene)
  const deliveries = summonStage(scene)
  const sky = skyDome(scene),
    sun = new T.DirectionalLight(0xffd09b, 2.22),
    ambient = new T.HemisphereLight(0xfff1e4, 0x9e8392, 1.7)
  const fill = new T.DirectionalLight(0xffeddc, 1.16)
  fill.position.set(3, 4, 6)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(cameraSettings.shadows)
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 0.5, far: 150 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00023
  sun.shadow.normalBias = 0.031
  scene.add(sun, sun.target, ambient, fill)
  scene.fog = new T.FogExp2(0xe5decf, 0.0058)
  const grade = grading(renderer, scene, camera, sun, quality)
  const gauge = meter(renderer, scene)
  let shot = null,
    reading
  const { root: campus, update } = buildCampus(scene),
    rooms = roomStage(scene)
  batch(campus)
  slim(campus)
  const cull = culler(campus, camera)
  const partyLight = new T.PointLight(0xc723ff, 0, 15)
  scene.add(partyLight)
  const hearing = ring(0x81ffbf, 1, 0.008),
    target = ring(0xffc239, 1.55, 0.12),
    trail = ring(0xffda6c, .51, .12)
  const beam = new T.Mesh(
    new T.CylinderGeometry(1.51, 1.51, 3.7, 40, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffcc27,
      opacity: 0.18,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  beam.position.z = 1.84
  beam.rotation.x = Math.PI / 2
  target.add(beam)
  scene.add(hearing, target, trail)
  const rigs = new Map(),
    ctx = overlay.getContext('2d'),
    point = new T.Vector3(),
    tmp = new T.Vector3(),
    focus = new T.Vector3()
  let yaw = 0,
    orbit = 0,
    tilt = 0,
    pitch = cameraSettings.pitch,
    distance = cameraSettings.distance,
    drag = null,
    prev = 0,
    lastZone,
    hoist = 0,
    lookKey = -1,
    still = 9, // seconds since the player last steered the camera
    speedup = 1,
    flip = 1,
    read = 0,
    questBox = null, // the quest card covers the canvas, so goal labels keep clear of it
    mounted = 0
  const boom = createBoom(), followed = new T.Vector3()
  const lightPools = nightLights(campus)
  const posts = lights.map(([x, z]) => [x * unit, (elevation(x, z) + 3.24) * unit, z * unit])
  const contactMap = glowMap()
  const contact = new T.Mesh(
    new T.PlaneGeometry(1.6, 1.06),
    new T.MeshBasicMaterial({
      map: contactMap,
      color: 0x170e25,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  )
  contact.rotation.x = -Math.PI / 2
  scene.add(contact)
  const streamTiles = imagery(scene, camera, renderer)
  const props = propStage(scene)
  const parking = new Map(), start = lobby(scene)
  let arrive = null
  const fx = [],
    particles = new T.Points(
      new T.BufferGeometry(),
      new T.PointsMaterial({ color: 0xffcb57, size: 0.073 }),
    )
  const pos = new Float32Array(90 * 3)
  particles.geometry.setAttribute('position', new T.BufferAttribute(pos, 3))
  particles.frustumCulled = false
  scene.add(particles)
  let shake = 0
  function burst() {
    shake = 0.2
    for (let i = 0; i < 75; i++)
      fx.push({
        x: focus.x,
        y: focus.y + 1.2,
        z: focus.z,
        vx: (Math.random() - 0.5) * 6,
        vy: Math.random() * 5,
        vz: (Math.random() - 0.5) * 6,
      })
  }
  // Dust where somebody lands.
  function puff(at, mine) {
    if (mine) shake = Math.max(shake, 0.07)
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * 6.28
      fx.push({ x: at.x, y: Math.max(at.y, focus.y) + 0.12, z: at.z, vx: Math.cos(a) * 2.4, vy: 0.8 + Math.random() * 1.4, vz: Math.sin(a) * 2.4 })
    }
  }
  // Stars around a head that has met the pavement.
  function dizzy(q, at, t) {
    const x = at.x + Math.sin(q.fellDir) * 1.5, z = at.z + Math.cos(q.fellDir) * 1.5
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + i * 2.09, s = project((x + Math.cos(a) * 0.34) / unit, at.y + 0.52, (z + Math.sin(a) * 0.34) / unit)
      if (!s.visible) continue
      ctx.font = 'bold 17px Arial'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffd34d'
      ctx.strokeStyle = '#3a2410'
      ctx.lineWidth = 3
      ctx.strokeText('★', s.x, s.y)
      ctx.fillText('★', s.x, s.y)
    }
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  })
  function finishDrag(e) {
    if (drag?.id === e.pointerId) drag = null
  }
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(kind, finishDrag)
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || (e.pointerType === 'mouse' && !e.buttons)) return
    still = 0
    orbit -= (e.clientX - drag.x) * 0.005 * speedup
    tilt = clamp(tilt + (e.clientY - drag.y) * 0.0035 * speedup * flip, LOOK_UP - pitch, LOOK_DOWN - pitch)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)
      distance = clamp(distance + clamp(pixels, -240, 240) * 0.005, 2.65, 9.8)
    },
    { passive: true },
  )
  function project(x, y, z) {
    point.set(x * unit, y, z * unit).project(camera)
    return {
      x: (point.x * 0.5 + 0.5) * innerWidth,
      y: (0.5 - point.y * 0.5) * innerHeight,
      visible: point.z >= -1 && point.z <= 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1,
    }
  }
  let intro=null, stage, skit, previewEnd=0, lens=null, faceYaw=0
  const framed = []
  const arcade = arcadeStage(scene, (x, z) => approach(x, z, elevation) * unit, camera, () => { shake = 0.2 })
  const cover = wipe()
  let entered, canvasW, canvasH, canvasRatio, lost = false
  // The card forgot everything and the page keeps no second copy (see slim.js), so start afresh.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
    window.dispatchEvent(new Event('campus-graphics-lost'))
  })
  function draw(state, t, look, keys) {
    if (lost) return
    gauge.begin(t)
    trail.visible = false
    const step = mode === 'auto' && state && steer(t)
    if (step) { scale = step.scale; if (step.quality !== quality) grade.set((quality = step.quality)) }
    const dt = clamp(t - prev, 0, 0.1)
    prev = t
    if (!(t - read < 0.5 && t >= read)) {
      read = t
      const chosen = +preferred('sens'), upside = preferred('invert')
      speedup = chosen > 0 ? (chosen > 5 ? chosen / 100 : chosen) : sensitivity / 100
      flip = upside === true || upside === 1 || upside === 'true' || upside === '1' ? -1 : 1
      const quest = globalThis.document?.getElementById?.('quest')
      questBox = quest?.getClientRects?.().length ? quest.getBoundingClientRect() : null
    }
    const w = innerWidth,
      h = innerHeight,
      labelRatio = Math.min(
        devicePixelRatio || 1,
        cameraSettings.maxDPR,
        Math.sqrt(presets.high.pixels / (w * h)),
      ),
      ratio = Math.min(labelRatio, Math.sqrt(presets[quality].pixels / (w * h))) * Math.sqrt(scale)
    if (w !== canvasW || h !== canvasH || ratio !== canvasRatio) {
      if (renderer.setDrawingBufferSize) renderer.setDrawingBufferSize(w, h, ratio)
      else {
        renderer.setPixelRatio(ratio)
        renderer.setSize(w, h, false)
      }
      canvasW = w
      canvasH = h
      canvasRatio = ratio
    }
    const labelW = Math.round(w * labelRatio), labelH = Math.round(h * labelRatio)
    if (overlay.width !== labelW || overlay.height !== labelH) {
      overlay.width = labelW
      overlay.height = labelH
      ctx.setTransform(labelW / w, 0, 0, labelH / h, 0, 0)
    }
    ctx.clearRect(0, 0, w, h)
    mounted = state?.me.ride ? 0 : state?.me.vehicle || 0
    const p = state?.me,
      zone = p ? p.zone : shot?.zone,
      playing = arcade.sync(state),
      insideRoom = !!zone && !playing,
      library = isLibrary(zone)
    // Through a door: cover the old picture now and build the next one behind the cover.
    const before = entered
    entered = p && !playing ? zone || '' : undefined
    if (before !== undefined && entered !== undefined && before !== entered && cover.close()) return
    cover.tick(dt)
    if (library && !reading) (reading = readingRoom(scene)).add(sunWindow(1 / unit))
    const indoors = rooms.show(insideRoom && !library ? zone : null), room = library ? reading : indoors?.root, mood = indoors?.mood ?? (insideRoom && library ? hush : undefined), party = !!mood?.party
    const height = (x, z, q) => {
      if (insideRoom) return 0
      const ground = approach(x, z, elevation) + lift(x, z)
      return (q ? deckHeight(q, x, z, ground) : ground) * unit + rise(state?.props, x, z) + (q?.alt || 0) * unit
    }
    const hour = playing?.hour ?? state?.hour ?? shot?.hour ?? lobbyHour,
      phase = ((hour - 6) * Math.PI) / 12
    const brightness = clamp(Math.sin(phase) * 4 + 0.46, 0, 1),
      warm = clamp(1 - Math.abs(Math.sin(phase)) * 1.82, 0, 1)
    campus.visible = !insideRoom
    if (reading) reading.visible = library
    const cinematic = !p && !shot && intro >= 0 && intro !== null
    start.root.visible = !p && !shot && !cinematic
    if (playing) {
      for (const list of [rigs, parking]) {
        for (const a of list.values()) release(a.root || a)
        list.clear()
      }
    }
    if (cinematic && !stage) stage = opening(scene,height)
    if (stage) stage.root.visible = cinematic
    if (insideRoom) {
      const d = door(zone)
      room.position.set(d.x * unit, 0, d.y * unit)
      partyLight.position.copy(room.position)
      partyLight.position.y = 2.94
    }
    partyLight.intensity = mood ? mood.lamp[1] * (party ? 1 + 0.12 * Math.sin(t * 9) : 1) : 0
    if (mood) {
      partyLight.position.add(tmp.set(mood.lamp[2], mood.lamp[3] - 2.94, mood.lamp[4]))
      if (party) partyLight.color.setHSL((t * 0.06) % 1, 0.75, 0.62)
      else partyLight.color.set(mood.lamp[0])
      indoors?.frame(t, brightness)
    }
    camera.aspect = w / h
    // The film ends at the normal Palm Walk chase camera. Keep that framing on
    // the first live frame, including on a skip or subsequent story launch.
    if (p && arrive === 'direct') {
      start.clear(release)
      arrive = null
      fov = cameraSettings.fov
      zoom = cameraSettings.distance
    }
    const desiredFov = p
      ? cameraSettings.fov + Math.min(12, Math.hypot(p.vx, p.vy) * 1.38)
      : shot
        ? Math.min(86, shot.fov * Math.max(1, 1.21 / camera.aspect))
        : camera.aspect < 1 ? 58 : 54
    fov = p && !playing ? fov + (desiredFov - fov) * (1 - Math.exp(-dt * 7)) : desiredFov
    camera.fov = p && lens ? (lens.selfie ? 62 : 52) / lens.zoom : fov
    camera.updateProjectionMatrix()
    if (playing) {
      hearing.visible = target.visible = false
      lastZone = p.zone
      arcade.frame(state, t, dt, focus, (at, ...rest) => {
        const a = project(at.x / unit, at.y, at.z / unit)
        if (a.visible) label(ctx, a.x, a.y, ...rest)
      })
    } else if (cinematic) {
      stage.frame(t,intro,camera,focus)
    } else if (!p && shot) {
      const [x, y, z] = shot.eye
      camera.position.set((x + 0.098 * Math.sin(t * 0.27)) * unit, y * unit, z * unit)
      focus.set(...shot.target).multiplyScalar(unit)
      if (insideRoom) {
        camera.position.add(room.position)
        focus.add(room.position)
      }
      camera.lookAt(focus)
    } else if (!p) {
      start.frame(t, camera, focus, { look, chosen: intro === null, playing: t < previewEnd, release })
    } else {
      if (arrive === 'soon') {
        // From the start screen the camera settles in behind the player.
        start.clear(release)
        const x = p.x * unit, y = height(p.x, p.y, p), z = p.y * unit
        if (Math.hypot(camera.position.x - x, camera.position.z - z) > 30) camera.position.set(x + Math.sin(yaw) * 11, y + 9, z + Math.cos(yaw) * 11)
        arrive = { t, eye: camera.position.clone(), aim: focus.distanceTo(tmp.set(x, y, z)) > 30 ? tmp.clone() : focus.clone() }
        focus.set(x, y, z)
        lastZone = p.zone
      }
      const follow = 1 - Math.exp(-dt * 48)
      yaw += orbit * follow
      pitch += tilt * follow
      orbit *= 1 - follow
      tilt *= 1 - follow
      const arrow = dt * speedup, turning = Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight')),
        tipping = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
      const pad = globalThis.navigator?.getGamepads?.()?.[0], right = nudge(pad?.axes[2]), stickY = nudge(pad?.axes[3])
      yaw += arrow * (1.958 * turning - 3 * right)
      pitch = clamp(pitch + arrow * (tipping + 1.9 * stickY * flip), LOOK_UP, LOOK_DOWN)
      still = turning || tipping || right || stickY ? 0 : still + dt
      // Left alone, the camera drifts round behind you as you go. Straight sideways and back towards
      // it are left alone, or a held strafe key would walk you in circles.
      const pace = Math.hypot(p.vx, p.vy)
      if (still > 1.2 && pace > 0.5 && !p.zone && !p.carrying && !lens) {
        const behind = Math.atan2(-p.vx, -p.vy), off = Math.atan2(Math.sin(behind - yaw), Math.cos(behind - yaw))
        if (Math.abs(off) < 1.2 && off) {
          const rate = (p.vehicle ? 2.2 : 0.8) * Math.min(1, pace / GAIT.jog)
          yaw += off * (1 - Math.exp((-dt * rate * Math.sin(off)) / off))
        }
      }
      const myHeight = height(p.x, p.y, p)
      tmp.set(unit * p.x, myHeight, unit * p.y)
      // Every room is built to be seen from its door, looking north.
      if (p.zone && lastZone !== p.zone && !playing) yaw = 0
      if (lastZone !== p.zone || focus.distanceTo(tmp) > 5) {
        focus.copy(tmp)
        boom.reset()
      } else for (const a of ['x', 'y', 'z']) focus[a] = glide(focus[a], followed[a], tmp[a], 28, dt)
      followed.copy(tmp)
      lastZone = p.zone
      zoom += (distance + ([, , , , 2.78, 2.78, 1.1, 7.4, 3.1][p.vehicle] ?? (p.carrying ? 2.1 : 0)) - zoom) * (1 - Math.exp(-dt * 6.2))
      // Step aside and up while carrying, so the couch and your friends stay in view.
      hoist += ((p.carrying ? 1 : 0) - hoist) * (1 - Math.exp(-dt * 4))
      const walls = insideRoom ? roomFor(p) : null, low = Math.max(pitch, LEVEL), skyward = Math.max(0, LEVEL - pitch)
      const wanted = zoom * Math.cos(low) * (1 - 0.72 * skyward / (LEVEL - LOOK_UP))
      const arm = boom.place({
        focus, yaw, dt, room: walls,
        eye: (p.vehicle >= 4 ? 1.34 : 1.18) + hoist * 0.42,
        head: p.vehicle ? 2.05 : 1.8,
        shoulder: p.vehicle >= 4 ? 0 : 0.347 + hoist * 1.15,
        pitch: walls ? Math.max(pitch, 0.2) : low,
        wanted: walls ? Math.min(wanted, 3.4) : wanted,
        extras: obstacles(state, p, height),
      })
      const back = arm.back, atY = arm.pivot.y
      camera.position.set(arm.x, arm.y + shake * Math.sin(t * 133), arm.z)
      // Look through the shoulder point and on, so that a short arm keeps the same view.
      const past = Math.max(0, 1.2 - back)
      // A lens lifted over the shoulder looks a little higher too, or the view would be all pavement.
      // Tilted up past level, the point the lens looks at climbs.
      const sky = Math.max(back, 1.2) * Math.tan(skyward)
      const aim = new T.Vector3(arm.pivot.x - Math.sin(yaw) * past, atY - arm.tan * past + arm.up * 0.7 + sky, arm.pivot.z - Math.cos(yaw) * past)
      camera.lookAt(aim)
      if (arrive) {
        const k = clamp((t - arrive.t) / 1.6, 0, 1), e = k * k * (3 - 2 * k)
        tmp.copy(aim)
        camera.position.lerpVectors(arrive.eye, camera.position, e)
        camera.lookAt(tmp.lerpVectors(arrive.aim, tmp, e))
        if (k === 1) arrive = null
      }
      const delivery = !insideRoom && !lens && !arrive && summonCamera(state)
      if (delivery) {
        const { event, mix } = delivery
        camera.position.y += mix * .3 + delivery.shake * Math.sin(t * 63)
        settle(camera.position, arm.pivot, walls)
        camera.lookAt(
          T.MathUtils.lerp(aim.x, event.hx * unit, mix * .83),
          T.MathUtils.lerp(atY, height(event.hx, event.hy, event) + 1.48, mix),
          T.MathUtils.lerp(aim.z, event.hy * unit, mix * .83),
        )
      }
      if (lens) {
        // The phone's own camera: from the player's eyes, or at arm's length looking back at them.
        const eye = focus.y + (p.vehicle >= 4 ? 1.5 : 1.62)
        if (lens.selfie) {
          const facing = rigs.get(p.id)?.root.rotation.y ?? Math.PI, turn = Math.atan2(Math.sin(facing - faceYaw), Math.cos(facing - faceYaw))
          faceYaw += turn * (1 - Math.exp(-dt * 9))
          const a = faceYaw + 0.3 * Math.sin(yaw), reachOut = p.vehicle ? 1.9 : 1.25
          camera.position.set(focus.x + Math.sin(a) * reachOut, eye + 0.2 + (pitch - cameraSettings.pitch) * 0.7, focus.z + Math.cos(a) * reachOut)
          settle(camera.position, { x: focus.x, y: eye, z: focus.z }, walls)
          const aside = innerWidth > innerHeight ? 0.2 : 0.06 // a tall screen has no room beside your head
          camera.lookAt(focus.x + Math.cos(a) * aside, eye - 0.1, focus.z - Math.sin(a) * aside)
        } else {
          const drop = Math.tan(clamp((pitch - cameraSettings.pitch) * 1.4, -0.9, 1.1))
          camera.position.set(focus.x - Math.sin(yaw) * 0.12, eye, focus.z - Math.cos(yaw) * 0.12)
          camera.lookAt(focus.x - Math.sin(yaw) * 3, eye - drop * 3, focus.z - Math.cos(yaw) * 3)
        }
      }
      framed.length = 0
      camera.updateMatrixWorld()
      sight.copy(camera.position)
      const held = new Map()
      for (const o of state.props || []) for (const id of o.hands || []) held.set(id, o)
      const visited = new Set()
      // Far away bubbles only cover up the ones meant for you.
      const speechOf = (q) => {
        const said = q.npc && dist(p, q) > 13 ? null : state.bubbles.get(q.id)
        return said?.end > t ? said : null
      }
      // Names and what people say are painted after everyone is placed, so tags can make room.
      const tags = [], talk = []
      ctx.font = 'bold 13px Arial'
      for (const q of [p, ...state.players, ...state.npcs, ...(state.chasers || [])]) {
        if ((q.zone || '') !== p.zone || dist(p, q) > (q.npc ? 38 : 30)) continue
        let model = rigs.get(q.id)
        if (!model || model.key !== key(q)) {
          if (model) release(model.root)
          model = rig(q)
          model.key = key(q)
          if (q !== p) {
            const feet = contact.clone()
            feet.position.set(0, 0.025, 0)
            feet.scale.setScalar(0.76)
            model.root.add(feet)
          }
          scene.add(model.root)
          rigs.set(q.id, model)
          model.root.position.set(q.x * unit, height(q.x, q.y, q), q.y * unit)
          model.root.rotation.y = q.scooterHeading ?? (q === p ? yaw + Math.PI : 0)
        }
        visited.add(q.id)
        model.root.userData.flash?.(t, q.vehicle === 7 || q.alt > 0.05)
        const { root, wrap, person, mode, halo } = model,
          speed = Math.hypot(q.vx, q.vy),
          flat = down(q, state.time)
        if (q.scooterStep) root.position.set(unit * q.x, height(q.x, q.y, q), unit * q.y)
        else if (q === p) root.position.copy(focus)
        else
          root.position.lerp(tmp.set(unit * q.x, height(q.x, q.y, q), unit * q.y), 1 - Math.exp(-dt * 24))
        // Nobody else gets to fill the screen by walking into the lens.
        // The phone camera shows you only in a selfie. Someone standing inside you is never worth drawing.
        if (q === p) {
          // Gone only if the lens is all but touching you: a half-faded body shows its insides.
          const above = Math.max(0, camera.position.y - root.position.y - (p.vehicle ? 2.05 : 1.8))
          const away = Math.hypot(camera.position.x - root.position.x, camera.position.z - root.position.z, above)
          const solid = lens ? Number(lens.selfie) : clamp((away - 0.32) / 0.08, 0, 1)
          root.visible = solid > 0.05
          if (root.visible) fade(root, solid)
        } else root.visible = !(q.npc && dist(p, q) < 0.4) && Math.hypot(root.position.x - camera.position.x, root.position.z - camera.position.z) > 0.85
        const facingWas = root.rotation.y
        // Someone going down turns as they go, to land forwards or backwards, whichever is nearer.
        // A skater comes off the board to do it, and climbs back on; someone in a seat stays put.
        const thrown = flat && (!mode || (mode === 2 && !q.ride))
        if (thrown) {
          if (model.fellAt !== q.fellAt) { model.fellAt = q.fellAt; model.back = Math.cos(q.fellDir - root.rotation.y - (mode ? 1.17 : 0)) < 0 }
          const delta = q.fellDir + (model.back ? Math.PI : 0) - root.rotation.y
          root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 22))
        }
        person.userData.fall = thrown ? { age: state.time - q.fellAt, back: model.back, pack: q.pack !== 4 } : null
        if (mode === 2) {
          const since = state.time - q.fellAt, on = thrown ? Math.min(1, Math.max(0, 1 - since / 0.2) + Math.max(0, (since - (FALL - 0.45)) / 0.45)) : 1
          person.position.y = 0.23 * on
          person.rotation.y = 1.17 * on
          // The board shoots out from under them, and is under them again once they are up.
          if (model.board) model.board.position.z = (model.back ? 0.7 : -0.7) * (1 - on)
        }
        const shoved = state.time - (q.shoveAt ?? -9)
        person.userData.shove = shoved >= 0 && shoved < 0.5 ? shoved : null
        const prop = held.get(q.id), couch = prop?.kind === 'couch'
        if (!flat && (speed > 0.21 || prop || q.heading != null || q.scooterHeading != null)) {
          const facing = q.scooterHeading ?? (prop ? Math.atan2(prop.x - q.x, prop.y - q.y) : speed > 0.21 ? Math.atan2(q.vx, q.vy) : q.heading)
          const delta = facing - root.rotation.y
          // Bodies come round at a limited rate, so a flick of the stick is a turn and not a snap.
          // Someone standing takes their time, and their feet step round.
          const most = (speed > 0.21 || prop || q.scooterHeading != null ? 12 : STANDING_TURN) * dt
          root.rotation.y += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16)), -most, most)
        }
        // People you are talking to turn to face you.
        const chat = q.npc && speed <= 0.21 && !flat && state.bubbles.get(q.id)
        if (chat?.to && chat.end > t) {
          const a = [p, ...state.players, ...state.npcs].find((o) => o.id === chat.to)
          if (a) {
            const delta = Math.atan2(a.x - q.x, a.y - q.y) - root.rotation.y
            root.rotation.y += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 9)), -STANDING_TURN * dt, STANDING_TURN * dt)
          }
        }
        if (state.time - (q.shoveAt ?? -9) < 0.45 && !flat) {
          const delta = q.shoveDir - root.rotation.y
          root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 30))
        }
        if (mode) {
          const angle = Math.atan2(q.vx, q.vy) - root.rotation.y
          let roll = -Math.sin(angle) * Math.min(1, speed / 5) * (mode >= 4 ? 0.048 : 0.24)
          // Two wheels lean into the bend, by how hard it is.
          if (mode < 4 && dt) roll += -clamp(((root.rotation.y - facingWas) / dt) * speed * 0.05, -0.3, 0.3)
          root.rotation.z += (roll - root.rotation.z) * (1 - Math.exp(-9 * dt))
        }
        const age = state.time - (q.jumpAt ?? -1)
        const lift = age >= 0 && age < 0.74 ? 4.905 * age * (0.74 - age) : 0
        const lineAge = state.time - q.lineAt
        person.userData.talking = q.speaking || !!(q.npc && q.line && lineAge >= 0 && lineAge < readingTime(q.line) - 0.35)
        const npcGesture = q.npc && q.emote >= npcPose.listen ? q.emote : 0
        straighten(person)
        const poseMode = q.summonRide ? mountPose(q, state.time) : mode
        const lounge = npcGesture === npcPose.lounge && speed < 0.1 && !flat && !poseMode
        const seated = q.seated != null || (lounge && 'grass')
        // Feet find steps and slopes under them, and a body moving against its facing walks backwards.
        const afoot = !poseMode && !seated && !flat && !q.zone
        person.userData.ground = afoot && (q === p || dist(p, q) < 10) ? (x, z) => height(x / unit, z / unit, q) - root.position.y : null
        // Only a couch carrier walks backwards. Anyone else doubling back is just mid-turn.
        const backing = !!prop && speed > 0.21 && Math.cos(Math.atan2(q.vx, q.vy) - root.rotation.y) < -0.5
        // Heads turn: to the person being spoken with or nearby and speaking, yours to where the camera looks.
        let gaze = null
        const other = chat?.to ? [p, ...state.players, ...state.npcs].find((o) => o.id === chat.to) : q !== p && speed <= 0.21 && (person.userData.talking || dist(p, q) < 2.2) ? p : null
        if (other) {
          const turn = Math.atan2(other.x - q.x, other.y - q.y) - root.rotation.y, yawTo = Math.atan2(Math.sin(turn), Math.cos(turn))
          if (Math.abs(yawTo) < 1.6) gaze = { yaw: yawTo, pitch: 0 }
        } else if (q === p && !lens) {
          const turn = yaw + Math.PI - root.rotation.y, yawTo = Math.atan2(Math.sin(turn), Math.cos(turn))
          if (Math.abs(yawTo) < 1.9) gaze = { yaw: yawTo, pitch: 0 }
        }
        person.userData.gaze = gaze
        person.userData.pose = flat || poseMode ? 0 : npcGesture
        // Hands reach as far as whatever they are on.
        person.userData.far = prop ? Math.hypot(prop.x - q.x, prop.y - q.y) * unit : null
        person.userData.animate(t + (q.look || 0) * 0.472, backing ? -speed : speed, npcGesture ? 0 : q.emote, poseMode, seated, mode === 6 ? (q.alt || 0) * unit : lift, couch ? (prop.up ? 'carry' : 'reach') : prop ? 'type' : '')
        if (q.seated != null) root.rotation.y = q.sitSide === -1 ? Math.PI : 0
        if (!mode) person.position.y = lift
        const fall = sprawl(wrap, person, q, state.time, root.rotation.y, q.pack !== 4)
        if (q.scooterStep && !fall) scooterPose(wrap, person, q, state.time, root.rotation.y)
        else if (model.stepping) {
          person.rotation.z = 0
          if (q.summonRide) person.position.y = .23
        }
        model.stepping = !!q.scooterStep
        if (fall && model.fell !== q.fellAt && state.time - q.fellAt > 0.34) {
          model.fell = q.fellAt
          if (state.time - q.fellAt < 1) puff(root.position, q === p || q.lineTo === p.id)
        }
        halo.visible = q.speaking || !!(state.radius && q.audible)
        halo.scale.setScalar(q.speaking ? 1.18 + 0.18 * Math.sin(t * 18) : 1)
        const a = project(root.position.x / unit, root.position.y + (q.kind === 'cat' ? 1.02 : lounge ? 1.3 : seated ? 1.83 : fall ? 2.32 - 1.25 * fall.over : 2.32), root.position.z / unit)
        if (!a.visible) continue
        if (q !== p && dist(p, q) < 16) framed.push(a)
        if (fall?.over > 0.75 && state.time - q.fellAt > 0.45 && dist(p, q) < 13) dizzy(q, root.position, t)
        let tag
        const far = root.position.distanceTo(camera.position)
        if ((!q.npc && q !== p) || q.guide || ['security', 'classmate', 'visitor'].includes(q.kind) || q.speaking || (named(q) && dist(p, q) < (speechOf(q) ? 13 : 7))) {
          const text = (q.guide ? '★ GUIDE  ' : '') + (q.speaking ? '◖))  ' : '') + q.name + (Math.abs(q.aura) >= 100 ? '  ✦' + q.aura.toLocaleString('en-US') : '')
          tags.push((tag = { x: a.x, y: a.y, text, w: ctx.measureText(text).width + 16, far, color: q.speaking ? '#7cffbd' : '#ffdc74' }))
        }
        const speech = speechOf(q)
        if (speech?.end > t || (q.emote && !q.npc)) {
          const lines = (speech?.end > t ? speech.text : q.emote === 7 ? cast[q.look].signature : EMOTES[q.emote - 1]).match(/.{1,30}(?:\s+|$)|.{1,30}/gu)
          // The box its lines fill above the head, for laying out around names.
          const w = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 16
          talk.push({ x: a.x, y: a.y - 18.5 - 10.5 * lines.length, h: 21 * lines.length + 1, w, far, lines, tag, head: a.y })
        }
      }
      for (const tag of placeTags(tags, talk)) {
        ctx.globalAlpha = tag.faint ? 0.4 : 1
        label(ctx, tag.x, tag.y - tag.lift, tag.text, tag.color)
      }
      ctx.globalAlpha = 1
      for (const { x, head, lines, lift } of talk.sort((a, b) => b.far - a.far))
        lines.forEach((s, j) => label(ctx, x, head - lift - 8 - (lines.length - j) * 21, s, '#171823', '#fff9eb'))
      if (skit && !insideRoom && !skit(t, p, yaw, height)) skit = null
      for (const [id, a] of rigs)
        if (!visited.has(id)) {
          release(a.root)
          rigs.delete(id)
        }
      props.draw(state, zone, (x, z) => height(x, z), t, dt, (o, y, text) => {
        const a = project(o.x, y, o.y)
        if (a.visible) label(ctx, a.x, a.y, text, '#ffdc74')
      })
      const parked = new Set()
      for (const v of state.parked || []) {
        if (insideRoom) break
        if (!parking.has(v.id)) {
          const m = v.summoned ? monsoonScooter() : v.patrol ? patrolCart() : vehicle(v.mode)
          scene.add(m)
          parking.set(v.id, m)
        }
        const m = parking.get(v.id)
        // An empty jetpack sits on the ground, not at shoulder height.
        m.position.set(v.x * unit, height(v.x, v.y, v) - (v.mode === 6 ? 0.5 : 0), v.y * unit)
        m.rotation.y = v.angle || 0
        m.userData.flash?.(t)
        parked.add(v.id)
      }
      for (const [id, m] of parking)
        if (!parked.has(id)) {
          release(m)
          parking.delete(id)
        }
      hearing.visible = !!state.radius
      hearing.position.copy(focus)
      hearing.position.y += 0.064
      hearing.scale.setScalar((state.radius || 0) * unit)
      const goal = p.task?.mark || sites[p.task?.goal] || state.pinpoint
      target.visible = !!goal && !insideRoom
      if (target.visible) {
        const remaining = dist(p, goal)
        const next = p.task && !(p.alt > .7) ? guidePoint(p, goal) : goal
        const following = next !== goal
        beam.visible = !following && (!p.task?.mark || remaining > 7)
        target.position.set(goal.x * unit, height(goal.x, goal.y, goal) + 0.078, goal.y * unit)
        trail.visible = following
        if (following) trail.position.set(next.x * unit, height(next.x, next.y) + .08, next.y * unit)
        const a = project(next.x, following ? trail.position.y + .53 : target.position.y + 2.4, next.y)
        const dir = Math.atan2(next.x - p.x, p.y - next.y) + yaw
        const text = following ? 'Follow the gold route' : goal.name + ' · ' + Math.round(remaining * unit) + ' m'
        const edge = Math.min(w / 2, text.length * 4 + 25)
        const said = (a.visible ? '◆ ' : Math.cos(dir) < -0.5 ? '↶ ' : Math.sin(dir) > 0 ? '▶ ' : '◀ ') + text
        ctx.font = 'bold 13px Arial'
        const [x, y] = besideCard(
          a.visible ? clamp(a.x, edge, w - edge) : clamp(w / 2 + Math.sin(dir) * w * 0.45, edge, w - edge),
          a.visible ? a.y : h * 0.244,
          ctx.measureText(said).width / 2 + 8, questBox, h, w,
        )
        label(ctx, x, y, said, '#ffcf4d')
        if (p.task?.i >= 6 && remaining < 2.2) target.visible = false
      }
      if (!insideRoom)
        for (const id of new Set((state.pins || []).map((pin) => pin.site))) {
          const s = sites[id]
          if (!s || dist(p, s) > 14) continue
          const a = project(s.x, height(s.x, s.y, s) + 1.61 + Math.sin(t * 3) * 0.13, s.y)
          if (a.visible) label(ctx, a.x, a.y, '✦ Memory · N', '#73ffcb')
        }
      const best = !insideRoom && sites[state.champion]
      if (best && dist(p, best) < 60) {
        const a = project(best.x, height(best.x, best.y) + 4.2, best.y)
        if (a.visible) label(ctx, a.x, Math.max(18, a.y), '♛ House of the month · ' + houseName(state.champion), '#ffdc74')
      }
      // Crewmates too far away to draw still show which way they are.
      if (!insideRoom)
        for (const q of state.crew || []) {
          if (dist(p, q) < 27) continue
          const a = project(q.x, height(q.x, q.y) + 3, q.y)
          if (a.visible) label(ctx, a.x, a.y, (q.talking ? '◖))  ' : '● ') + q.name + ' · ' + Math.round((dist(p, q) * unit) / 10) * 10 + ' m', '#7fe0ff')
        }
      for (const note of state.notes || []) {
        const a = project(note.x, height(note.x, note.y) + 0.71, note.y)
        if (a.visible)
          label(ctx, a.x, a.y, note.coffee ? '☕' : 'F', note.coffee ? '#65ffad' : '#ff7c68')
      }
    }
    if (!p) {
      props.clear()
      hearing.visible = target.visible = false
    }
    deliveries(insideRoom || playing ? null : state, height, quality === 'low')
    contact.visible = !shot && !cinematic && !playing
    contact.position.copy(focus)
    contact.position.y += 0.023 - (p?.alt || 0) * unit
    contact.scale.setScalar(p?.vehicle >= 4 ? 2.1 : 1)
    lightPools(brightness, t)
    // Lamps light the students near them, outdoors only.
    lampsNear(insideRoom || playing ? [] : posts, focus, brightness, renderer.toneMappingExposure)
    if (!insideRoom) update(t, brightness, focus, state?.time, presets[quality].terrain, p && !playing ? camera.position : null)
    shake *= Math.exp(-dt * 9)
    for (let i = fx.length - 1; i >= 0; i--) {
      const a = fx[i]
      a.x += a.vx * dt
      a.z += a.vz * dt
      a.vy -= dt * 8
      a.y += a.vy * dt
      if (a.y < focus.y || i >= 90) fx.splice(i, 1)
      else {
        pos[i * 3] = a.x
        pos[i * 3 + 1] = a.y
        pos[i * 3 + 2] = a.z
      }
    }
    particles.geometry.setDrawRange(0, Math.min(fx.length, 90))
    if (fx.length) particles.geometry.attributes.position.needsUpdate = true
    sky.position.copy(camera.position)
    const un = sky.material.uniforms
    un.time.value = t
    un.light.value = brightness
    un.sunset.value = warm
    // A film sun. It rises north of east and sets north of west, so it rakes across north fronts such as
    // Old Main early and late, and it never climbs so high that the campus goes flat at noon.
    const high = Math.sin(phase)
    const lightDir = tmp.set(Math.cos(phase) * 54, high * (high > 0 ? 38 : 48), -32 + 63 * Math.max(0, high) ** 1.6)
    un.sun.value.copy(lightDir)
    if (mood) lightDir.copy(SUN)
    ambient.intensity = mood ? mood.ambient : insideRoom ? 1.93 : 0.55 + brightness * 0.73
    fill.intensity = mood ? mood.fill : insideRoom ? 0.81 : 0.36
    fill.color.set(insideRoom ? 0xffeacc : 0xffedce)
    ambient.color.set(0x808acf).lerp(new T.Color(0xd3dcec), brightness)
    if (mood) ambient.color.set(mood.sky)
    ambient.groundColor.set(mood ? mood.ground : insideRoom ? 0xb39390 : 0xb68a66)
    sun.intensity = mood ? mood.key * (0.12 + 0.88 * brightness) : insideRoom ? 0.5 : 0.27 + brightness * 3.48
    sun.color.set(0xffe3bd).lerp(new T.Color(0xffa368), warm)
    sun.target.position.copy(focus)
    sun.position.copy(focus).add(lightDir)
    const haze = new T.Color(0xd8e1e6).lerp(new T.Color(0xffb47e), warm)
    scene.fog.density = Math.min(shot?.eye[1] > 16 ? 0.00275 : 1, presets[quality].haze)
    weather.tick(state?.weather, dt, t, camera, !insideRoom && !!p, presets[quality].rain)
    // Rain and dust close the long view in: they thicken the air from its old, denser base.
    const thick = weather.haze(), clear = scene.fog.density
    scene.fog.density = (clear + Math.max(0, 0.0064 - clear) * Math.min(1, (thick - 1) / 0.9)) * thick
    scene.fog.color.set(0x1b2035).lerp(haze, brightness)

    streamTiles(!insideRoom && !playing && !!(p || shot) && !document.querySelector?.('#big'), campus)
    if (!p || playing) sight.copy(camera.position)
    cull(lightDir, presets[quality].tiny, canvas.height)
    grade.draw(lightDir, brightness, mood)
    gauge.end()
  }
  return {
    draw,
    arcade,
    // Frame cost and what the scene holds. Walking the scene takes a few ms, so ask now and then.
    stats: (options) => ({ ...gauge.read(options), quality, scale, width: canvas.width, height: canvas.height }),
    cinematic: elapsed => {intro = elapsed},
    // A one-off piece of scenery in front of a new arrival.
    runaway: () => { skit = runaway(scene) },
    preview: () => { previewEnd = performance.now()/1000 + 2.5 },
    quality: () => quality,
    qualityMode: () => mode,
    preset: (q) => {
      if (!isQuality(q)) return false
      mode = q
      quality = preference(q)
      steer = pace(quality, q === 'auto' ? undefined : null)
      scale = q === 'auto' ? steer.scale() : 1
      grade.set(quality)
      return true
    },
    sensitivity: (value) => {
      if (Number.isFinite(value)) sensitivity = clamp(value, cameraSensitivity.min, cameraSensitivity.max)
      return sensitivity
    },
    // The phone camera: null, or { selfie, zoom }.
    lens: (l) => {
      lens = l
    },
    seen: () => framed,
    shot: (s) => {
      shot = s
    },
    center: () => {
      yaw = orbit = tilt = 0
      pitch = cameraSettings.pitch
      distance = cameraSettings.distance
      boom.reset()
    },
    // Leave the start screen: face this way and bring the camera down behind the player.
    enter: (angle = 0, { direct = false } = {}) => {
      yaw = angle
      orbit = tilt = 0
      arrive = direct ? 'direct' : 'soon'
    },
    burst,
    // Put the camera behind the player, looking at a place.
    face: (p, target) => {
      yaw = Math.atan2(p.x - target.x, p.y - target.y)
      orbit = tilt = 0
      pitch = cameraSettings.pitch
    },
    turn: (x, y) => {
      orbit += x
      tilt = clamp(tilt + y, LOOK_UP - pitch, LOOK_DOWN - pitch)
    },
    input: (x, y) => rotateInput(x, y, yaw),
    yaw: () => yaw,
    // What the player is driving, for the gamepad's triggers.
    riding: () => mounted,
  }
}
