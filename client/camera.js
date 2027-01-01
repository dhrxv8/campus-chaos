// The phone's camera. It photographs the game, never the player: the real camera is blocked by the
// server's Permissions-Policy, clips have no sound, and nothing here is uploaded.
// Photos live in this browser (IndexedDB) until they are saved to the device or deleted.
import { $, escape, toast } from './ui.js'
import { beep } from './audio.js'
import { region } from './core/world.js'
import { shutter } from './core/phone-lines.js'

const LIMIT = 40, CLIP = 15
const pick = (list) => list[Math.floor(Math.random() * list.length)]
export const clock = (hour) => (Math.floor(hour) % 12 || 12) + ':' + String(Math.floor((hour % 1) * 60)).padStart(2, '0') + (hour % 24 < 12 ? ' AM' : ' PM')
// Each filter is a list of [blend mode, colour], so the viewfinder and the photo match in every browser.
const filters = {
  'No filter': [],
  'Golden hour': [['soft-light', '#ff9a2ecc'], ['multiply', '#ffe9c4']],
  Disposable: [['soft-light', '#8d6b2f99'], ['screen', '#1c1030']],
  'Finals week': [['saturation', '#808080'], ['multiply', '#d3dbe6']],
  '115 degrees': [['overlay', '#ff5a1f88'], ['screen', '#3a1200']],
}
// The largest frame that fits the screen, leaving room for the controls.
export function frameBox(w, h) {
  const wide = w > h, shape = wide ? 4 / 3 : 3 / 4
  const height = Math.min(h * (wide ? 0.8 : 0.68), h - 138, (w * 0.94) / shape)
  return { x: (w - height * shape) / 2, y: (h - height) * (wide ? 0.28 : 0.3), w: height * shape, h: height }
}
export function verdict({ people, selfie, stars, vehicle, hour, zone }) {
  const kind = stars ? 'wanted' : selfie ? (people > 1 ? 'group' : 'selfie') : people > 3 ? 'crowd' : people ? 'person' : vehicle ? 'vehicle' : zone ? 'inside' : hour < 5.5 || hour > 19.5 ? 'night' : 'empty'
  return pick(shutter[kind])
}

// ---- Bragging ----
// A link that puts a friend on this campus. A private party's code stays private.
export function roomLink(net) {
  if (!globalThis.location?.protocol.startsWith('http')) return ''
  const url = new URL(location.pathname, location.origin)
  if (net?.online && net.room && !net.private) url.searchParams.set('room', net.room)
  return url.href
}
export async function brag(text, net) {
  const url = roomLink(net)
  if (navigator.share) {
    try { return await navigator.share(url ? { text, url } : { text }) } catch (e) { if (e.name === 'AbortError') return }
  }
  const all = url ? text + ' ' + url : text, show = () => window.prompt('Copy this', all)
  if (navigator.clipboard) await navigator.clipboard.writeText(all).then(() => toast('Copied. Paste it somewhere regrettable.'), show)
  else show()
}
export const missionBrag = (title, grade) => pick([
  `I survived “${title}” in Campus Chaos, grade ${grade}. My parents remain unconvinced.`,
  `Grade ${grade} on “${title}”. Putting Campus Chaos on my resume.`,
  `“${title}”: done, grade ${grade}. Your turn, unless you’re scared of a scooter.`,
])
export const gameBrag = (title) => pick([
  `I just won ${title} in Campus Chaos. Come lose to me.`,
  `Undefeated at ${title} for almost a whole minute. Come fix that.`,
  `Won ${title}. I will be insufferable about this until someone beats me.`,
])

