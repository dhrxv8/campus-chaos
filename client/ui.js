export const $ = (s) => document.querySelector(s)
export const escape = (v) => String(v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const icons = {
  pad: 'M4 6h16l3 13h-5l-3-4H9l-3 4H1z M6 10h4M8 8v4m7-1h.1M18 9h.1',
  play: 'M6 4l13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  help: 'M12 2a10 10 0 100 20 10 10 0 000-20M9 9a3 3 0 116 0c0 3-3 2-3 5m0 3v.1',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  menu: 'M3 5h18M3 12h18M3 19h18',
  dice: 'M4 3h16l1 1v16l-1 1H4l-1-1V4z M8 8h.2M16 8h.2M8 16h.2M16 16h.2M12 12h.2',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',
  off: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  people: 'M9 4a4 4 0 100 8 4 4 0 000-8 M2 20a7 6 0 0114 0m1-15q6 3 0 6m1 3q4 0 4 6',
  star: 'M12 2l3 7h7l-6 5 2 7-6-4-6 4 2-7-6-5h7z',
  list: 'M9 5h12M9 12h12M9 19h12M2 5l2 2 3-4M2 12l2 2 3-4M2 19l2 2 3-4',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17M15 5v17',
  mic: 'M9 5a3 3 0 016 0v7a3 3 0 01-6 0zM5 11a7 7 0 0014 0m-7 7v4m-4 0h8',
  phone: 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zM10 5h4M12 18.5v.1',
  chat: 'M3 3h18v14H10l-6 4v-4H3zM7 8h10M7 12h7',
}
export function icon(key) {
  return `<svg viewBox="0 0 24 24" fill="${key === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`
}
export function initIcons() {
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
}
export const btn = (doIt, label, cls = '') =>
  `<button type="button" class="${cls}" data-do="${escape(doIt)}">${label}</button>`
let timer
export function toast(s) {
  const el = $('#toast')
  el.hidden = false
  el.textContent = s
  clearTimeout(timer)
  timer = setTimeout(() => (el.hidden = true), 3500)
}
export function show(heading, html) {
  $('#heading').textContent = heading
  $('#content').innerHTML = html
  if (!$('#dialog').open) $('#dialog').showModal()
}
export function close() {
  $('#dialog').close()
}
let previousStats
export function hud(p, rank = '') {
  let parts = `<strong>$${p.cash}</strong><strong>${p.gpa.toFixed(2)} GPA</strong><em class="rank">${rank}</em>`
  for (const [key, color] of [
    ['Hunger', '#fd9351'],
    ['Energy', '#73dfbd'],
    ['Vibes', '#db88ff'],
    ['Heat', '#ff5568'],
  ])
    parts += `<span>${key}<span class="track"><i style="background:${color};width:${Math.round(p[key.toLowerCase()])}%"></i></span></span>`
  parts += `<span>Attention</span><b>${'★'.repeat(p.stars) + '☆'.repeat(5 - p.stars)}</b>`
  const stats = $('#stats')
  if (parts !== previousStats) {
    stats.innerHTML = parts
    previousStats = parts
  }
  const speed = $('#speed')
  speed.hidden = !p.vehicle
  if (p.vehicle)
    speed.innerHTML =
      String(Math.round(Math.hypot(p.vx, p.vy) * 1.6 * 3.6)).padStart(2, '0') + ' <small>KM/H</small>' +
      (p.alt > 0.1 ? ' ' + Math.round(p.alt * 1.6) + ' <small>M UP</small>' : '') + (p.vehicle === 6 && !p.ride ? ' ' + Math.round((p.gas ?? 1) * 100) + '<small>% GAS</small>' : '')
  const q = $('#quest'),
    m = p.task
  q.hidden = !m
  if (m) q.innerHTML = `<b>${Math.ceil(m.left)}s</b> · ${escape(m.hint)}`
}
