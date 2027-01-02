import { dist, clamp } from './config.js'
import { sites, closest, door, privateZone } from './world.js'
import { clean, visible, voiceLine } from './social.js'
import { mod } from './story.js'
import { emotes } from './emotes.js'
import { auraOutfits, auraPeak, outfitReward } from './aura-rewards.js'
import { allow, partyNear, sameCrew } from './phone.js'
export const stations = ['Quiet', 'Desert Disco', 'Library Lo-Fi', 'Mill After Dark']
export const prompts = [
  'Where would you take a first-year student?',
  'Where did you meet your favorite person?',
  'What’s your last stop before graduation?',
  'Where would you hide from a group project?',
  'Where can you get the best nap?',
]
// Faces, skin and hair styles are part of each photographed body, so the wardrobe only sells what
// can change honestly: cloth, shoes, bag, hat, glasses and a dye for the hair.
export const closet = {
  outfit: ['Maroon', 'Gold', 'Lagoon', 'Lilac', 'Cobalt', 'Coral', 'Midnight', 'Pearl', ...auraOutfits.map((a) => a.name)],
  dye: ['Natural', 'Jet', 'Espresso', 'Auburn', 'Ginger', 'Honey', 'Silver', 'Plum'],
  hat: ['None', 'Cap', 'Gold band', 'Beanie', 'Mascot'],
  extra: ['None', 'Shades', 'Earrings', 'Ocean glasses'],
  pack: ['Navy', 'Red', 'Mustard', 'Jade', 'None'],
  shoes: ['Original', 'Maroon', 'Gold', 'Onyx', 'Blue'],
}
export const price = (key, i) =>
  (key === 'outfit' && i > 5 && !outfitReward(key, i)) ||
  (key === 'hat' && i === 4) ||
  (key === 'extra' && i === 3) ||
  (key === 'dye' && i > 5)
    ? 45
    : 0
