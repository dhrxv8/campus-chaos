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
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  trophy: 'M7 3h10v6q0 5-5 6-5-1-5-6zM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-5 1h10',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  door: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10',
  food: 'M7 3v7a2 2 0 004 0V3M9 12v9M17 3q-3 2-3 9h3v9',
  note: 'M9 18V5l11-2v13M9 18a3 3 0 11-3-3 3 3 0 013 3zm11-2a3 3 0 11-3-3 3 3 0 013 3z',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
}
export function icon(key) {
  return `<svg viewBox="0 0 24 24" fill="${key === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`
}
export function initIcons() {
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
}
export const btn = (doIt, label, cls = '') =>
  `<button type="button" class="${cls}" data-do="${escape(doIt)}">${label}</button>`
export const touchy = () => !!globalThis.matchMedia?.('(pointer:coarse)').matches
// The server and the rules talk in keys. A phone has none, so name the buttons instead.
const words = [
  [/Friends can (still )?press J to join/g, 'Friends can $1join from Menu, Missions'],
  [/Press J to join/g, 'Join from Menu, Missions'],
  [/Press L for your bucket list/g, 'See Menu, Bucket list'],
  [/Press P\b/g, 'See Menu, People'],
  [/Press Enter to chat/g, 'Use Chat instead'],
  [/Enter opens nearby text chat/g, 'Chat still works'],
  [/nearby text chat with Enter/g, 'the Chat button'],
  [/Hold V to talk/g, 'Hold Talk to speak'],
  [/Use headphones and hold (<kbd>)?V(<\/kbd>)? to talk\. (<kbd>)?M(<\/kbd>)? mutes you\./g, 'Use headphones and hold Talk.'],
  [/Hold Space to go up, Shift to come down\. E to get off/g, 'Hold Act to go up, Shove to come down. Tap Use to get off'],
  [/E to get off\. R changes the radio\./g, 'Tap Use to get off.'],
  [/\bE to (leave|get off|step off)/g, 'Use to $1'],
  [/Shift to brake/g, 'hold Brake to stop'],
  [/([Pp])ress E\b/g, (m, p) => (p === 'P' ? 'Tap' : 'tap') + ' Use'],
  [/\bUse E to/g, 'Tap Use to'],
  [/([Pp])ress Space\b/g, (m, p) => (p === 'P' ? 'Tap' : 'tap') + ' Act'],
  [/\bSpace (to|for|when|beside|braces)\b/g, 'Act $1'],
  [/with Space nearby/g, 'with Act nearby'],
  [/Press 2 to dance/g, 'Emote: Dance'], [/Press 1 to wave/g, 'Emote: Wave'],
  [/Press 2\b/g, 'Emote: Dance'], [/press 2\b/g, 'use Emote: Dance'],
  [/Or arrows to aim, hold Space for power\./g, ''],
]
export const plain = (s) => (touchy() ? words.reduce((t, [a, b]) => t.replace(a, b), String(s)) : s)
let timer
export function toast(s) {
  const el = $('#toast')
  el.hidden = false
  el.textContent = plain(s)
  clearTimeout(timer)
  timer = setTimeout(() => (el.hidden = true), 3500)
}
// Whoever opened a panel from the keyboard or a pad gets focus back when it closes. A mouse or a
// finger does not: Space has to stay the action button, not press the same button again.
export function returnFocus() {
  const at = globalThis.document?.activeElement
  const back = at?.matches?.(':focus-visible') && at !== document.body ? at : null
  return () => {
    const now = document.activeElement
    if (back?.isConnected && !back.closest('[hidden]')) back.focus()
    else if (now?.tagName === 'BUTTON') now.blur()
  }
}
let giveBack, watching
// A popup is a panel nobody asked for, such as a result landing over a mission. Whoever is still
// pressing Space to dance must not press it away unread, so the panel takes the focus, not a button.
export function show(heading, html, popup) {
  const box = $('#dialog'), content = $('#content')
  if (!watching) {
    watching = true
    box.addEventListener?.('close', () => giveBack?.())
  }
  // Redrawing the same panel must not drop the focus of someone tabbing through it.
  const same = box.open && $('#heading').textContent === heading
  const at = same ? document.activeElement?.dataset?.do : null
  if (!box.open) giveBack = returnFocus()
  $('#heading').textContent = heading
  content.innerHTML = html
  if (!box.open) box.showModal()
  else if (at) content.querySelector(`[data-do="${at}"]`)?.focus()
  if (popup && !same) box.focus()
  if (!same) box.scrollTop = 0
}
export function close() {
  $('#dialog').close()
}
// The status card. Small until something about you changes, or you ask.
const needs = [['Hunger', 'food', '#fd9351'], ['Energy', 'bolt', '#73dfbd'], ['Vibes', 'note', '#db88ff'], ['Heat', 'sun', '#ff5568']]
let previousStats, before, pinned = false, folding
function openStats(on) {
  const el = $('#stats')
  el.classList?.toggle('open', on)
  el.setAttribute?.('aria-expanded', on)
}
function peek() {
  openStats(true)
  clearTimeout(folding)
  folding = setTimeout(() => pinned || openStats(false), 4500)
}
export function foldStats() {
  pinned = false
  openStats(false)
}
// Money, grades, trouble or a sudden jolt are news. The slow drain is not.
function news(p) {
  const now = { cash: p.cash, gpa: p.gpa.toFixed(2), stars: p.stars }
  for (const [key] of needs) now[key] = p[key.toLowerCase()]
  const old = before
  before = now
  if (!old) return false
  if (old.cash !== now.cash || old.gpa !== now.gpa || old.stars !== now.stars) return true
  return needs.some(([k]) => Math.abs(now[k] - old[k]) >= 8 || (k === 'Heat' ? old[k] <= 75 && now[k] > 75 : old[k] >= 25 && now[k] < 25))
}
export function hud(p, rank = '') {
  const stars = '★'.repeat(p.stars)
  const bar = (value, color) => `<span class="track" style="--c:${color}"><i style="width:${Math.round(value)}%"></i></span>`
  const parts = `<span class="st-top"><strong>$${p.cash}</strong><strong class="st-gpa">${p.gpa.toFixed(2)} <small>GPA</small></strong>${stars ? `<span class="st-stars">${stars}</span>` : ''}</span>` +
    '<span class="st-bars">' + needs.map(([k, i, c]) => `<span style="--c:${c}" title="${k}">${icon(i)}${bar(p[k.toLowerCase()], c)}</span>`).join('') + '</span>' +
    `<span class="st-more"><em class="rank">${rank}</em>` + needs.map(([k, , c]) => `<span>${k}</span>${bar(p[k.toLowerCase()], c)}<output>${Math.round(p[k.toLowerCase()])}</output>`).join('') +
    `<span>Attention</span><b>${stars + '☆'.repeat(5 - p.stars)}</b></span>`
  const stats = $('#stats')
  const changed = news(p)
  if (parts !== previousStats) {
    stats.innerHTML = parts
    previousStats = parts
    stats.setAttribute?.('aria-label', `$${p.cash}, ${p.gpa.toFixed(2)} GPA, ` + needs.map(([k]) => k + ' ' + Math.round(p[k.toLowerCase()])).join(', ') + `, attention ${p.stars} of 5. ${rank}`)
    stats.onclick = () => {
      pinned = !stats.classList.contains('open')
      openStats(pinned)
    }
  }
  if (changed) peek()
  const speed = $('#speed')
  speed.hidden = !p.vehicle
  if (p.vehicle)
    speed.innerHTML =
      String(Math.round(Math.hypot(p.vx, p.vy) * 1.6 * 2.237)).padStart(2, '0') + ' <small>MPH</small>' +
      (p.alt > 0.1 ? ' ' + Math.round(p.alt * 1.6 * 3.281) + ' <small>FT UP</small>' : '') + (p.vehicle === 6 && !p.ride ? ' ' + Math.round((p.gas ?? 1) * 100) + '<small>% GAS</small>' : '')
}
// A pad walks the menus: the d-pad or stick moves, A presses, B backs out. Buttons act on release,
// so the game never sees a press that already did something in a menu.
export function padMenus() {
  let last = [], held = 0
  const panel = () => {
    for (const sel of ['#dialog[open]', '#arcade-panel:not([hidden])', '#phone.up', '#emotes:not([hidden])', '#lobby:not([hidden]):not([inert])']) {
      const el = $(sel)
      if (el) return el
    }
  }
  addEventListener('pointerdown', () => document.body.classList.remove('pad'), true)
  setInterval(() => {
    const pad = navigator.getGamepads?.()?.[0], box = pad && panel()
    if (!box) return void (last = pad?.buttons.map((b) => b.pressed) || [])
    const down = pad.buttons.map((b) => b.pressed), up = (i) => last[i] && !down[i]
    const x = (down[15] ? 1 : 0) - (down[14] ? 1 : 0) || (Math.abs(pad.axes[0]) > 0.6 ? Math.sign(pad.axes[0]) : 0)
    const y = (down[13] ? 1 : 0) - (down[12] ? 1 : 0) || (Math.abs(pad.axes[1]) > 0.6 ? Math.sign(pad.axes[1]) : 0)
    const at = document.activeElement
    if (!x && !y) held = 0
    else if (!held || performance.now() > held) {
      held = performance.now() + (held ? 160 : 360)
      document.body.classList.add('pad')
      if (x && at?.type === 'range') {
        x > 0 ? at.stepUp() : at.stepDown()
        at.dispatchEvent(new Event('input', { bubbles: true }))
      } else {
        const all = [...box.querySelectorAll('button,input,select,a[href]')].filter((el) => !el.disabled && el.offsetParent !== null && !el.closest('[inert]'))
        const i = all.indexOf(at)
        all[i < 0 ? 0 : (i + (x || y) + all.length) % all.length]?.focus()
      }
    }
    if (up(0) && box.contains(at)) at.click()
    if (up(1) || up(9)) {
      if (box.id === 'dialog') box.close()
      else for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { code: 'Escape', key: 'Escape' }))
    }
    last = down
  }, 60)
}
