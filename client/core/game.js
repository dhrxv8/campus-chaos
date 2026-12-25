import { cast, chapters, mod } from './story.js'
import {blocked,benches} from '../geo/navigation.js'
import { community, socialTick, initSocial, leaveRoom, socialState, daily } from './community.js'
import { nickname, visible, chat } from './social.js'
import { VIEW, DAY, SPAWN, clamp, dist } from './config.js'
import { sites, crowd, move, closest, shaded } from './world.js'
import { garage, interact, activity, traffic, dodge, drop, study } from './streets.js'
import {
  start,
  tasks,
  initMissions,
  missionAction,
  join,
  leave,
  eventAction,
  missionState,
} from './missions.js'
import { initPhone, openHandset, closeHandset, phoneAction, phoneTick, crewState, patrol } from './phone.js'
import { initAura, auraTick } from './aura.js'
import { initArcade, matchAction, arcadeTick, arcadeState, leaveMatch } from './arcade.js'
export const idle = () => ({ x: 0, y: 0, run: false })
export class Game {
  constructor(send) {
    this.players = new Map()
    this.send = send
    this.time = 0
    this.npcs = crowd()
    initSocial(this)
    daily(this)
    initMissions(this)
    this.parked = garage()
    initPhone(this)
    initArcade(this)
    initAura(this)
  }
  add(id, data) {
    const look = clamp(Number.isFinite(data.look) ? data.look | 0 : 0, 0, 5)
    const p = {
      ...SPAWN,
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
      aura: 0,
    }
    if (this.players.size) {
      const a = this.players.size * 2.4,
        r = 0.94 + this.players.size * 0.047
      p.x += Math.sin(a) * r
      p.y += Math.cos(a) * r
    }
    if(blocked(p))Object.assign(p,SPAWN);this.players.set(id,p)
    openHandset(this, p)
    return p
  }
  remove(p) {
    closeHandset(this, p)
    leaveMatch(this, p)
    leave(this, p)
    drop(this, p)
    leaveRoom(this, p)
    this.players.delete(p.id)
    for (const q of this.players.values())
      for (const k of ['requests', 'friends']) q[k] = q[k].filter((id) => id !== p.id)
  }
  tip(p, text) {
    this.send(p, { t: 'tip', text })
  }
  action(p, a) {
    if (a.t === 'phone' && (!p.match || a.op === 'close')) return phoneAction(this, p, a)
    if (a.t === 'match') return matchAction(this, p, a)
    // Seated or watching, only social actions pass. Everything else belongs to the campus.
    if (p.match && !['chat', 'emote', 'friend', 'scores', 'input'].includes(a.t)) return
    if(a.t==='jump' && !p.ride&&!p.vehicle&&p.seated==null&&p.energy>3&&this.time-(p.jumpAt??-1)>.8){p.jumpAt=this.time;p.energy-=2}
    if(a.t==='sit'){
      if(p.seated!=null){p.seated=null;return}
      if(p.zone||p.ride||p.vehicle||p.task||this.time-(p.jumpAt??-1)<.75)return
      const seat=closest(p,benches)
      if(!seat||dist(p,seat)>1.62)return this.tip(p,'Stand beside a bench to sit.')
      if([...this.players.values()].some(a=>a.seated===seat.index))return this.tip(p,'That seat is taken.')
      const side=p.y<seat.y?-1:1
      if(blocked({x:seat.x,y:seat.y+side*.392}))return this.tip(p,'Try the other side.')
      Object.assign(p,{x:seat.x,y:seat.y+side*.392,vx:0,vy:0,seated:seat.index,sitSide:side,following:null})
      return
    }
    if(a.t==='use')p.seated=null
    if (a.t === 'input')
      p.input = { x: clamp(+a.x || 0, -1, 1), y: clamp(+a.y || 0, -1, 1), run: !!a.run }
    if (a.t !== 'input') community(this, p, a)
    if (a.t === 'chat') chat(this, p, a)
    if (a.t === 'story' && !p.task) {
      const chapter = chapters[p.chapter]
      if (!chapter) return this.tip(p, 'Campus Legend · All chapters cleared. Replay any mission with J.')
      start(this, p, chapter.mission)
    }
    if (a.t === 'start') start(this, p, a.i)
    if (a.t === 'joinTask') join(this, p, a.id)
    if (a.t === 'leaveTask') leave(this, p)
    if (a.t === 'use' && p.task?.i !== 5) interact(this, p)
    if (a.t === 'study') study(this, p, a)
    if (a.t === 'action' || a.t === 'answer' || a.t === 'emote') {
      if (eventAction(this, p, a) || missionAction(this, p, a)) return
      if (a.t === 'action') activity(this, p)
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
    daily(this)
    this.hour = (9 + (this.time * 24) / DAY) % 24
    for (const p of this.players.values()) {
      const locked = (p.task?.i === 4 && this.runs.get(p.task.id)?.elapsed < 9) || p.task?.hp === 0
      move(p, locked ? idle() : socialTick(this, p), dt)
      p.heat = clamp(
        p.heat + dt * (shaded(p) ? -4 : this.hour > 7 && this.hour < 19 ? 0.48 : -1),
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
    this.npcs.forEach((p, i) => {
      p.emote=p.nightlife&&(this.hour<5||this.hour>18)?2:0
if (dodge(this, p, dt)) return
      if (p.kind === 'club') return
      const angle = i * 4 + this.time * (p.kind === 'skater' ? 0.83 : 0.28)
      const x = p.home.x + Math.cos(angle) * (p.kind === 'skater' ? 6 : 2.7) - p.x,
        y = p.home.y + Math.sin(angle) * 1.8 - p.y
      move(p, { x: x * 0.3, y: y * 0.3 }, dt)
    })
    tasks(this, dt)
    phoneTick(this, dt)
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
        jumpAt:q.jumpAt,seated:q.seated,sitSide:q.sitSide,skin:q.skin,features:q.features,shoes:q.shoes,pack:q.pack,
        x: +q.x.toFixed(2),
        y: +q.y.toFixed(2),
        vx: +q.vx.toFixed(1),
        vy: +q.vy.toFixed(1),
      }
      if (q.npc) {
        actor.npc = true
        actor.kind = q.kind
      }
      publicActors?.set(q, actor)
      return actor
    }
    const { blocks, input, hiddenPins, chase, rental, ...me } = p
    return {
      t: 'state',
      me,
      ...socialState(this, p),
      ...missionState(this, p),
      crew: crewState(this, p),
      ...arcadeState(this, p),
      parked: p.zone ? [] : this.parked.filter(near),
      players: [...this.players.values()].filter((q) => p !== q && near(q) && visible(p, q)).map(pub),
      npcs: p.zone ? [] : [...this.npcs, ...patrol(this)].filter(near).map(pub),
      time: this.time,
      hour: this.hour,
    }
  }
}
