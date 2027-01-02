// The door. What each message may carry, checked before any handler sees it: a handler that reads
// a number never gets an object, and nothing nests except where this table says so.
const num = (v) => Number.isFinite(v)
const str = (max) => (v) => typeof v === 'string' && v.length <= max
const flag = (v) => typeof v === 'boolean'
// An id, which is a number in some places and a word in others.
const key = (v) => num(v) || str(200)(v)
const shape = (spec) => (v) =>
  typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([k, x]) => x == null || (Object.hasOwn(spec, k) && spec[k](x)))
const plain = (v) => flag(v) || num(v) || str(200)(v)
const none = {}
const target = { id: key }
// Buttons in the social panels send all of these together, used or not.
const social = { id: key, site: str(200), key: str(64), i: num, text: str(2000), phone: flag }
export const types = {
  join: { name: str(200), look: num, room: str(64), guest: str(100), party: str(64), private: flag, match: str(64), start: str(16), ticket: str(64) },
  input: { x: num, y: num, up: num, run: plain, back: flag, seq: num },
  campus: { room: str(64), private: flag, crew: flag },
  voice: { on: flag },
  talk: { on: flag },
  signal: {
    to: str(16), tag: str(40), reset: flag,
    sdp: shape({ type: str(16), sdp: str(20000) }),
    ice: shape({ candidate: str(1000), sdpMid: str(64), sdpMLineIndex: num, usernameFragment: str(256) }),
  },
  block: target, kick: target, ban: target,
  report: { id: key, why: str(16) },
  chat: { text: str(2000), global: flag },
  story: none, leaveTask: none, retryTask: none, jump: none, sit: none, use: none, action: none, scores: none,
  start: { i: num },
  joinTask: target,
  shove: { look: num }, summon: { look: num },
  answer: { value: (v) => flag(v) || num(v) },
  study: { value: num },
  emote: { i: num },
  aura: { op: str(16) },
  crew: { id: key },
  phone: { op: str(16), app: str(16), id: key, text: str(2000), reply: str(64), v: num, i: num, site: str(64), wait: num, title: str(200), to: str(64), why: str(32), on: flag, selfie: flag },
  match: { op: str(16), game: str(16), code: str(64), id: key, key: str(32), i: num, solo: flag, type: str(16), angle: num, power: num, side: num, follow: num, pocket: num, x: num, z: num, p: num, at: num, beat: num, pose: num, offset: num, held: num },
  guide: social, follow: social, friend: social, teleport: social, party: social, music: social, pin: social,
  pinDelete: social, pinReport: social, vote: social, dress: social, enterParty: social, joinParty: social,
}
// Fields a handler cannot do without.
const needs = { input: ['x', 'y'] }
export function valid(m) {
  if (typeof m !== 'object' || !m || typeof m.t !== 'string' || !Object.hasOwn(types, m.t)) return false
  const spec = types[m.t]
  if (needs[m.t]?.some((k) => !num(m[k]))) return false
  for (const k in m) {
    const v = m[k]
    // A field nobody has listed may ride along only if it is a plain value.
    if (v != null && !(Object.hasOwn(spec, k) ? spec[k](v) : plain(v))) return false
  }
  return true
}
