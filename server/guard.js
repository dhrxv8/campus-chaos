// One bad message, timer or campus must not take the rest down. Failures are logged once a minute
// per place, without the message itself, so a hostile client can't fill the disk either.
const seen = new Map()
export function report(where, err, now = Date.now()) {
  const old = seen.get(where)
  if (old && now - old.at < 60000) return void old.more++
  if (seen.size > 100) seen.clear()
  seen.set(where, { at: now, more: 0 })
  const text = String(err?.stack || err).split('\n').slice(0, 4).join('\n')
  console.error('Fault in ' + where + (old?.more ? ' (' + old.more + ' more since the last report)' : '') + ': ' + text)
}
export function guard(where, fn) {
  try {
    return fn()
  } catch (err) {
    report(where, err)
  }
}
