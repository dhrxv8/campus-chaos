import { $, btn, escape, plain } from './ui.js'
import { beep } from './audio.js'
let shown
const acts = [['1', 'Wave'], ['2', 'Dance'], ['4', 'Shrug'], ['5', 'Facepalm'], ['6', 'Heart'], ['jump', 'Jump']]
// The server decides what the panel says. It is only redrawn when that changes, so a
// button is never replaced under someone's finger.
export function crewPanel(c) {
  const el = $('#crew'), key = c ? JSON.stringify(c) : ''
  if (key === shown) return
  shown = key
  el.hidden = !c
  if (!c) return
  el.classList.toggle('ready', !!c.ready)
  const choices = c.choices || []
  el.innerHTML = '<strong>' + escape(c.title) + '</strong>' +
    (c.role ? '<span class="role' + (c.bad ? ' bad' : '') + '">' + escape(c.role) + '</span>' : '') +
    (c.line ? '<p>' + escape(plain(c.line)) + '</p>' : '') +
    (c.meters ? '<div class="meters">' + c.meters.map((m) => '<span>' + escape(m.name) + '<i><b class="' + (m.value < 35 && m.name !== 'Distance' && m.name !== 'Deck' ? 'low' : '') + '" style="width:' + m.value + '%"></b></i></span>').join('') + '</div>' : '') +
    (c.roster ? '<div class="roster">' + c.roster.map((q) => '<span class="' + (q.me ? 'me ' : '') + (q.bad ? 'bad' : '') + '">' + escape(q.name) + (q.tag ? '<em>' + escape(q.tag) + '</em>' : '') + '</span>').join('') + '</div>' : '') +
    (choices.length ? '<div class="choices' + (choices.some((a) => a.label.length > 24) ? ' stack' : '') + '">' + choices.map((a) => btn('crew:' + a.id, '<kbd>' + escape(a.key) + '</kbd> ' + escape(a.label), a.on ? 'on' : '')).join('') + '</div>' : '') +
    (c.acts ? '<div class="choices">' + acts.map(([i, name]) => btn('act:' + i, name)).join('') + '</div>' : '') +
    (c.log?.length ? '<div class="log">' + c.log.map((s) => '<p>' + escape(plain(s)) + '</p>').join('') + '</div>' : '')
}
const tunes = {
  start: [[523, 0, 0.1], [784, 0.1, 0.16]], heave: [[330, 0, 0.09], [494, 0.06, 0.12]],
  thunk: [[96, 0, 0.16, 'square'], [70, 0.05, 0.2, 'square']], bell: [[1320, 0, 0.09], [1320, 0.13, 0.12]],
  slide: [[880, 0, 0.07], [1175, 0.06, 0.1]], vote: [[294, 0, 0.22], [277, 0.22, 0.3]],
  drum: [0, 1, 2, 3, 4, 5].map((k) => [150 + k * 12, k * 0.06, 0.07, 'square']),
  crash: [0, 1, 2, 3].map((k) => [190 - k * 38, k * 0.08, 0.17, 'sawtooth']),
  win: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.26]], fail: [[311, 0, 0.2, 'sawtooth'], [294, 0.2, 0.2, 'sawtooth'], [277, 0.4, 0.42, 'sawtooth']],
}
export function cue(name) {
  for (const [hz, at, length, shape = 'triangle'] of tunes[name] || []) beep(hz, at, length, 0.05, shape)
}
