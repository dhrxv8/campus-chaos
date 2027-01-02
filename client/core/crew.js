import { blocked } from '../geo/navigation.js'
import { dist, TIMERS } from './config.js'
import { passerBy } from './bodies.js'
import { move, sites, students } from './world.js'
import { couch } from './couch.js'
import { project } from './project.js'
import { tour } from './tour.js'
// Missions built for friends. They share a lobby, classmates who fill empty spots,
// speech bubbles, and one panel whose contents come from the server.
export const FIRST = 6
// Looked up on use, because these modules import each other.
const kind = (i) => ({ 6: couch, 7: project, 8: tour })[i]
export const crewSize = (i) => {
  const k = kind(i)
  return k ? [k.min, k.max] : [1, 6]
}
const LOBBY = 90
export const seats = (g, r) => [...r.members.map((id) => g.players.get(id)), ...r.bots]
export const finder = (g, r) => (id) => g.players.get(id) || r.bots.find((b) => b.id === id)
export const team = (g, r) => r.members.map((id) => g.players.get(id))
export function classmate(r, x, y, zone = '') {
  const n = r.hired = (r.hired || 0) + 1, i = Number(r.id) * 3 + n * 5
  const bot = {
    id: 'mate' + r.id + '-' + n, name: students[i % students.length], look: i % 6, body: passerBy(i & 1, i >> 1), outfit: (i + 2) % 8,
    npc: true, kind: 'classmate', x, y, zone, vx: 0, vy: 0, face: 1, energy: 100, hunger: 100,
    emote: 0, input: { x: 0, y: 0, run: false },
  }
  r.bots.push(bot)
  return bot
}
export function stroll(q, to, dt, run = false, stop = 0.25) {
  const d = dist(q, to)
  if (d <= stop) { q.vx = q.vy = 0; return true }
  q.energy = 100
  const k = Math.min(1, d * 2)
  move(q, { x: ((to.x - q.x) / d) * k, y: ((to.y - q.y) / d) * k, run }, dt)
  return false
}
export function say(g, q, text) {
  for (const p of g.players.values())
    if (p.zone === (q.zone || '') && dist(p, q) < 15 && !p.blocks.has(q.id) && !q.blocks?.has(p.id))
      g.send(p, { t: 'say', id: q.id, text })
}
export const cue = (g, r, sound) => team(g, r).forEach((p) => g.send(p, { t: 'cue', sound }))
// The single place these missions report aura. When the aura score is merged, set
// game.aura = (p, reason, options) => aura(game, p, reason, options).
export const moment = (g, p, reason, options) => g.aura?.(p, reason, options)
export const note = (r, text) => {
  r.log.unshift(text)
  r.log.length = Math.min(3, r.log.length)
}
// The open middle of Palm Walk. Measured from the map, so it follows map changes.
let measured
export function lane(y) {
  const { x, y: mid } = sites.palm, from = mid - 182, step = 2
  if (!measured) {
    const open = (a, b) => {
      for (let i = 0; i < 12; i++)
        if (blocked({ x: a + 1.35 * Math.cos(i * 0.5236), y: b + 1.35 * Math.sin(i * 0.5236) })) return false
      return !blocked({ x: a, y: b })
    }
    measured = []
    let last = x
    for (let b = from; b <= mid + 42; b += step) {
      for (let k = 0; k < 41; k++) {
        const a = last + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2
        if (open(a, b)) { last = a; break }
      }
      measured.push(last)
    }
  }
  const f = Math.min(measured.length - 1.001, Math.max(0, (y - from) / step)), i = Math.floor(f)
  return measured[i] + (measured[i + 1] - measured[i]) * (f - i)
}
export function openCrew(r) {
  Object.assign(r, { crew: true, stage: 'lobby', bots: [], props: [], walkers: [], log: [], opened: 0, seat: new Map() })
}
export const canJoin = (r) =>
  r.members.length < kind(r.i).max && (r.stage === 'lobby' || (kind(r.i).late && r.left > 40 && !r.over))
export function enrollCrew(g, p, r, slot) {
  const { x, y } = kind(r.i).spawn(r, slot)
  Object.assign(p, { x, y, vx: 0, vy: 0, following: null })
  if (r.stage !== 'lobby') kind(r.i).enter?.(g, r, p)
  else Object.assign(p.task, {
    objective: slot ? 'Join the crew' : 'Get the crew ready',
    hint: slot ? 'Wait for the host to start.' : kind(r.i).meet,
  })
}
export function begin(g, r) {
  const { min, fill = min, spawn, begin } = kind(r.i)
  while (r.members.length + r.bots.length < fill) {
    const { x, y } = spawn(r, r.members.length + r.bots.length)
    classmate(r, x, y)
  }
  r.left = TIMERS[r.i]
  r.elapsed = 0
  begin(g, r)
  cue(g, r, 'start')
}
// Called before the player is taken off the run.
export function leaveCrew(g, r, p) {
  if (!r.over && r.stage !== 'lobby') kind(r.i).exit?.(g, r, p)
  p.carrying = null
  p.emote = 0
  if (p.zone.startsWith('study:')) Object.assign(p, { zone: '', x: sites.hayden.x, y: sites.hayden.y, vx: 0, vy: 0 })
}
export function crewTick(g, r, dt) {
  if (r.stage === 'lobby') {
    r.opened += dt
    const crew = team(g, r), { min, fill = min, meet } = kind(r.i), short = fill - crew.length
    for (const p of crew) {
      p.task.left = LOBBY - r.opened
      Object.assign(p.task, { goal: null, objective: p === crew[0] ? 'Get the crew ready' : 'Join the crew', hint: p === crew[0] ? meet : 'Waiting for ' + crew[0].name + ' to start' })
    }
    r.short = Math.max(0, short)
    if (r.opened >= LOBBY || crew.length >= kind(r.i).max) begin(g, r)
    return
  }
  r.elapsed += dt
  r.left -= dt
  for (const p of team(g, r)) p.task.left = Math.max(0, r.left)
  kind(r.i).tick(g, r, dt)
}
// Space, E, emotes and panel buttons. Returns true when the mission used it.
export function crewAction(g, p, a) {
  const r = g.runs.get(p.task?.id)
  if (!r?.crew) return false
  if (r.stage === 'lobby') {
    const go = (a.t === 'crew' && a.id === 'begin') || a.t === 'action'
    if (go && r.members[0] === p.id) begin(g, r)
    return a.t !== 'emote'
  }
  return !!kind(r.i).action(g, r, p, a) || a.t === 'use' || a.t === 'action' || a.t === 'crew'
}
export function crewState(g, r, p) {
  if (r.stage === 'lobby') {
    const { min, max } = kind(r.i), host = r.members[0] === p.id
    return {
      title: 'Crew ' + r.members.length + '/' + max,
      line: r.short
        ? 'Friends can press J to join. ' + (r.short === 1 ? 'A classmate fills' : r.short + ' classmates fill') + ' the empty ' + (r.short === 1 ? 'spot.' : 'spots.')
        : 'Friends can still press J to join.',
      roster: team(g, r).map((q) => ({ name: q.name, me: q === p })),
      choices: host ? [{ id: 'begin', label: 'Start now', key: 'Space' }] : [],
      min,
    }
  }
  return kind(r.i).panel(g, r, p)
}
export const walkers = (r) => (r.crew ? [...r.bots, ...r.walkers] : [])
