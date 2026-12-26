import { geo } from '../geo/tempe.js'
import { emotes } from './emotes.js'
// Distances are in tiles. Durations are seconds.
export const TICK = 20,
  CAP = 50,
  VIEW = 31,
  TEXT = 12
export const VOICE = { full: 2, range: 12, peers: 8, fade: 0.045, cutoff: 850 }
export const TIMERS = [90, 570, 420, 115, 310, 135, 420, 240, 420]
export const DAY = 600,
  EVENT_INTERVAL = 150,
  EVENT_TIME = 50
export const W = geo.W,
  H = geo.H,
  SPAWN = { x: geo.spawn[0], y: geo.spawn[1] },
  // The walk in front of Old Main, where free roam begins.
  LAWN = { x: 802.2, y: 1002.6 }
export const MODES = ['On foot', 'Scooter', 'Longboard', 'Bike', 'Golf cart', 'Delivery car', 'Leaf-blower jetpack', 'Helicopter', 'Sports car']
export const SPEED = [1, 9, 7.4, 8.5, 11, 17, 5.2, 13, 21]
// How many people fit, and which rides leave the ground: ceiling and climbing speed in tiles.
export const seats = (mode) => (mode === 7 || mode === 8 ? 4 : mode === 6 ? 1 : 2)
export const FLIGHT = { 6: { top: 13, climb: 2.6, gas: 9 }, 7: { top: 46, climb: 5.2 } }
export const EMOTES = emotes.map((e) => e.name) // EMOTES[i - 1]
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export function rng(seed = 42) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
