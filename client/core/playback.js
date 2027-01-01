import { TICK, clamp, dist } from './config.js'
// Snapshots leave the server like clockwork but arrive in clumps. Everyone else is drawn from a queue,
// slightly behind the newest one, so a late packet leaves no gap and an early one causes no jump.
// The queue is as short as the line allows: about 60 ms next to the server, up to a quarter second.
export class Playback {
  constructor() {
    this.clear()
  }
  clear() {
    this.shots = []
    this.ages = []
    this.late = 0
    this.head = null
    this.seen = 0
  }
  // `now` is this computer's clock in seconds.
  push(state, now) {
    const last = this.shots.at(-1)
    if (last && (state.time < last.time || state.time - last.time > 2)) this.clear()
    const people = new Map([state.me, ...state.players, ...state.npcs, ...(state.props || [])].map((q) => [q.id, q]))
    this.shots.push({ time: state.time, people })
    if (this.shots.length > 12) this.shots.shift()
    this.ages.push(now - state.time)
    if (this.ages.length > TICK) this.ages.shift()
    // One slow packet is remembered for a few seconds, because there will be another.
    this.late = Math.max(Math.max(...this.ages) - Math.min(...this.ages), this.late - 0.002)
  }
  // How far behind the newest moment to draw: one step, plus how late packets have lately been.
  get delay() {
    return clamp(1 / TICK + 0.01 + this.late, 0.06, 0.25)
  }
  // Move the playhead with the clock, leaning at most a tenth faster or slower to keep its place.
  advance(now) {
    if (!this.shots.length) return
    const goal = now - Math.min(...this.ages) - this.delay
    if (this.head == null || Math.abs(goal - this.head) > 0.4) this.head = goal
    else {
      const step = clamp(now - this.seen, 0, 0.4), rest = goal - (this.head + step)
      this.head += Math.max(0, step + clamp(rest, -step / 10, step / 10))
    }
    this.seen = now
    let i = this.shots.length - 1
    while (i > 0 && this.shots[i].time > this.head) i--
    const a = this.shots[i], b = this.shots[i + 1]
    this.from = a
    this.to = b || a
    this.f = b ? clamp((this.head - a.time) / (b.time - a.time), 0, 1) : 0
    // Past the newest news, people carry on the way they were going for a moment.
    this.over = b ? 0 : clamp(this.head - a.time, 0, 0.35)
  }
  // One person or object where the playhead is. Doors, teleports and first sightings show at once.
  place(q) {
    const a = this.from?.people.get(q.id), b = this.to?.people.get(q.id), f = this.f
    // Mounts already move the rider relative to its final position. Feeding
    // an older origin to that animation applies the offset twice.
    if (q.scooterStep || a?.scooterStep || b?.scooterStep) return q
    if (this.over && a && a.zone === q.zone && (a.vx || a.vy)) return { ...q, x: a.x + a.vx * this.over, y: a.y + a.vy * this.over }
    if (!a || !b || a.zone !== q.zone || b.zone !== q.zone) return q
    if (dist(a, b) > 3) return { ...q, x: a.x, y: a.y }
    const at = { ...q, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
    if (a.alt || b.alt) at.alt = (a.alt || 0) + ((b.alt || 0) - (a.alt || 0)) * f
    if (q.hands && a.angle != null && b.angle != null) {
      const turn = b.angle - a.angle
      at.angle = a.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * f
    }
    return at
  }
}
