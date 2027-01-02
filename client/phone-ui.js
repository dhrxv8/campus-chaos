// The phone in your hand. The world keeps running behind it: this is never a modal dialog.
// Rules and data live in core/phone.js. Contacts are made up, and nothing here can dial out.
import { escape, toast, $, returnFocus } from './ui.js'
import { beep, sound } from './audio.js'
import { map } from './art/world.js'
import { sites, places } from './core/world.js'
import { dist } from './core/config.js'
import { missions } from './core/missions.js'
import { chapters } from './core/story.js'
import { venues } from './core/phone.js'
import { houses, houseName, blurbs, monthName } from './core/houses.js'
import { album, tile, saveShot, shareShot } from './camera.js'
import { reasons } from './core/phone-lines.js'
import { starts, replies } from './core/surprise-lines.js'

const glyphs = {
  houses: 'M3 10l9-6 9 6H3zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18',
  share: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8',
  camera: 'M3 8h4l2-3h6l2 3h4v11H3zM12 17a4 4 0 100-8 4 4 0 000 8z',
  photos: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M16 9h.1',
  yap: 'M4 5h16v10h-7l-5 5v-5H4zM8 10h.1M12 10h.1M16 10h.1',
  dm: 'M3 6h18v12H3zM3 7l9 7 9-7',
  mail: 'M12 16a4 4 0 100-8 4 4 0 000 8zM16 8v5q0 3 2.5 3T21 12a9 9 0 10-4 7.5',
  quad: 'M3 10l12-5v13L3 14zM18 8q3 4 0 8M7 15l1 5h3l-1-4',
  crew: 'M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM2 20q1-7 6-7 3 0 4 3 1-3 4-3 5 0 6 7',
  party: 'M4 20L9 8l7 7zM14 4v3M20 9h-3M18 4l-2 3M20 15l-2-1',
  map: 'M12 21s7-7 7-12a7 7 0 10-14 0c0 5 7 12 7 12zM12 11a2 2 0 100-4 2 2 0 000 4z',
  friends: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21q1-8 8-8t8 8',
  missions: 'M5 21V4l13 4-13 5',
  call: 'M5 4h4l2 5-3 2q2 4 5 5l2-3 5 2v4q-9 2-13-5T5 4z',
  boards: 'M4 20v-7h5v7M9 20V5h6v15M15 20v-9h5v9M2 20h20',
  games: 'M6 8h12l3 10h-4l-3-4h-4l-3 4H3zM8 11h.1M16 11h.1',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  back: 'M15 5l-7 7 7 7', send: 'M4 12l16-8-6 16-3-7z', up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M5 12l7 7 7-7',
  reply: 'M4 5h16v11h-9l-5 4v-4H4z', more: 'M5 12h.1M12 12h.1M19 12h.1', hang: 'M3 14q9-8 18 0l-3 3-3-2v-3q-3-1-6 0v3l-3 2z', plus: 'M12 5v14M5 12h14',
}
const glyph = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`
const names = { camera: 'Camera', photos: 'Photos', yap: 'Yap', dm: 'Messages', mail: 'Mail', quad: 'Quad', crew: 'Crew', party: 'Parties', map: 'Map', friends: 'People', missions: 'Missions', call: 'Calls', houses: 'Houses', boards: 'Boards', games: 'Games', settings: 'Settings' }
const contacts = {
  patrol: ['Cactus Patrol', 'Campus safety. Mostly.', '#1f8a68'],
  mom: ['Mom', 'Will ask if you’re eating', '#c2456b'],
  taco: ['Nacho Professor', 'Delivery · $12', '#d9772b'],
  valet: ['Scooter Valet', 'Brings a scooter · $10', '#3b6fd1'],
  boba: ['Zero-G Boba', 'Helium boba · $6 · squeaky voice', '#8a5bd0'],
  sterling: ['President Sterling', 'Has never once picked up', '#7a2946'],
}
const papers = ['Dusk', 'Monsoon', 'Neon', 'Agave', 'Sunburn']
const tones = ['#e2674a', '#d99a2b', '#3d9c7c', '#4a7fd6', '#9a62cf', '#cf4f86']
const face = (name, look = 0) => `<span class="ph-face" style="background:${tones[look % 6]}">${escape([...name][0] || '?')}</span>`
export const spell = (code) => (code?.length === 8 ? code.slice(0, 4) + '-' + code.slice(4) : code || '')
const ago = (s) => (s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : Math.floor(s / 3600) + 'h')
// The aura score arrives with the mini games. Until then everyone's is a mystery.
const aura = (q) => (Number.isFinite(q.aura) ? 'Aura ' + q.aura.toLocaleString() : 'Aura: still being calculated')
const tap = (act, label, cls = '', extra = '') => `<button type="button" class="${cls}" data-tap="${escape(act)}" ${extra}>${label}</button>`
const empty = (title, text) => `<div class="ph-empty"><b>${title}</b><p>${text}</p></div>`

import { say, silence as hush } from './dialogue.js'
const speak = text => say(text, { voices: ['Ava'], rate: 1.02 }, .8)
export function phone({ send, voice, net, store, waypoint, share, clearKeys, menu, snaps, games }) {
  const prefs = { paper: 0, quiet: false, ...store('phone') }
  let root, state, app = '', id = '', data = null, isOpen = false, trail = [], painted = {}, sort = 'hot', sheet = '', dial = null, pinged = null, pingTimer
  const badges = {}, drafts = {}
  let giveBack
  const op = (name, rest) => send('phone', { op: name, ...rest })
  const save = () => store('phone', prefs)
  const typing = () => isOpen && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range' && root.contains(document.activeElement)
  const online = () => !!net()?.online
  // The web pages answer 404 until the server opens them, so no link to one shows before it says yes.
  let web
  function pages() {
    if (web === undefined) {
      web = false
      fetch('/rankings', { method: 'HEAD' }).then((r) => { if ((web = r.ok)) paint() }, () => {})
    }
    return web
  }

  function build() {
    if (root) return
    root = $('#phone')
    root.innerHTML = `<div class="ph-case"><div class="ph-screen">
      <div class="ph-status"><span id="ph-clock"></span><span class="ph-cam"></span><span id="ph-energy"></span></div>
      <div class="ph-head" id="ph-head"></div><div class="ph-body" id="ph-body"></div>
      <form class="ph-foot" id="ph-foot" hidden><input id="ph-text" autocomplete="off"><button aria-label="Send">${glyph('send')}</button></form>
      <button type="button" class="ph-home" data-tap="home" aria-label="Home screen"><i></i></button>
      <svg class="ph-crack" viewBox="0 0 90 90" fill="none" stroke="#fff" aria-hidden="true"><path d="M90 6L58 24 40 20M58 24L52 46 28 58M52 46L64 66 60 88M64 66L88 60M58 24L74 42 90 40M74 42L64 66"/></svg>
    </div></div>`
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-do]')) return hide()
      const b = e.target.closest('[data-tap]')
      if (!b) return
      // Keep keyboard focus only for people who are navigating with the keyboard.
      if (e.detail) b.blur()
      act(b.dataset.tap)
    })
    root.addEventListener('focusin', () => typing() && clearKeys())
    root.addEventListener('input', (e) => {
      if (e.target.id === 'ph-find') find(e.target.value)
      if (e.target.dataset.vol) voice.settings(e.target.dataset.vol).volume = e.target.value / 100
    })
    root.addEventListener('submit', (e) => {
      e.preventDefault()
      if (e.target.id === 'ph-foot') compose($('#ph-text').value.trim())
      if (e.target.id === 'ph-join') join($('#ph-code').value)
      if (e.target.id === 'ph-host') op('host', { title: $('#ph-title').value, site: $('#ph-site').value, wait: +$('#ph-wait').value })
    })
    $('#ping').addEventListener('click', () => pinged && show(pinged.app, pinged.id))
  }
  function show(next = '', nextId = '') {
    build()
    $('#ping').hidden = true
    if (!isOpen) {
      isOpen = true
      giveBack = returnFocus()
      root.hidden = false
      document.body.classList.add('phone-up')
      void root.offsetWidth
      root.classList.add('up')
      beep(420, 0, 0.05, 0.02, 'sine')
      beep(630, 0.05, 0.07, 0.02, 'sine')
      trail = []
    }
    go(next, nextId, true)
  }
  function hide() {
    if (!isOpen) return
    isOpen = false
    hangUp()
    drafts[app + id] = $('#ph-text').value
    document.activeElement?.blur?.()
    giveBack?.()
    root.classList.remove('up')
    document.body.classList.remove('phone-up')
    op('close')
    beep(500, 0, 0.05, 0.02, 'sine')
    setTimeout(() => !isOpen && (root.hidden = true), 260)
  }
  function go(next, nextId = '', keep = false) {
    if (app === 'call' && next !== 'call') hangUp()
    if (!keep) trail.push([app, id])
    drafts[app + id] = $('#ph-text').value
    ;[app, id, data, sheet] = [next, nextId, null, '']
    painted = {}
    if (app) badges[app] = 0
    if (app) op('open', { app: app === 'new' ? 'party' : app === 'campus' ? 'crew' : app, id })
    else op('close')
    $('#ph-text').value = drafts[app + id] || ''
    root.dataset.app = app || 'home'
    paint()
    $('#ph-body').scrollTop = 0
  }
  function back() {
    if (sheet) sheet = ''
    else if (dial) hangUp()
    else if (trail.length) return go(...trail.pop(), true)
    else if (app) return go('', '', true)
    else return hide()
    paint()
  }

  // ---- Calls ----
  function hangUp() {
    if (!dial) return
    clearTimeout(dial.timer)
    dial = null
    hush()
    beep(300, 0, 0.09, 0.03, 'sine')
  }
  function ring(to) {
    dial = { to, stage: 'ring', lines: [] }
    for (const k of [0, 0.55]) for (const hz of [440, 480]) beep(hz, k, 0.32, 0.018, 'sine')
    dial.timer = setTimeout(() => {
      if (to === 'patrol') {
        dial.stage = 'menu'
        dial.lines.push(['Dispatch', 'Cactus Patrol, what’s your emergency-ish?'])
        speak('Cactus Patrol, what’s your emergency-ish?')
      } else {
        dial.stage = 'talk'
        op('call', { to })
      }
      paint()
    }, 1300)
    paint()
  }
  function callView() {
    if (!dial) {
      return Object.entries(contacts).map(([k, [name, sub, color]]) => tap('ring:' + k, `<span class="ph-face" style="background:${color}">${name[0]}</span><span><b>${name}</b><small>${sub}</small></span><i class="ph-dial">${glyph('call')}</i>`, 'ph-row')).join('') +
        '<p class="ph-fine">Everyone here is made up. This phone can’t call real people. In a real emergency, call 911 from your own phone.</p>'
    }
    const [name, , color] = contacts[dial.to]
    return `<div class="ph-call"><span class="ph-face big ${dial.stage === 'ring' ? 'ringing' : ''}" style="background:${color}">${name[0]}</span><b>${name}</b><small>${dial.stage === 'ring' ? 'Ringing…' : 'In-game call'}</small></div>
      <div class="ph-script">${dial.lines.map(([who, text]) => `<p class="${who === 'You' ? 'mine' : ''}"><small>${escape(who)}</small>${escape(text)}</p>`).join('')}</div>
      ${dial.stage === 'menu' ? '<div class="ph-stack">' + Object.entries(reasons).map(([k, [label]]) => tap('why:' + k, label, 'ph-chip')).join('') + '</div>' : ''}
      ${tap('hang', glyph('hang'), 'ph-hang', 'aria-label="Hang up"')}`
  }

  // ---- Screens. Each returns [title, body, composer] ----
  const loading = '<div class="ph-empty"><p>Loading…</p></div>'
  const since = (at) => ago(Math.max(0, (state?.time || 0) - at))
  const when = (e) => {
    const left = e.at - state.time
    return left <= 0 ? '<em class="ph-live">LIVE</em>' : left < 60 ? 'Any second' : 'In ' + Math.ceil(left / 60) + ' min'
  }
  function yapCard(y, open) {
    const votes = y.mine ? `<span class="ph-votes"><b>${y.score}</b></span>` :
      `<span class="ph-votes">${tap(`vote:${y.id}:${y.vote === 1 ? 0 : 1}`, glyph('up'), y.vote === 1 ? 'on' : '', 'aria-label="Upvote"')}<b>${y.score}</b>${tap(`vote:${y.id}:${y.vote === -1 ? 0 : -1}`, glyph('down'), y.vote === -1 ? 'on' : '', 'aria-label="Downvote"')}</span>`
    return `<article class="ph-yap ${y.campus ? 'campus' : ''}"><small>${y.campus ? 'Campus rumor' : y.mine ? 'You, anonymously' : 'Anonymous'} · ${since(y.at)}</small>
      <p>${escape(y.text)}</p><footer>${votes}${open ? '' : tap('open:yap:' + y.id, glyph('reply') + ' ' + y.replies, 'ph-link', 'aria-label="Replies"')}${tap('sheet:yap:' + y.id, glyph('more'), 'ph-link', 'aria-label="More"')}</footer>
      ${sheet === 'yap:' + y.id ? yapSheet(y, '') : ''}</article>`
  }
  const yapSheet = (y, reply) => {
    const at = y.id + (reply ? ':' + reply : ''), mine = reply ? data.thread.find((r) => r.id === reply)?.mine : y.mine
    return '<div class="ph-sheet">' + (mine ? (online() && !net().private && !reply && pages() ? tap('do:yapShare:' + y.id, 'Copy a web link') : '') + tap('do:yapDelete:' + at, 'Delete') : tap('do:yapReport:' + at, 'Report') + (online() && !net().private && !reply && pages() ? tap('do:yapShare:' + y.id, 'Copy a web link') : '') + (y.campus && !reply ? '' : tap('do:yapHide:' + at, 'Hide this person’s yaps'))) + '</div>'
  }
  const bubble = (m, who) => `<div class="ph-msg ${m.mine ? 'mine' : ''}">${who && !m.mine ? '<small>' + who + '</small>' : ''}<p>${escape(m.text)}</p></div>`
  const person = (q, sub) => tap('open:friends:' + q.id, `${face(q.name, q.look)}<span><b>${escape(q.name)}</b><small>${sub ?? (q.crew ? 'In your crew' : { friend: 'Friend', asked: 'Wants to be friends', sent: 'Request sent' }[q.bond] || 'On campus')}</small></span>`, 'ph-row' + (q.bond === 'asked' ? ' hot' : ''))
  const codeForm = `<form id="ph-join" class="ph-join"><label for="ph-code">Friend code</label><div><input id="ph-code" maxlength="11" placeholder="ABCD-2345" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="ph-go">Join</button></div></form>`
  const campusLine = () => !online() ? 'Solo campus' : net().private ? 'Private campus · only friends with the code' : 'Open campus · anyone can walk up'

  const screens = {
    ''() {
      const p = state.me
      const hour = Math.floor(state.hour), min = String(Math.floor((state.hour % 1) * 60)).padStart(2, '0')
      const mood = p.stars ? ['Attention ' + '★'.repeat(p.stars), 'Lay low. Stand in a crowd or go inside.'] : p.task ? [missions[p.task.i]?.[0] || 'On a mission', p.task.hint] : p.energy < 25 ? ['Battery low', 'Yours, not the phone’s. Find coffee.'] : p.crew ? ['Crew ' + spell(p.crew), (state.crew?.length || 0) + 1 + ' of 8 here'] : ['No plans', chapters[p.chapter] ? 'Next up: ' + chapters[p.chapter].title : 'Legends rest too.']
      return ['', `<div class="ph-big">${hour % 12 || 12}:${min}<small>${hour < 5 ? 'Go to bed' : hour < 9 ? 'Too early' : hour < 12 ? 'Pretend morning' : hour < 17 ? 'Skipping class o’clock' : hour < 21 ? 'Golden hour' : 'Bad decisions o’clock'}</small></div>
        <div class="ph-widget"><b>${escape(mood[0])}</b><small>${escape(mood[1])}</small></div>
        <div class="ph-grid">${Object.keys(names).filter((k) => k !== 'games' || games).map((k) => tap('open:' + k, `<i class="ph-icon i-${k}">${glyph(k)}</i>${names[k]}${badges[k] ? `<em>${Math.min(99, badges[k])}</em>` : ''}`, 'ph-app')).join('')}</div>`]
    },
    yap() {
      if (!data) return ['Yap', loading]
      if (id) {
        if (data.gone || !data.yap) return ['Yap', empty('Gone', 'Deleted, or reported into the sun.')]
        return ['Thread', yapCard(data.yap, true) + data.thread.map((r) => `<article class="ph-reply"><small>${r.who}${r.mine ? ' (you)' : ''} · ${since(r.at)}</small><p>${escape(r.text)}</p>${tap('sheet:r:' + r.id, glyph('more'), 'ph-link', 'aria-label="More"')}${sheet === 'r:' + r.id ? yapSheet(data.yap, r.id) : ''}</article>`).join('') + (data.thread.length ? '' : empty('No replies yet', 'Be the voice of reason. Or don’t.')), { op: 'reply', hint: 'Reply anonymously', max: 140 }]
      }
      const rank = (y) => (y.score + 1 + y.replies * 0.5) / Math.pow((state.time - y.at) / 600 + 2, 1.3)
      const list = [...data.yaps].sort(sort === 'hot' ? (a, b) => rank(b) - rank(a) : (a, b) => b.at - a.at)
      return ['Yap', `<div class="ph-tabs">${tap('sort:hot', 'Hot', sort === 'hot' ? 'on' : '')}${tap('sort:new', 'New', sort === 'new' ? 'on' : '')}</div>` + list.map((y) => yapCard(y)).join(''), { op: 'yap', hint: 'Yap anonymously', max: 160 }]
    },
    dm() {
      if (!data) return ['Messages', loading]
      if (id) return [data.name || 'Messages', (data.list?.map((m) => bubble(m)).join('') || empty('Say hi', 'Your messages last until one of you leaves campus.')) + (sheet === 'dm' ? `<div class="ph-sheet">${tap('open:friends:' + id, 'View profile')}${tap('do:dmReport:' + id, 'Report messages')}${tap('block:' + id, 'Block')}</div>` : ''), data.here ? { op: 'dm', hint: 'Message ' + data.name, max: 200 } : null, tap('sheet:dm', glyph('more'), 'ph-link', 'aria-label="More"'), true]
      const fresh = data.people.filter((q) => !data.threads.some((t) => t.id === q.id))
      return ['Messages', data.threads.map((t) => tap('open:dm:' + t.id, `${face(t.name)}<span><b>${escape(t.name)}</b><small>${t.mine ? 'You: ' : ''}${escape(t.text)}</small></span>${t.unread ? `<em>${t.unread}</em>` : `<small>${since(t.at)}</small>`}`, 'ph-row')).join('') + (fresh.length ? '<h4>On campus now</h4>' + fresh.map((q) => tap('open:dm:' + q.id, `${face(q.name, q.look)}<span><b>${escape(q.name)}</b><small>Start a chat</small></span>`, 'ph-row')).join('') : data.threads.length ? '' : empty('Nobody to text', online() ? 'Share your code from the Crew app.' : 'Play online to message people.'))]
    },
    mail() {
      if (!data) return ['Mail', loading]
      const write = data.live || data.busy ? '' : '<h4>Email all 48,211 students</h4><p class="ph-fine">Your name goes on it. You can’t take it back.</p><div class="ph-stack">' + starts.map((t, i) => tap('do:mailAll:' + i, escape(t), 'ph-chip')).join('') + '</div>'
      if (!data.mails) return ['Mail', empty(data.busy ? 'Something is happening' : 'Inbox zero', data.busy ? 'You weren’t on this one. Consider yourself lucky.' : 'Nobody has replied all yet. It’s only a matter of time.') + write]
      const answers = data.live ? '<div class="ph-stack">' + replies.map((t, i) => data.used.includes(i) ? '' : tap('do:mailReply:' + i, '<span><b>Reply all:</b> ' + escape(t) + '</span>', 'ph-chip')).join('') + '</div>' : `<p class="ph-fine">${data.mails.length} emails. Nothing was resolved.</p>` + write
      return ['Mail', `<div class="ph-widget"><b>RE: RE: RE: ${escape(data.subject)}</b><small>To: all-students (48,211)</small></div>${answers}` + [...data.mails].reverse().map((m) => `<article class="ph-mail ${m.mine ? 'mine' : ''}"><small>${escape(m.mine ? 'You' : m.who)} · ${since(m.at)}</small><p>${escape(m.text)}</p></article>`).join('')]
    },
    photos() {
      album.load().then(() => app === 'photos' && !painted.album && ((painted.album = true), paint()))
      const s = id && album.get(id)
      if (s) return ['Photo', `<figure class="ph-photo">${s.kind === 'video' ? `<video src="${album.url(s)}" controls loop playsinline></video>` : `<img src="${album.url(s)}" alt="">`}<figcaption><b>${escape(s.line)}</b><small>${escape(s.place)} · ${new Date(s.at).toLocaleDateString()}</small></figcaption></figure>
        <div class="ph-line">${tap('shot:save', 'Save', 'ph-go')}${tap('shot:share', 'Share', 'ph-chip')}${tap('shot:delete', 'Delete', 'ph-chip warn')}</div>`]
      const list = album.list()
      return ['Photos', list.length ? `<div class="ph-shots">${list.map((s) => tap('open:photos:' + s.id, tile(s), '', 'aria-label="Open"')).join('')}</div><p class="ph-fine">Kept in this browser only. The newest 40 stay.</p>` : empty('No evidence yet', 'Take a photo. Deny everything.') + tap('open:camera', 'Open camera', 'ph-go wide')]
    },
    quad() {
      if (!data) return ['Quad', loading]
      return ['Quad', data.list.map((m) => `<div class="ph-msg ${m.mine ? 'mine' : ''}">${m.mine ? '' : tap('open:friends:' + m.id, escape(m.name), 'ph-name')}<p>${escape(m.text)}</p></div>`).join('') || empty('Quiet out here', 'Everyone on this campus sees what you say.'), { op: 'quad', hint: 'Message the whole campus', max: 120 }, '', true]
    },
    crew() {
      if (!online()) return ['Crew', empty('Solo campus', net()?.room ? 'You lost the connection. Your friends may still be there.' : 'Open the game from its server to play with friends.') + (net()?.room ? tap('rejoin', 'Reconnect', 'ph-go wide') : '')]
      if (!data) return ['Crew', loading]
      if (!data.code) return ['Crew', `<div class="ph-widget"><b>Squad up</b><small>One code puts your friends on this campus with you. You get a group chat, a voice channel that works anywhere, and markers on the map.</small></div>${codeForm}${tap('crew:new', 'Make a crew here', 'ph-go wide')}${net().private ? '' : tap('crew:private', 'Start a private campus', 'ph-chip wide')}<p class="ph-fine">${campusLine()}</p>${net().private ? tap('open:campus', 'Switch campus', 'ph-chip wide') : ''}`]
      const live = new Map((state.crew || []).map((q) => [q.id, q]))
      const mic = !voice.stream ? tap('menu:voice', 'Turn on voice', 'ph-go') : tap('mic', voice.mute ? 'Unmute' : 'Mute', voice.mute ? 'ph-chip warn' : 'ph-chip') + tap('crewOnly', voice.crewOnly ? 'Crew only' : 'Crew + nearby', 'ph-chip on')
      return ['Crew', `<div class="ph-code"><small>Friend code</small><b>${spell(data.code)}</b>${tap('share', 'Copy invite', 'ph-chip')}</div>
        <div class="ph-crowd">${data.people.map((q) => tap(q.me ? 'none' : 'open:friends:' + q.id, `${face(q.name, q.look)}<small>${q.me ? 'You' : escape(q.name)}</small><small>${q.me ? '' : where(live.get(q.id))}</small>`, live.get(q.id)?.talking || (q.me && voice.speech) ? 'talking' : '')).join('')}</div>
        <div class="ph-line">${mic}</div>
        <div class="ph-line">${tap('open:campus', 'Switch campus', 'ph-link')}${tap('do:crewLeave', 'Leave crew', 'ph-link')}</div>
        ${data.list.map((m) => bubble(m, escape(m.name))).join('') || `<p class="ph-fine">${campusLine()}</p>`}`, { op: 'crewSay', hint: 'Message your crew', max: 200 }, '', true]
    },
    campus() {
      return ['Campus', `<div class="ph-widget"><b>${campusLine()}</b><small>Switching keeps your cash, GPA and outfit.</small></div>
        ${net().private ? tap('travel:open', '<span><b>Go to the open campus</b><small>Meet whoever’s online</small></span>', 'ph-row') : tap('travel:private', '<span><b>Start a private campus</b><small>Only friends with your code get in</small></span>', 'ph-row')}${codeForm}`]
    },
    party() {
      if (!data) return ['Parties', loading]
      return ['Parties', tap('open:new', glyph('plus') + ' Host a party', 'ph-go wide') + (data.events.map((e) => `<article class="ph-party"><header><b>${escape(e.title)}</b><span>${when(e)}</span></header><small>${e.home ? 'Private apartment · 9 max' : escape(sites[e.site].name)} · by ${e.mine ? 'you' : escape(e.host)} · ${e.going} going</small>
        <div class="ph-line">${e.at <= state.time ? tap('do:go:' + e.id, 'Teleport there', 'ph-go') : e.mine ? '' : tap('do:rsvp:' + e.id, e.me ? 'Going ✓' : 'RSVP', e.me ? 'ph-chip on' : 'ph-go')}${e.home ? '' : tap('pin:' + e.site, 'Directions', 'ph-chip')}${e.mine ? tap('do:cancel:' + e.id, 'Cancel', 'ph-chip') : ''}</div></article>`).join('') || empty('No parties yet', 'Someone has to be the problem. Could be you.'))]
    },
    new() {
      return ['Host a party', `<form id="ph-host" class="ph-form"><label for="ph-title">Name</label><input id="ph-title" maxlength="40" placeholder="Palm Walk disco" autocomplete="off">
        <label for="ph-site">Where</label><select id="ph-site"><option value="home">My apartment (9 max)</option>${venues.map((v) => `<option value="${v}">${escape(sites[v].name)}</option>`).join('')}</select>
        <label for="ph-wait">When</label><select id="ph-wait"><option value="0">Right now</option><option value="2">In 2 minutes</option><option value="5">In 5 minutes</option><option value="15">In 15 minutes</option><option value="30">In 30 minutes</option></select>
        <button class="ph-go wide">Post it</button></form><p class="ph-fine">Everyone on this campus gets a ping. Doors stay open for ten minutes.</p>`]
    },
    map() {
      return ['Map', `<input id="ph-find" placeholder="Search places or building codes" autocomplete="off"><div id="ph-found"></div><canvas id="ph-map" width="580" height="620"></canvas><div class="ph-line">${tap('menu:map', 'Full map', 'ph-chip')}${tap('menu:clear', 'Clear route', 'ph-chip')}</div>`]
    },
    friends() {
      if (!data) return ['People', loading]
      if (!id) {
        const order = { asked: 0, friend: 1, sent: 3, '': 2 }
        const list = [...data.people].sort((a, b) => b.crew - a.crew || order[a.bond] - order[b.bond])
        return ['People', `<div class="ph-row">${face(state.me.name, state.me.look)}<span><b>${escape(state.me.name)} (you)</b><small>${aura(state.me)}</small></span></div>` + (list.map((q) => person(q)).join('') || empty('Just you', online() ? 'Share your code from the Crew app.' : 'Play online to meet people.'))]
      }
      const q = data.people.find((q) => q.id === id)
      if (!q) return ['People', empty('They left', 'Or they never existed. Spooky.')]
      const v = voice.settings(id), owner = state.host === state.me.id && net().private
      return [q.name, `<div class="ph-call">${face(q.name, q.look).replace('ph-face', 'ph-face big')}<b>${escape(q.name)}</b><small>${q.crew ? 'In your crew' : q.bond === 'friend' ? 'Friend' : 'On campus'} · ${aura(q)}</small></div>
        <div class="ph-line">${tap('open:dm:' + id, 'Message', 'ph-go')}${games ? tap('open:games:' + id, 'Challenge', 'ph-go') : ''}${q.bond === 'asked' ? tap('friend:' + id, 'Accept', 'ph-go') + tap('do:decline:' + id, 'Decline', 'ph-chip') : tap('friend:' + id, q.bond === 'friend' ? 'Unfriend' : q.bond === 'sent' ? 'Requested' : 'Add friend', 'ph-chip')}${q.bond === 'friend' || q.crew ? tap('jump:' + id, 'Teleport to them', 'ph-chip') : ''}</div>
        <h4>Their voice</h4><div class="ph-line"><input type="range" min="0" max="150" value="${v.volume * 100}" data-vol="${id}" aria-label="Voice volume">${tap('mute:' + id, v.muted ? 'Unmute' : 'Mute', 'ph-chip' + (v.muted ? ' warn' : ''))}</div>
        <h4>Not okay?</h4><div class="ph-line">${tap('block:' + id, 'Block', 'ph-chip warn')}${tap('sheet:report', 'Report', 'ph-chip warn')}${owner ? tap('kick:' + id, 'Remove from campus', 'ph-chip warn') + tap('ban:' + id, 'Remove for good', 'ph-chip warn') : ''}</div>
        ${sheet === 'report' ? `<div class="ph-sheet">${tap('report:voice', 'What they said on voice')}${tap('report:messages', 'What they typed')}${tap('report:behavior', 'How they’re acting')}</div>` : ''}<p class="ph-fine">Blocking works both ways: no seeing, hearing or messaging each other.</p>`]
    },
    missions() {
      const p = state.me, next = chapters[p.chapter]
      const go = (what, label, cls = 'ph-go') => `<button type="button" class="${cls}" data-do="${what}">${label}</button>`
      if (p.task) return ['Missions', `<div class="ph-widget"><b>${missions[p.task.i][0]}</b><small>${escape(p.task.hint)}</small></div>${go('cancel', 'Leave mission', 'ph-chip wide')}`]
      return ['Missions', (next ? `<div class="ph-widget"><b>${next.title}</b><small>${next.brief}</small>${go('story', 'Continue story')}</div>` : '') + (state.runs || []).map((r) => `<article class="ph-party"><b>${missions[r.i][0]}</b><small>${escape(r.name)}’s crew · ${r.count}/6</small>${go('joinTask:' + r.id, 'Join')}</article>`).join('') + missions.map(([title, info], i) => `<article class="ph-party"><b>${title}</b><small>${info}</small>${go('start:' + i, 'Start', 'ph-chip')}</article>`).join('')]
    },
    call: () => [dial ? '' : 'Calls', callView()],
    houses() {
      if (!data) return ['Houses', loading]
      const days = data.closed ? 0 : Math.ceil((data.ends - Date.now()) / 86400000), top = data.closed ? 1 : Math.max(1, data.list[0].votes)
      const list = data.closed ? houses.map((h) => ({ id: h, votes: 0 })) : data.list
      return ['House of the month', (data.last ? `<div class="ph-crown"><small>${monthName(data.last.month)}’s house</small><b>${escape(houseName(data.last.id))}</b>${tap('house:' + data.last.id, 'Take me there', 'ph-chip')}</div>` : '') +
        `<p class="ph-fine">${data.closed ? 'Voting needs the online game. You can still judge them from here.' : `${monthName(data.month)} vote · ${data.total} ${data.total === 1 ? 'vote' : 'votes'} · ${days} ${days === 1 ? 'day' : 'days'} left. One vote each, and you can change it.`}</p>` +
        list.map((r, i) => `<article class="ph-house ${data.mine === r.id ? 'mine' : ''}"><i>${r.votes ? i + 1 : '–'}</i><div><b>${escape(houseName(r.id))}</b><small>${blurbs[r.id]}</small>${data.closed ? '' : `<u style="--v:${(r.votes / top) * 100}%"></u>`}</div>${data.closed ? tap('house:' + r.id, 'Visit', 'ph-chip') : tap('houseVote:' + r.id, data.mine === r.id ? r.votes + ' ✓' : r.votes + ' · Vote', data.mine === r.id ? 'ph-chip on' : 'ph-chip', `aria-label="Vote for ${escape(houseName(r.id))}"`)}</article>`).join('')]
    },
    // The matches themselves live in the mini games. The phone only picks who and what.
    games() {
      if (!data) return ['Games', loading]
      const busy = state.me.task ? '<p class="ph-fine">You’re on a mission. Finish or leave it before you start a game.</p>' : ''
      const cards = (act) => busy + games.games.map((g) => `<article class="ph-duel"><i style="background:${g.tint}">${glyph('games')}</i><div><b>${escape(g.title)}</b><small>${escape(g.blurb)}</small></div>${tap(act + ':' + g.id, act === 'duel' ? 'Challenge' : 'Open lobby', 'ph-go', `aria-label="${act === 'duel' ? 'Challenge to' : 'Open a lobby for'} ${escape(g.title)}"`)}</article>`).join('')
      if (id === 'link') return ['Invite by link', '<p class="ph-fine">For a friend who isn’t on this campus. Open a lobby, copy its invite link and send it to them. People here can join too.</p>' + cards('lobby')]
      if (id) {
        const q = data.people.find((q) => q.id === id)
        if (!q) return ['Games', empty('They left', 'Word got out about your backhand.')]
        return ['Challenge', `<div class="ph-call">${face(q.name, q.look).replace('ph-face', 'ph-face big')}<b>${escape(q.name)}</b><small>Has no idea what’s coming</small></div>` + cards('duel') + '<p class="ph-fine">They get 30 seconds to answer, from anywhere on this campus. The game starts when they say yes.</p>']
      }
      const list = [...data.people].sort((a, b) => b.crew - a.crew || (b.bond === 'friend') - (a.bond === 'friend'))
      return ['Games', '<h4>Pick a rival</h4>' + (list.map((q) => tap('open:games:' + q.id, `${face(q.name, q.look)}<span><b>${escape(q.name)}</b><small>${q.crew ? 'In your crew' : q.bond === 'friend' ? 'Friend' : 'On campus'}</small></span><u>Challenge</u>`, 'ph-row')).join('') || empty('Nobody to beat', online() ? 'It’s just you here. Bots don’t cry, but they do play.' : 'You’re playing solo. Bots don’t cry, but they do play.')) +
        '<h4>Or</h4>' + tap('arcade', 'Browse games and play a bot', 'ph-chip wide') + (online() ? tap('open:games:link', 'Friend on another campus? Send a link', 'ph-chip wide') : '')]
    },
    boards() {
      if (!data) return ['Boards', loading]
      const board = (title, rows) => `<h4>${title}</h4>` + (rows.map((r, i) => `<div class="ph-row"><i class="ph-place">${i + 1}</i><span><b>${escape(r.name)}</b></span><u>$${Number(r.score).toLocaleString('en-US')}</u></div>`).join('') || '<p class="ph-fine">Nobody yet. Finish a mission to get on the board.</p>')
      return ['Boards', '<p class="ph-fine">Money earned from missions.</p>' + board('This campus', data.campus) + (data.all ? board('All time', data.all) : '') + tap('open:houses', 'House of the month', 'ph-chip wide') + (online() && pages() ? tap('web:/rankings', 'Open the rankings web page', 'ph-chip wide') + tap('copy:/rankings', 'Copy its link', 'ph-chip wide') : '')]
    },
    settings() {
      if (!data) return ['Settings', loading]
      const flip = (act, label, on) => tap(act, `<span><b>${label}</b></span><i class="ph-switch ${on ? 'on' : ''}"></i>`, 'ph-row', `aria-pressed="${on}"`)
      return ['Settings', `<h4>Wallpaper</h4><div class="ph-papers">${papers.map((n, i) => tap('paper:' + i, n, 'paper-' + i + (prefs.paper === i ? ' on' : ''))).join('')}</div>
        ${flip('quiet', 'Do not disturb', prefs.quiet)}${flip('friendsOnly', 'Messages from friends and crew only', data.friendsOnly)}${flip('noise', 'Game sound', sound())}
        <h4>Game</h4><div class="ph-line">${tap('menu:settings', 'All settings', 'ph-chip')}${tap('menu:voice', 'Voice', 'ph-chip')}${tap('menu:help', 'How to play', 'ph-chip')}</div>
        ${data.blocked?.length ? '<h4>Blocked</h4>' + data.blocked.map((b) => `<div class="ph-row"><span><b>${escape(b.name)}</b></span>${tap('do:unblock:' + b.i, 'Unblock', 'ph-chip')}</div>`).join('') : ''}
        ${online() && !net().private ? '<h4>Web links</h4>' + tap('unshare', '<span><b>Take my yaps off the web</b><small>Removes every page made from your yaps</small></span>', 'ph-row') : ''}
        <h4>Repairs</h4>${tap('repair', '<span><b>Fix cracked screen</b><small>$899 with student discount</small></span>', 'ph-row')}
        <p class="ph-fine">Yaps are anonymous to players. Reports go to the server moderator with the text. Posts and messages clear when a campus empties.</p>`]
    },
  }
  const where = (q) => (!q ? '' : q.talking ? 'Talking' : (Math.round((dist(q, state.me) * 1.6) / 10) * 10 || 5) + ' m' + (q.voice ? ' · mic' : ''))

  // Swap HTML only when it really changed, and carry over anything half typed.
  function put(sel, html) {
    if (painted[sel] === html) return false
    painted[sel] = html
    const el = $(sel), held = [...el.querySelectorAll('input,select')].map((i) => [i.id, i.value]), at = document.activeElement
    const focus = at && el.contains(at) ? at.id || (at.dataset.tap && '[data-tap="' + at.dataset.tap + '"]') : null
    el.innerHTML = html
    for (const [key, value] of held) if (key && $('#' + key)) $('#' + key).value = value
    if (focus) (focus[0] === '[' ? el.querySelector(focus) : $('#' + focus))?.focus({ preventScroll: true })
    return true
  }
  function paint() {
    if (!isOpen || !state) return
    const [title, body, foot, side = '', bottom] = screens[app]()
    root.dataset.paper = prefs.paper
    root.dataset.kind = bottom ? 'talk' : ''
    $('#ph-clock').textContent = online() ? (net().private ? 'Private' : 'Open') : 'Solo'
    const energy = Math.round(state.me.energy)
    $('#ph-energy').innerHTML = `${energy}%<i style="--e:${energy}%" class="${energy < 25 ? 'low' : ''}"></i>`
    put('#ph-head', app ? tap('back', glyph('back'), 'ph-link', 'aria-label="Back"') + `<h3>${escape(title)}</h3>` + side : '')
    const box = $('#ph-body'), low = box.scrollHeight - box.scrollTop - box.clientHeight < 50, first = !painted['#ph-body']
    if (put('#ph-body', body) && bottom && (low || first) && data) box.scrollTop = box.scrollHeight
    const form = $('#ph-foot')
    form.hidden = !foot
    if (foot) {
      $('#ph-text').placeholder = foot.hint
      $('#ph-text').maxLength = foot.max
      form.dataset.op = foot.op
    }
  }
  function find(text) {
    const q = text.trim().toLowerCase()
    const hits = q ? places.filter((a) => (a.name + ' ' + a.code).toLowerCase().includes(q)).sort((a, b) => dist(a, state.me) - dist(b, state.me)).slice(0, 5) : []
    $('#ph-found').innerHTML = hits.map((a) => tap('pin:' + a.id, `<span><b>${escape(a.name)}</b><small>${Math.round(dist(a, state.me) * 1.6)} m</small></span>`, 'ph-row')).join('') || (q ? '<p class="ph-fine">No matches</p>' : '')
  }
  function join(code) {
    if (!code.trim()) return toast('Type your friend’s code first.')
    send('campus', { room: code })
  }
  function compose(text) {
    if (!text) return
    const kind = $('#ph-foot').dataset.op
    if (kind === 'quad') send('chat', { text, global: true })
    else op(kind, { id, text })
  }
  // Pages open on this computer only until the game launches.
  const copyLink = (path) => {
    const url = location.origin + path
    navigator.clipboard?.writeText(url).then(() => toast('Link copied. It opens on this computer until launch.'), () => toast(url))
  }
  const later = () => setTimeout(paint, 60)
  function act(cmd) {
    const [a, b, c] = cmd.split(':')
    if (a !== 'none') beep(700, 0, 0.03, 0.012, 'sine')
    switch (a) {
      case 'home': return app ? ((trail = []), go('', '', true)) : hide()
      case 'back': return back()
      case 'open':
        if (b === 'camera') {
          hide()
          return snaps()
        }
        return go(b, c)
      case 'sheet': {
        const key = cmd.slice(6)
        sheet = sheet === key ? '' : key
        break
      }
      case 'sort': sort = b; break
      case 'vote': return op('vote', { id: b, v: +c })
      case 'do':
        sheet = ''
        op(b, { id: c, reply: cmd.split(':')[3], i: +c })
        if (b === 'go') return hide()
        break
      case 'ring': return ring(b)
      case 'hang': hangUp(); break
      case 'why':
        dial.stage = 'talk'
        dial.lines.push(['You', reasons[b][1]])
        dial.timer = setTimeout(() => op('call', { to: 'patrol', why: b }), 1100)
        break
      case 'pin':
        waypoint(sites[b])
        toast(sites[b].name + ' · Follow the gold marker')
        if (app === 'map') {
          $('#ph-find').value = ''
          find('')
        }
        break
      case 'friend': send('friend', { id: b, phone: true }); break
      case 'jump': send('teleport', { id: b }); return hide()
      case 'mute': voice.settings(b).muted = !voice.settings(b).muted; break
      case 'block': menu('block:' + b); trail = []; return go('friends', '', true)
      case 'report': send('report', { id, why: b }); sheet = ''; break
      case 'kick': case 'ban': send(a, { id: b }); trail = []; return go('friends', '', true)
      case 'crew':
        if (b === 'private') return send('campus', { private: true })
        send('campus', { crew: true })
        break
      case 'travel': return send('campus', b === 'private' ? { private: true } : {})
      case 'shot': {
        const s = album.get(id)
        if (!s) return back()
        if (b === 'save') return saveShot(s)
        if (b === 'share') return shareShot(s)
        album.remove(id)
        return back()
      }
      case 'duel': {
        const rival = id
        hide()
        return games.challenge(rival, b)
      }
      case 'lobby':
        hide()
        return send('match', { op: 'create', game: b })
      case 'arcade':
        hide()
        return games.menu(state, net())
      case 'web': return window.open(b, '_blank', 'noopener')
      case 'copy': return copyLink(b)
      case 'houseVote': op('houseVote', { id: b }); $('#ph-body').scrollTop = 0; break
      case 'house':
        waypoint({ ...sites[b], name: houseName(b) })
        toast(houseName(b) + ' · Follow the gold marker')
        return hide()
      case 'rejoin': return (location.search = '?room=' + (state.me.crew || net().room))
      case 'share': return share(data.code)
      case 'mic': voice.mute = !voice.mute; voice.update(); break
      case 'crewOnly':
        voice.crewOnly = !voice.crewOnly
        voice.crew(state.crew || [], state.me.crew)
        toast(voice.crewOnly ? 'Only your crew hears you now.' : 'Your crew and people nearby hear you.')
        break
      case 'paper': prefs.paper = +b; save(); break
      case 'quiet': prefs.quiet = !prefs.quiet; save(); break
      case 'friendsOnly': op('friendsOnly', { on: !data.friendsOnly }); break
      case 'noise': menu('sound'); break
      case 'unshare': return op('unshare')
      case 'repair': return toast('Card declined. Respectfully.')
      case 'menu': return menu(b)
    }
    paint()
    later()
  }
  function ping(m) {
    if (isOpen && app === m.app && (!m.id || !id || m.id === id)) return
    badges[m.app] = (badges[m.app] || 0) + (m.count || 1)
    // Nothing pops up over a mini game. The badge waits on the home screen.
    if (prefs.quiet || state?.match) return
    build()
    pinged = m
    $('#ping').innerHTML = `<i class="ph-icon i-${m.app}">${glyph(m.app)}</i><span><b>${escape(m.title)}</b><small>${escape(m.text)}</small></span>`
    $('#ping').hidden = false
    $('#ping').classList.toggle('beside', isOpen)
    beep(880, 0, 0.07, 0.025, 'sine')
    beep(1175, 0.08, 0.11, 0.025, 'sine')
    clearTimeout(pingTimer)
    pingTimer = setTimeout(() => {
      $('#ping').hidden = true
      pinged = null
    }, 5200)
  }
  let near = 0
  return {
    open: () => isOpen,
    typing,
    ping,
    toggle(next = '') {
      if (isOpen && !next) return hide()
      if (!state || state.match) return
      if (!next && pinged && !$('#ping').hidden) return show(pinged.app, pinged.id)
      show(next)
    },
    close: hide,
    // Forget everything from the last campus.
    reset() {
      for (const k of Object.keys(badges)) badges[k] = 0
      for (const k of Object.keys(drafts)) delete drafts[k]
      trail = []
      pinged = null
      if (!root) return
      $('#ping').hidden = true
      if (isOpen) go(app === 'campus' || app === 'crew' ? 'crew' : '', '', true)
    },
    receive(m) {
      if (m.t === 'chat' && m.global && isOpen && app === 'quad' && m.id === state?.me.id) $('#ph-text').value = ''
      if (m.t !== 'phone') return false
      if (m.op === 'page' && isOpen) {
        const want = app === 'new' ? 'party' : app === 'campus' ? 'crew' : app
        if (m.app === want && (m.id || '') === id) data = m
        paint()
      }
      if (m.op === 'sent' && isOpen) {
        $('#ph-text').value = ''
        drafts[app + id] = ''
        if (app === 'new') back()
      }
      if (m.op === 'note') ping(m)
      if (m.op === 'oops') toast(m.text)
      if (m.op === 'link') copyLink(m.path)
      if (m.op === 'line' && dial?.to === m.to) {
        for (const text of m.lines) {
          dial.lines.push([m.who, text])
          speak(text)
        }
        paint()
      }
      return true
    },
    // True when the phone used the key and the game must not.
    key(e) {
      if (!isOpen) {
        if (e.code !== 'KeyT' || e.repeat) return false
        this.toggle()
        return true
      }
      if (typing()) {
        if (e.code === 'Escape') {
          e.preventDefault()
          document.activeElement.blur()
        }
        return true
      }
      if (e.code === 'KeyT') {
        if (!e.repeat) hide()
        return true
      }
      if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault()
        back()
        return true
      }
      const inside = root.contains(document.activeElement)
      if (e.code === 'Enter' || (e.code === 'Space' && inside)) {
        if (!inside) {
          e.preventDefault()
          const text = $('#ph-foot').hidden ? $('#ph-body').querySelector('button') : $('#ph-text')
          text?.focus()
        }
        return true
      }
      if (/^Arrow/.test(e.code)) {
        e.preventDefault()
        const all = [...root.querySelectorAll('button:not([hidden]),input,select')].filter((b) => b.offsetParent), now = all.indexOf(document.activeElement)
        const step = !app && all[now]?.classList.contains('ph-app') ? { ArrowUp: -4, ArrowDown: 4, ArrowLeft: -1, ArrowRight: 1 }[e.code] : /Up|Left/.test(e.code) ? -1 : 1
        const next = now < 0 ? all.find((b) => b.classList.contains('ph-app') || b.closest('#ph-body')) : all[Math.max(0, Math.min(all.length - 1, now + step))]
        next?.focus()
        return true
      }
      return false
    },
    tick(s) {
      state = s
      if (s.match) hide()
      const total = Object.values(badges).reduce((a, b) => a + b, 0)
      $('#pocketBadge').hidden = !total
      $('#pocketBadge').textContent = total
      // A two-note siren, only while a patrol cart is driving nearby.
      const cart = s.npcs.find((q) => q.kind === 'security' && q.vehicle === 4 && !q.ride)
      if (cart && performance.now() > near) {
        near = performance.now() + 620
        const loud = 0.03 * Math.max(0, 1 - dist(cart, s.me) / 30)
        if (loud > 0.001) {
          beep(587, 0, 0.28, loud, 'triangle')
          beep(440, 0.3, 0.28, loud, 'triangle')
        }
      }
      if (!isOpen) return
      paint()
      if (app === 'map') map($('#ph-map'), s)
    },
  }
}
