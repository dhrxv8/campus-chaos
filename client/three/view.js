import {opening} from './opening.js'
import {cast} from '../core/story.js'
import { grading, preference, presets } from './grading.js'
import { houseName } from '../core/houses.js'
import { imagery } from '../geo/imagery.js'
import { blocked } from '../geo/navigation.js'
import * as T from 'three'
import { arcadeStage } from './arcade.js'
import { readingRoom } from './reading-room.js'
import { approach } from './architecture.js'
import { lights } from './district.js'
import { sites, door } from '../core/world.js'
import { dist, clamp, EMOTES } from '../core/config.js'
import { group, unit, release, texture } from './geometry.js'
import { buildCampus, interior, elevation } from './campus.js'
import { student, vehicle } from './actors.js'
import { patrolCart } from './patrol-cart.js'
export const cameraSettings = { distance: 4.42, pitch: 0.125, fov: 56, shadows: 2048, maxDPR: 1.55 }
export function rotateInput(x, y, angle) {
  return { x: x * Math.cos(angle) + y * Math.sin(angle), y: y * Math.cos(angle) - x * Math.sin(angle) }
}
export function cameraDistance(p, angle, desired) {
  const d = door(p.zone)
  for (let k = 0.12; k <= desired / unit; k += 0.105) {
    const x = p.x + Math.sin(angle) * k,
      y = p.y + Math.cos(angle) * k
    if (
      p.zone
        ? Math.abs(x - d.x) > 7.7 || Math.abs(y - d.y) > 5.2 || (p.zone === 'hayden' && y - d.y > 4.69)
        : blocked({ x, y })
    )
      return Math.max(0.19, (k - 0.14) * unit)
  }
  return desired
}
function glowMap() {
  return texture(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, '#ffffffff')
    grad.addColorStop(0.4, '#ffffff88')
    grad.addColorStop(1, '#ffffff00')
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 128)
  })
}
function nightLights(campus) {
  const map = glowMap()
  const warm = new T.SpriteMaterial({
    map,
    color: 0xffb349,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const pavement = new T.MeshBasicMaterial({
    map,
    color: 0xffc16a,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const pool = new T.PlaneGeometry(7, 7)
  for (const [x, z] of lights) {
    const light = new T.Sprite(warm)
    light.position.set(x, elevation(x, z) + 3.24, z)
    light.scale.setScalar(2.65)
    campus.add(light)
    const floor = new T.Mesh(pool, pavement)
    floor.position.set(x, elevation(x, z) + 0.045, z)
    floor.rotation.x = -Math.PI / 2
    campus.add(floor)
  }
  const neon = new T.MeshBasicMaterial({
    map,
    color: 0xff457d,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  for (const id of ['bar', 'loft', 'taco', 'cafe', 'pizza', 'GLVA', 'GLVCC', 'GLVB']) {
    const a = sites[id],
      floor = new T.Mesh(pool, neon)
    floor.position.set(a.x, elevation(a.x, a.y) + 0.038, a.y)
    floor.rotation.x = -Math.PI / 2
    campus.add(floor)
  }
  return (day, t) => {
    warm.opacity = (1 - day) * 0.85 + 0.06
    pavement.opacity = (1 - day) * 0.49
    neon.opacity = (1 - day) * (0.52 + 0.17 * Math.sin(t * 6))
  }
}
function skyDome(scene) {
  const shader = new T.ShaderMaterial({
    uniforms: {
      light: { value: 1 },
      sun: { value: new T.Vector3() },
      time: { value: 0 },
      sunset: { value: 1 },
    },
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.0)).xyww;}`,
    fragmentShader: `varying vec3 ray;uniform float time,light,sunset;uniform vec3 sun;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
  void main(){
   vec3 v=normalize(ray);
   float h=clamp(v.y,0.,1.),g=max(0.,dot(v,normalize(sun)));
   vec3 horizon=mix(vec3(.82,.864,.89),vec3(1.,.477,.245),sunset);
   vec3 col=mix(horizon,mix(vec3(.029,.18,.49),vec3(.094,.143,.29),sunset),pow(smoothstep(.0,.577,h),.54));
   vec2 pos=v.xz/(.12+h)*2.3+vec2(time*.006,0.);
   float cloud=.5*noise(pos)+.24*noise(pos*2.31)+.135*noise(pos*4.59)+.083*noise(pos*9.12)+.042*noise(pos*22.);
   col=mix(col,vec3(1.,.876-.27*sunset,.79-.36*sunset),smoothstep(.585,.766,cloud)*smoothstep(.023,.22,h)*.736);
   col+=vec3(1.,.59,.198)*(.45*pow(g,18.)+3.9*pow(g,230.))+vec3(17.,13.,8.)*smoothstep(.99957,.9998,g);
   vec3 night=mix(vec3(.066,.029,.104),vec3(.006,.011,.04),smoothstep(0.,.5,h));
   night+=step(.9989,hash(floor(v.xz/(h+.25)*420.)))*smoothstep(.05,.65,h)*.77;
   gl_FragColor=vec4(mix(night,col,light),1.);
   #include <colorspace_fragment>
  }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(155, 32, 16), shader)
  sky.renderOrder = 100
  sky.frustumCulled = false
  scene.add(sky)
  return sky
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
    person = student(p)
  root.add(person)
  const halo = ring(0x63ffd2, 0.76, 0.055)
  halo.userData.temporary = true
  root.add(halo)
  halo.position.y = 0.04
  const mode = p.kind === 'skater' ? 2 : p.vehicle || 0
  if (mode && !p.ride) {
    const v = p.kind === 'security' && mode === 4 ? patrolCart() : vehicle(mode)
    root.add(v)
    root.userData.flash = v.userData.flash
  }
  if (mode === 2) person.rotation.y = 1.17
  if (mode === 5) person.visible = false
  if (mode === 3) person.position.z = -0.216
  person.position.y = [0, 0.23, 0.134, 0.07, -0.016, 0][mode]
  if (p.ride) {
    person.position.x = mode >= 4 ? 0.32 : 0
    person.position.z = mode >= 4 ? 0 : -0.587
  }
  if (mode === 4 && !p.ride) person.position.x = -0.336
  return { root, person, halo, mode }
}
function key(p) {
  return [
    p.look,
    p.skin,
    p.features,
    p.shoes,
    p.pack,
    p.outfit,
    p.hat,
    p.hair,
    p.extra,
    p.vehicle,
    p.ride,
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
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.055, 390)
  let quality = preference(),
    fov = 56,
    boom = 0,
    zoom = cameraSettings.distance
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
  const grade = grading(renderer, scene, camera, sun)
  let shot = null,
    reading
  const { root: campus, update } = buildCampus(scene),
    commonRoom = interior(scene)
  const spawn = sites.plaza,
    floorY = elevation(spawn.x, spawn.y) * unit
  const partyLight = new T.PointLight(0xc723ff, 0, 15)
  scene.add(partyLight)
  const hearing = ring(0x81ffbf, 1, 0.008),
    target = ring(0xffc239, 1.55, 0.12)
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
  scene.add(hearing, target)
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
    lookKey = -1,
    hero
  const lightPools = nightLights(campus)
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
  const parking = new Map(),
    showcase = vehicle(5, 0x9c1435)
  showcase.position.set((spawn.x - 1.75) * unit, floorY, (spawn.y - 3.2) * unit)
  showcase.rotation.y = 1
  scene.add(showcase)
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
  canvas.addEventListener('pointerdown', (e) => {
    drag = [e.clientX, e.clientY]
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = null
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || !e.buttons) return
    orbit -= (e.clientX - drag[0]) * 0.005
    tilt = clamp(tilt + (e.clientY - drag[1]) * 0.0035, -0.08 - pitch, 1.23 - pitch)
    drag = [e.clientX, e.clientY]
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      distance = clamp(distance + e.deltaY * 0.005, 2.65, 9.8)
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
  let intro=null, stage, previewEnd=0, lens=null, faceYaw=0
  const framed = []
  const arcade = arcadeStage(scene, (x, z) => approach(x, z, elevation) * unit, camera, () => { shake = 0.2 })
  function draw(state, t, look, keys) {
    const dt = clamp(t - prev, 0, 0.08)
    prev = t
    const w = innerWidth,
      h = innerHeight,
      ratio = Math.min(
        devicePixelRatio || 1,
        cameraSettings.maxDPR,
        Math.sqrt(presets[quality].pixels / (w * h)),
      )
    if (overlay.width !== Math.round(w * ratio) || overlay.height !== Math.round(h * ratio)) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      overlay.width = Math.round(w * ratio)
      overlay.height = Math.round(h * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    ctx.clearRect(0, 0, w, h)
    const p = state?.me,
      zone = p ? p.zone : shot?.zone,
      playing = arcade.sync(state),
      insideRoom = !!zone && !playing,
      library = zone === 'hayden',
      party = insideRoom && (zone.startsWith('party:') || zone === 'bar')
    if (library && !reading) reading = readingRoom(scene)
    const room = library ? reading : commonRoom
    const height = (x, z) => (insideRoom ? 0 : approach(x, z, elevation) * unit)
    const hour = playing?.hour ?? state?.hour ?? shot?.hour ?? 15.34,
      phase = ((hour - 6) * Math.PI) / 12
    const brightness = clamp(Math.sin(phase) * 4 + 0.46, 0, 1),
      warm = clamp(1 - Math.abs(Math.sin(phase)) * 1.82, 0, 1)
    campus.visible = !insideRoom
    commonRoom.visible = insideRoom && !library
    if (reading) reading.visible = library
    const cinematic = !p && !shot && intro !== null
    if (playing) {
      for (const list of [rigs, parking]) {
        for (const a of list.values()) release(a.root || a)
        list.clear()
      }
    }
    showcase.visible = !p && !shot && !cinematic
    if (cinematic && !stage) stage = opening(scene,height)
    if (stage) stage.root.visible = cinematic
    if (insideRoom) {
      const d = door(zone)
      room.position.set(d.x * unit, 0, d.y * unit)
      partyLight.position.copy(room.position)
      partyLight.position.y = 2.94
    }
    partyLight.intensity = party ? 59 + 9 * Math.sin(t * 9) : 0
    partyLight.color.setHSL((t * 0.095) % 1, 1, 0.59)
    camera.aspect = w / h
    const desiredFov = p
      ? cameraSettings.fov + Math.min(12, Math.hypot(p.vx, p.vy) * 1.38)
      : shot
        ? Math.min(86, shot.fov * Math.max(1, 1.21 / camera.aspect))
        : 47
    fov = p && !playing ? fov + (desiredFov - fov) * (1 - Math.exp(-dt * 7)) : desiredFov
        camera.fov = p && lens ? (lens.selfie ? 62 : 52) / lens.zoom : fov
    camera.updateProjectionMatrix()
    if (playing) {
      if (hero) hero.visible = false
      hearing.visible = target.visible = false
      lastZone = p.zone
      arcade.frame(state, t, dt, focus, (at, ...rest) => {
        const a = project(at.x / unit, at.y, at.z / unit)
        if (a.visible) label(ctx, a.x, a.y, ...rest)
      })
    } else if (cinematic) {
      if (hero) hero.visible = false
      stage.frame(t,intro,camera,focus)
    } else if (!p && shot) {
      if (hero) hero.visible = false
      const [x, y, z] = shot.eye
      camera.position.set((x + 0.098 * Math.sin(t * 0.27)) * unit, y * unit, z * unit)
      focus.set(...shot.target).multiplyScalar(unit)
      if (insideRoom) {
        camera.position.add(room.position)
        focus.add(room.position)
      }
      camera.lookAt(focus)
    } else if (!p) {
      if (lookKey !== look) {
        if (hero) release(hero)
        hero = student({ look, ...cast[look].style })
        lookKey = look
        scene.add(hero)
      }
      hero.visible = true
      hero.position.set((spawn.x - 0.07) * unit, floorY, spawn.y * unit)
      hero.rotation.y = 0.24 + Math.sin(t * 0.55) * 0.13
      hero.userData.animate(t, 0, t < previewEnd ? 7 : 0, 0)
      const portrait = w < h
      focus.copy(hero.position)
      const offset = portrait ? -.36 : .3*camera.aspect
      camera.position.set(
        spawn.x * unit + offset + 0.107 * Math.sin(t * 0.34),
        floorY + (portrait ? 1.5 : 1.04),
        spawn.y * unit + (portrait ? 6 : 3.18),
      )
      camera.lookAt(spawn.x * unit + offset, floorY + (portrait ? .11 : .986), spawn.y * unit)
    } else {
      if (hero) hero.visible = false
      const follow = 1 - Math.exp(-dt * 34)
      yaw += orbit * follow
      pitch += tilt * follow
      orbit *= 1 - follow
      tilt *= 1 - follow
      yaw += dt * 1.958 * (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight')))
      pitch = clamp(
        pitch + dt * (Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))),
        -0.08,
        1.23,
      )
      const myHeight = height(p.x, p.y)
      tmp.set(unit * p.x, myHeight, unit * p.y)
      if (lastZone !== p.zone || focus.distanceTo(tmp) > 5) focus.copy(tmp)
      else focus.lerp(tmp, 1 - Math.exp(-dt * 23))
      lastZone = p.zone
      zoom += (distance + (p.vehicle >= 4 ? 2.78 : 0) - zoom) * (1 - Math.exp(-dt * 6.2))
      const clearance = cameraDistance(p, yaw, zoom * Math.cos(pitch))
      boom = boom
        ? Math.min(clearance, boom + (clearance - boom) * (1 - Math.exp(-dt * 7.4)))
        : clearance
      const back = boom
      const atY = focus.y + (p.vehicle >= 4 ? 1.34 : 1.18)
      camera.position.set(
        focus.x + back * Math.sin(yaw),
        atY + Math.tan(pitch) * back + shake * Math.sin(t * 133),
        focus.z + back * Math.cos(yaw),
      )
      camera.position.y = Math.max(
        camera.position.y,
        height(camera.position.x / unit, camera.position.z / unit) + 0.4,
      )
      if (library) camera.position.y = Math.min(camera.position.y, 2.76 * unit)
      const shoulder = p.vehicle >= 4 || back < 2 ? 0.0 : 0.347
      camera.position.x += Math.cos(yaw) * shoulder
      camera.position.z -= Math.sin(yaw) * shoulder
      camera.lookAt(focus.x + Math.cos(yaw) * shoulder, atY, focus.z - Math.sin(yaw) * shoulder)
      if (back < 0.92)
        camera.lookAt(focus.x - Math.sin(yaw) * 3, atY - 0.32, focus.z - Math.cos(yaw) * 3)
      if (lens) {
        // The phone's own camera: from the player's eyes, or at arm's length looking back at them.
        const eye = focus.y + (p.vehicle >= 4 ? 1.5 : 1.62)
        if (lens.selfie) {
          const facing = rigs.get(p.id)?.root.rotation.y ?? Math.PI, turn = Math.atan2(Math.sin(facing - faceYaw), Math.cos(facing - faceYaw))
          faceYaw += turn * (1 - Math.exp(-dt * 9))
          const a = faceYaw + 0.3 * Math.sin(yaw), arm = p.vehicle ? 1.9 : 1.25
          camera.position.set(focus.x + Math.sin(a) * arm, eye + 0.2 + (pitch - cameraSettings.pitch) * 0.7, focus.z + Math.cos(a) * arm)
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
      const visited = new Set()
      for (const q of [p, ...state.players, ...state.npcs, ...(state.chasers || [])]) {
        if ((q.zone || '') !== p.zone || dist(p, q) > 26) continue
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
          model.root.position.set(q.x * unit, height(q.x, q.y), q.y * unit)
          model.root.rotation.y = q === p ? Math.PI : 0
        }
        visited.add(q.id)
        model.root.userData.flash?.(t)
        const { root, person, mode, halo } = model,
          speed = Math.hypot(q.vx, q.vy)
        // Someone standing inside you is never worth drawing.
        root.visible = q === p ? (lens ? lens.selfie : back > 0.92) : !(q.npc && dist(p, q) < 0.4)
        if (q === p) root.position.copy(focus)
        else
          root.position.lerp(tmp.set(unit * q.x, height(q.x, q.y), unit * q.y), 1 - Math.exp(-dt * 24))
        if (speed > 0.21) {
          const delta = Math.atan2(q.vx, q.vy) - root.rotation.y
          root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16))
        }
        if (mode) {
          const angle = Math.atan2(q.vx, q.vy) - root.rotation.y
          const roll = -Math.sin(angle) * Math.min(1, speed / 5) * (mode >= 4 ? 0.048 : 0.24)
          root.rotation.z += (roll - root.rotation.z) * (1 - Math.exp(-9 * dt))
        }
        const age = state.time - (q.jumpAt ?? -1)
        const lift = age >= 0 && age < 0.74 ? 4.905 * age * (0.74 - age) : 0
        person.userData.animate(t + (q.look || 0) * 0.472, speed, q.emote, mode, q.seated != null, lift)
        if (q.seated != null) root.rotation.y = q.sitSide === -1 ? Math.PI : 0
        if (!mode) {
          person.position.y = lift - (q.seated != null ? 0.34 : 0)
          person.position.z = q.seated != null ? -0.5 : 0
        }
        halo.visible = q.speaking || !!(state.radius && q.audible)
        halo.scale.setScalar(q.speaking ? 1.18 + 0.18 * Math.sin(t * 18) : 1)
        const a = project(root.position.x / unit, root.position.y + 2.32, root.position.z / unit)
        if (!a.visible) continue
        if (q !== p && dist(p, q) < 16) framed.push(a)
        if ((!q.npc && q !== p) || q.guide || q.kind === 'security' || q.speaking)
          label(
            ctx,
            a.x,
            a.y,
            (q.guide ? '★ GUIDE  ' : '') + (q.speaking ? '◖))  ' : '') + q.name + (Math.abs(q.aura) >= 100 ? '  ✦' + q.aura.toLocaleString('en-US') : ''),
            q.speaking ? '#7cffbd' : '#ffdc74',
          )
        const speech = state.bubbles.get(q.id)
        if (speech?.end > t || q.emote) {
          const lines = (speech?.end > t ? speech.text : q.emote === 7 ? cast[q.look].signature : EMOTES[q.emote - 1]).match(/.{1,30}(?:\s+|$)|.{1,30}/gu)
          lines.forEach((s, j) =>
            label(ctx, a.x, a.y - 8 - (lines.length - j) * 21, s, '#171823', '#fff9eb'),
          )
        }
      }
      for (const [id, a] of rigs)
        if (!visited.has(id)) {
          release(a.root)
          rigs.delete(id)
        }
      const parked = new Set()
      for (const v of state.parked || []) {
        if (insideRoom) break
        if (!parking.has(v.id)) {
          const m = v.patrol ? patrolCart() : vehicle(v.mode)
          scene.add(m)
          parking.set(v.id, m)
        }
        const m = parking.get(v.id)
        m.position.set(v.x * unit, height(v.x, v.y), v.y * unit)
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
      const goal = sites[p.task?.goal] || state.pinpoint
      target.visible = !!goal && !insideRoom
      if (target.visible) {
        target.position.set(goal.x * unit, height(goal.x, goal.y) + 0.078, goal.y * unit)
        const a = project(goal.x, target.position.y + 2.71, goal.y)
        const dir = Math.atan2(goal.x - p.x, p.y - goal.y) + yaw
        label(
          ctx,
          a.visible ? a.x : clamp(w / 2 + Math.sin(dir) * w * 0.45, 90, w - 90),
          a.visible ? a.y : h * 0.244,
          (a.visible ? '◆ ' : Math.cos(dir) < -0.5 ? '↶ ' : Math.sin(dir) > 0 ? '▶ ' : '◀ ') +
            goal.name +
            ' · ' +
            Math.round(dist(p, goal) * unit) +
            ' m',
          '#ffcf4d',
        )
      }
      if (!insideRoom)
        for (const id of new Set((state.pins || []).map((pin) => pin.site))) {
          const s = sites[id]
          if (!s || dist(p, s) > 14) continue
          const a = project(s.x, height(s.x, s.y) + 1.61 + Math.sin(t * 3) * 0.13, s.y)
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
      hearing.visible = target.visible = false
    }
    contact.visible = !shot && !cinematic && !playing
    contact.position.copy(focus)
    contact.position.y += 0.023
    contact.scale.setScalar(p?.vehicle >= 4 ? 2.1 : 1)
    lightPools(brightness, t)
    if (!insideRoom) update(t, brightness, focus, state?.time)
    shake *= Math.exp(-dt * 9)
    for (let i = fx.length - 1; i >= 0; i--) {
      const a = fx[i]
      a.x += a.vx * dt
      a.z += a.vz * dt
      a.vy -= dt * 8
      a.y += a.vy * dt
      if (a.y < focus.y || i >= 90) fx.splice(i, 1)
      else pos.set([a.x, a.y, a.z], i * 3)
    }
    particles.geometry.setDrawRange(0, Math.min(fx.length, 90))
    particles.geometry.attributes.position.needsUpdate = true
    sky.position.copy(camera.position)
    const un = sky.material.uniforms
    un.time.value = t
    un.light.value = brightness
    un.sunset.value = warm
    const lightDir = tmp.set(Math.cos(phase) * 54, Math.max(12, Math.sin(phase) * 48), 31)
    un.sun.value.copy(lightDir)
    ambient.intensity = insideRoom ? 1.93 : 0.55 + brightness * 0.73
    fill.intensity = insideRoom ? 0.81 : p || shot ? 0.36 : 0.97
    fill.color.set(insideRoom ? 0xffeacc : 0xffedce)
    ambient.color.set(0x808acf).lerp(new T.Color(0xb6d8ff), brightness)
    ambient.groundColor.set(insideRoom ? 0xb39390 : 0xb68a66)
    sun.intensity = insideRoom ? 0.5 : 0.27 + brightness * 3.48
    sun.color.set(0xffe3bd).lerp(new T.Color(0xffa368), warm)
    sun.target.position.copy(focus)
    sun.position.copy(focus).add(lightDir)
    const haze = new T.Color(0xd8e1e6).lerp(new T.Color(0xffb47e), warm)
    scene.fog.density = shot?.eye[1] > 16 ? 0.00275 : quality === 'low' ? 0.009 : 0.0064
    scene.fog.color.set(0x1b2035).lerp(haze, brightness)

    streamTiles(!insideRoom && !playing && !!(p || shot) && !document.querySelector?.('#big'), campus)
    grade.draw(lightDir, brightness, t)
  }
  return {
    draw,
    arcade,
    cinematic: elapsed => {intro = elapsed},
    preview: () => { previewEnd = performance.now()/1000 + 2.5 },
    quality: () => quality,
    preset: (q) => {
      if (Object.hasOwn(presets, q)) {
        quality = q
        grade.set(q)
      }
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
      boom = 0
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
      tilt = clamp(tilt + y, -0.08 - pitch, 1.23 - pitch)
    },
    input: (x, y) => rotateInput(x, y, yaw),
    yaw: () => yaw,
  }
}
