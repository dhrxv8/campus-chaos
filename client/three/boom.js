// The spring arm behind the player. The camera never goes into a wall, the ground, a trunk, a
// person or a big vehicle: it pulls in at once and eases back out. Points are in game units.
// Nothing is read from the drawn scene, so a test can send it all over the map.
import { Grid, blocked, elevation, roofAt, trees } from '../geo/navigation.js'
import { approach, oldMain } from '../geo/landmark-plans.js'
import { canopy } from '../geo/planting.js'
import { vines } from '../geo/additions.js'
import { door, hitsFurniture, library } from '../core/world.js'
import { inFurniture, reach } from '../core/rooms.js'
import { cameraReach } from './places/bridges.js'
import { unit } from './geometry.js'

export const RADIUS = 0.22 // room kept around the lens
const LOW_WALL = 1.5 // planters, parapets and garden walls: anything solid with no roof
const OVERHANG = 3 // under a roof that nothing blocks, an arcade or a porch is open this high
const STEP = 0.15

export const floor = (x, z) => approach(x / unit, z / unit, elevation) * unit

const trunks = new Grid()
for (const [x, y, h] of canopy) trunks.add([x, y, h * unit], [[x, y]], 1)
for (const t of trees) trunks.add([t.x, t.y, 6], [[t.x, t.y]], 1)

// The big clumps of shrub in the survey, which stand as tall as a person or taller. They can be walked
// through, so they only count for the camera when the player is outside them.
const bushes = new Grid()
for (const [x, y, h, r, kind] of canopy) if (kind === 2) bushes.add({ x: x * unit, z: y * unit, r: r * unit * 0.95, h: h * unit * 0.84 }, [[x, y]], r + 0.3)
// The two weeping mulberries at Old Main's stair hang to the ground and are modelled by hand, so the survey lacks them.
for (const [x, y] of oldMain.mulberries) bushes.add({ x: x * unit, z: y * unit, r: 1.4 * unit, h: 2.3 * unit, sag: 0.15 }, [[x, y]], 1.7)
function inBush(x, y, z, player) {
  for (const b of bushes.at(x / unit, z / unit)) {
    const d = Math.hypot(x - b.x, z - b.z) / b.r
    if (d < 1 && y - floor(x, z) < b.h * (1 - (b.sag ?? 0.4) * d * d) && Math.hypot(player.x - b.x, player.z - b.z) >= b.r) return true
  }
  return false
}
// Creepers and tall clipped hedges stand higher than the low walls below them. Their tops are metres above map zero.
const hedged = (x, y, z) => vines.some(([x0, z0, x1, z1, , top]) => y < top && x > x0 * unit && x < x1 * unit && z > z0 * unit && z < z1 * unit)

// Height of whatever stands on a blocked spot, above the ground there.
function height(x, y) {
  let roof = roofAt(x, y)
  // Walls often stick out a little past the roof outline they belong to.
  for (let i = 0; !roof && i < 4; i++) roof = roofAt(x + (i < 2 ? i * 0.8 - 0.4 : 0), y + (i > 1 ? i * 0.8 - 2 : 0))
  return roof ? (roof - 0.4) * unit : LOW_WALL
}
function wall(x, y, z, room) {
  const tx = x / unit, ty = z / unit
  if (room) {
    const dx = tx - room.x, dy = ty - room.y
    if (Math.abs(dx) > room.w + 0.7 || Math.abs(dy) > room.d + 0.7 || (room.library && dy > 4.69)) return true
    if (y < 0.2 || y > (room.library ? 4.5 : 3.2)) return true
    if (y > 1.9 || Math.abs(dx) > room.w || Math.abs(dy) > room.d) return false
    return room.library ? hitsFurniture({ zone: room.zone, x: tx, y: ty }) : inFurniture(room.zone, dx, dy)
  }
  const h = y - floor(x, z)
  if (h < 0.2 || hedged(x, y, z)) return true
  if (blocked({ x: tx, y: ty })) return h < height(tx, ty)
  return h > OVERHANG && h < (roofAt(tx, ty) - 0.4) * unit
}
// Things worth avoiding at the lens but not worth pumping the arm for as they cross it.
function thing(x, y, z, r, extras, room) {
  if (!room) for (const [tx, ty, h] of trunks.at(x / unit, z / unit)) if (Math.hypot(x - tx * unit, z - ty * unit) < 0.27 + r && y - floor(x, z) < h) return true
  for (const o of extras) if (y > o.y - r && y < o.y + o.h + r && Math.hypot(x - o.x, z - o.z) < o.r + r) return true
  return false
}
const around = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]
// Is any part of a ball of this size inside a wall or the ground?
export const solid = (x, y, z, r = RADIUS, room) => around.some(([a, b, c]) => wall(x + a * r, y + b * r, z + c * r, room))
export const hit = (x, y, z, r = RADIUS, extras = [], room) => solid(x, y, z, r, room) || thing(x, y, z, r, extras, room)

