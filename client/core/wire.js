// WebSocket ordering lets each recipient reuse the last copy of slow fields.
const fields = [
  'zone','jumpAt','seated','sitSide','skin','features','shoes','pack',
  'name',
  'look',
  'outfit',
  'vehicle',
  'hat',
  'extra',
  'hair',
  'guide',
  'ride',
  'seat',
  'kind',
  'heading',
  'line','lineAt','lineTo',
  'fellAt','fellDir','shoveAt','shoveDir',
  'aura',
  'summonRide','scooterHeading','scooterStep',
]
const cached = [
  'parked',
  'summons',
  'runs',
  'event',
  'friends',
  'pins',
  'votes',
  'news',
  'prompt',
  'host',
  'count',
  'music',
  'partyHost',
  'crew',
  'team',
  'bucket',
  'auraProgress',
  'weather',
  'private',
  'match',
  'matches',
]
export function pack(s, cache) {
  const known = cache.people || new Map(),
    next = new Map()
  function compact(q) {
    const row = [
      q.id,
      Math.round(q.x * 100),
      Math.round(q.y * 100),
      Math.round(q.vx * 10),
      Math.round(q.vy * 10),
      // The low three bits of the emote, then 8 for speaking, then the rest of the emote.
      (q.emote & 7) | (q.speaking ? 8 : 0) | ((q.emote >> 3) << 4),
    ]
    const old = known.get(q.id)
    if (!old || fields.some((k) => old[k] !== q[k])) row.push(fields.map((k) => q[k] ?? null))
    next.set(q.id, q)
    return row
  }
  const out = { ...s, players: s.players.map(compact), npcs: s.npcs.map(compact) }
  cache.people = next
  for (const key of cached) {
    const value = JSON.stringify(s[key] ?? null)
    if (cache[key] === value) delete out[key]
    else {
      cache[key] = value
      out[key] = s[key] ?? null
    }
  }
  // A match changes a few fields at a time, so only those travel.
  delete out.play
  if (s.play || cache.play) {
    const last = cache.play || {}, now = {}, delta = {}
    for (const key of new Set([...Object.keys(last), ...Object.keys(s.play || {})])) {
      const value = JSON.stringify(s.play?.[key] ?? null)
      if (value !== 'null') now[key] = value
      if (value !== (last[key] ?? 'null')) delta[key] = s.play?.[key] ?? null
    }
    cache.play = s.play && now
    out.play = s.play ? delta : null
  }
  return out
}
export function unpack(m, cache) {
  const known = cache.people || new Map(),
    next = new Map()
  function expand([id, x, y, u, v, status, info]) {
    const attrs = info
      ? Object.fromEntries(fields.map((k, i) => [k, info[i] ?? undefined]))
      : known.get(id)
    next.set(id, attrs)
    return {
      ...attrs,
      id,
      x: x / 100,
      y: y / 100,
      vx: u / 10,
      vy: v / 10,
      emote: (status & 7) | ((status >> 4) << 3),
      speaking: !!(status & 8),
      face: u < 0 ? -1 : 1,
    }
  }
  for (const k of cached) {
    if (Object.hasOwn(m, k)) cache[k] = m[k]
    else m[k] = cache[k]
  }
  if (m.play) {
    cache.play = { ...cache.play, ...m.play }
    m.play = cache.play
  } else if (m.play === null) cache.play = null
  m.players = m.players.map(expand)
  m.npcs = m.npcs.map((row) => ({ ...expand(row), npc: true }))
  cache.people = next
  return m
}
