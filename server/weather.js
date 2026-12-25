// One reading for the whole server, from the National Weather Service station at Sky Harbor,
// a few miles from campus. Its data is public and needs no key, only a name for the client.
import { readWeather } from '../client/core/weather.js'
const FEED = 'https://api.weather.gov/stations/KPHX/observations?limit=24'
const EVERY = 600000, STALE = 3 * 3600000
const amounts = { SKC: 0, CLR: 0, FEW: 0.2, SCT: 0.45, BKN: 0.75, OVC: 1, VV: 1 }
const strength = { light: 1, moderate: 2, heavy: 3 }
// The five-minute readings carry a rounded temperature and no sky. The hourly ones have both,
// and tenths, which matter: 43.3 °C is 110 °F, while a rounded 43 would read as 109.
export function parse(feed, now = Date.now()) {
  const all = (feed?.features || []).map((a) => a.properties).filter((o) => {
    const age = now - Date.parse(o?.timestamp)
    return Number.isFinite(o?.temperature?.value) && age < STALE && age > -EVERY
  }).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
  const full = all.find((o) => o.textDescription || o.cloudLayers?.length)
  const o = full || all[0]
  if (!o) return null
  const falling = (o.presentWeather || []).filter((a) => /rain|drizzle|shower|thunder/i.test(a?.weather || '') && a.modifier !== 'vicinity' && !a.inVicinity)
  const air = (o.presentWeather || []).map((a) => a?.weather || '').join(' ') + ' ' + (o.textDescription || '')
  const wet = falling.filter((a) => !/^thunderstorms?$/i.test(a.weather))
  return readWeather({
    f: (o.temperature.value * 9) / 5 + 32,
    cloud: Math.max(0, ...(o.cloudLayers || []).map((c) => amounts[c.amount] ?? 0)),
    rain: Math.max(0, ...wet.map((a) => strength[a.intensity] || 2)),
    storm: /thunder/i.test(air),
    dust: /dust|sand/i.test(air),
    fog: /fog|mist/i.test(air),
    wind: (o.windSpeed?.value || 0) / 1.609,
    text: o.textDescription,
    at: Date.parse(o.timestamp),
  })
}
// WEATHER=off plays without it. WEATHER='{"f":112}' pretends, for testing.
const forced = process.env.WEATHER
let latest = null, timer
export async function load(get = fetch) {
  try {
    const r = await get(FEED, { headers: { 'User-Agent': 'campus-weather', Accept: 'application/geo+json' }, signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw Error('status ' + r.status)
    latest = parse(await r.json()) || latest
  } catch (err) {
    console.warn('Weather unavailable', err.message)
  }
}
export const weather = {
  now: () => (latest && Date.now() - latest.at < STALE ? latest : null),
  start() {
    if (timer || forced === 'off') return
    if (forced) return (latest = readWeather({ ...JSON.parse(forced), at: Date.now() + 1e10 }))
    load()
    timer = setInterval(() => load(), EVERY)
    timer.unref()
  },
}
