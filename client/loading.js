// One cover over the page while something would otherwise appear half built: first while the campus and
// everybody's models load, then for a moment on arrival, until the first students are placed and drawn.
import { wordmark } from './start.js'
import { load } from './three/people.js'

const LOOKS = 7, PATIENCE = 25000
const lines = ['Finding a parking spot', 'Reserving the last library table', 'Waking up everyone with an 8 AM', 'Printing a parking ticket, just in case', 'Turning the heat down to 104', 'Waiting for the slowest group member']

export function loading($, three) {
  const el = $('#loading'), bar = $('#loadingBar').firstElementChild, line = $('#loadingLine')
  let stage = 'build', loaded = 0, began = 0, frames = 0, stale = null, spoken = -1
  const done = () => {
    stage = ''
    el.hidden = true
    $('#lobby').inert = $('#game').inert = false
  }
  const show = (part) => { if (bar) bar.style.transform = `scaleX(${part})` }
  if (three) {
    wordmark($('#loadingMark'))
    // A model that fails to load still counts, so nobody waits forever.
    for (let i = 0; i < LOOKS; i++) load(i).then(() => show(0.15 + (0.85 * ++loaded) / LOOKS))
    show(0.15)
  } else done()
  return {
    done,
    // Joining, or moving to another campus. Anything in the old state does not count as arrived.
    arrive(old = null) {
      el.hidden = false
      $('#game').inert = true
      show(0.4)
      stage = 'arrive'
      began = frames = 0
      stale = old
    },
    tick(ms, state) {
      if (!stage) return
      began ||= ms
      const say = Math.floor((ms - began) / 2200) % lines.length
      if (say !== spoken) line.textContent = lines[(spoken = say)]
      if (ms - began > PATIENCE) return done()
      if (stage === 'build') {
        if (loaded === LOOKS && ++frames > 3) done()
        return
      }
      if (!state || state === stale) return
      // Give the renderer one complete draw before uncovering the live world.
      show(1)
      if (!three || ++frames > 1) done()
    },
  }
}