// Silver and Plum were once sold as the sixth and seventh hair styles, and stay bought.
export const owns = (owned, key, i) => !price(key, i) || owned.includes(key + '-' + i) || (key === 'dye' && owned.includes('hair-' + i))
export function initSocial(g) {
  g.pins = []
  g.pinCount = 0
  g.parties = new Map()
  g.votes = new Map()
  g.day = -1
  g.announcements = []
  g.announce = (text, except) => {
    g.announcements.unshift(text)
    g.announcements.length = Math.min(8, g.announcements.length)
    for (const p of g.players.values()) if (p !== except) g.send(p, { t: 'news', text })
  }
}
export function joinParty(g, p, code) {
  const party = g.parties.get(code)
  if (!party || !g.players.has(party.host) || g.players.get(party.host).blocks.has(p.id))
    return g.tip(p, 'That party has ended.')
  if (p.task || p.ride || p.vehicle) return g.tip(p, 'Leave your mission or ride to enter.')
  const zone = 'party:' + code
  const guests = [...g.players.values()].filter((q) => q.zone === zone)
  if (guests.length >= 9) return g.tip(p, 'Party full. Nine students maximum.')
  leaveRoom(g, p)
  Object.assign(p, {
    zone,
    x: sites.loft.x + (guests.length % 3) - 1,
    y: sites.loft.y + Math.floor(guests.length / 3) - 1,
    following: null,
  })
  g.tip(p, 'Welcome! Full-volume voice inside. E to leave.')
}
export function leaveRoom(g, p) {
  if (!p.zone) return
  const place = door(p.zone),
    code = p.zone.slice(6)
  if (g.parties.get(code)?.host === p.id) {
    g.parties.delete(code)
    for (const q of g.players.values())
      if (q !== p && q.zone === p.zone) {
        leaveRoom(g, q)
        g.tip(q, 'The host ended the party.')
      }
  }
  Object.assign(p, { x: place.x, y: place.y, zone: '' })
}
export function community(g, p, a) {
  const q = g.players.get(a.id),
    now = g.time,
    near = q && q !== p && visible(p, q) && dist(p, q) < 31
  if(['party','enterParty','teleport','follow','joinParty'].includes(a.t))p.seated=null; if (a.t === 'emote' && Number.isInteger(a.i) && emotes[a.i - 1]) {
    const { seconds } = emotes[a.i - 1], left = p.emote === a.i ? p.poseEnd - now : 0
    // Repeating a long emote queues one more full run, so a gag is never cut off half way.
    p.poseEnd = a.i < 8 || !(left > 0) ? now + seconds : left < seconds ? p.poseEnd + seconds : p.poseEnd
    p.emote = a.i
    const groove = a.i === 2 || a.i === 7 ? mod(p, 'danceVibes', 0) : 0
    if (groove && !(p.nextDance > now)) {
      p.vibes = Math.min(100, p.vibes + groove)
      p.nextDance = now + 12
    }
    if (a.i === 7) voiceLine(g, p)
  }
  if (a.t === 'guide') {
    p.guide = !p.guide
    p.following = null
    p.lastStop = null
    g.tip(p, p.guide ? 'Tour guide on. Visit a landmark.' : 'Tour guide off.')
  }
  if (a.t === 'follow') {
    p.following = near && q.guide ? q.id : null
    if (p.following) g.tip(p, 'Following ' + q.name + ' • move to stop.')
  }
  // The phone can reach anyone on campus. Walking up to someone still works too.
  if (a.t === 'friend' && (near || (a.phone && q && q !== p && !p.blocks.has(q.id) && !q.blocks.has(p.id)))) {
    if (!allow(g, p, 'friend')) return g.tip(p, 'Slow down a little.')
    if (p.friends.includes(q.id)) {
      p.friends = p.friends.filter((id) => id !== q.id)
      q.friends = q.friends.filter((id) => id !== p.id)
      return
    }
    if (p.requests.includes(q.id)) {
      p.friends.push(q.id)
      q.friends.push(p.id)
      p.requests = p.requests.filter((id) => id !== q.id)
      g.tip(p, 'You’re friends!')
      g.tip(q, p.name + ' accepted your request.')
    } else if (!q.requests.includes(p.id)) {
      q.requests.push(p.id)
      g.tip(p, 'Friend request sent.')
      g.tip(q, p.name + ' wants to be friends. Press P.')
    }
  }
  if (
    a.t === 'teleport' &&
    q &&
    (p.friends.includes(q.id) || sameCrew(p, q)) &&
    visible(p, q) &&
    !p.task &&
    !p.ride &&
    !p.vehicle &&
    !privateZone(p.zone) &&
    !privateZone(q.zone)
  ) {
    Object.assign(p, { x: q.x, y: q.y, zone: q.zone, following: null })
  }
  if (a.t === 'party' && !p.zone && !p.task && !p.vehicle && !p.ride) {
    const key = crypto.randomUUID()
    g.parties.set(key, { host: p.id, music: 1 })
    joinParty(g, p, key)
    g.send(p, { t: 'hosted', key })
  }
  if (a.t === 'music') {
    const party = g.parties.get(p.zone.slice(6))
    if (party?.host === p.id) party.music = (party.music + 1) % stations.length
  }
  if (a.t === 'pin') {
    const s = closest(p),
      text = clean(a.text, 84)
    if (p.zone || dist(s, p) > 3 || !text || p.nextPin > now)
      return g.tip(p, 'Use a friendly note at a landmark. Wait 10s between notes.')
    g.pins.unshift({ id: String(++g.pinCount), author: p.id, name: p.name, text, site: s.id })
    if (g.pins.length > 50) g.pins.pop()
    p.nextPin = now + 10
    g.tip(p, 'Memory saved at ' + s.name + '.')
  }
  if (a.t === 'pinDelete' || a.t === 'pinReport') {
    const pin = g.pins.find((n) => n.id === a.id)
    if (!pin) return
    if (a.t === 'pinReport') {
      if (p.hiddenPins.includes(pin.id)) return
      p.hiddenPins.push(pin.id)
      g.report?.({ kind: 'memory', by: p.id, target: pin.author, text: pin.text })
      g.tip(p, 'Reported and hidden.')
    } else if (pin.author === p.id || p.id === g.host) g.pins = g.pins.filter((n) => n.id !== a.id)
  }
  if (a.t === 'vote' && typeof a.site === 'string' && Object.hasOwn(sites, a.site)) {
    g.votes.set(p.id, a.site)
    g.tip(p, 'Vote counted for ' + sites[a.site].name + '.')
  }
  if (
    a.t === 'dress' &&
    typeof a.key === 'string' &&
    Object.hasOwn(closet, a.key) &&
    Number.isInteger(a.i) &&
    closet[a.key][a.i]
  ) {
    const auraItem = outfitReward(a.key, a.i)
    if (auraItem && auraPeak(p) < auraItem.peak)
      return g.tip(p, auraItem.name + ' unlocks at ' + auraItem.peak.toLocaleString('en-US') + ' Aura.')
    const key = a.key + '-' + a.i,
      cost = owns(p.owned, a.key, a.i) ? 0 : price(a.key, a.i)
    if (p.cash < cost) return g.tip(p, 'Earn $45 to unlock that look.')
    if (cost) {
      p.owned.push(key)
      p.cash -= cost
    }
    p[a.key] = a.i
  }
}
export function socialTick(g, p) {
  if (p.poseEnd <= g.time) p.emote = 0
  // The long ones need the whole body, so running or riding ends them.
  if (p.emote > 7 && (p.vehicle || p.ride || p.seated != null || (p.input.run && (p.input.x || p.input.y)) || Math.hypot(p.vx, p.vy) > 1.6)) p.emote = 0
  const leader = g.players.get(p.following)
  if (
    !leader?.guide ||
    !visible(p, leader) ||
    p.input.x ||
    p.input.y ||
    p.zone !== leader.zone ||
    p.vehicle ||
    p.ride
  )
    p.following = null
  if (p.guide && !p.zone) {
    const s = closest(p)
    if (dist(p, s) < 2.4 && p.lastStop !== s.id) {
      p.lastStop = s.id
      for (const q of g.players.values())
        if ((q === p || q.following === p.id) && visible(p, q))
          g.send(q, { t: 'trivia', title: s.name, text: s.info })
    }
  }
  if (p.following && dist(p, leader) > 1.5)
    return { x: leader.x - p.x, y: leader.y - p.y, run: dist(p, leader) > 3 }
  return p.input
}
export function socialState(g, p) {
  const party = g.parties.get(p.zone.slice(6)),
    friends = []
  for (const id of p.friends) {
    const q = g.players.get(id)
    if (q && visible(p, q) && !privateZone(q.zone))
      friends.push({ id, name: q.name, x: Math.round(q.x), y: Math.round(q.y) })
  }
  const pins = g.pins.filter(
    (n) => !p.blocks.has(n.author) && !p.hiddenPins.includes(n.id) && dist(sites[n.site], p) < 17,
  )
  return {
    friends,
    pins,
    music: party?.music ?? (p.zone === 'bar' ? 3 : partyNear(g, p) ? 1 : 0),
    partyHost: party?.host,
    prompt: prompts[g.day % prompts.length],
    votes: g.tally,
    news: g.announcements,
  }
}
export function daily(g) {
  const day = Math.floor((Date.now() - 7 * 3600000) / 86400000)
  if (day !== g.day) {
    g.day = day
    g.votes.clear()
  }
  g.tally = {}
  for (const id of g.votes.values()) g.tally[id] = (g.tally[id] || 0) + 1
}
