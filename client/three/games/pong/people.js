import * as T from 'three'
// Everyone on the roof. Right hand throws; poses are named, blended, and driven by the shot clock.
import { RELEASE, WINDUP, team, side, spot } from './shared.js'
import { clamp } from '../../../core/config.js'
const mixKeys = ['spine', 'neck', 'shoulder1', 'shoulder-1', 'elbow1', 'elbow-1', 'hip1', 'hip-1', 'knee1', 'knee-1']
const P = {
  ready: { spine: [0.05, -0.18, 0], neck: [0.02, 0.16, 0], 'shoulder-1': [-1.32, 0, -0.1], 'elbow-1': [-1.25, 0, 0], shoulder1: [-0.5, 0, 0.16], elbow1: [-1.1, 0, 0] },
  back: { spine: [-0.07, -0.3, 0], neck: [0.05, 0.26, 0], 'shoulder-1': [-1.62, 0, -0.16], 'elbow-1': [-2.0, 0, 0], shoulder1: [-0.95, 0, 0.1], elbow1: [-0.6, 0, 0], 'knee-1': [0.22, 0, 0], 'hip-1': [-0.12, 0, 0] },
  let: { spine: [0.13, 0.1, 0], neck: [-0.05, -0.06, 0], 'shoulder-1': [-1.78, 0, -0.04], 'elbow-1': [-0.3, 0, 0], shoulder1: [-0.3, 0, 0.3], elbow1: [-0.7, 0, 0] },
  after: { spine: [0.2, 0.18, 0], neck: [-0.15, -0.1, 0], 'shoulder-1': [-1.25, 0, 0], 'elbow-1': [-0.12, 0, 0], shoulder1: [-0.1, 0, 0.35], elbow1: [-0.6, 0, 0] },
  guard: { spine: [0.2, 0, 0], neck: [-0.12, 0, 0], 'shoulder-1': [-0.95, 0, -0.45], 'elbow-1': [-1.0, 0, 0], shoulder1: [-0.95, 0, 0.45], elbow1: [-1.0, 0, 0], hip1: [-0.32, 0, 0.13], 'hip-1': [-0.32, 0, -0.13], knee1: [0.55, 0, 0], 'knee-1': [0.55, 0, 0] },
  swat0: { spine: [0.1, -0.5, 0], neck: [0, 0.4, 0], 'shoulder-1': [-1.5, 0, -1.25], 'elbow-1': [-0.9, 0, 0], shoulder1: [-0.3, 0, 0.5], elbow1: [-1, 0, 0] },
  swat1: { spine: [0.42, 0.55, 0], neck: [-0.2, -0.4, 0], 'shoulder-1': [-1.35, 0, 0.55], 'elbow-1': [-0.1, 0, 0], shoulder1: [0.3, 0, 0.6], elbow1: [-0.6, 0, 0] },
  hands: { spine: [-0.1, 0, 0], neck: [-0.2, 0, 0], 'shoulder-1': [-2.35, 0, -0.62], 'elbow-1': [-2.05, 0, 0.5], shoulder1: [-2.35, 0, 0.62], elbow1: [-2.05, 0, -0.5] },
  knees: { spine: [0.75, 0, 0], neck: [0.25, 0, 0], 'shoulder-1': [-1.05, 0, -0.1], 'elbow-1': [-0.35, 0, 0], shoulder1: [-1.05, 0, 0.1], elbow1: [-0.35, 0, 0], hip1: [-0.45, 0, 0.1], 'hip-1': [-0.45, 0, -0.1], knee1: [0.75, 0, 0], 'knee-1': [0.75, 0, 0] },
  yuck: { spine: [-0.26, 0.35, 0.06], neck: [0.05, 0.85, 0.12], 'shoulder-1': [-1.45, 0, -0.55], 'elbow-1': [-0.25, 0, 0], shoulder1: [-1.45, 0, -0.18], elbow1: [-2.25, 0, 0] },
  pump: { spine: [-0.12, 0.2, 0], neck: [-0.1, 0, 0], 'shoulder-1': [-2.5, 0, -0.2], 'elbow-1': [-0.7, 0, 0], shoulder1: [-0.5, 0, 0.3], elbow1: [-2, 0, 0] },
  lean: { spine: [0.28, 0, 0], neck: [-0.1, 0, 0], shoulder1: [-0.7, 0, 0.1], elbow1: [-1.5, 0, 0], 'shoulder-1': [-0.7, 0, -0.1], 'elbow-1': [-1.5, 0, 0] },
}
const mixed = (a, b, k) => Object.fromEntries(mixKeys.filter((n) => a[n] || b[n]).map((n) => [n, [0, 1, 2].map((i) => (a[n]?.[i] ?? 0) * (1 - k) + (b[n]?.[i] ?? 0) * k)]))
const ease = (k) => k * k * (3 - 2 * k)
// k is seconds since the ball left the hand.
export const throwing = (k) => {
  if (k < -WINDUP) return P.ready
  if (k < -0.11) return mixed(P.ready, P.back, ease((k + WINDUP) / (WINDUP - 0.11)))
  if (k < 0) return mixed(P.back, P.let, ((k + 0.11) / 0.11) ** 1.6)
  return mixed(P.let, P.after, ease(clamp(k / 0.25, 0, 1)))
}
class Actor {
  constructor(kit, style) {
    this.body = kit.body(style)
    this.root = this.body.root
    this.have = {}
    this.hop = this.low = this.lowV = 0
    // Measured, not assumed, so a restyled body still throws from its own hand.
    this.root.updateWorldMatrix(true, true)
    const { bones } = this.body, top = bones.neck?.getWorldPosition(new T.Vector3()).y ?? 1.57, hand = bones['shoulder-1'], fore = bones['elbow-1']
    const size = (this.body.person.scale.y || 1), base = this.root.getWorldPosition(new T.Vector3()).y
    this.tall = clamp(top - base + 0.36 * size, 1.2, 2.4)
    this.shoulder = hand ? Math.abs(hand.position.x) * size : 0.215
    this.fore = fore ? fore.position.length() * 1.4 : 0.43
  }
  // Bones ride springs, so an arm settles past its mark and a landing gives at the knees.
  // "watch" is a point in the parent's space: the head turns to it whatever the body is doing.
  frame(t, dt, { pose = null, emote = 0, sitting = false, stiff = 150, loose = 0.62, hop = 0, dip = 0, watch = null } = {}) {
    const want = pose ? { ...pose } : {}, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, damp = 2 * loose * Math.sqrt(stiff)
    if (watch) {
      const dx = watch[0] - this.root.position.x, dz = watch[2] - this.root.position.z, off = Math.atan2(dx, dz) - this.root.rotation.y
      const yaw = clamp(Math.atan2(Math.sin(off), Math.cos(off)), -1, 1), pitch = clamp((this.tall - 0.15 - watch[1]) / Math.max(0.6, Math.hypot(dx, dz)), -0.5, 0.6)
      want.neck = [pitch * 0.75 - (pose?.spine?.[0] || 0) * 0.6, yaw * 0.85 - (pose?.spine?.[1] || 0) * 0.7, yaw * -0.08]
    }
    for (const name of mixKeys) {
      const to = want[name], b = (this.have[name] ??= { r: to ? [...to] : [0, 0, 0], v: [0, 0, 0], w: 0 })
      b.w += ((to ? 1 : 0) - b.w) * (1 - Math.exp(-dt * 13))
      if (to) for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) { b.v[i] += ((to[i] - b.r[i]) * stiff - b.v[i] * damp) * h; b.r[i] += b.v[i] * h }
    }
    this.hop += (hop - this.hop) * (1 - Math.exp(-dt * 10))
    const beat = Math.abs(Math.sin(t * 6.6)), air = beat * 0.24 * this.hop, squash = this.hop * 0.07 * (beat - 0.42)
    for (let j = 0; j < n; j++) { this.lowV += ((dip - this.low) * 260 - this.lowV * 17) * h; this.low += this.lowV * h }
    const tallness = 1 + squash - this.low * 0.75
    this.root.scale.set(1 / Math.sqrt(tallness), tallness, 1 / Math.sqrt(tallness))
    this.root.position.y = air + (this.sit ? 0.02 : 0)
    this.body.person.position.y = sitting ? -0.37 : 0
    // The stage blends all bones by one weight, so each bone's own blend is folded in here.
    const shown = {}
    for (const name of mixKeys) { const b = this.have[name]; if (b.w > 0.97) shown[name] = b.r; else if (b.w > 0.03) shown[name] = b.r.map((r, i) => r * b.w + (this.last?.[name]?.[i] ?? 0) * (1 - b.w)) }
    this.body.animate(t, { emote, sitting, pose: shown, mix: 1 })
    this.last = Object.fromEntries(mixKeys.map((name) => { const r = this.body.bones[name]?.rotation; return [name, r ? [r.x, r.y, r.z] : [0, 0, 0]] }))
  }
}
export function people(kit, field) {
  const seats = [], keys = [], crowd = []
  // Onlookers keep to the sides, so they frame the table and never block a throw.
  const places = [[-2.0, -1.75, 0], [-2.35, -0.75, 0], [-2.1, 0.45, 0], [2.05, -1.35, 0], [2.4, -0.3, 0], [2.1, 0.75, 0], [4.18, -2.1, 1], [4.18, -1.2, 1], [-4.18, 1.6, 1]]
  places.forEach(([x, z, sit], i) => {
    const a = new Actor(kit, { look: (i * 5 + 1) % 6, outfit: (i * 3 + 2) % 8, hair: (i * 5) % 8, hat: [0, 1, 0, 2, 0, 0, 3, 0, 0][i], skin: (i * 2 + 1) % 6, extra: i % 4, pack: 4, shoes: i % 5 })
    a.root.position.set(x, sit ? 0.02 : 0, z)
    a.root.rotation.y = Math.atan2(-x, -z * 0.55)
    if (sit) a.root.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2
    a.sit = !!sit
    a.seed = i * 1.7
    kit.root.add(a.root)
    crowd.push(a)
  })
  const mood = { crowd: '', until: 0, at: 0 }, moods = []
  return {
    seats,
    feel(seat, how, now, long = 1.8) { moods[seat] = { how, at: now, until: now + long } },
    wake() { moods.length = 0; mood.until = 0; for (const a of seats) a.fresh = true },
    cheer(how, now, long = 1.8) { Object.assign(mood, { crowd: how, at: now, until: now + long }) },
    hand(seat, out) {
      const a = seats[seat], bone = a?.body.bones['elbow-1']
      if (!bone) return null
      a.root.updateWorldMatrix(true, true)
      return field.worldToLocal(bone.localToWorld(out.set(0, -a.fore, 0.035)))
    },
    head: (seat, out) => seats[seat] && field.localToWorld(out.copy(seats[seat].root.position).setY(seats[seat].tall + 0.2)),
    // act: { seat, clock, aim } for whoever has the ball. swing: { seat, k } for a defender's slap.
    frame(match, t, dt, now, act, swing, jitter, ballAt) {
      const list = match.seats.length ? match.seats : [], n = Math.max(2, list.length)
      list.forEach((s, i) => {
        const key = JSON.stringify(s.style)
        if (keys[i] !== key) {
          seats[i]?.body.remove()
          seats[i] = new Actor(kit, { ...s.style, pack: 4 })
          field.add(seats[i].root)
          keys[i] = key
          seats[i].fresh = true
        }
      })
      while (seats.length > list.length) { seats.pop()?.body.remove(); keys.pop() }
      const foes = act && 1 - team(act.seat)
      seats.forEach((a, i) => {
        const s = side(team(i)), from = spot(i, n), mine = act?.seat === i, own = moods[i]?.until > now ? moods[i] : null, pal = n > 2 && moods[(i + 2) % 4]
        // A partner feels it too, a beat later.
        const feel = own || (pal && pal.until > now && now > pal.at + 0.18 ? { at: pal.at + 0.18, how: pal.how === 'hands' ? 'palm' : pal.how } : null)
        // The ball decides where a thrower stands. Partners spread out so nobody shares a hoodie.
        const wait = !mine && n > 2, x = wait ? s * (i < 2 ? 0.42 : -0.42) : from.x - a.shoulder * s, z = s * (RELEASE.z + 0.6 + (wait && act && team(i) !== foes ? 0.22 : 0)), k = a.fresh ? 1 : 1 - Math.exp(-dt * 7)
        a.fresh = false
        a.root.position.x += (x - a.root.position.x) * k
        a.root.position.z += (z - a.root.position.z) * k
        const turn = (s > 0 ? Math.PI : 0) - (mine ? act.aim * 0.22 : 0), d = Math.atan2(Math.sin(turn - a.root.rotation.y), Math.cos(turn - a.root.rotation.y))
        a.root.rotation.y += d * k
        let o = { watch: ballAt }
        if (swing?.seat === i && swing.k < 0.5) o = { pose: swing.k < 0.07 ? P.swat0 : P.swat1, stiff: 900, dip: swing.k < 0.07 ? 0.05 : -0.04 }
        else if (mine && act.clock < 0.42) o = { pose: throwing(act.clock), stiff: act.clock > -WINDUP ? 1400 : 130, loose: act.clock > 0.04 ? 0.5 : 0.8, dip: act.clock < -WINDUP ? 0 : act.clock < -0.1 ? 0.07 : act.clock < 0.12 ? -0.06 : 0, watch: act.clock > 0.02 ? ballAt : null }
        else if (feel) {
          const age = now - feel.at, h = feel.how
          o = h === 'joy' ? (age < 0.7 ? { pose: P.pump, hop: 1 } : { emote: 3, hop: 0.9 }) : h === 'party' ? { emote: i % 2 ? 3 : 2, hop: 0.7 } : h === 'hands' ? { pose: P.hands } : h === 'sad' ? { pose: P.knees, stiff: 60 } : h === 'palm' ? { emote: 5 } : h === 'shrug' ? { emote: 4 } : h === 'yuck' ? { pose: P.yuck, stiff: 210, loose: 0.42 } : {}
        } else if (foes === team(i)) o = { pose: P.guard, stiff: 70, watch: ballAt }
        if (jitter === i && mine && act.clock < 0) { a.root.position.x += Math.sin(t * 61) * 0.006; o.pose = mixed(o.pose || P.ready, { spine: [0.03, Math.sin(t * 43) * 0.4, Math.sin(t * 37) * 0.35], neck: [Math.sin(t * 51) * 0.6, 0, 0] }, 0.14) }
        a.frame(t, dt, o)
      })
      const how = mood.until > now ? mood.crowd : ''
      const at = ballAt && field.rotation.y ? [-ballAt[0], ballAt[1], -ballAt[2]] : ballAt
      crowd.forEach((a, i) => {
        const late = now - mood.at > (i % 5) * 0.07, wild = (i * 7) % 3
        let o = { watch: at }
        if (how && late) o = how === 'joy' ? { emote: wild === 1 ? 2 : 3, hop: a.sit ? 0 : 0.8 } : how === 'ooh' ? { pose: wild ? P.hands : P.lean, watch: at } : how === 'yuck' ? { pose: wild === 1 ? P.lean : P.yuck } : { emote: wild === 1 ? 5 : 4 }
        else if (act && act.clock > -0.2 && act.clock < 1.6) o = { pose: P.lean, stiff: 50, watch: at }
        o.sitting = a.sit
        if (a.sit) o.pose = null
        a.frame(t + a.seed, dt, o)
      })
    },
  }
}
