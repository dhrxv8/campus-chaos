import { clamp, dist } from './config.js'
import { sites } from './world.js'
import { load, grab, letGo, haul, lifted, dropAll, spot } from './carry.js'
import { classmate, cue, finder, lane, moment, say, seats, stroll, team } from './crew.js'
import { settle } from './missions.js'
// Couch Commute. Palm Walk, one free couch, and a door nobody measured.
const start = () => sites.palm.y + 32
const steps = () => sites.palm.y - 62
const door = () => sites.palm.y - 172
// Scooter traffic, as a share of the way there.
const busy = [[0.1, 0.36], [0.6, 0.9]]
const heaves = 6, shoves = 3
const chatter = ['On your left!', 'Is that a couch?', 'Coming through!', 'I have class! In a different city!', 'Move the furniture!']
const crash = ['My iced coffee!', 'That is a COUCH!', 'I was on a phone call!', 'Who parks a couch?']
const thunk = ['Who measured this?', 'Turn it. No, the other turn.', 'It fit in my head.', 'We could just live out here.']
const oops = ['Mine slipped first.', 'My back is a sophomore.', 'Nobody saw that.', 'It bounced. Couches bounce.']
const pick = (r, list) => list[(r.lines = (r.lines || 0) + 1) % list.length]
const share = (r) => clamp((start() - r.couch.y) / (start() - door()), 0, 1)
const north = Math.PI / 2
// Shortest turn that puts the long side along the walkway.
const straighten = (o, dt) => {
  const off = Math.atan2(Math.sin(2 * (north - o.angle)), Math.cos(2 * (north - o.angle))) / 2
  o.angle += off * (1 - Math.exp(-dt * 6))
}
const carriers = (r, find) => r.couch.hands.filter(Boolean).map(find)
function hurt(g, r, amount, words) {
  const o = r.couch
  o.condition = Math.max(5, o.condition - amount)
  if (words) {
    const q = seats(g, r)[(r.lines || 0) % seats(g, r).length]
    say(g, q, pick(r, words))
  }
}
// A heave only counts when everyone holding the couch lifts within the same moment.
function heave(g, r, p) {
  const find = finder(g, r), crew = carriers(r, find)
  if (!crew.includes(p) || r.rest > r.elapsed) return
  r.pull ??= { at: r.elapsed, by: new Set(), ready: r.stage !== 'door' || inPlace(r) }
  r.pull.by.add(p.id)
}
const inPlace = (r) => Math.abs(r.couch.tilt) > 0.3
function pulling(g, r) {
  if (!r.pull) return
  const crew = carriers(r, finder(g, r))
  for (const b of r.bots)
    if (r.couch.hands.includes(b.id) && r.elapsed - r.pull.at > 0.2) r.pull.by.add(b.id)
  const all = crew.every((q) => r.pull.by.has(q.id))
  if (!all && r.elapsed - r.pull.at < 0.75) return
  const good = all && r.pull.ready
  r.pull = null
  r.rest = r.elapsed + 0.35
  if (good) {
    r.done++
    cue(g, r, 'heave')
  } else {
    r.couch.grip -= 16
    cue(g, r, 'thunk')
    hurt(g, r, 3, r.stage === 'door' ? thunk : oops)
  }
}
function traffic(g, r, dt) {
  const o = r.couch, part = share(r), live = busy.some(([a, b]) => part > a && part < b)
  if (live && r.stage === 'carry' && lifted(o) && r.elapsed > (r.nextRider || 0)) {
    r.nextRider = r.elapsed + 4.2
    const n = r.riders = (r.riders || 0) + 1
    r.walkers.push({
      id: 'rider' + r.id + '-' + n, name: 'Scooter', npc: true, kind: 'rider', look: n % 6, body: 7 + (n * 4) % 15, outfit: (n * 3) % 8, vehicle: 1,
      x: lane(o.y - 24), y: o.y - 24, off: [-0.95, 0.15, 0.95][n % 3], vx: 0, vy: 5.6, face: 1, emote: 0, zone: '',
    })
  }
  for (const q of r.walkers) {
    const old = q.x
    q.y += 5.6 * dt
    q.x += (lane(q.y) + q.off - q.x) * (1 - Math.exp(-dt * 5))
    q.vx = (q.x - old) / dt
    q.vy = 5.6
    if (!q.rang && o.y - q.y < 13) {
      q.rang = true
      cue(g, r, 'bell')
      say(g, q, pick(r, chatter))
    }
    if (q.hit || !lifted(o)) continue
    if ([-0.8, 0, 0.8].some((k) => dist(q, spot(o, [k, 0])) < 0.72)) {
      q.hit = true
      const crew = carriers(r, finder(g, r))
      const steady = crew.filter((p) => p.brace > r.elapsed).length >= crew.length / 2
      o.grip -= steady ? 8 : 45
      if (!steady) hurt(g, r, 4)
      say(g, q, steady ? 'Nice couch.' : pick(r, crash))
      cue(g, r, steady ? 'heave' : 'thunk')
      q.off += q.off < 0 ? -0.8 : 0.8
    }
  }
  r.walkers = r.walkers.filter((q) => q.y < o.y + 16)
}
function helpers(g, r, dt) {
  const o = r.couch, humans = team(g, r).filter((p) => p.carrying)
  for (const b of r.bots) {
    if (!b.carrying) {
      b.input = { x: 0, y: 0, run: false }
      // Classmates take whichever end nobody has, once somebody else commits.
      const free = o.hands.map((id, i) => i).filter((i) => !o.hands[i])
      const lonely = free.find((i) => !o.hands.some((id, j) => id && j % 2 === i % 2)) ?? free[0]
      const to = spot(o, [[-1.7, -0.24], [1.7, 0.24], [-1.7, 0.24], [1.7, -0.24]][humans.length ? lonely : 1])
      const there = stroll(b, to, dt, true, 0.4)
      if (humans.length && there) grab(o, b, 1)
      continue
    }
    if (!humans.length) { letGo(o, b); continue }
    // They follow the people they are carrying with.
    const n = humans.length
    b.input = {
      x: humans.reduce((s, p) => s + p.input.x, 0) / n,
      y: humans.reduce((s, p) => s + p.input.y, 0) / n,
      run: humans.some((p) => p.input.run),
    }
    if (humans.some((p) => p.brace > r.elapsed)) b.brace = r.elapsed + 0.3
  }
}
function guideCrew(g, r) {
  const o = r.couch
  const done = r.stage === 'in' ? 3 : r.past ? 2 : r.stage === 'steps' ? 1 : 0
  for (const p of team(g, r)) {
    const next = r.past ? door() : steps()
    const here = p.carrying ? { id: 'delivery' + r.id, name: r.past ? 'Move-in door' : 'Palm Walk stairs', x: lane(next), y: next } : { id: 'couch' + r.id, name: 'The couch', x: o.x, y: o.y }
    Object.assign(p.task, {
      goal: null, mark: here, done, total: 4,
      objective: !p.carrying ? 'Pick up the couch' : r.stage === 'steps' ? 'Lift the couch up the stairs' : r.stage === 'door' ? 'Squeeze the couch through the door' : 'Carry the couch north',
      milestone: ['', 'Stairs reached', 'Couch made it up the stairs', 'Couch delivered'][done],
      hint: !p.carrying ? 'Press E at a corner of the couch.'
        : !lifted(o) ? 'Wait for a teammate to grab the other end.'
        : r.stage === 'steps' ? 'Press Space together to lift · ' + r.done + '/' + heaves
        : r.stage === 'door' ? 'Press Space when it tips into the opening · ' + r.done + '/' + shoves
        : r.stage === 'in' ? 'It fits. Nobody breathe.'
        : 'Walk together toward the gold ring on Palm Walk.',
    })
  }
}
export const couch = {
  min: 2, max: 4, late: true,
  meet: 'Wait for friends, or press Space to start',
  spawn: (r, i) => {
    const y = r.couch ? r.couch.y : start(), x = r.couch ? r.couch.x : lane(y)
    // One at each end first, so a pair is ready to lift.
    return { x: x + [0.3, -0.3, -0.9, 0.9][i % 4], y: y + [2, -2, 2.3, -2.3][i % 4] }
  },
  begin(g, r) {
    r.stage = 'carry'
    r.done = 0
    r.couch = load('couch' + r.id, 'couch', lane(start()), start(), north)
    r.props = [
      r.couch,
      { id: 'steps' + r.id, kind: 'steps', x: lane(steps()), y: steps(), angle: 0 },
      { id: 'door' + r.id, kind: 'door', x: lane(door()), y: door(), angle: 0 },
    ]
  },
  enter(g, r) {
    // A friend who joins late takes over from a classmate.
    const spare = r.bots[0]
    if (!spare || r.members.length + r.bots.length <= 2) return
    if (spare.carrying) letGo(r.couch, spare)
    r.bots.shift()
  },
  exit(g, r, p) {
    if (p.carrying) letGo(r.couch, p)
    // A crew that shrinks to one still needs a second pair of hands.
    if (r.members.length + r.bots.length - 1 < 2) classmate(r, p.x, p.y)
  },
  tick(g, r, dt) {
    const o = r.couch, find = finder(g, r)
    if (r.left <= 0) {
      dropAll(o, find)
      return settle(g, r, () => ({ ok: false, grade: 'D', reward: 0, title: 'Outdoor Living Room', note: 'The couch lives on Palm Walk now. It has a better social life than you.' }))
    }
    helpers(g, r, dt)
    const crew = team(g, r), held = lifted(o)
    if (r.stage === 'steps' || r.stage === 'door') {
      straighten(o, dt)
      if (held) pulling(g, r)
      else r.pull = null
    }
    if (r.stage === 'steps') {
      const goal = steps() + 2.9 - (5.8 * r.done) / heaves
      o.y += (goal - o.y) * (1 - Math.exp(-dt * 6))
      o.x += (lane(o.y) - o.x) * (1 - Math.exp(-dt * 6))
      if (r.done >= heaves && o.y < steps() - 2.6) { r.stage = 'carry'; r.past = true }
    }
    if (r.stage === 'door') {
      o.tilt = held ? Math.sin(r.elapsed * 2.6) * 0.46 : 0
      const goal = door() + 1.75 - r.done * 0.42
      o.y += (goal - o.y) * (1 - Math.exp(-dt * 7))
      o.x += (lane(o.y) - o.x) * (1 - Math.exp(-dt * 6))
      if (r.done >= shoves) {
        r.stage = 'in'
        r.until = r.elapsed + 2.4
        cue(g, r, 'win')
        say(g, seats(g, r).at(-1), 'We are never moving again.')
      }
    }
    if (r.stage === 'in') {
      o.tilt *= 0.9
      o.y += (door() - 2.6 - o.y) * (1 - Math.exp(-dt * 3))
    }
    const event = haul(o, find, dt, r.stage !== 'carry')
    if (event === 'drop') {
      hurt(g, r, 13, oops)
      cue(g, r, 'crash')
      o.tilt = 0
      r.pull = null
      r.drops = (r.drops || 0) + 1
      crew.forEach((p) => moment(g, p, { key: 'couch drop', amount: -40, text: 'Dropped a couch in public' }))
      crew.forEach((p) => g.tip(p, 'You dropped the couch. Press E to pick it up.'))
    }
    if (event === 'bump' && o.bumpAt < r.elapsed) {
      o.bumpAt = r.elapsed + 1
      o.grip -= 12
      cue(g, r, 'thunk')
    }
    // Nobody is touching it, so the next lift starts fresh.
    if (!o.hands.some(Boolean)) o.grip = Math.max(o.grip, 80)
    if (r.stage === 'carry' && held) {
      if (!r.past && o.y < steps() + 3) { r.stage = 'steps'; r.done = 0 }
      else if (o.y < door() + 2.1) { r.stage = 'door'; r.done = 0 }
    }
    traffic(g, r, dt)
    guideCrew(g, r)
    if (r.stage === 'in' && r.elapsed > r.until) {
      const c = o.condition
      dropAll(o, find)
      settle(g, r, () => ({
        ok: true,
        grade: c >= 85 ? 'A+' : c >= 65 ? 'A' : c >= 40 ? 'B' : 'C',
        reward: 70 + Math.round(c * 0.8),
        title: c >= 85 ? 'Professional Movers' : c >= 40 ? 'Couch Commuter' : 'It Is A Chair Now',
        note: 'Couch condition: ' + Math.round(c) + '%. Drops: ' + (r.drops || 0) + '. Your roommate already has a couch.',
      }))
    }
  },
  action(g, r, p, a) {
    const o = r.couch
    if (a.t === 'use' || (a.t === 'crew' && a.id === 'grab')) {
      if (r.stage === 'in') return true
      if (p.carrying) letGo(o, p)
      else if (!grab(o, p)) g.tip(p, o.hands.every(Boolean) ? 'Every corner is taken.' : 'Get closer to a free corner.')
      return true
    }
    if (a.t === 'action') {
      if (!p.carrying) grab(o, p)
      else if (r.stage === 'carry') p.brace = r.elapsed + 1
      else heave(g, r, p)
      return true
    }
    return false
  },
  panel(g, r, p) {
    const o = r.couch, near5 = (v) => Math.max(0, Math.ceil(v / 5) * 5)
    return {
      title: 'Couch Commute',
      line: !p.carrying ? 'Grab a corner. It takes two ends to lift.'
        : r.stage === 'steps' ? 'Everyone press Space at the same moment.'
        : r.stage === 'door' ? 'Everyone press Space while the couch is tipped.'
        : r.stage === 'in' ? 'Somehow, it fits.'
        : 'Walk the same way. Space braces for scooters.',
      ready: r.stage === 'door' && inPlace(r) && lifted(o),
      meters: [
        { name: 'Grip', value: near5(o.grip) },
        { name: 'Couch', value: near5(o.condition) },
        { name: 'Distance', value: near5(share(r) * 100) },
      ],
      roster: seats(g, r).map((q) => ({ name: q.name, me: q === p, tag: q.carrying ? '' : 'not holding' })),
      choices: r.stage === 'in' ? [] : [{ id: 'grab', label: p.carrying ? 'Let go' : 'Grab', key: 'E' }],
    }
  },
}
