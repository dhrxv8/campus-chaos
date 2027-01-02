// Films the real game one frame at a time. The simulation, the models and the renderer are the
// game's own. A shot says who is there, what they press and where the camera stands.
// Time only moves when a frame is asked for, so a slow machine still gives smooth footage.
import { view } from '/three/view.js'
import { Game } from '/core/game.js'
import { load } from '/three/people.js'
import { bodies } from '/core/bodies.js'
import { painting } from '/three/surfaces.js'
import { takes } from '/reels/takes.js'

const W = innerWidth, H = innerHeight, UNIT = 1.6
const canvas = document.getElementById('perspective'), overlay = document.getElementById('labels')
const out = document.createElement('canvas')
out.width = W
out.height = H
const pen = out.getContext('2d')
const pause = (ms) => new Promise((done) => setTimeout(done, ms))
const keys = new Set()
let scene, take, ctx, frameNo = 0

function context(spec) {
  const events = [], g = new Game((p, msg) => events.push({ id: p.id, ...msg }))
  const c = {
    g, events, spec,
    bubbles: new Map(),
    pins: new Map(), // sim characters held in place or posed by the shot
    extras: [], // figures the shot moves itself
    crowd: true, // whether passers-by are drawn
    only: null, // when set, the only campus characters drawn
    t: 0,
    hour: spec.hour ?? 16.5,
    weather: null,
    // A player, simulated exactly like a friend who joined the room.
    player(id, o = {}) {
      const p = g.add(id, { name: o.name || id, look: o.look ?? 0 })
      const { name, look, ...rest } = o
      Object.assign(p, rest)
      return p
    },
    // One of the campus characters, brought to a spot. It keeps its real lines and reactions.
    npc(who, x, y, o = {}) {
      const n = g.npcs.find((n) => n.id === 'c-' + who)
      Object.assign(n, { zone: '', x, y, vx: 0, vy: 0, route: [], visit: null, home: { x, y }, boarded: false }, o)
      c.pins.set(n.id, { x, y, ...o })
      return n
    },
    loose(n) { c.pins.delete(typeof n === 'string' ? n : n.id) },
    // A figure the shot moves by hand, drawn like any passer-by.
    extra(id, o) {
      const q = { id, npc: true, zone: '', vx: 0, vy: 0, vehicle: 0, emote: 0, kind: 'student', look: 0, outfit: 0, hat: 0, extra: 0, hair: 0, pack: 4, shoes: 0, ...o }
      c.extras.push(q)
      return q
    },
    say(id, text, seconds = 3) { c.bubbles.set(id, { text, end: 100 + c.t + seconds, scripted: true }) },
    do(id, action) { const p = g.players.get(id); if (p) g.action(p, action) },
    press(id, x, y, run = false, up) { const p = g.players.get(id); if (p) g.action(p, { t: 'input', x, y, run, ...(up === undefined ? {} : { up }) }) },
    // Steer a player towards a spot, slowing to a stop there.
    goto(id, x, y, { run = false, near = 0.35 } = {}) {
      const p = g.players.get(id), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy)
      if (d < near) { c.press(id, 0, 0); return true }
      c.press(id, dx / d, dy / d, run)
      return false
    },
  }
  return c
}

function compose() {
  const g = ctx.g, me = g.players.get(take.focus)
  const state = g.snapshot(me)
  state.hour = ctx.hour
  state.weather = ctx.weather
  state.yaw = 0
  state.pinpoint = null
  state.champion = null
  // Parked rides are left out of close shots where they get in the way.
  if (take.clear) state.parked = []
  if (take.park) state.parked = [...state.parked, ...take.park]
  const keep = (q) => !ctx.pins.has(q.id) ? (ctx.only ? ctx.only.includes(q.id) : ctx.crowd) : true
  state.npcs = [...state.npcs.filter(keep), ...ctx.extras]
  const now = 100 + ctx.t
  // Campus characters show their own lines, as they do in the game.
  for (const n of state.npcs) {
    if (!n.line || n.lineAt === undefined) continue
    const age = g.time - n.lineAt, held = ctx.bubbles.get(n.id)
    // A line the shot chose is not talked over.
    if (held?.scripted && held.end > now) continue
    if (age >= 0 && age < (ctx.spec.linger ?? 3) && (!ctx.mutedNpc?.(n))) ctx.bubbles.set(n.id, { text: n.line, end: now + 0.05 })
  }
  state.bubbles = ctx.bubbles
  return state
}