export const roomFor = (p) => {
  if (!p.zone) return null
  const d = door(p.zone), [w, depth] = reach(p.zone)
  return { x: d.x, y: d.y, w, d: depth, zone: p.zone, library: library(p.zone) }
}

// How far back, level with the ground, the arm can reach from the pivot before a wall.
export function clear(pivot, yaw, tan, wanted, room) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw)
  const at = (k, r) => solid(pivot.x + dx * k, pivot.y + tan * k, pivot.z + dz * k, r, room)
    || !room && inBush(pivot.x + dx * k, pivot.y + tan * k, pivot.z + dz * k, pivot)
  let free = 0
  for (let k = 0.08; ; k = Math.min(wanted, k + STEP)) {
    // The ball starts small, so a shoulder against a wall does not slam the camera into the head.
    const r = Math.min(RADIUS, 0.05 + k * 0.25)
    if (at(k, r)) {
      let far = k
      for (let i = 0; i < 4; i++) {
        const mid = (free + far) / 2
        if (at(mid, r)) far = mid
        else free = mid
      }
      return free
    }
    free = k
    if (k >= wanted) return wanted
  }
}
export function cameraDistance(p, yaw, wanted, y = floor(p.x * unit, p.y * unit) + 1.4) {
  return clear({ x: p.x * unit, y, z: p.y * unit }, yaw, 0.1, wanted, roomFor(p))
}

