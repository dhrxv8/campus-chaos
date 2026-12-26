import {chapterIndex} from './core/story.js'
import { unpack } from './core/wire.js'
import { Game } from './core/game.js'
import { restore } from './core/bucket.js'
import { readWeather } from './core/weather.js'
import { TICK, TIMERS, clamp, dist } from './core/config.js'
import { move } from './core/world.js'
export const SERVER = '' // e.g. https://your-app.onrender.com for split hosting
// Draw between simulation ticks. Mid-frame predictions are discarded and
// never advance the authoritative player or the reconciliation queue.
export function renderPlayer(p, command, f) {
  if (
    !command ||
    !f ||
    p.ride ||
    p.seated != null ||
    p.following ||
    p.task?.hp === 0 ||
    (p.task?.i === 4 && p.task.left > TIMERS[4] - 9)
  )
    return p
  const next = { ...p }
  move(next, command, clamp(f, 0, 1) / TICK)
  return next
}
function animateSnapshot(latest, old, received, me) {
  const f = clamp(((performance.now() - received) * TICK) / 1000, 0, 1)
  const mix = (q) => {
    const prev = old?.get(q.id)
    if (!prev || prev.zone !== q.zone || dist(prev, q) > 3) return q
    const mixed = { ...q, x: prev.x + (q.x - prev.x) * f, y: prev.y + (q.y - prev.y) * f, ...(q.alt && { alt: (prev.alt || 0) + (q.alt - (prev.alt || 0)) * f }) }
    if (q.hands) {
      const turn = q.angle - prev.angle
      mixed.angle = prev.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * f
    }
    return mixed
  }
  return {
    ...latest,
    time: latest.time + f / TICK,
    // Someone holding a couch moves with it, not with their own keys.
    me: me.carrying ? mix(me) : me,
    props: latest.props?.map(mix),
    players: latest.players.map(mix),
    npcs: latest.npcs.map(mix),
  }
}
function previousActors(s) {
  return s && new Map([s.me, ...s.players, ...s.npcs, ...(s.props || [])].map((q) => [q.id, q]))
}
export function local(profile, notify) {
  const g = new Game((p, msg) => notify(msg)),
    p = g.add('solo', profile)
  p.chapter = chapterIndex(profile.save?.chapter)
  p.list = restore(profile.save?.list)
  // The server passes the reading on. A copy opened as a file simply plays without it.
  const ask = () => location.protocol?.startsWith('http') &&
    fetch('/weather').then((r) => r.json()).then((w) => (g.weather = readWeather(w))).catch(() => (g.weather = null))
  ask()
  const watch = setInterval(ask, 600000)
  const { cash, gpa, score } = profile.save || {}
  if (Number.isFinite(cash) && Number.isFinite(gpa)) Object.assign(p, { cash, gpa, score: score || 0 })
  if (Number.isFinite(profile.save?.aura)) p.aura = profile.save.aura
  if (profile.save?.style && profile.save.look === p.look) Object.assign(p, profile.save.style)
  let latest, old, received
  const tick = () => {
    old = previousActors(latest)
    received = performance.now()
    latest = g.snapshot(p)
    notify(latest)
  }
  function sample() {
    if (document.querySelector('dialog').open && !latest.match) return latest
    const me = renderPlayer(latest.me, p.input, ((performance.now() - received) * TICK) / 1000)
    return animateSnapshot(latest, old, received, me)
  }
  g.tick(0)
  tick()
  const timer = setInterval(() => {
    if (!document.querySelector('dialog').open || latest.match) {
      g.tick(1 / TICK)
      tick()
    }
  }, 1000 / TICK)
  return { sample, send: (a) => g.action(p, a), stop: () => { clearInterval(timer); clearInterval(watch) }, online: false }
}
// Waits for the server, counting only time in which this page could have heard an answer.
// Building the campus can block a slow laptop for longer than the whole wait. A plain timer
// would then fire before the answer that is already here, and strand the player on solo.
export function patience(seconds, giveUp, every = 100) {
  let left = (seconds * 1000) / every
  const timer = setInterval(() => {
    if (--left > 0) return
    clearInterval(timer)
    giveUp()
  }, every)
  return () => clearInterval(timer)
}
export function connect(profile, notify) {
  if (
    location.protocol === 'file:' ||
    !window.WebSocket ||
    new URLSearchParams(location.search).has('solo')
  )
    return local(profile, notify)
  const cache = {}
  let ws,
    backup,
    stopped = false,
    enough = () => {},
    seq = 0,
    latest,
    old,
    received = 0,
    command,
    commandAt = 0,
    queue = [],
    predicted
  function fallback() {
    if (stopped || backup) return
    enough()
    ws?.close()
    net.online = false
    backup = local(profile, notify)
    notify({ t: 'offline', text: 'Server unavailable. You’re on the solo campus.' })
  }
  const net = {
    online: true,
    room: '',
    private: false,
    send(m) {
      if (backup) return backup.send(m)
      if (!net.room || ws.readyState !== 1 || ws.bufferedAmount > 65536) return
      if (m.t === 'input') {
        command = m
        commandAt = performance.now()
        m.seq = ++seq
        queue.push(m)
        if (queue.length > 12) queue.shift()
        if (predicted) move(predicted, m, 1 / TICK)
      }
      ws.send(JSON.stringify(m))
    },
    stop() {
      stopped = true
      enough()
      backup?.stop()
      ws?.close()
    },
    sample() {
      if (backup) return backup.sample()
      if (!latest || !predicted) return
      const me = renderPlayer(predicted, command, ((performance.now() - commandAt) * TICK) / 1000)
      return animateSnapshot(latest, old, received, me)
    },
  }
  try {
    ws = new WebSocket((SERVER || location.origin).replace(/^http/, 'ws') + '/play')
  } catch {
    fallback()
    return net
  }
  enough = patience(9, fallback)
  ws.onopen = () =>
    ws.send(
      JSON.stringify({
        t: 'join',
        name: profile.name,
        look: profile.look,
        room: profile.room,
        guest: profile.guest,
        party: profile.party,
        private: profile.private,
        match: profile.match,
        start: profile.start,
      }),
    )
  ws.onclose = fallback
  ws.onmessage = (e) => {
    if (backup || stopped) return
    const m = JSON.parse(e.data)
    if (m.t === 'reject') {
      net.stop()
      notify(m)
      return
    }
    if (m.t === 'welcome') {
      enough()
      net.room = m.room
      net.private = !!m.private
      // A new campus means a new body. Nothing from the last one may leak into it.
      cache.people = null
      queue = []
      latest = old = predicted = command = undefined
      notify(m)
    }
    if (m.t === 'state') {
      unpack(m, cache)
      received = performance.now()
      old = previousActors(latest)
      latest = m
      queue = queue.filter((a) => a.seq > (m.me.seq || 0))
      predicted = { ...m.me }
      for (const input of queue) move(predicted, input, 1 / TICK)
      notify(net.sample())
    } else notify(m)
  }
  return net
}
