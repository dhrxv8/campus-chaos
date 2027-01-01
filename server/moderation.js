// Reports, bans and mutes. Reports and bans are kept in DATA_DIR; the newest 500 reports are held.
// A player is known by the digest of their cookie, or, without one, by a keyed digest of their address.
import { store } from './store.js'

const MOST = 500, HOUR = 3600000
export const MUTE_AFTER = 3, MUTE_FOR = HOUR / 2
export function moderation(dir, clock = Date.now) {
  const filed = store(dir, 'reports.json', []), barred = store(dir, 'bans.json', {})
  const bans = new Set(Object.keys(barred.data))
  const against = new Map(), quiet = new Map() // key -> reporters, key -> muted until
  return {
    bans,
    ban(key, note = '') {
      bans.add(key)
      barred.data[key] = { at: new Date(clock()).toISOString(), note }
      barred.touch()
    },
    unban(key) {
      quiet.delete(key)
      against.delete(key)
      delete barred.data[key]
      barred.touch()
      return bans.delete(key)
    },
    // Stores a report. Reports from enough different addresses within an hour mute the player for a
    // while, and this returns true when that happens.
    report(entry, from) {
      filed.data.push(entry)
      if (filed.data.length > MOST) filed.data.splice(0, filed.data.length - MOST)
      filed.touch()
      const key = entry.key, now = clock()
      if (!key || !from) return false
      const who = against.get(key) || new Map()
      for (const [k, at] of who) if (now - at > HOUR) who.delete(k)
      who.set(from, now)
      against.delete(key)
      against.set(key, who)
      if (against.size > 2000) against.delete(against.keys().next().value)
      if (who.size < MUTE_AFTER || quiet.get(key) > now) return false
      quiet.set(key, now + MUTE_FOR)
      return true
    },
    muted: (key) => quiet.get(key) > clock(),
    list: () => ({ reports: filed.data, bans: barred.data, muted: Object.fromEntries([...quiet].filter(([, until]) => until > clock())) }),
    flush() {
      filed.flush()
      barred.flush()
    },
    persist() {
      filed.persist()
      barred.persist()
    },
  }
}