const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt))
// How far ahead the arm looks, in seconds, so that it is already coming in when a corner arrives.
const AHEAD = [0.15, 0.3, 0.5, 0.75], UNHURRIED = 0.9
// An arm cut shorter than this by something behind it lifts the lens.
const CLOSE = 2.6
export function createBoom() {
  let boom = null, side = 0, lift = 0, climb = 0, was = null, vx = 0, vz = 0, spin = 0, turns = 0
  const seen = [] // how far the arm will reach at each of the moments ahead
  return {
    reset() {
      boom = was = null
      side = lift = climb = vx = vz = spin = turns = seen.length = 0
    },
    // focus: the player's feet. eye: height looked at above them. shoulder: how far to the right.
    // head: how high the top of the player's head is. Returns the camera point, the point to look
    // at, the arm length and how far the lens was lifted to see over the shoulder.
    place({ focus, eye, shoulder, yaw, pitch, wanted, dt, room = null, extras = [], head = 1.8 }) {
      const pivot = { x: focus.x, y: focus.y + eye, z: focus.z }, rx = Math.cos(yaw), rz = -Math.sin(yaw)
      if (room) pivot.y = Math.min(pivot.y, 2.6)
      // Step away from a wall at the player's elbow.
      for (const s of [1, -1])
        for (const [x, z] of [[rx, rz], [-rz, rx]]) {
          if (!solid(pivot.x + x * s * 0.24, pivot.y, pivot.z + z * s * 0.24, 0, room)) continue
          if (solid(pivot.x - x * s * 0.16, pivot.y, pivot.z - z * s * 0.16, 0, room)) continue
          pivot.x -= x * s * 0.16
          pivot.z -= z * s * 0.16
        }
      let across = shoulder
      while (across > 0.02 && solid(pivot.x + rx * across, pivot.y, pivot.z + rz * across, 0.16, room)) across *= 0.6
      if (across <= 0.02) across = 0
      // In a narrow way the offset to the shoulder can run the arm into a wall that the middle clears.
      const level = Math.tan(pitch)
      const beside = (a) => clear({ x: pivot.x + rx * a, y: pivot.y, z: pivot.z + rz * a }, yaw, level, wanted, room)
      let there = null
      if (across) {
        there = beside(across)
        if (there < wanted * 0.75 && beside(0) > there + 0.6) {
          across = 0
          there = null
        }
      }
      // Over to the middle quickly, and at once if the shoulder itself is about to be in a wall.
      side = across >= side ? ease(side, across, 3, dt) : solid(pivot.x + rx * side, pivot.y, pivot.z + rz * side, 0.16, room) ? across : ease(side, across, 8, dt)
      // Once it has arrived, what was just measured there need not be measured again.
      if (Math.abs(side - across) < 0.005) side = across
      else there = null
      pivot.x += rx * side
      pivot.z += rz * side
      // On a slope or before a low wall, look over it from higher up rather than crowd the player.
      let up = 0, far = there ?? clear(pivot, yaw, level, wanted, room)
      for (let i = 1; i <= 4 && far < wanted * 0.75; i++) {
        const more = clear(pivot, yaw, level + i * 0.16, wanted, room)
        if (more > far + 0.6) {
          far = more
          up = i * 0.16
        }
      }
      lift = ease(lift, up, up > lift ? 9 : 2.5, dt)
      let tan = level + lift
      const arm = (from, turn, length) => {
        let back = length ?? clear(from, turn, tan, wanted, room)
        if (!room) back = cameraReach({ x: from.x, y: from.y - eye, z: from.z }, eye, turn, Math.atan(tan), back)
        return back
      }
      // The lens itself must stay out of trunks, people and parked trucks: stop short of them. People
      // are forever crossing behind you, though, so for them (soft) the arm only eases in: the lens may pass
      // through one on the way, and view.js draws nobody that close.
      let eyePoint
      const firm = extras.filter((o) => !o.soft)
      const short = (from, turn, k, around = extras) => {
        const at = () => ({ x: from.x + Math.sin(turn) * k, y: from.y + tan * k, z: from.z + Math.cos(turn) * k })
        eyePoint = at()
        while (k > 0 && hit(eyePoint.x, eyePoint.y, eyePoint.z, Math.min(RADIUS, 0.05 + k * 0.25), around, room)) {
          k = Math.max(0, k - 0.12)
          eyePoint = at()
        }
        return k
      }
      // Where the player and the view are heading. A jump to somewhere else is not a heading.
      if (was && dt > 0 && Math.hypot(focus.x - was.x, focus.z - was.z) < 30 * dt) {
        vx = ease(vx, (focus.x - was.x) / dt, 10, dt)
        vz = ease(vz, (focus.z - was.z) / dt, 10, dt)
        spin = ease(spin, Math.max(-4, Math.min(4, Math.atan2(Math.sin(yaw - was.yaw), Math.cos(yaw - was.yaw)) / dt)), 10, dt)
      }
      was = { x: focus.x, z: focus.z, yaw }
      // The arm may never be longer than is free now. What is about to be in the way draws it in early
      // and by degrees, so that it does not snap when the moment comes. One of the moments ahead is
      // looked at in each picture, which is soon enough and a quarter of the work.
      const now = arm(pivot, yaw)
      let soft = short(pivot, yaw, now)
      if (Math.hypot(vx, vz) > 0.3 || Math.abs(spin) > 0.3) {
        const i = turns++ % AHEAD.length, ahead = AHEAD[i], from = { x: pivot.x + vx * ahead, y: pivot.y, z: pivot.z + vz * ahead }
        const turn = yaw + spin * ahead
        // Nothing to prepare for where the player cannot go.
        seen[i] = solid(from.x, from.y, from.z, 0, room) ? wanted : short(from, turn, arm(from, turn))
        seen.forEach((then, j) => (soft = Math.min(soft, then + (wanted - then) * (AHEAD[j] / UNHURRIED))))
      } else seen.length = 0
      boom = boom == null ? soft : Math.min(now, ease(boom, soft, soft < boom ? 8 : 4, dt))
      let k = short(pivot, yaw, boom, firm)
      boom = k
      // Short of room behind, as with your back to a wall: come up over your own head and look past
      // your shoulder, rather than into your back.
      let rise = Math.max(0, Math.min(1, (Math.min(CLOSE, wanted) - k) / 1.5)) * Math.max(0, focus.y + head + 0.28 - eyePoint.y)
      while (rise > 0 && hit(eyePoint.x, eyePoint.y + rise, eyePoint.z, Math.min(RADIUS, 0.05 + k * 0.25), firm, room)) rise -= 0.2
      climb = ease(climb, Math.max(0, rise), 8, dt)
      const lifted = climb > 0.01 && !hit(eyePoint.x, eyePoint.y + climb, eyePoint.z, Math.min(RADIUS, 0.05 + k * 0.25), firm, room) ? climb : 0
      eyePoint.y += lifted
      return { ...eyePoint, pivot, back: k, tan, up: lifted }
    },
  }
}
// Pull any other camera point (the phone's, a delivery shot) back towards the player until it is free.
export function settle(point, anchor, room, r = 0.1) {
  let x = point.x, y = point.y, z = point.z
  for (let i = 0; i < 20 && solid(x, y, z, r, room); i++) {
    x += (anchor.x - x) * 0.2
    y += (anchor.y - y) * 0.2
    z += (anchor.z - z) * 0.2
  }
  return point.set ? point.set(x, y, z) : Object.assign(point, { x, y, z })
}
