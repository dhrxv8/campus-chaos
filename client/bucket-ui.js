import { $, btn, escape, plain } from './ui.js'
import { items, groups, progress, suggest, spotOf, errandOf, errandPay, streakOf } from './core/bucket.js'
import { card as place } from './core/facts.js'
import { weatherLine } from './core/weather.js'
import { dist } from './core/config.js'
import { beep } from './audio.js'
const byId = new Map(items.map((a) => [a.id, a]))
const count = (a, list) => a.rule.act?.times ? (list.n[a.id] || 0) + '/' + a.rule.act.times
  : a.rule.count ? Math.min(list.seen.length, a.rule.count) + '/' + a.rule.count
  : a.rule.rides ? list.rides.length + '/' + a.rule.rides : ''
export function errandTile(state) {
  const list = state.bucket, day = list.today, a = errandOf(day), done = list.daily?.day === day, n = streakOf(list, day)
  const spot = !done && spotOf(a)
  return `<div class="tile errand"><b>Today’s errand · ${done ? 'done ✓' : escape(a.name)}</b><p>${done ? 'Come back tomorrow for a new one.' : escape(a.how) + ` · +${errandPay.aura} Aura, $${errandPay.cash}`}${n ? ` · ${n}-day streak` : ''}</p>${spot ? btn('go:' + a.id, 'Show me · ' + Math.round(dist(spot, state.me) * 1.6) + ' m') : ''}</div>`
}
// The panel opens on one group at a time, so it stays short on a phone.
export function bucketPanel(state, arg) {
  const list = state.bucket, me = state.me, { level, part, next } = progress(list.points)
  const first = suggest(list, me)
  const tab = arg === undefined ? first?.group ?? 0 : +arg
  const row = (a) => {
    const done = list.done.includes(a.id), n = done ? '' : count(a, list), spot = !done && spotOf(a)
    return `<div class="goal${done ? ' done' : ''}"><i>${done ? '✓' : ''}</i><div><b>${escape(a.name)}</b><small>${escape(plain(a.how))}${n ? ' · ' + n : ''}</small></div><em>${a.points}</em>${spot ? btn('go:' + a.id, Math.round(dist(spot, me) * 1.6) + ' m', 'way') : ''}</div>`
  }
  return `<div class="level"><strong>Level ${level}</strong><span>${list.points} points · ${next - list.points} to level ${level + 1}</span><div><i style="width:${Math.round(part * 100)}%"></i></div></div>` +
    (arg === undefined ? errandTile(state) : '') +
    (arg === undefined && first ? '<p class="next">Next up, if you want one</p>' + row(first) : '') +
    '<div class="tabs">' + groups.map((g, i) => {
      const all = items.filter((a) => a.group === i)
      return btn('bucket:' + i, g + ' <small>' + all.filter((a) => list.done.includes(a.id)).length + '/' + all.length + '</small>', i === tab ? 'on' : '')
    }).join('') + '</div>' + items.filter((a) => a.group === tab).map(row).join('')
}
// One card at a time: places you reach, goals you finish, and what the sky is up to.
const faces = {
  arrive(m) {
    const c = place(m.id, m.n)
    return c && { tag: m.first ? 'New place' : 'Back at', title: c.name, text: c.text, foot: c.fact ? 'True story' : 'Campus rumor' }
  },
  bucket(m) {
    if (m.id === 'daily') return { tag: 'Today’s errand', title: m.name, text: '+' + errandPay.aura + ' Aura and $' + errandPay.cash, foot: m.streak > 1 ? m.streak + ' days in a row' : 'Same time tomorrow?', win: true }
    const a = byId.get(m.id)
    if (!a) return
    if (m.of) return { tag: 'Bucket list', title: a.name, text: m.n + ' of ' + m.of, quick: true }
    return { tag: 'Bucket list', title: a.name, text: '+' + a.points + ' points', foot: m.level ? 'You reached level ' + m.level + '!' : '', win: true }
  },
  weather(m) {
    return { tag: 'Tempe, right now', title: m.f + '°F outside. Really.', text: weatherLine(m.kind, m.n, m.f), foot: 'Live from Sky Harbor' + (m.sky ? ' · ' + m.sky : '') }
  },
}
let queue = [], until = 0
export const cards = {
  add(m) {
    const c = faces[m.t](m)
    if (!c) return
    // Counting up replaces the last count instead of lining up behind it.
    if (c.quick) { queue = queue.filter((q) => !q.quick); if ($('#card').dataset.quick) until = 0 }
    // Only the newest place matters.
    if (m.t === 'arrive') queue = queue.filter((q) => q.type !== 'arrive')
    queue.push({ ...c, type: m.t })
    if (queue.length > 5) queue.shift()
  },
  tick(ms, busy) {
    const el = $('#card')
    if (busy) {
      el.hidden = true
      until = 0
      return
    }
    if (ms < until) return
    const c = queue.shift()
    el.hidden = !c
    if (!c) return
    until = ms + (c.quick ? 1300 : c.win ? 3600 : 2600 + c.text.length * 48)
    el.dataset.quick = c.quick ? '1' : ''
    el.className = 'dark ' + c.type
    el.innerHTML = `<small>${c.tag}</small><b>${escape(c.title)}</b><p>${escape(c.text)}</p>${c.foot ? '<em>' + escape(c.foot) + '</em>' : ''}`
    if (c.win) { beep(660); beep(990, 0.1) }
  },
}
