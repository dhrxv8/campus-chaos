// Cover the first frames of the campus and the first students being placed on arrival.
import { wordmark } from './start.js'
import { ahead, bodyOf, load } from './three/people.js'
import { bodies as all, passerBy } from './core/bodies.js'
import { painting } from './three/surfaces.js'

const LOOKS = 7, PREVIEW = 2500, PATIENCE = 25000, SETTLE = 900, BODY_WAIT = 2000, NEARBY = 24
const lines = ['Finding a parking spot', 'Reserving the last library table', 'Waking up everyone with an 8 AM', 'Printing a parking ticket, just in case', 'Turning the heat down to 104', 'Waiting for the slowest group member']

export function loading($, three, look, fetchModel = load, fetchFile = ahead) {
  const el = $('#loading'), bar = $('#loadingBar').firstElementChild, line = $('#loadingLine')
  let stage = 'build', preview = false, began = 0, frames = 0, stale = null, first = null, spoken = -1
  let arrival = 0, bodiesReady = false
  const done = () => {
    if (stage === 'build') window.dispatchEvent(new Event('campus-ready'))
    stage = ''
    el.hidden = true
    $('#lobby').inert = $('#game').inert = false
  }
  const show = (part) => { if (bar) bar.style.transform = `scaleX(${part})` }
  const bodies = []
  let request
  // Wait a moment for the wall pictures too, so the menu does not open on flat colours.
  let dressed = true
  const pictures = three && painting()
  if (pictures) {
    dressed = false
    pictures.then(() => (dressed = true))
  }
  if (three) {
    wordmark($('#loadingMark'))
    // The model queue is serial. Put the player first, then stream the rest behind the menu.
    show(0.4)
    request = (i) => {
      try {
        const promise = Promise.resolve(fetchModel(i))
        promise.catch(() => {})
        return promise
      }
      catch { return Promise.resolve() }
    }
    bodies[look] = request(look)
    const previewReady = () => {
      preview = true
      if (stage === 'build') show(1)
    }
    bodies[look].then(previewReady, previewReady)
    for (let i = 0; i < LOOKS; i++) bodies[i] ||= request(i)
    // Then the files of everyone who may be walking about, women and men in turn so that an early
    // start meets both. They are unpacked when somebody wears them.
    const rest = new Set([...all.flatMap((_, n) => [passerBy(0, n), passerBy(1, n)]), ...all.keys()])
    Promise.allSettled(bodies).then(async () => { for (const i of rest) if (i >= LOOKS) await Promise.resolve(fetchFile(i)).catch(() => {}) })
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
      first = null
      stale = old
      arrival++
      bodiesReady = false
    },
    tick(ms, state) {
      if (!stage) return
      began ||= ms
      const say = Math.floor((ms - began) / 2200) % lines.length
      if (say !== spoken) line.textContent = lines[(spoken = say)]
      if (ms - began > PATIENCE) return done()
      if (stage === 'build') {
        if (++frames > 3 && ((preview && dressed) || ms - began >= PREVIEW)) done()
        return
      }
      if (!state || state === stale) return
      // The 2D view has no bodies or camera to wait for.
      if (!three) return done()
      if (first === null) {
        first = ms
        // Wait only for bodies near this arrival. Slow or failed files must never hold the cover.
        const me = state.me, looks = new Set()
        if (me) for (const q of [me, ...(state.players || []), ...(state.npcs || []), ...(state.chasers || [])]) {
          if (q.kind === 'cat' || !Number.isInteger(q.look) || !all[bodyOf(q)]) continue
          if (q === me || Math.hypot(q.x - me.x, q.y - me.y) <= NEARBY) looks.add(bodyOf(q))
        }
        bodiesReady = !looks.size
        const current = arrival
        if (looks.size) Promise.allSettled([...looks].map((i) => (bodies[i] ||= request(i)))).then(() => {
          if (arrival === current) bodiesReady = true
        })
      }
      show(0.7 + 0.3 * Math.min(1, (ms - first) / SETTLE))
      if (++frames > 8 && ms - first > SETTLE && (bodiesReady || ms - first >= BODY_WAIT)) done()
    },
  }
}