// ---- Storage ----
const box = new Map()
let ready
const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
let db
async function load() {
  try {
    const r = indexedDB.open('campus-chaos-photos', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('shots', { keyPath: 'id' })
    db = await ask(r)
    for (const s of await ask(db.transaction('shots').objectStore('shots').getAll())) box.set(s.id, s)
  } catch {
    db = null // Private windows may refuse. Photos then last until the tab closes.
  }
}
const table = () => db?.transaction('shots', 'readwrite').objectStore('shots')
export const album = {
  load: () => (ready ??= load()),
  list: () => [...box.values()].sort((a, b) => b.at - a.at),
  get: (id) => box.get(id),
  url: (s) => (s.url ??= URL.createObjectURL(s.blob)),
  async add(shot) {
    await this.load()
    box.set(shot.id, shot)
    const { id, kind, blob, at, place, line } = shot
    try { table()?.put({ id, kind, blob, at, place, line }) } catch { toast('Not enough space to keep that one.') }
    for (const old of this.list().slice(LIMIT)) this.remove(old.id)
  },
  remove(id) {
    const s = box.get(id)
    if (s?.url) URL.revokeObjectURL(s.url)
    box.delete(id)
    try { table()?.delete(id) } catch {}
  },
}
const fileName = (s) => 'campus-chaos-' + new Date(s.at).toISOString().slice(0, 19).replace(/[T:]/g, '-') + (s.kind === 'video' ? (s.blob.type.includes('mp4') ? '.mp4' : '.webm') : '.jpg')
export function saveShot(s) {
  const a = document.createElement('a')
  a.href = album.url(s)
  a.download = fileName(s)
  a.click()
}
export async function shareShot(s) {
  const file = new File([s.blob], fileName(s), { type: s.blob.type })
  if (!navigator.canShare?.({ files: [file] })) return saveShot(s)
  await navigator.share({ files: [file], text: s.line }).catch(() => {})
}

export function camera({ canvas, lens, send, gallery, clearKeys }) {
  let root, tint, on = false, state, selfie = false, zoom = 1, filter = 0, want = false, rec = null, mode = 'photo', last = 0
  const names = Object.keys(filters)
  function build() {
    if (root) return
    root = document.createElement('div')
    root.id = 'lens'
    root.innerHTML = `<div class="lens-frame"><i></i><i></i><i></i><i></i><span id="lens-rec" hidden></span><output id="lens-line"></output></div>
      <div class="lens-bar"><button type="button" data-lens="album" aria-label="Open Photos" id="lens-last"></button>
      <button type="button" data-lens="filter" id="lens-filter"></button>
      <button type="button" data-lens="shoot" id="lens-shoot" aria-label="Take photo"><i></i></button>
      <button type="button" data-lens="mode" id="lens-mode"></button>
      ${lens ? '<button type="button" data-lens="flip" id="lens-flip">Selfie</button>' : ''}
      <button type="button" data-lens="close" id="lens-close">Done</button></div>
      <p class="lens-keys"><kbd>Space</kbd> Shoot ${lens ? '· <kbd>F</kbd> Selfie ' : ''}· <kbd>R</kbd> Video · <kbd>Z</kbd> Filter · Scroll to zoom · <kbd>Esc</kbd> Done</p>`
    // Colours can only blend with the game from outside the camera's own layer.
    tint = document.createElement('div')
    tint.id = 'tint'
    document.body.append(tint, root)
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lens]')
      if (!b) return
      b.blur()
      act(b.dataset.lens)
    })
    addEventListener('resize', layout)
    // Capture phase, so zooming the lens doesn't also move the normal camera.
    addEventListener('wheel', (e) => {
      if (!on) return
      e.stopPropagation()
      zoom = Math.max(1, Math.min(4, zoom * Math.exp(-e.deltaY * 0.002)))
      aim()
    }, { capture: true, passive: true })
  }
  const aim = () => lens?.(on ? { selfie, zoom } : null)
  function layout() {
    if (!root) return
    const b = frameBox(innerWidth, innerHeight), f = root.querySelector('.lens-frame')
    for (const el of [f, ...tint.children]) Object.assign(el.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' })
  }
  function paint() {
    $('#lens-filter').textContent = names[filter]
    $('#lens-mode').textContent = mode === 'photo' ? 'Video' : 'Photo'
    $('#lens-shoot').className = mode + (rec ? ' live' : '')
    $('#lens-shoot').setAttribute('aria-label', mode === 'photo' ? 'Take photo' : rec ? 'Stop recording' : 'Record')
    if (lens) $('#lens-flip').textContent = selfie ? 'Flip out' : 'Selfie'
    tint.innerHTML = filters[names[filter]].map(([mix, color]) => `<b style="mix-blend-mode:${mix};background:${color}"></b>`).join('')
    layout()
    const s = album.list()[0]
    $('#lens-last').innerHTML = !s ? '' : s.kind === 'video' ? `<video src="${album.url(s)}" muted preload="metadata"></video>` : `<img src="${album.url(s)}" alt="">`
  }
  function open() {
    build()
    on = true
    selfie = false
    zoom = 1
    root.hidden = false
    document.body.classList.add('shooting')
    $('#lens-line').textContent = ''
    clearKeys()
    aim()
    layout()
    paint()
    album.load().then(() => on && paint())
  }
  function close() {
    if (!on) return
    stop()
    on = want = false
    root.hidden = true
    tint.innerHTML = ''
    document.body.classList.remove('shooting')
    aim()
  }
  // Draws the framed part of the game, the filter and the caption strip.
  function compose(target, long) {
    const src = canvas(), b = frameBox(innerWidth, innerHeight), kx = src.width / innerWidth, ky = src.height / innerHeight
    const w = Math.round(b.w > b.h ? long : long * 0.75), h = Math.round(b.w > b.h ? long * 0.75 : long)
    if (target.width !== w || target.height !== h) Object.assign(target, { width: w, height: h })
    const c = target.getContext('2d'), k = Math.min(w, h) / 900
    c.drawImage(src, b.x * kx, b.y * ky, b.w * kx, b.h * ky, 0, 0, w, h)
    for (const [mix, color] of filters[names[filter]]) {
      c.globalCompositeOperation = mix
      c.fillStyle = color
      c.fillRect(0, 0, w, h)
    }
    c.globalCompositeOperation = 'source-over'
    const strip = 58 * k, home = globalThis.location?.host || ''
    c.fillStyle = '#1a1020b8'
    c.fillRect(0, h - strip, w, strip)
    c.textBaseline = 'middle'
    c.fillStyle = '#fff8ee'
    c.font = `700 ${21 * k}px Arial, sans-serif`
    c.textAlign = 'left'
    c.fillText('Campus Chaos  ·  ' + region(state.me) + '  ·  ' + clock(state.hour), 18 * k, h - strip / 2, w * 0.6)
    c.textAlign = 'right'
    // The game's address, so a picture that travels brings people back.
    c.font = `700 ${17 * k}px Arial, sans-serif`
    c.fillText(home, w - 16 * k, h - strip * 0.68, w * 0.34)
    // The buildings and paths come from OpenStreetMap, so its credit travels with the picture.
    c.font = `500 ${15 * k}px Arial, sans-serif`
    c.fillText('© OpenStreetMap contributors', w - 16 * k, h - strip * (home ? 0.28 : 0.5), w * 0.34)
    return target
  }
  const people = () => {
    const b = frameBox(innerWidth, innerHeight)
    if (!lens) return [...state.players, ...state.npcs].filter((q) => q.id !== state.me.id && Math.hypot(q.x - state.me.x, q.y - state.me.y) < 5).length
    return lens.seen().filter((q) => q.x > b.x && q.x < b.x + b.w && q.y > b.y && q.y < b.y + b.h).length
  }
  const blocked = () => !$('#map-provider').hidden && (toast('Photos are off while the Google map view is on.'), true)
  function shoot() {
    if (blocked()) return
    if (mode === 'video') return rec ? stop() : void (want = 'video')
    want = performance.now() - last > 350
  }
  function snap() {
    want = false
    last = performance.now()
    const line = verdict({ people: people() + (selfie ? 1 : 0), selfie, stars: state.me.stars, vehicle: state.me.vehicle, hour: state.hour, zone: state.me.zone })
    const place = region(state.me)
    compose(document.createElement('canvas'), 1600).toBlob((blob) => {
      if (blob) keep('photo', blob, place, line)
    }, 'image/jpeg', 0.9)
    beep(1900, 0, 0.03, 0.03)
    beep(900, 0.05, 0.04, 0.03)
    root.classList.remove('flash')
    void root.offsetWidth
    root.classList.add('flash')
    $('#lens-line').textContent = line
    send('phone', { op: 'snap', selfie })
  }
  async function keep(kind, blob, place, line) {
    await album.add({ id: crypto.randomUUID?.() || String(Date.now()) + Math.random(), kind, blob, at: Date.now(), place, line })
    if (on) paint()
  }
  function start() {
    want = false
    const type = ['video/mp4;codecs=avc1.4D0028', 'video/mp4;codecs=avc1.42E028', 'video/webm;codecs=vp9', 'video/webm'].find((t) => globalThis.MediaRecorder?.isTypeSupported(t))
    const sheet = document.createElement('canvas')
    if (!type || !sheet.captureStream) return toast('This browser can’t record video. Photos still work.')
    compose(sheet, 1280)
    const chunks = [], tape = new MediaRecorder(sheet.captureStream(30), { mimeType: type, videoBitsPerSecond: 5e6 }), place = region(state.me)
    tape.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    tape.onstop = () => chunks.length && keep('video', new Blob(chunks, { type: type.split(';')[0] }), place, pick(shutter.video))
    // The recorder starts a few frames later, so the clip never opens on an empty picture.
    rec = { tape, sheet, at: performance.now(), warm: 4 }
    beep(660, 0, 0.08, 0.03, 'sine')
    paint()
  }
  function stop() {
    if (!rec) return
    const { tape, warm } = rec
    rec = null
    if (tape.state !== 'inactive') tape.stop()
    for (const t of tape.stream.getTracks()) t.stop()
    beep(440, 0, 0.1, 0.03, 'sine')
    $('#lens-rec').hidden = true
    if (!warm) toast('Clip saved in Photos')
    paint()
  }
  function act(what) {
    if (what === 'shoot') return shoot()
    if (what === 'close') return close()
    if (what === 'album') {
      close()
      return gallery()
    }
    if (what === 'filter') filter = (filter + 1) % names.length
    if (what === 'mode' && !rec) mode = mode === 'photo' ? 'video' : 'photo'
    if (what === 'flip') {
      selfie = !selfie
      aim()
    }
    beep(700, 0, 0.03, 0.012, 'sine')
    paint()
  }
  const keys = { Space: 'shoot', Enter: 'shoot', KeyF: 'flip', KeyR: 'mode', KeyZ: 'filter', Escape: 'close', KeyT: 'close' }
  return {
    open, close,
    active: () => on,
    // True when the camera used the key. Walking, jumping, talking and emotes still work.
    key(e) {
      if (!on || !keys[e.code] || (keys[e.code] === 'flip' && !lens)) return false
      e.preventDefault()
      if (!e.repeat) act(keys[e.code])
      return true
    },
    // Runs right after the game draws, while its picture is still in the canvas.
    frame(s) {
      state = s
      if (!on) return
      if (want === 'video') start()
      else if (want) snap()
      if (rec) {
        compose(rec.sheet, 1280)
        if (rec.warm && !--rec.warm) {
          rec.tape.start(500)
          rec.at = performance.now()
        }
        const left = CLIP - (performance.now() - rec.at) / 1000
        $('#lens-rec').hidden = false
        $('#lens-rec').textContent = '● ' + Math.max(0, Math.ceil(left)) + 's · no sound'
        if (left <= 0) stop()
      }
    },
  }
}
export const tile = (s) => `${s.kind === 'video' ? `<video src="${album.url(s)}" muted preload="metadata"></video><em>▶</em>` : `<img src="${album.url(s)}" alt="${escape(s.line)}">`}`
