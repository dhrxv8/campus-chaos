import { blocked, door, hitsFurniture, move } from './world.js'
import { reach } from './rooms.js'

// NPC-only poses use the same compact actor status as player emotes.
// `lounge` is sitting on the grass, for the renderer to draw. Until it does they stand about.
export const npcPose = { listen: 20, explain: 21, check: 22, stretch: 23, brace: 24, nod: 25, wave: 26, recover: 27, lounge: 28 }

const CELL = 5
const key = (x, y) => x + y * 1024
export function pedestrianGrid(actors) {
  const zones = new Map()
  for (const a of actors) {
    const zone = a.zone || ''
    if (!zones.has(zone)) zones.set(zone, new Map())
    const cells = zones.get(zone), k = key(Math.floor(a.x / CELL), Math.floor(a.y / CELL))
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(a)
  }
  return zones
}

export function pedestrianNeighbors(grid, n) {
  const cells = grid?.get(n.zone || ''), out = []
  if (!cells) return out
  const x = Math.floor(n.x / CELL), y = Math.floor(n.y / CELL)
  for (let u = x - 1; u <= x + 1; u++) for (let v = y - 1; v <= y + 1; v++) {
    for (const a of cells.get(key(u, v)) || []) {
      if (a !== n && Math.abs(a.x - n.x) < CELL && Math.abs(a.y - n.y) < CELL && !(a.alt > 1.3)) out.push(a)
    }
  }
  return out
}

const clearAt = (n, x, y) => n.zone ? !hitsFurniture({ zone: n.zone, x, y }) : !blocked({ x, y })
export function pedestrianClear(n, goal) {
  if (n.zone) {
    const d = door(n.zone), [w, h] = reach(n.zone)
    if (Math.abs(goal.x - d.x) > w - 0.16 || Math.abs(goal.y - d.y) > h - 0.16) return false
  }
  const dx = goal.x - n.x, dy = goal.y - n.y, checks = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.3))
  for (let i = 1; i <= checks; i++) if (!clearAt(n, n.x + dx * i / checks, n.y + dy * i / checks)) return false
  return true
}

// Search only the room's walkable floor. Direct paths avoid building a search at all.
export function roomWalk(n, goal) {
  if (pedestrianClear(n, goal)) return [goal]
  const { zone } = n
  if (!pedestrianClear({ ...goal, zone }, goal)) return []
  const scale = 0.42, seen = new Set([0]), queue = [{ x: n.x, y: n.y, u: 0, v: 0, zone }]
  for (let i = 0; i < queue.length && i < 360; i++) {
    const here = queue[i]
    if (Math.hypot(here.x - goal.x, here.y - goal.y) < 1.55 && pedestrianClear(here, goal)) {
      const raw = [goal]
      for (let node = here; node; node = node.parent) raw.push(node)
      const route = []
      for (let index = raw.length - 1; index > 0; ) {
        let next = 0
        while (next < index - 1 && !pedestrianClear(raw[index], raw[next])) next++
        const { x, y } = raw[next]
        route.push({ x, y })
        index = next
      }
      return route
    }
    for (let u = here.u - 1; u <= here.u + 1; u++) for (let v = here.v - 1; v <= here.v + 1; v++) {
      const k = key(u, v)
      if (seen.has(k)) continue
      const next = { x: n.x + u * scale, y: n.y + v * scale, zone, u, v, parent: here }
      if (!pedestrianClear(here, next)) continue
      seen.add(k)
      queue.push(next)
    }
  }
  return []
}

function closestDistance(x, y, vx, vy, seconds) {
  const speed2 = vx * vx + vy * vy
  const t = speed2 > 0.01 ? Math.max(0, Math.min(seconds, -(x * vx + y * vy) / speed2)) : 0
  return Math.hypot(x + vx * t, y + vy * t)
}

const directions = [0, 0.5, -0.5, 1, -1, 1.58, -1.58].map((angle) => [Math.cos(angle), Math.sin(angle)])
function steer(n, neighbors, x, y, speed, ahead) {
  let best = null, grade = -Infinity
  for (const [cos, sin] of directions) {
    const u = x * cos - y * sin, v = x * sin + y * cos
    if (!pedestrianClear(n, { x: n.x + u * ahead, y: n.y + v * ahead })) continue
    let score = cos - Math.abs(sin) * 0.03
    for (const p of neighbors) {
      const dx = p.x - n.x, dy = p.y - n.y, gap = p.vehicle ? 1.36 : p.npc ? 0.74 : 0.98
      const au = (p.vx || 0) - u * speed, av = (p.vy || 0) - v * speed
      const d = closestDistance(dx, dy, au, av, 0.9)
      if (d < gap && (dx * au + dy * av < -0.03)) score -= (gap - d) * 2.7
    }
    if (score > grade) { grade = score; best = { x: u, y: v } }
    if (grade >= 1) break
  }
  return grade > -0.46 ? best : null
}

export function movePedestrian(n, goal, stop, dt, pace, neighbors = []) {
  const dx = goal.x - n.x, dy = goal.y - n.y, d = Math.hypot(dx, dy)
  if (d <= stop) { n.vx = n.vy = 0; return true }
  const desired = Math.min(pace, Math.max(0.16, (d - stop) * 2.1))
  const dir = steer(n, neighbors, dx / d, dy / d, desired, Math.min(d, 0.48 + desired * 0.37))
  const ease = 1 - Math.exp(-dt * (dir ? 6.8 : 14))
  const u = (n.vx || 0) * (1 - ease) + (dir?.x || 0) * desired * ease
  const v = (n.vy || 0) * (1 - ease) + (dir?.y || 0) * desired * ease
  const speed = Math.hypot(u, v), x = n.x, y = n.y
  if (speed < 0.035) { n.vx = n.vy = 0; return false }
  move(n, { x: u / speed, y: v / speed }, dt * speed / (n.zone ? 1.45 : 1))
  n.vx = (n.x - x) / dt
  n.vy = (n.y - y) / dt
  return false
}

// Which player is actually on course to pass through this person's space?
export function passingPlayer(n, neighbors) {
  let threat
  for (const p of neighbors) {
    // Players, and anything on wheels.
    if (p.ride || (p.npc && !p.vehicle)) continue
    const dx = n.x - p.x, dy = n.y - p.y, distance = Math.hypot(dx, dy)
    const speed = Math.hypot(p.vx || 0, p.vy || 0)
    const scooter = p.vehicle && speed > 2.4, sprint = !p.vehicle && p.input?.run && speed > 2.4
    const bump = distance < 0.64 && speed > 0.5
    if (!bump && !scooter && !sprint) continue
    const u = p.vx / speed, v = p.vy / speed, forward = dx * u + dy * v, cross = u * dy - v * dx
    const t = forward / speed
    if (!bump && (t < -0.03 || t > (scooter ? 0.64 : 0.39) || Math.abs(cross) > (scooter ? 1.15 : 0.79))) continue
    const when = bump ? -1 : t
    if (threat && when >= threat.when) continue
    const side = Math.abs(cross) > 0.12 ? Math.sign(cross) : 1
    threat = { p, event: bump ? 'bump' : scooter ? 'scooter' : 'sprint', when, x: -v * side, y: u * side }
  }
  return threat
}
