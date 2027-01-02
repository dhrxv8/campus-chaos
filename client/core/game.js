import { cast, chapters, mod } from './story.js'
import {blocked,benches,seatSide} from '../geo/navigation.js'
import { takeSeat, seatWalk } from './campus-life.js'
import { community, socialTick, initSocial, leaveRoom, socialState, daily } from './community.js'
import { nickname, visible, chat } from './social.js'
import { VIEW, DAY, SPAWN, LAWN, clamp, dist } from './config.js'
import { initNpcs, npcTick, npcsFor, talk } from './npcs.js'
import { bump, shove } from './shove.js'
import { down } from './falls.js'
import { sites, move, closest, shaded } from './world.js'
import { garage, interact, activity, traffic, drop, study } from './streets.js'
import {
  start,
  tasks,
  initMissions,
  missionAction,
  join,
  leave,
  retry,
  eventAction,
  missionState,
} from './missions.js'
import { crewAction, walkers } from './crew.js'
import { freshList, glance, acted, listTick, listState } from './bucket.js'
import { weatherTick, heatRate } from './weather.js'
import { initPhone, openHandset, closeHandset, phoneAction, phoneTick, crewState, patrol } from './phone.js'
import { initAura, restoreAura, unbindAura, aura, auraAction, auraState, auraTick } from './aura.js'
import { initArcade, matchAction, arcadeTick, arcadeState, leaveMatch } from './arcade.js'
import { discardSummon, summon, summonState, summonTick, useSummon } from './summon.js'
export const idle = () => ({ x: 0, y: 0, run: false })
// A stick position. Anything that is not a number counts as centred.
const axis = (v) => (typeof v === 'number' && v ? clamp(v, -1, 1) : 0)
function jump(g, p) {
  if (p.carrying || p.ride || p.vehicle || p.seated != null || p.energy <= 3 || g.time - (p.jumpAt ?? -1) <= 0.8) return false
  p.jumpAt = g.time
  p.energy -= 2
  delete p.hop
  return true
}
export class Game {
  constructor(send) {
    this.players = new Map()
    this.send = send
    this.time = 0
    this.extras = []
    // Tempe's real weather, set from outside. Stays empty when nobody can reach the feed.
    this.weather = null
    initNpcs(this)
    initSocial(this)
    daily(this)
    initMissions(this)
    this.parked = garage()
    this.summons = new Map()
    this.summonSequence = 0
    initPhone(this)
    initArcade(this)
    initAura(this)
    // Missions, characters and the bucket list all pay aura through this one call.
    this.aura = (p, reason, options) => aura(this, p, reason, options)
  }
  add(id, data) {
    const look = clamp(Number.isFinite(data.look) ? data.look | 0 : 0, 0, 5)
    const p = {
      ...(data.start === 'lawn' ? LAWN : SPAWN),
      id,
      name: nickname(data.name),
      blocks: new Set(),
      hiddenPins: [],
      friends: [],
      requests: [],
      owned: [],
      chase: [],
      look,
      outfit: look,
      dye: 0,
      ...cast[look].style,
      chapter: 0,
      energy: 95,
      hunger: 88,
      vibes: 72,
      cash: 75,
      gpa: 3.2,
      heat: 12,
      stars: 0,
      zone: '',
      face: 1,
      vx: 0,
      vy: 0,
      input: idle(),
      vehicle: 0,
      score: 0,
      list: freshList(),
    }
    restoreAura(p)
    if (this.players.size) {
      const a = this.players.size * 2.4,
        r = 0.94 + this.players.size * 0.047
      p.x += Math.sin(a) * r
      p.y += Math.cos(a) * r
    }
    if(blocked(p))Object.assign(p,data.start === 'lawn' ? LAWN : SPAWN);this.players.set(id,p)
    openHandset(this, p)
    return p
  }
  remove(p) {
    closeHandset(this, p)
    leaveMatch(this, p)
    leave(this, p, true)
    drop(this, p)
    discardSummon(this, p)
    unbindAura(p)
    leaveRoom(this, p)
    this.players.delete(p.id)
    for (const q of this.players.values())
      for (const k of ['requests', 'friends']) q[k] = q[k].filter((id) => id !== p.id)
  }
  tip(p, text) {
    this.send(p, { t: 'tip', text })
  }
  action(p, a) {
    if (a.t === 'input') return this.perform(p, a)
    const was = glance(p)
    this.perform(p, a)
    acted(this, p, a, was)
  }
  perform(p, a) {
    if (a.t === 'phone' && (!p.match || a.op === 'close')) return phoneAction(this, p, a)
    if (a.t === 'match') return matchAction(this, p, a)
    // Seated or watching, only social actions pass. Everything else belongs to the campus.
    if (p.match && !['chat', 'emote', 'friend', 'scores', 'input'].includes(a.t)) return
    if (a.t === 'aura') return auraAction(this, p, a)
    if (a.t === 'summon') return summon(this, p, a)
    // Flat on the floor. Steering and talking still work, the rest waits.
    if(down(p,this.time)&&['jump','sit','use','action','emote'].includes(a.t))return
    if(a.t==='shove')return shove(this,p,typeof a.look==='number'?a.look:undefined)
    // A press just before landing is remembered, so the next hop is not swallowed.
    if(a.t==='jump'&&!jump(this,p)&&this.time-(p.jumpAt??-1)>.5)p.hop=this.time+.35
    if(a.t==='sit'){
      if(p.seated!=null){p.seated=null;return}
      if(p.toSeat){delete p.toSeat;delete p.heading;return}
      if(p.zone||p.ride||p.vehicle||p.task||this.time-(p.jumpAt??-1)<.75)return
      const seat=closest(p,benches)
      if(!seat||dist(p,seat)>1.62)return this.tip(p,'Stand beside a bench to sit.')
      if([...this.players.values(),...this.npcs].some(a=>a.seated===seat.index))return this.tip(p,'That seat is taken.')
      const side=seatSide(seat)
      if(!side)return this.tip(p,'No legroom here. Try the next bench.')
      if(!takeSeat(this,p,seat,side))return this.tip(p,'Walk round to the front of the bench.')
      return
    }
    if(a.t==='use'){
      p.seated=null
      if(useSummon(this,p))return
    }
    if (a.t === 'input')
      p.input = { x: axis(a.x), y: axis(a.y), run: !!a.run, up: axis(a.up), back: !!a.back }
    if (a.t !== 'input') community(this, p, a)
    if (a.t === 'chat') chat(this, p, a)
    if (a.t === 'story' && !p.task) {
      const chapter = chapters[p.chapter]
      if (!chapter) return this.tip(p, 'Campus Legend · All chapters cleared. Replay any mission with J.')
      start(this, p, chapter.mission)
    }
    if (a.t === 'start') start(this, p, a.i)
    if (a.t === 'joinTask') join(this, p, a.id)
    if (a.t === 'leaveTask') leave(this, p, true)
    if (a.t === 'retryTask') retry(this, p)
    if (crewAction(this, p, a)) return
    if (a.t === 'use' && p.task?.i !== 5) interact(this, p)
    if (a.t === 'study') study(this, p, a)
    if (a.t === 'action' || a.t === 'answer' || a.t === 'emote') {
      if (eventAction(this, p, a) || missionAction(this, p, a)) return
      if (a.t === 'action' && !talk(this, p)) activity(this, p)
    }
    if (a.t === 'scores') {
      const top = (list) => [...list].sort((a, b) => b.score - a.score).slice(0, 10)
      this.send(p, {
        t: 'ranking',
        room: top(this.winners.values()),
        all: this.best?.() || top(this.winners.values()),
      })
    }
  }
  tick(dt) {
    this.time += dt
    summonTick(this)
    daily(this)
    this.hour = (7.2 + (this.time * 24) / DAY) % 24
    for (const p of this.players.values()) {
      const locked = (p.task?.i === 4 && this.runs.get(p.task.id)?.elapsed < 9) || p.task?.hp === 0 || down(p, this.time)
      if (locked && p.toSeat) { delete p.toSeat; delete p.heading }
      const input = locked ? idle() : seatWalk(this, p, socialTick(this, p))
      // A turn given on arrival lasts until they move off or sit down.
      if (p.heading != null && !p.toSeat && (input.x || input.y || p.seated != null || p.vehicle)) delete p.heading
      move(p, input, dt)
      bump(this, p)
      if (p.hop && (this.time > p.hop || down(p, this.time) || jump(this, p))) delete p.hop
      p.heat = clamp(
        p.heat + dt * (shaded(p) ? -4 : this.hour > 7 && this.hour < 19 ? 0.48 * heatRate(this.weather) : -1),
        0,
        100,
      )
      p.energy = clamp(
        p.energy +
          dt * ((!p.vehicle && p.input.run && Math.hypot(p.vx, p.vy) > 3 ? -mod(p, 'sprintDrain', 1.6) : 1) - (p.heat > 85 ? 1.3 : 0)),
        0,
        100,
      )
      p.hunger = clamp(p.hunger - dt * 0.07, 0, 100)
    }
    for (const p of this.players.values()) traffic(this, p, dt)
    npcTick(this, dt)
    tasks(this, dt)
    phoneTick(this, dt)
    listTick(this, dt)
    weatherTick(this, dt)
    // Classmates, visitors and scooters that belong to missions in progress.
    this.extras = [...this.runs.values()].flatMap(walkers)
    arcadeTick(this, dt)
    auraTick(this, dt)
  }
  snapshot(p, publicActors) {
    const near = (q) => Math.abs(q.x - p.x) < VIEW && Math.abs(q.y - p.y) < VIEW
    const pub = (q) => {
      const existing = publicActors?.get(q)
      if (existing) return existing
      const {
        id,
        name,
        look,
        outfit,
        zone,
        face,
        vehicle,
        hat,
        extra,
        hair,
        emote,
        guide,
        ride,
        speaking,
      } = q
      const actor = {
        id,
        name,
        look,
        outfit,
        zone,
        face,
        vehicle,
        hat,
        extra,
        hair,
        emote,
        guide,
        ride,
        speaking,
        aura: q.npc ? undefined : Math.round(q.aura / 100) * 100,
        alt: q.alt > 0 ? +q.alt.toFixed(2) : undefined, seat: q.seat,
        jumpAt:q.jumpAt,seated:q.seated,sitSide:q.sitSide,body:q.body,dye:q.dye,shoes:q.shoes,pack:q.pack,
        fellAt:q.fellAt,fellDir:q.fellDir,shoveAt:q.shoveAt,shoveDir:q.shoveDir,
        summonRide:q.summonRide,scooterHeading:q.scooterHeading,scooterStep:q.scooterStep,
        x: +q.x.toFixed(2),
        y: +q.y.toFixed(2),
        vx: +q.vx.toFixed(1),
        vy: +q.vy.toFixed(1),
      }
      // A player turning round to sit.
      if (q.heading != null) actor.heading = q.heading
      if (q.npc) {
        actor.npc = true
        actor.kind = q.kind
        Object.assign(actor, { line: q.line, lineAt: q.lineAt, lineTo: q.lineTo })
      }
      publicActors?.set(q, actor)
      return actor
    }
    const { blocks, input, hiddenPins, chase, rental, list, auraLog, scooterBlocked, ...me } = p
    const summoned = summonState(this, p, near)
    return {
      t: 'state',
      me,
      ...socialState(this, p),
      ...missionState(this, p),
      crew: crewState(this, p),
      ...arcadeState(this, p),
      parked: p.zone ? [] : [...this.parked.filter(near), ...summoned.parked],
      summons: summoned.summons,
      players: [...this.players.values()].filter((q) => p !== q && near(q) && visible(p, q)).map(pub),
      npcs: [
        ...npcsFor(this, p, near),
        ...this.extras.filter((q) => near(q) && (q.zone || '') === p.zone),
        ...(p.zone ? [] : patrol(this).filter(near)),
      ].map(pub),
      time: this.time,
      hour: this.hour,
      bucket: listState(p),
      auraProgress: auraState(this, p),
      weather: this.weather,
    }
  }
}
