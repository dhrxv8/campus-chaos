import { $, icon } from './ui.js'
import { pauseEffects } from './audio.js'
import { arrivalCues } from './arrival-cues.js'
import { chapterIndex } from './core/story.js'

const HOLD_MS = 700, STALL_MS = 7000, JOIN_AHEAD = 1.5

export function firstArrival(store, profile) {
  return !profile.room && !profile.match && !profile.party &&
    !store('arrivalSeen') && !store('oriented') && !chapterIndex(profile.save?.chapter)
}

export function soundButton(button, on) {
  button.ariaPressed = String(on)
  button.innerHTML = icon(on ? 'sound' : 'off') + '<span>Sound ' + (on ? 'on' : 'off') + '</span>'
}

// The player only joins a room for a story launch. A title replay never opens a connection.
export function arrival({ store, sound, setSound, unavailable, ready }) {
  const dialog = $('#arrival'), film = $('#arrivalFilm'), line = $('#arrivalLine')
  const status = $('#arrivalStatus'), subtitles = $('#arrivalCC'), audio = $('#arrivalSound')
  const pause = $('#arrivalPause'), skip = $('#arrivalSkip'), bar = $('#arrivalHold')
  const slider = $('#arrivalVolume'), saved = store('arrivalVolume')
  let level = Number.isInteger(saved) && saved > 0 && saved <= 100 ? saved : 75
  let session, captions = store('arrivalCaptions') !== false

  function caption() {
    const time = film.currentTime
    const text = captions && arrivalCues.find(([start, end]) => start <= time && time < end)?.[2]
    if (line.textContent !== (text || '')) line.textContent = text || ''
  }
  function volume(on) {
    // Some mobile browsers reserve volume for the hardware buttons.
    try {
      film.volume = level / 100
      slider.hidden = Math.round(film.volume * 100) !== level
    } catch { slider.hidden = true }
    slider.value = on ? level : 0
    film.muted = !on
    soundButton(audio, on)
  }
  slider.oninput = () => {
    if (!session || session.leaving) return
    const next = Number(slider.value)
    if (next > 0) {
      level = next
      store('arrivalVolume', level)
    }
    if (sound() !== (next > 0)) setSound(next > 0)
    volume(sound())
  }
  audio.onclick = () => {
    if (!session || session.leaving) return
    setSound(!sound())
    volume(sound())
  }
  subtitles.onclick = () => {
    if (!session || session.leaving) return
    captions = !captions
    subtitles.ariaPressed = String(captions)
    store('arrivalCaptions', captions)
    caption()
  }
  function resetHold() {
    if (session) session.hold = null
    bar.style.transform = 'scaleX(0)'
  }
  function join() {
    const enter = session.enter
    session.enter = null
    enter?.()
  }
  function close() {
    session = null
    pauseEffects(false)
    film.pause()
    film.muted = true
    line.textContent = ''
    resetHold()
    dialog.close()
    film.removeAttribute('src')
    film.load()
  }
  function reveal(ms) {
    if (session.closeAt != null) {
      if (ms >= session.closeAt) close()
      return
    }
    if (session.story && !ready()) {
      // Hold the last shot until the game has drawn the live campus.
      if (ms - session.finishedAt > 400) {
        status.textContent = 'Entering campus…'
        status.hidden = false
      }
      return
    }
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return close()
    dialog.classList.add('leaving')
    session.closeAt = ms + 300
  }
  function finish(reason) {
    if (!session || session.leaving) return
    resetHold()
    session.leaving = true
    session.finishedAt = performance.now()
    dialog.classList.add('finishing')
    status.hidden = true
    film.pause()
    film.muted = true
    line.textContent = ''
    if (reason === 'error' && !session.story) unavailable()
    join()
    if (session) reveal(session.finishedAt)
  }

  function resume() {
    const current = session
    current.progressAt = performance.now()
    const attempt = ++current.attempt
    const failed = (error) => {
      // Hiding the tab or skipping also interrupts a pending play() promise.
      if (session !== current || current.attempt !== attempt || current.paused || current.leaving || document.hidden) return
      if (!film.muted && error?.name === 'NotAllowedError') {
        setSound(false)
        volume(false)
        return resume()
      }
      finish('error')
    }
    try { film.play().catch(failed) } catch (error) { failed(error) }
  }
  function setPaused(paused) {
    session.paused = paused
    pause.ariaLabel = pause.title = paused ? 'Resume' : 'Pause'
    pause.innerHTML = icon(paused ? 'play' : 'pause')
    if (paused) {
      status.hidden = true
      film.pause()
    } else resume()
  }
  pause.onclick = () => { if (session && !session.leaving) setPaused(!session.paused) }
  film.onplaying = () => { if (session && !session.leaving) status.hidden = true }
  film.onwaiting = () => { if (session && !session.leaving && !session.paused) status.hidden = false }
  film.onended = () => finish('ended')
  film.onerror = () => finish('error')
  skip.onclick = () => finish('skip')
  dialog.oncancel = (e) => { e.preventDefault(); finish('skip') }
  for (const target of [film, skip]) {
    target.onpointerdown = (e) => {
      if (session && !session.leaving && e.isPrimary && e.button === 0) {
        target.setPointerCapture(e.pointerId)
        session.hold = performance.now()
      }
    }
    target.onlostpointercapture = target.onpointercancel = target.onpointerup = resetHold
  }
  window.addEventListener('blur', resetHold)
  document.addEventListener('visibilitychange', () => {
    if (!session || session.leaving) return
    resetHold()
    if (document.hidden) film.pause()
    else if (!session.paused) resume()
  })

  return {
    active: () => !!session,
    cancel() { if (session) close() },
    play(enter) {
      if (session) return
      if (!film.dataset.src || !film.play || !dialog.showModal) return enter ? enter() : unavailable()
      session = { story: !!enter, enter, hold: null, time: 0, attempt: 0 }
      pauseEffects(true)
      dialog.classList.remove('leaving', 'finishing')
      subtitles.ariaPressed = String(captions)
      status.textContent = 'Loading the opening…'
      status.hidden = false
      volume(sound())
      film.src = film.dataset.src
      try { dialog.showModal() } catch { return finish('error') }
      setPaused(false)
    },
    key(e) {
      if (!session || session.leaving) return
      if (e.code === 'Escape' && e.type === 'keydown') {
        e.preventDefault()
        return finish('skip')
      }
      // Other controls retain their native keyboard activation.
      if (e.code !== 'Space') return
      if (session.hold == null && e.target?.tagName === 'BUTTON' && e.target !== skip) return
      e.preventDefault()
      if (e.type === 'keyup') return resetHold()
      if (!e.repeat) session.hold = performance.now()
    },
    tick(ms) {
      if (!session) return
      if (session.leaving) return reveal(ms)
      if (document.hidden) return
      if (session.hold != null) {
        const held = Math.max(0, (ms - session.hold) / HOLD_MS)
        bar.style.transform = 'scaleX(' + Math.min(1, held) + ')'
        if (held >= 1) return finish('skip')
      }
      if (session.paused) return
      const time = film.currentTime
      if (time !== session.time) {
        session.time = time
        session.progressAt = ms
        caption()
      } else if (ms - session.progressAt > STALL_MS) return finish('error')
      if (session.enter && film.duration > 0 && film.duration - time <= JOIN_AHEAD) join()
    },
  }
}
