import { unpack } from './core/wire.js'
import { Game } from './core/game.js'
import { TICK, clamp, dist } from './core/config.js'
import { move } from './core/world.js'
export const SERVER = '' // e.g. https://your-app.onrender.com for split hosting
export function local(profile, notify) {
  const g = new Game((p, msg) => notify(msg)),
    p = g.add('solo', profile)
  const { cash, gpa, score } = profile.save || {}
  if (Number.isFinite(cash) && Number.isFinite(gpa)) Object.assign(p, { cash, gpa, score: score || 0 })
  if (profile.save?.style && profile.save.look === p.look) Object.assign(p, profile.save.style)
  const tick = () => notify(g.snapshot(p))
  g.tick(0)
  tick()
  const timer = setInterval(() => {
    if (!document.querySelector('dialog').open) {
      g.tick(1 / TICK)
      tick()
    }
  }, 1000 / TICK)
  return { send: (a) => g.action(p, a), stop: () => clearInterval(timer), online: false }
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
    timeout,
    seq = 0,
    latest,
    old,
    received = 0,
    queue = [],
    predicted
  function fallback() {
    if (stopped || backup) return
    clearTimeout(timeout)
    ws?.close()
    net.online = false
    backup = local(profile, notify)
    notify({ t: 'offline', text: 'Server unavailable. You’re on the solo campus.' })
  }
  const net = {
    online: true,
    room: '',
    send(m) {
      if (backup) return backup.send(m)
      if (!net.room || ws.readyState !== 1 || ws.bufferedAmount > 65536) return
      if (m.t === 'input') {
        m.seq = ++seq
        queue.push(m)
        if (queue.length > 12) queue.shift()
        if (predicted) move(predicted, m, 1 / TICK)
      }
      ws.send(JSON.stringify(m))
    },
    stop() {
      stopped = true
      clearTimeout(timeout)
      backup?.stop()
      ws?.close()
    },
    sample() {
      if (!latest || backup) return
      const f = clamp(((performance.now() - received) * TICK) / 1000, 0, 1)
      const mix = (q) => {
        const prev = old?.get(q.id)
        if (!prev || prev.zone !== q.zone || dist(prev, q) > 3) return q
        return { ...q, x: prev.x + (q.x - prev.x) * f, y: prev.y + (q.y - prev.y) * f }
      }
      return { ...latest, me: predicted, players: latest.players.map(mix), npcs: latest.npcs.map(mix) }
    },
  }
  try {
    ws = new WebSocket((SERVER || location.origin).replace(/^http/, 'ws') + '/play')
  } catch {
    fallback()
    return net
  }
  timeout = setTimeout(fallback, 4000)
  ws.onopen = () =>
    ws.send(
      JSON.stringify({
        t: 'join',
        name: profile.name,
        look: profile.look,
        room: profile.room,
        guest: profile.guest,
        party: profile.party,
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
      clearTimeout(timeout)
      net.room = m.room
      notify(m)
    }
    if (m.t === 'state') {
      unpack(m, cache)
      received = performance.now()
      old = latest && new Map([...latest.players, ...latest.npcs].map((q) => [q.id, q]))
      latest = m
      queue = queue.filter((a) => a.seq > (m.me.seq || 0))
      predicted = { ...m.me }
      for (const input of queue) move(predicted, input, 1 / TICK)
      notify(net.sample())
    } else notify(m)
  }
  return net
}
