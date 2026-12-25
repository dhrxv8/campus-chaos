import { VOICE, dist, clamp } from './config.js'
import { barrier } from './world.js'
export function shared(a, b) {
  return a.zone === b.zone && (/^(party|study):/.test(a.zone || '') || a.ride === b.id || b.ride === a.id)
}
export function levels(a, b, yaw = 0) {
  const d = dist(a, b),
    t = clamp((d - VOICE.full) / (VOICE.range - VOICE.full), 0, 1)
  const full = shared(a, b)
  return {
    volume: barrier(a, b) ? 0 : full ? 1 : 1 - t * t * (3 - 2 * t),
    pan: full ? 0 : clamp(((b.x - a.x) * Math.cos(yaw) - (b.y - a.y) * Math.sin(yaw)) / 8, -0.94, 0.94),
    hz: a.zone === b.zone ? 19500 : VOICE.cutoff,
  }
}