function hold() {
  for (const [id, pin] of ctx.pins) {
    const n = ctx.g.npcs.find((n) => n.id === id)
    if (!n) continue
    const fallen = n.fellAt !== undefined && ctx.g.time - n.fellAt < 2.6
    if (pin.free || fallen) continue
    Object.assign(n, { zone: '', x: pin.x, y: pin.y, vx: pin.vx || 0, vy: pin.vy || 0, route: [] })
    if (pin.heading !== undefined) n.heading = pin.heading
    if (pin.emote !== undefined) n.emote = pin.emote
  }
}

function step(dt) {
  take.step?.(ctx, ctx.t, dt)
  ctx.g.tick(dt)
  hold()
  take.after?.(ctx, ctx.t, dt)
}

function render() {
  const state = compose()
  window.reelCamera = take.camera && ((camera, focus, info) => {
    const shot = take.camera(ctx, ctx.t, { focus, info, unit: UNIT })
    if (!shot) return
    const [ex, ey, ez] = shot.eye, [ax, ay, az] = shot.at
    camera.position.set(ex, ey, ez)
    camera.lookAt(ax, ay, az)
    camera.fov = shot.fov || 45
    // A wide frame already sees far more to the sides, so the same shot is a touch tighter.
    if (W > H) camera.fov = (Math.atan(Math.tan((camera.fov * Math.PI) / 360) * (take.wide ?? 0.8)) * 360) / Math.PI
    camera.updateProjectionMatrix()
    if (shot.roll) camera.rotateZ(shot.roll)
  })
  window.reelGround = null
  // The game's own opening scene, which plays when nobody has a body yet.
  scene.cinematic(take.cinema ? take.cinema(ctx.t) : null)
  scene.draw(take.cinema ? null : state, 100 + ctx.t, 0, keys)
}

// Who says which line is a dice roll in the game. Seeded per shot, a full render
// repeats what its storyboard showed.
function seed(name) {
  let a = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

window.reel = {
  names: () => Object.keys(takes),
  async open(name, overrides = {}) {
    take = { ...takes[name], ...overrides }
    if (!take.camera && !takes[name]) throw Error('No take ' + name)
    window.reelScale = (take.labelScale ?? 3.4) * Math.min(W, H) / 1080
    window.reelNames = !!take.names
    window.reelEmoteText = !!take.emoteText
    // One scene serves every take, so the campus and the students are built once.
    scene ||= view(canvas, overlay)
    scene.preset('high')
    window.painting = false
    const began = performance.now()
    await Promise.allSettled(bodies.map((_, i) => load(i)))
    await painting()
    seed(name)
    ctx = context(take)
    await take.setup(ctx)
    if (!ctx.g.players.has(take.focus)) take.focus = [...ctx.g.players.keys()][0]
    const dt = 1 / 30
    // Let the crowd get into its stride before the camera rolls.
    for (let i = 0; i < Math.round((take.preroll ?? 2) / dt); i++) {
      take.pre?.(ctx, i * dt, dt)
      ctx.g.tick(dt)
      hold()
    }
    scene.enter(take.yaw ?? 0, { direct: true })
    // Draw a few times with real pauses so ground pictures and wall textures can arrive.
    // Only the last few are painted: the far shadow map fills over several frames.
    // Time runs up to zero, so figures have already turned to face their way.
    for (let i = 0; i < 16; i++) {
      window.painting = i >= 10
      ctx.t = (i - 16) * 0.1
      render()
      await pause(250)
    }
    frameNo = 0
    return { frames: Math.round(take.seconds * (take.fps ?? 30)), fps: take.fps ?? 30, load: Math.round(performance.now() - began) }
  },
  // Advance to the next frame. With `draw` off, only the game moves on.
  frame(draw = true) {
    const fps = take.fps ?? 30, dt = 1 / fps
    ctx.t = frameNo * dt
    step(dt)
    frameNo++
    // Unsaved frames skip the painting, which is nearly all the cost of a storyboard.
    window.painting = draw
    render()
    if (!draw) return null
    pen.drawImage(canvas, 0, 0, W, H)
    pen.drawImage(overlay, 0, 0, W, H)
    return out.toDataURL('image/jpeg', 0.95)
  },
  peek() {
    const me = ctx.g.players.get(take.focus)
    return { t: ctx.t, time: ctx.g.time, me: me && { x: me.x, y: me.y, vehicle: me.vehicle, alt: me.alt, aura: me.aura }, events: ctx.events.slice(-8), npcs: ctx.g.npcs.filter((n) => n.zone === '' && me && Math.hypot(n.x - me.x, n.y - me.y) < 12).map((n) => ({ id: n.id, x: +n.x.toFixed(1), y: +n.y.toFixed(1), line: n.line })) }
  },
}
window.ready = true
