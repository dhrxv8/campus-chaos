// The library's shush meter. It reads your own mic level on this device and shows it to you.
// The server only ever hears "that was loud", never a level or a sound.
import { $ } from './ui.js'
export const LOUD = 0.18
const words = [[0.02, 'Silent. Suspicious.'], [0.06, 'Whisper'], [0.1, 'Indoor voice'], [LOUD, 'Podcast host'], [Infinity, 'HEARD IN NEVADA']]
export const rating = (level) => words.find(([top]) => level < top)[1]
export function library(send) {
  let el, since = 0, next = 0, text = ''
  return (zone, voice, now = performance.now()) => {
    const on = zone === 'hayden' && !!voice.stream
    if (!on) {
      if (el) el.hidden = true
      since = 0
      return
    }
    if (!el) {
      el = document.createElement('div')
      el.id = 'shush'
      el.innerHTML = '<small>Library shush meter</small><b></b><i></i>'
      $('#game').append(el)
    }
    el.hidden = false
    const level = voice.level, loud = level >= LOUD
    el.classList.toggle('loud', loud)
    el.style.setProperty('--level', Math.min(1, level / (LOUD * 1.25)))
    const word = rating(level)
    if (word !== text) el.children[1].textContent = text = word
    // A cough is forgiven. Four tenths of a second is not.
    if (!loud) since = 0
    else if (!since) since = now
    else if (now - since > 400 && now > next) {
      next = now + 3000
      send('phone', { op: 'loud' })
    }
  }
}
