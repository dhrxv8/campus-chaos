// Tempe's real weather, shared by every campus. The server reads it from the US National
// Weather Service and hands the Game a small object: { f, cloud, rain, storm, dust, fog, wind,
// text, at }. Without a reading the game keeps its usual sunny day.
import { clamp } from './config.js'
export function readWeather(w) {
  if (!w || !Number.isFinite(w.f) || w.f < -20 || w.f > 135) return null
  const part = (v, max = 1) => clamp(Number(v) || 0, 0, max)
  return {
    f: Math.round(w.f), cloud: part(w.cloud), rain: part(w.rain, 3), storm: !!w.storm, dust: !!w.dust, fog: !!w.fog,
    wind: part(w.wind, 150), text: String(w.text || '').slice(0, 40), at: Number(w.at) || 0,
  }
}
export const weatherText = (w) => w.f + '°F' + (w.text ? ' ' + w.text : '')
// How fast the heat meter fills outside in the sun: not at all at 60, the old speed at 105.
export const heatRate = (w) => (w ? clamp((w.f - 60) / 45, 0, 1.6) : 1)
export const jokes = {
  110: [
    'It is {f}°. The sidewalk is now a stovetop. Shoes are not optional.',
    'It is {f}°. “But it’s a dry heat.” So is an oven.',
    'It is {f}°. Your seat belt has become a branding iron.',
    'It is {f}°. The cactus is asking for shade.',
    'It is {f}°. Someone just said “at least there’s no humidity”. They are being asked to leave.',
    'It is {f}°. Walk from shadow to shadow like a very sweaty vampire.',
  ],
  hot: [
    'It is {f}°. Locals call this “not bad, actually”.',
    'It is {f}°. Your iced coffee has four minutes to live.',
    'It is {f}°. The steering wheel is lava. This is not a game. Well, it is.',
  ],
  cold: [
    'It is {f}°. Tempe has declared a state of parka.',
    'It is {f}°. Somebody is wearing gloves and shorts at the same time.',
    'It is {f}°. A student from Minnesota is in a T-shirt, being insufferable about it.',
    'It is {f}°. Every hoodie on campus has been borrowed and will not be returned.',
  ],
  rain: [
    'It is actually raining in Tempe. Class is cancelled in everyone’s heart.',
    'It is actually raining in Tempe. Nobody here owns an umbrella. Nobody knows how to drive.',
    'It is actually raining in Tempe. Forty people are outside filming it.',
  ],
  dust: [
    'Dust in the air. Free exfoliation for all students.',
    'Dust in the air. Somebody just washed their car. This is their fault.',
    'Dust in the air. Keep your mouth closed. Good advice generally.',
  ],
  nice: [
    'It is {f}° and perfect. Text everyone back home about it. They love that.',
    'It is {f}° and perfect. This is why the rent is like that.',
    'It is {f}° and perfect. Attendance today is expected to be four.',
  ],
}
export function mood(w) {
  if (w.f >= 110) return '110'
  if (w.rain) return 'rain'
  if (w.dust) return 'dust'
  if (w.f >= 100) return 'hot'
  if (w.f <= 60) return 'cold'
  if (w.f >= 68 && w.f <= 82) return 'nice'
}
export const weatherLine = (kind, n, f) => jokes[kind]?.[n % jokes[kind].length].replace('{f}', f)
// One remark once you have settled in, then a new one when the weather turns, never more
// than one in ten minutes and never on top of a mission.
const SETTLE = 40, GAP = 600, AGAIN = 1800
const told = new WeakMap()
export function weatherTick(g, dt) {
  const w = g.weather
  if (!w) return
  for (const p of g.players.values()) {
    let m = told.get(p)
    if (!m) told.set(p, (m = { from: g.time, at: -Infinity, kind: '', n: Math.floor(Math.random() * 60) }))
    if (p.zone || p.task || g.time - m.from < SETTLE || g.time - m.at < GAP) continue
    const kind = mood(w)
    if (!kind || (kind === m.kind && g.time - m.at < AGAIN)) continue
    Object.assign(m, { at: g.time, kind, n: m.n + 1 })
    g.send(p, { t: 'weather', kind, n: m.n, f: w.f })
  }
}
