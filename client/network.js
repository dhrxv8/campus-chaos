import {chapterIndex} from './core/story.js'
import { unpack } from './core/wire.js'
import { Game } from './core/game.js'
import { restoreAura, saveAura } from './core/aura.js'
import { restore } from './core/bucket.js'
import { readWeather } from './core/weather.js'
import { TICK, clamp, dist } from './core/config.js'
import { move } from './core/world.js'
import { Playback } from './core/playback.js'
export const SERVER = '' // e.g. https://your-app.onrender.com for split hosting
// Draw between simulation ticks. Mid-frame predictions are discarded and
// never advance the authoritative player or the reconciliation queue.
export function renderPlayer(p, command, f) {
  if (
    !command ||
    !f ||
    p.ride ||
    p.seated != null ||
    p.scooterStep ||
    p.following ||
    p.task?.hp === 0 ||
    (p.task?.i === 4 && !p.task.done && !p.task.mark)
  )
    return p
  const next = { ...p }
  move(next, command, clamp(f, 0, 1) / TICK)
  return next
}
// The newest news, with everyone else placed where the playhead is. You are drawn at once,
// unless something else is moving you: a couch, a friend's car or a tour guide.
function animate(latest, playback, received, me) {
  const now = performance.now() / 1000, put = (q) => playback.place(q)
  playback.advance(now)
  return {
    ...latest,
    time: latest.time + clamp((now - received) * TICK, 0, 1) / TICK,
    me: me.carrying || me.ride ? put(me) : me,
    props: latest.props?.map(put),
    players: latest.players.map(put),
    npcs: latest.npcs.map(put),
  }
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
  restoreAura(p, profile.save?.aura, profile.save?.auraLog)
  if (profile.save?.style && profile.save.look === p.look) Object.assign(p, profile.save.style)
  let latest, received
  const playback = new Playback()
  const tick = () => {
    received = performance.now() / 1000
    latest = g.snapshot(p)
    playback.push(latest, received)
    notify(latest)
  }
  function sample() {
    if (document.querySelector('dialog').open && !latest.match) return latest
    const me = renderPlayer(latest.me, p.input, (performance.now() / 1000 - received) * TICK)
    return animate(latest, playback, received, me)
  }
  g.tick(0)
  tick()
  const timer = setInterval(() => {
    if (!document.querySelector('dialog').open || latest.match) {
      g.tick(1 / TICK)
      tick()
    }
  }, 1000 / TICK)
  return { sample, saveAura: () => saveAura(p), send: (a) => g.action(p, a), stop: () => { clearInterval(timer); clearInterval(watch) }, online: false }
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
// Closed on purpose by the server: too many messages, or something it could not read.
const FINAL = new Set([1007, 1008, 1009])
// Seconds between tries when the line drops. After the last one you carry on alone.
const AGAIN = [0, 0.5, 1, 2, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5]
export function connect(profile, notify) {
  if (
    location.protocol === 'file:' ||
    !window.WebSocket ||
    new URLSearchParams(location.search).has('solo')
  )
    return local(profile, notify)
  const cache = {}, playback = new Playback()
  let ws,
    backup,
    stopped = false,
    enough = () => {},
    seq = 0,
    latest,
    received = 0,
    command,
    commandAt = 0,
    queue = [],
    predicted,
    ticket, // proves to the server that you are the one who dropped out
    tries = 0,
    next,
    silent = 0,
    // Where the last correction moved you to, so it fades instead of jerking the camera.
    slip = { x: 0, y: 0, at: 0 }
  function fallback() {
    if (stopped || backup) return
    enough()
    clearTimeout(next)
    hangUp()
    net.online = false
    net.waiting = false
    backup = local(profile, notify)
    notify({ t: 'offline', text: 'Server unavailable. You’re on the solo campus.' })
  }
  // Let go of a connection without hearing from it again. 4000 tells the server to keep your place.
  function hangUp(code) {
    const line = ws
    ws = null
    if (!line) return
    line.onopen = line.onmessage = line.onclose = line.onerror = null
    try {
      code ? line.close(code) : line.close()
    } catch {}
  }
  // The line dropped mid-game. The picture stays up while we try to get you back to the same spot.
  function lost(code) {
    if (stopped || backup) return
    enough()
    hangUp(4000)
    if (!net.room || FINAL.has(code) || tries >= AGAIN.length) return fallback()
    if (!net.waiting) notify({ t: 'line', up: false })
    net.waiting = true
    clearTimeout(next)
    next = setTimeout(dial, AGAIN[tries++] * 1000)
  }
  const watch = setInterval(() => {
    // Counted in turns of this timer, so a page that was frozen or asleep first gets to read its mail.
    if (net.room && ws?.readyState === 1 && !net.waiting && ++silent > 12) lost()
  }, 500)
  const retry = () => {
    if (!net.waiting || ws) return
    clearTimeout(next)
    dial()
  }
  const drawn = () => {
    const me = renderPlayer(predicted, command, ((performance.now() - commandAt) * TICK) / 1000)
    const left = Math.exp((slip.at - performance.now()) / 70)
    return left > 0.02 && !me.scooterStep && !me.ride && !me.carrying ? { ...me, x: me.x + slip.x * left, y: me.y + slip.y * left } : me
  }
  const net = {
    online: true,
    saveAura: () => backup?.saveAura(),
    waiting: false,
    room: '',
    private: false,
    send(m) {
      if (backup) return backup.send(m)
      if (!net.room || net.waiting || ws?.readyState !== 1 || ws.bufferedAmount > 65536) return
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
      clearTimeout(next)
      clearInterval(watch)
      globalThis.removeEventListener?.('online', retry)
      backup?.stop()
      hangUp()
    },
    sample() {
      if (backup) return backup.sample()
      if (!latest || !predicted) return
      return animate(latest, playback, received, drawn())
    },
  }
  function dial() {
    let line
    try {
      line = ws = new WebSocket((SERVER || location.origin).replace(/^http/, 'ws') + '/play')
    } catch {
      return fallback()
    }
    // A first visit waits longer, because the campus is being built at the same time.
    enough = net.waiting ? patience(6, () => lost()) : patience(9, fallback)
    line.onopen = () =>
      line.send(
        JSON.stringify({
          t: 'join',
          name: profile.name,
          look: latest?.me.look ?? profile.look,
          room: net.waiting ? (net.private ? net.room : latest?.me.crew || '') : profile.room,
          guest: profile.guest,
          party: net.waiting ? undefined : profile.party,
          private: net.waiting ? net.private : profile.private,
          match: net.waiting ? undefined : profile.match,
          start: profile.start,
          ticket,
        }),
      )
    line.onclose = (e) => (net.room ? lost(e?.code) : fallback())
    line.onmessage = (e) => {
      if (backup || stopped || line !== ws) return
      silent = 0
      const m = JSON.parse(e.data)
      if (m.t === 'reject') {
        net.stop()
        notify(m)
        return
      }
      if (m.t === 'welcome') {
        enough()
        const back = net.waiting
        net.waiting = false
        tries = 0
        net.room = m.room
        net.private = !!m.private
        ticket = m.ticket
        // The server starts its list of people afresh for every connection.
        cache.people = null
        queue = []
        playback.clear()
        slip.x = slip.y = 0
        // A new campus means a new body. Nothing from the last one may leak into it.
        if (!m.back) latest = predicted = command = undefined
        notify(m)
        if (back) notify({ t: 'line', up: true, same: !!m.back })
        return
      }
      if (m.t === 'state') {
        unpack(m, cache)
        const was = predicted && latest?.me.zone === m.me.zone ? drawn() : null
        received = performance.now() / 1000
        latest = m
        playback.push(m, received)
        queue = queue.filter((a) => a.seq > (m.me.seq || 0))
        predicted = { ...m.me }
        for (const input of queue) move(predicted, input, 1 / TICK)
        slip.x = slip.y = 0
        if (was) {
          const is = drawn(), x = was.x - is.x, y = was.y - is.y
          // Being shoved, teleported or walking through a door is meant to be seen.
          if (Math.hypot(x, y) < 0.8) slip = { x, y, at: performance.now() }
        }
        notify(net.sample())
      } else notify(m)
    }
  }
  globalThis.addEventListener?.('online', retry)
  dial()
  return net
}
