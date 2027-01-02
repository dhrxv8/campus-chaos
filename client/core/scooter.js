import { blocked, openWalk } from '../geo/navigation.js'
import { clamp } from './config.js'

export const callSign = 'Monsoon Courier'
export const delivery = { strike: 0.24, land: 0.59, ready: 1.16, fly: 1.92, end: 2.55 }
export const scooterStepTime = 0.33
export const scooterReach = 1.85
export const canSummonDuring = (task) => !task || task.i === 2 || (task.i === 1 && task.done < 3)
export const angleDelta = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

export function scooterClear(x, y, heading) {
  const dx = Math.sin(heading) * 0.33, dy = Math.cos(heading) * 0.33
  const sx = dy * 0.43, sy = -dx * 0.43
  return !blocked({ x, y }) &&
    !blocked({ x: x + dx + sx, y: y + dy + sy }) &&
    !blocked({ x: x + dx - sx, y: y + dy - sy }) &&
    !blocked({ x: x - dx + sx, y: y - dy + sy }) &&
    !blocked({ x: x - dx - sx, y: y - dy - sy }) &&
    openWalk({ x: x - dx, y: y - dy }, { x: x + dx, y: y + dy }, .105)
}

export function scooterSweep(x, y, fromX, fromY, heading) {
  const dx = Math.sin(heading) * 0.33, dy = Math.cos(heading) * 0.33
  return scooterClear(x, y, heading) &&
    openWalk({ x: fromX + dx, y: fromY + dy }, { x: x + dx, y: y + dy }, .105) &&
    openWalk({ x: fromX - dx, y: fromY - dy }, { x: x - dx, y: y - dy }, .105)
}

// Room to ride a quarter of a tile that way, nose first.
const way = (p, heading) => {
  const x = p.x + Math.sin(heading) * 0.25, y = p.y + Math.cos(heading) * 0.25
  return scooterClear(x, y, heading) && openWalk(p, { x, y }, 0.105)
}
// A wall dead ahead is ridden along, and a corner rounded, as a walker does: the bars go to the nearest open line
// to where the rider is pushing. Lines close to the way the scooter already points come first, so it does not dither.
const ROUND = [0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.571, -1.571, 1.75, -1.75]
function around(p, target, heading) {
  if (way(p, target)) return target
  const open = ROUND.map((a) => target + a).filter((h) => way(p, h))
  return open.sort((a, b) => Math.abs(angleDelta(a, heading)) - Math.abs(angleDelta(b, heading)))[0] ?? target
}

export function scooterVelocity(p, input, dt) {
  let heading = p.scooterHeading
  // Negative while walking it backwards out of a corner.
  const back = p.vx * Math.sin(heading) + p.vy * Math.cos(heading) < -0.05
  const speed = (back ? -1 : 1) * Math.hypot(p.vx, p.vy), fraction = clamp(Math.abs(speed) / p.speed, 0, 1)
  const request = clamp(Math.hypot(input.x, input.y), 0, 1)
  let target = Math.atan2(input.x, input.y)
  if (!input.run && request > 0.08) target = around(p, target, heading)
  let pinned = false
  if (!input.run && request > 0.08) {
    const turn = angleDelta(target, heading), step = (7.8 - fraction * 4.15) * dt
    const next = heading + clamp(turn, -step, step)
    if (scooterClear(p.x, p.y, next)) heading = next
    else {
      // A wheel against a wall would pin the bars for good, so shuffle clear and then turn.
      pinned = true
      for (const way of [next + Math.PI, next + Math.PI / 2, next - Math.PI / 2, heading + Math.PI]) {
        const x = p.x + Math.sin(way) * 0.08, y = p.y + Math.cos(way) * 0.08
        if (!scooterClear(x, y, next) || blocked({ x, y })) continue
        Object.assign(p, { x, y })
        heading = next
        pinned = false
        break
      }
    }
    p.scooterHeading = angleDelta(heading, 0)
  }
  const off = angleDelta(target, heading), error = Math.abs(off)
  let drive = input.run || request < 0.08 ? 0 : request * p.speed * clamp(1 - error / 2.1, 0, 1)
  // No room to swing round: paddle it forwards or back until there is.
  if (pinned) drive = Math.cos(off) > 0.2 ? 0.9 : -0.9
  const rate = input.run ? 12 : request < 0.08 ? 2.4 : error > 0.6 ? 6.1 : 3.9
  const speedNow = drive + (speed - drive) * Math.exp(-rate * dt)
  return Math.abs(speedNow) < 0.045 ? [0, 0] : [Math.sin(heading) * speedNow, Math.cos(heading) * speedNow]
}

export function stepProgress(step, time) {
  const t = clamp((time - step[0]) / scooterStepTime, 0, 1)
  return t * t * (3 - 2 * t)
}

export function ownScooter(state, p) {
  return state.parked?.find((ride) => ride.owner === p.id && Math.hypot(ride.x - p.x, ride.y - p.y) < scooterReach)
}
