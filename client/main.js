import { introduction, showCast, silence, quip, speakLine, orientation, chapterMenu, chapterResult, missionHud, welcome } from './story-ui.js'
import { ambience, stopAmbience } from './soundscape.js'
import { soundtrack } from './soundtrack.js'
import { wordmark } from './start.js'
import { loading } from './loading.js'
import { arrival, firstArrival, soundButton } from './arrival.js'
import { hearNpcs, npcHint, shoveHint, ahead } from './npc-ui.js'
import { down } from './core/falls.js'
import { chapters, ranks } from './core/story.js'
import {benches} from './geo/navigation.js'
import { crewPanel, cue } from './crew-ui.js'
import { crewSize } from './core/crew.js'
import { bucketPanel, cards, errandTile } from './bucket-ui.js'
import { items, spotOf, levelAt, vehicleLevels } from './core/bucket.js'
import { controls } from './controls.js'
import { volume, busVolume } from './audio.js'
import { speechVolume } from './dialogue.js'
import { invite, communityMenu } from './social-ui.js'
import { motor, music, beep, sound, toggle, win, radio, shh } from './audio.js'
import { summonSounds } from './summon-audio.js'
import { callSign, canSummonDuring, delivery, ownScooter } from './core/scooter.js'
import { tourUI } from './three/tour.js'
import { cameraSensitivity, view } from './three/view.js'
import { Voice } from './voice.js'
import { emotePanel, EMOTE_KEY } from './emote-ui.js'
import { title, portrait } from './art/title.js'
import { renderer, map } from './art/world.js'
import { connect } from './network.js'
import { closest, region, sites, findPlaces, mapSite } from './core/world.js'
import { W, H, TICK, dist, MODES, FLIGHT, seats } from './core/config.js'
import { options, curb } from './core/streets.js'
import { missions } from './core/missions.js'
import { phone, spell } from './phone-ui.js'
import { camera, brag, missionBrag } from './camera.js'
import { auraMeter, auraPanel } from './aura-ui.js'
import { auraTrail } from './core/aura.js'
import { cards as landmarkCards } from './core/facts.js'
import { arcade } from './arcade-ui.js'
import { library } from './library.js'
import { $, initIcons, show, close, hud, btn, toast, escape, icon, plain, touchy, returnFocus, foldStats, padMenus } from './ui.js'
const store = (key, v) => {
  try {
    if (v === undefined) return JSON.parse(localStorage.getItem('cc:' + key))
    localStorage.setItem('cc:' + key, JSON.stringify(v))
  } catch {
    return null
  }
}
const url = new URLSearchParams(location.search)
function startView() {
  if (url.has('flat')) return null
  try {
    return view($('#perspective'), $('#labels'))
  } catch (error) {
    // Some devices return a WebGL context but fail while creating the renderer.
    console.warn('Starting the 2D campus because 3D initialization failed', error)
    return null
  }
}
// A lost graphics context cannot be restored in place. Come back to the same campus.
addEventListener('campus-graphics-lost', () => {
  const back = new URL(location.href)
  if (net?.online) back.searchParams.set('room', net.room)
  toast('The graphics card had a moment. Reloading…')
  setTimeout(() => location.replace(back), 1500)
}, { once: true })
const scene3 = startView()
soundtrack('title')
document.body.classList.add(scene3 ? 'three' : 'flat')
if (scene3) {
  scene3.sensitivity(store('cameraSensitivity'))
  tourUI(scene3, $)
}
const keys = new Set(),
  scene = scene3 ? null : title(),
  portraitCtx = $('#student').getContext('2d')
let station = 1,
  lastRadio = -1
const savedLook = store('look')
let look = Number.isInteger(savedLook) && savedLook >= 0 && savedLook < 6 ? savedLook : 0,
  state,
  net,
  draw,
  point,
  lastHud = 0
const bubbles = new Map()
// One place shows or hides the code field, so the buttons around it cannot disagree with it.
function askCode(on) {
  $('#inviteField').hidden = !on
  $('#play').textContent = on ? 'Join room' : 'Walk around campus'
  $('#codeLabel').textContent = on ? 'Don’t join' : 'Join a friend'
}
if (url.get('room')) {
  $('#room').value = url.get('room')
  askCode(true)
}
if (!scene3 && !url.has('flat')) toast('3D unavailable. Using the 2D compatibility mode.')
if (location.protocol !== 'file:' && !url.has('solo'))
  $('#status').innerHTML = '<span class="led"></span>Multiplayer'
$('#channel').onchange=()=>{$('#message').placeholder=$('#channel').value==='all'?'Message everyone in this room…':'Say something nearby…'}
$('#chatbox').onsubmit = (e) => {
  e.preventDefault()
  const text = $('#message').value.trim()
  if (text) send('chat', { text,global:$('#channel').value==='all' })
  $('#message').value = ''
  $('#chatbox').hidden = true
  $('#message').blur()
  chatBack?.()
}
let chatBack
const open = () => $('#dialog').open || opening.active() || !$('#loading').hidden,
  send = (t, props = {}) => net?.send({ t, ...props })
const voice = new Voice(send)
const shove = () => send('shove', scene3 ? { look: ahead(scene3.yaw()) } : {})
const callScooter = () => send('summon', scene3 ? { look: ahead(scene3.yaw()) } : {})
const deliverySounds = summonSounds()
const shushing = library(send)
const link = (code) => {
  const invite = new URL(location.pathname, location.origin)
  invite.searchParams.set('room', code)
  navigator.clipboard?.writeText(invite.href).then(() => toast('Invite link copied'), () => toast('Friend code: ' + spell(code)))
}
const snaps = camera({
  canvas: () => $(scene3 ? '#perspective' : '#world'), lens: scene3 && Object.assign((l) => scene3.lens(l), { seen: () => scene3.seen() }), send,
  gallery: () => pocket.toggle('photos'), clearKeys: () => { keys.clear(); voice.press(false) },
})
const games = arcade(scene3, send, { url, toast })
const pocket = phone({ games, snaps: () => snaps.open(), send, voice, store, menu, share: link, net: () => net, waypoint: (site) => (point = site), clearKeys: () => { keys.clear(); voice.press(false) } })
const axes = controls(send, voice, menu, shove, () => !!state?.me.summonRide)
const summonButton = $('#summon'), summonLabel = summonButton.querySelector('span')
const brakeButton = $('#actions [data-touch=Shove]')
const emotes = emotePanel((i) => (i === 7 ? signature() : send('emote', { i })))
const meter = auraMeter()
const guest =
  store('guest') || globalThis.crypto?.randomUUID?.() || String(Math.random()).slice(2) + Date.now()
store('guest', guest)
const nickname = () =>
  ['Snack', 'Cactus', 'Sunny', 'Latte', 'Fork', 'Disco', 'Library', 'Taco'][(Math.random() * 8) | 0] +
  ['Bandit', 'Legend', 'Goblin', 'Wizard', 'Scout', 'Shark', 'Hero', 'Fan'][(Math.random() * 8) | 0] +
  Math.floor(Math.random() * 90 + 10)
initIcons()
padMenus()
const levels = Object.fromEntries(['volume', 'speech', 'effects', 'ambience', 'music'].map((id) => [id, store(id) ?? 100]))
const setLevel = (id, v) => (id === 'volume' ? volume(v) : id === 'speech' ? speechVolume(v) : busVolume(id, v))
for (const [id, v] of Object.entries(levels)) setLevel(id, v / 100)
// A finger cannot press keys, so touch hints name the buttons, and drop what has none.
function touchHint(html, riding) {
  const thumb = { E: 'Use', Space: 'Act', 2: 'Emote' }
  return html.replace('<kbd>Shift</kbd> Brake', riding ? '<kbd>Brake</kbd> stops' : '<kbd>Shift</kbd>')
    .replace('<kbd>Shift</kbd> Down', '<kbd>Shove</kbd> Down').replace('<kbd>X</kbd> Shove', '<kbd>Shove</kbd>')
    .split(' · ').map((part) => {
      const key = part.match(/<kbd>(.*?)<\/kbd>/)?.[1]
      // A bare "Shove" only repeats the button.
      if (part === '<kbd>Shove</kbd>') return ''
      if (!key || ['Shove', 'Brake'].includes(key)) return part
      return thumb[key] ? part.replace('<kbd>' + key + '</kbd>', '<kbd>' + thumb[key] + '</kbd>') : ''
    }).filter(Boolean).join(' · ').replace(/<(\/?)kbd>/g, '<$1b>')
}
function setSound(on) {
  silence()
  stopAmbience()
  if (on !== sound()) toggle()
  soundButton($('#sound'), on)
}
setSound(false)
$('#nick').value = store('name') || ''
function choose(i) {
  look = (i + 6) % 6
  showCast(look)
  // The line button advertises its number key. Phones have none.
  if (touchy()) $('#signature').innerHTML = $('#signature').innerHTML.replace(/\s*·\s*7$/, '')
}
choose(look)
if (scene3) wordmark($('#wordmark'))
const cover = loading($, scene3, look)
const invited = !!(url.get('room') || url.get('party') || url.get('match'))
const intro = introduction(scene3, invited)
const opening = arrival({
  store, sound, setSound,
  ready: () => $('#loading').hidden,
  unavailable: () => toast('The opening is unavailable. You can still play.'),
})
let lastLook
let pendingStory=false, nextQuip=0, lesson=null, skit=null, sprinting=false, lastTask, boast=''
function signature() {
  if(performance.now()<nextQuip)return
  nextQuip=performance.now()+1800
  if(!state) {
    scene3?.preview()
    $('#quip').textContent='“'+quip(look)+'”'
    return
  }
  // The room picks the line and sends it back to everyone in earshot.
  send('emote', {i:7})
}
function heard(m) {
  const own = m.id === state?.me.id, prefs = own ? null : voice.settings(m.id)
  const from = own ? null : state?.players.find(q => q.id === m.id)
  if (!own && !from) return
  const volume = own ? .88 : prefs.muted ? 0 : .7 * Math.min(1, prefs.volume) * Math.max(0, 1 - dist(from, state.me) / 14)
  const text = speakLine(m.look, m.line, volume)
  if (!text) return
  bubbles.set(m.id, { text, end: performance.now()/1000+4 })
}
function endLesson() {
  if (!lesson) return
  lesson.end()
  lesson = null
  point = null
  store('oriented', true)
}
function receivePendingStory(){
  if(!pendingStory || !net || !state || open() || document.hidden)return
  pendingStory=false
  if(state.me.task)return
  // Count a launch once the campus accepts the player, even if playback failed.
  store('arrivalSeen', true)
  if (!chapters[state.me.chapter]) return menu('missions')
  if(!$('#orientationField').hidden && $('#practice').checked) lesson = orientation(scene3, state.me.chapter)
  else send('story')
}
// The prank drops the crew on the steps of Old Main. Look at the building, or the
// default camera starts inside its wall.
function aim(p) {
  if (p.task?.look && p.task.look !== lastLook) scene3?.face(p, { x: p.x, y: p.y + 9 * p.task.look })
  lastLook = p.task?.look
  if (p.task?.id === lastTask) return
  lastTask = p.task?.id
  if (p.task?.i === 3) scene3?.face(p, sites.main)
  // Couch crews head north and tour crews face the visitors behind them.
  if (p.task?.i === 6 || p.task?.i === 0) scene3?.face(p, { x: p.x, y: p.y - 9 })
  if (p.task?.i === 8) scene3?.face(p, { x: p.x, y: p.y + 9 })
}
// Sterling's box names the walking keys until the first steps, so the hint along the bottom leaves them to it.
const teaching = () => !!document.querySelector('#skit:not([hidden]) small:not(:empty)')
// A crew that needs people stays in the hint bar. The news that announced it is gone in seconds.
function crewCall({ me, runs }) {
  const r = !me.task && runs?.find((r) => r.count < r.max)
  if (!r) return ''
  const what = escape(r.name) + '’s ' + missions[r.i][0]
  return touchy() ? 'Missions button: join ' + what : '<kbd>J</kbd> Join ' + what
}
function teach(p) {
  if (!lesson) return
  if (p.task) return endLesson()
  // Where the lesson is heading shows from the first second, with its distance.
  if (!p.chapter) point = sites.hall
  if (!open()) lesson.tick(p, scene3?.yaw() || 0, sprinting)
}
let champion = null // last month's winning house, marked on campus
// A small sign while the line is down, and a word once it is back.
function signal({ up, same }) {
  $('#signal').hidden = up
  if (!up) {
    keys.clear()
    voice.press(false)
  } else if (same) toast('You’re back. Same spot, same everything.')
}
function receive(m) {
  if (m.t === 'champion') champion = m.id
  if (m.t === 'line') return signal(m)
  // Arrived by invitation: look at whoever sent it.
  if (m.t === 'face') return void scene3?.enter(m.yaw)
  // Back in the same body after a dropped line: nothing on screen has to start over.
  if (m.t === 'welcome' && m.back) return void voice.message(m)
  if (m.t === 'welcome') {
    // First arrival, or a move to another campus on the same connection.
    pocket.reset()
    if (state) {
      close()
      bubbles.clear()
      point = null
      scene3?.center()
      cover.arrive(state)
      toast(m.private ? 'Private campus' : 'Open campus')
    }
    champion = m.champion || null
    if (m.private) pocket.ping({ app: 'crew', title: 'Private campus', text: 'Your friend code is ' + spell(m.room) })
  }
  if(m.t==='welcome'&&!m.saving)toast('Guest session · Progress is temporary in this tab.')
  if (m.t === 'state') {
    state = m
    state.yaw = scene3?.yaw() || 0
    if (!opening.active()) hearNpcs(state, bubbles, document.hidden || open() || !!voice.track?.enabled || state.players.some(q => q.speaking && (q.crew && q.crew === state.me.crew || dist(q, state.me) < 10)))
    if (document.hidden) voice.tick(state)
    return
  }
  voice.message(m)
  if (m.t === 'phone' && m.op === 'flash') {
    beep(1900, 0, 0.03, 0.015)
    return
  }
  if (m.t === 'phone' && m.op === 'shh') return shh(m.stage)
  if (m.t === 'phone' && m.op === 'helium') {
    voice.helium.set(m.id, performance.now() + m.seconds * 1000)
    if (m.id === state?.me.id && m.seconds) [523, 784, 1175, 1760].forEach((hz, i) => beep(hz, i * 0.07, 0.1, 0.03, 'sine'))
    return
  }
  if (pocket.receive(m)) return
  if (m.t === 'match') return games.message(m)
  if (m.t === 'aura') return meter.change(m)
  if (m.t === 'auraTrail') {
    const next = auraTrail[m.step]
    if (next) {
      point = landmarkCards.get(next.id)
      toast(next.clue + ' Follow the gold marker.')
    } else if (auraTrail.some(({ id }) => point === landmarkCards.get(id))) point = null
    return
  }
  if (['offline', 'reject'].includes(m.t)) {
    $('#signal').hidden = true
    voice.stop()
    close()
    keys.clear()
    bubbles.clear()
    pocket.close()
    snaps.close()
  }
  if (m.t === 'reject') {
    opening.cancel()
    pendingStory = false
    cover.done()
    motor(null)
    stopAmbience()
    silence()
    lesson?.end()
    lesson = null
    state = null
    net = null
    $('#game').hidden = true
    $('#lobby').hidden = false
    soundtrack('title')
    // A toast is gone in seconds, and being turned away needs an answer that waits.
    show('You’re off campus', '<p>' + escape(m.text) + '</p>' + btn('close', 'Back to the title screen', 'primary'), true)
    return
  }
  // "Where did my friends go" waits on screen too, with the way back.
  // The opening film swallows clicks, so a panel over it could not be answered.
  if (m.t === 'offline' && opening.active()) toast(m.text)
  else if (m.t === 'offline')
    show(
      'Lost the server',
      '<p>You’re on the solo campus now, so friends can’t see you.</p>' +
        btn('close', 'Keep playing solo', 'primary') + btn('quit', 'Title screen, to rejoin'),
      true,
    )
  if (m.t === 'tip') toast(m.text)
  if (m.t === 'chat') {
    for (const [id, b] of bubbles) if (b.end < performance.now() / 1000) bubbles.delete(id)
    if(!m.global)bubbles.set(m.id, { text: m.text, end: performance.now() / 1000 + 6 })
    const line = document.createElement('p')
    line.textContent = (m.global?'Campus · ':'')+m.name + ' • ' + m.text
    $('#feed').append(line)
    if ($('#feed').children.length > 4) $('#feed').firstChild.remove()
    setTimeout(() => line.remove(), 8000)
  }
  if (m.t === 'ranking') {
    const rows = (items) =>
      items
        .map((v, j) => '<div>' + (j + 1) + ' · ' + escape(v.name) + ' <b> $' + v.score + '</b></div>')
        .join('') || '<p>Finish a mission to get on the board.</p>'
    show(
      'Leaderboards',
      '<b>Campus · flex earned</b>' +
        rows(m.room) +
        '<b>' +
        (net.online ? 'All-time' : 'Solo best') +
        '</b>' +
        rows(net.online ? m.all : [{ name: state.me.name, score: state.me.score }]),
    )
  }
  if (m.t === 'board') menu('poll')
  if (m.t === 'quiz')
    show(
      'Study break',
      '<b>' +
        m.a +
        ' + ' +
        m.b +
        ' = ?</b><div class="row">' +
        [0, 1, 2]
          .map((i) => {
            const n = m.a + m.b + i - (m.a % 3)
            return btn('study:' + n, n)
          })
          .join('') +
        '</div>',
    )
  if (m.t === 'quip' && !opening.active()) heard(m)
  if (m.t === 'say') bubbles.set(m.id, { text: m.text, end: performance.now() / 1000 + 4 })
  if (m.t === 'cue') cue(m.sound)
  // Held back during a mini game, a lesson or a mission, where it competes with what the player is
  // doing. It stays in the news list.
  if (m.t === 'news' && !lesson && !state?.me.match && !state?.me.task) toast('Campus news · ' + m.text)
  if (['arrive', 'bucket', 'weather'].includes(m.t)) cards.add(m)
  if (m.t === 'trivia') toast(m.title + '  /  ' + m.text)
  if (m.t === 'hosted') {
    if (net.online) invite(net.room, m.key)
    else toast('Party started. Use Campus life to change music.')
  }
  if (m.t === 'result') {
    save()
    if (m.ok) boast = missionBrag(m.title, m.grade)
    if (m.reward) {
      scene3?.burst()
      win()
    }
    show(
      m.title,
      `<div class="mission-result"><strong>${escape(m.grade)}</strong><div><b>${m.ok ? 'Mission complete' : 'Mission ended'}</b><p>$${m.reward} flex dollars` +
        (m.aura ? ' · ' + (m.aura > 0 ? '+' : '−') + Math.abs(m.aura) + ' Aura' : '') + '</p></div></div>' + (m.note ? '<p>' + escape(m.note) + '</p>' : '') + (m.quip ? '<p class="quip">' + escape(m.quip) + '</p>' : '') +
        (m.checkpoint ? '<p class="checkpoint">' + escape(m.checkpoint) + '</p>' : '') +
        (m.retry ? btn('retryTask', m.checkpoint ? 'Resume from checkpoint' : 'Retry mission', 'primary') : '') +
        (m.again === undefined ? '' : btn('start:' + m.again, 'Play again', 'primary')) +
        chapterResult(m) + (m.ok ? btn('brag', 'Share') : '') + btn('missions', 'More missions') +
        btn('close', 'Back to campus'),
      true,
    )
  }
}
function save() {
  if (net && !net.online && state) {
    const { aura, chapter, cash, gpa, score, outfit, hair, hat, extra, owned, look, dye, shoes, pack } = state.me
    const { points, today, ...list } = state.bucket
    store('solo', { list, aura, auraLog: net.saveAura?.(), chapter, cash, gpa, score, look, style: { outfit, hair, hat, extra, owned, dye, shoes, pack } })
  }
}
window.addEventListener('pagehide', () => {
  save()
  stopAmbience()
  silence()
  voice.stop()
  net?.stop()
})
// A page the browser kept in memory comes back with its connection closed, so start it properly.
window.addEventListener('pageshow', (e) => e.persisted && net && location.reload())
$('#join').onsubmit = (e) => {
  e.preventDefault()
  if (net || open()) return
  silence()
  keys.clear()
  const story = e.submitter?.id === 'startStory' && $('#inviteField').hidden && !invited
  const name = $('#nick').value.trim() || nickname()
  const profile = {
    name, look, guest,
    start: e.submitter?.id === 'play' ? 'lawn' : '',
    room: $('#inviteField').hidden ? '' : $('#room').value,
    party: url.get('party'),
    private: $('#inviteField').hidden && !url.get('party') && !!$('#pickPrivate').checked,
    match: url.get('match'),
    save: store('solo'),
  }
  store('name', name)
  store('look', look)
  store('campus', $('#pickPrivate').checked ? 'private' : 'open')
  const enter = () => enterCampus(profile, story)
  if (story && firstArrival(store, profile)) opening.play(enter)
  else enter()
}
function enterCampus(profile, story) {
  pendingStory = story
  // Free roam faces Old Main. The story starts at Palm Walk.
  scene3?.center()
  scene3?.enter(profile.start === 'lawn' ? Math.PI : 0, { direct: story })
  if (!opening.active()) {
    beep(600)
    beep(850, 0.08)
  }
  cover.arrive()
  if (!profile.match && !store('skitSeen')) skit = welcome(scene3, story)
  soundtrack(null)
  $('#lobby').hidden = true
  $('#game').hidden = false
  if (!scene3) draw = renderer($('#world'))
  net = connect(profile, receive)
}
if (store('campus') === 'private') $('#pickPrivate').checked = true
const schemes = {
  keys: ['Keyboard', [['WASD', 'Move'], ['Shift', 'Sprint or brake'], ['E', 'Enter, leave, mount'], ['Space', 'Action'], ['Q / F / X', 'Jump, sit on a bench, shove'], ['U', 'Summon a scooter outdoors'], ['Mouse', 'Drag to look, scroll to zoom'], ['Arrows / H', 'Orbit, reset the camera'], ['Enter', 'Nearby chat (Shift for campus)'], ['V / M / P', 'Talk, mute, people'], ['1–7 / Y', 'Emotes, signature, all emotes'], ['T / G / J', 'Phone, mini games, missions'], ['B / L / C / N', 'Map, bucket list, social, notes'], ['Esc', 'Menu, or close what is open']]],
  touch: ['Touch', [['Stick', 'Move. Push to the edge to sprint'], ['Drag', 'Look around. Pinch to zoom'], ['Use', 'Enter, leave or ride'], ['Act', 'Talk, work, fly up'], ['Shove', 'Shove, brake a scooter, fly down'], ['Talk', 'Hold to use voice'], ['Emote / Pose', 'All emotes, your signature move'], ['Minimap', 'Open the campus map'], ['Status card', 'Tap for every meter'], ['Menu', 'Everything else']]],
  pad: ['Gamepad', [['Left stick', 'Move'], ['Right stick', 'Look'], ['A', 'Enter, leave or ride'], ['X', 'Action'], ['Y', 'Missions'], ['RB', 'Sprint or brake'], ['LB', 'Hold to talk'], ['LT / RT', 'Fly down and up'], ['Start', 'Menu'], ['In menus', 'D-pad to move, A to pick, B to go back']]],
}
let scheme = touchy() ? 'touch' : 'keys', redraw
const controlList = () => '<div class="seg three-way">' + Object.entries(schemes).map(([id, [name]]) => `<button type="button" data-do="controls:${id}" aria-pressed="${id === scheme}">${name}</button>`).join('') +
  '</div><dl class="controls-list">' + schemes[scheme][1].map(([k, what]) => `<dt>${k}</dt><dd>${what}</dd>`).join('') + '</dl>'
function help() {
  redraw = help
  show(
    'How to play',
    `<p>Hang out on Palm Walk, beat the bell and find your people. ${touchy() ? 'Tap Missions' : 'Press J'} for the story and everything else worth doing.</p>
<section class="settings tile">${controlList()}</section><p>Follow the gold marker. Cool off under palms or duck inside when your heat meter fills.</p>` +
      btn('close', 'Got it', 'primary'),
  )
}
const slider = (id, label, value, min, max) => `<div class="camera-setting"><label for="${id}">${label}</label><output id="${id}-value" for="${id}">${value}%</output>
  <input type="range" id="${id}" min="${min}" max="${max}" step="5" value="${value}" aria-valuetext="${value} percent"></div>`
// One panel for the lot. Reached from the title screen, the menu and the phone.
function settings() {
  redraw = settings
  const section = (title, body) => `<section class="tile"><h3>${title}</h3>${body}</section>`
  let graphics = '', camera = ''
  if (scene3) {
    const mode = scene3.qualityMode()
    const levels = [['auto', 'Auto', 'Follows your frame rate.'], ['low', 'Low', '720p, soft shadows.'], ['medium', 'Medium', '1080p, ambient occlusion.'], ['high', 'High', '1080p, sharper shadows and light shafts.']]
    graphics = section('Graphics', '<div class="seg">' + levels.map(([id, name]) => `<button type="button" data-do="graphics:${id}" aria-pressed="${mode === id}">${name}</button>`).join('') +
      `</div><p>${levels.find(([id]) => id === mode)?.[2] || ''}</p>` + btn('meter', store('meter') ? 'Hide frame rate' : 'Show frame rate'))
    camera = section('Camera', slider('camera-sensitivity', 'Camera sensitivity', scene3.sensitivity(), cameraSensitivity.min, cameraSensitivity.max))
  }
  show(
    'Settings',
    '<div class="settings">' + graphics +
      section('Sound', btn('sound', sound() ? 'Sound is on. Turn it off' : 'Sound is off. Turn it on') + [['volume', 'Game volume'], ['speech', 'Voices'], ['effects', 'Effects'], ['ambience', 'Campus ambience'], ['music', 'Music']].map(([id, label]) => slider(id, label, levels[id], 0, 100)).join('')) +
      (net ? section('Voice chat', `<p>${!voice.stream ? 'Your microphone is off.' : voice.mute ? 'Microphone muted.' : voice.open ? 'Open mic.' : 'Push to talk.'}</p>` + btn('voice', 'Voice chat settings')) : '') +
      camera + section('Controls', controlList()) + btn('close', 'Done', 'primary') + '</div>',
  )
}
function people() {
  const cards = state.players
    .map((q) => {
      const prefs = voice.settings(q.id)
      return `<div class="tile"><strong>${escape(q.name)} · ${Math.ceil(dist(q, state.me))} tiles ${q.speaking ? ' · talking' : ''}</strong>
  <div class="row">${btn('friend:' + q.id, state.me.friends.includes(q.id) ? 'Remove friend' : state.me.requests.includes(q.id) ? 'Accept friend' : 'Add friend') + (q.guide ? btn('follow:' + q.id, 'Follow tour') : '')}</div>
  <label>Volume <input type="range" min="0" max="150" value="${prefs.volume * 100}" data-volume="${q.id}"></label>
  <div class="row">${btn('mute:' + q.id, prefs.muted ? 'Unmute' : 'Mute') + btn('block:' + q.id, 'Block') + btn('report:' + q.id, 'Report')}</div>
  ${state.host === state.me.id ? '<div class="row">' + btn('kick:' + q.id, 'Kick') + btn('ban:' + q.id, 'Ban') + '</div>' : ''}</div>`
    })
    .join('')
  const list = state.friends.map((f) => btn('teleport:' + f.id, 'Jump to ' + escape(f.name))).join('')
  show(
    'People nearby',
    list + cards ||
      '<p>Nobody nearby yet. Share a room link to meet here.</p>' + btn('invite', 'Room invite'),
  )
}
document.addEventListener('input', (e) => {
  const id = e.target.dataset.volume
  if (id) voice.settings(id).volume = e.target.value / 100
  if (e.target.id in levels) {
    const value = (levels[e.target.id] = e.target.valueAsNumber)
    setLevel(e.target.id, value / 100)
    e.target.setAttribute('aria-valuetext', value + ' percent')
    $('#' + e.target.id + '-value').value = value + '%'
    store(e.target.id, value)
  }
  if (e.target.id === 'camera-sensitivity' && scene3) {
    const value = scene3.sensitivity(e.target.valueAsNumber)
    e.target.setAttribute('aria-valuetext', value + ' percent')
    $('#camera-sensitivity-value').value = value + '%'
    store('cameraSensitivity', value)
  }
})
function menu(a) {
  const [cmd, arg] = a.split(':'),
    p = state?.me
  if (a === 'emote:7') { close(); return signature() }
  switch (cmd) {
    case 'brag':
      return brag(boast, net)
    case 'summon':
      if (!p || open() || games.open() || !$('#chatbox').hidden) return
      if (p.summonRide || ownScooter(state, p)) send('use')
      else callScooter()
      break
    case 'phone':
      if ($('#dialog').open) close()
      pocket.toggle()
      break
    case 'skipLesson':
      endLesson()
      send('story')
      break
    case 'missionAction':
      if (p?.task?.action) send('action')
      break
    case 'exam':
      if (p?.task?.answers) send('answer', { value: arg === 'yes' ? true : arg === 'no' ? false : +arg })
      break
    case 'retryTask':
      close()
      send('retryTask')
      break
    case 'replay':
      silence()
      opening.play()
      break
    case 'title':
      askCode(false)
      intro.change('poster')
      break
    case 'chooseStory':
      intro.change('cast', true)
      break
    case 'walk':
      $('#join').requestSubmit($('#play'))
      break
    case 'watch':
      intro.change('cinema')
      break
    case 'skip':
      intro.change('cast')
      break
    case 'sample':
    case 'signature':
      signature()
      break
    case 'emotes':
      emotes.toggle()
      break
    case 'story':
      close()
      // The tutorial is opt-in, from the checkbox on the character screen.
      if (!lesson) send('story')
      break
    case 'look':
      choose(+arg)
      break
    case 'next':
      choose(look + 1)
      break
    case 'prev':
      choose(look - 1)
      break
    case 'games':
      close()
      games.menu(state, net)
      break
    case 'dice':
      $('#nick').value = nickname()
      break
    case 'friend':
      intro.change('cast')
      if (!$('#inviteField').hidden) break
    case 'code':
      askCode($('#inviteField').hidden)
      intro.change('cast')
      if(!$('#inviteField').hidden)$('#room').focus()
      break
    case 'sound':
      setSound(!sound())
      if ($('#dialog').open) settings()
      break
    case 'settings':
      settings()
      break
    case 'controls':
      scheme = arg
      redraw?.()
      break
    case 'people':
      people()
      break
    case 'voice':
      voice.panel(net.online)
      break
    case 'enable':
      voice.enable()
      break
    case 'micMute':
      voice.mute = !voice.mute
      voice.update()
      voice.panel(net.online)
      break
    case 'openMic':
      voice.open = !voice.open
      voice.update()
      voice.panel(net.online)
      break
    case 'voiceStop':
      voice.stop()
      close()
      break
    case 'circle':
      voice.circle = !voice.circle
      close()
      break
    case 'mute':
      voice.settings(arg).muted = !voice.settings(arg).muted
      people()
      break
    case 'block':
      voice.settings(arg).muted = true
      voice.drop(arg)
      bubbles.delete(arg)
      send(cmd, { id: arg })
      close()
      break
    case 'report':
    case 'kick':
    case 'ban':
      send(cmd, { id: arg })
      close()
      break
    case 'chat':
      chatBack = returnFocus()
      close()
      keys.clear()
      voice.press(false)
      $('#channel').onchange()
      $('#chatbox').hidden = false
      $('#message').focus()
      break
    case 'invite': {
      if (!net.online) {
        show(
          'Solo campus',
          '<p>Play from the Node server to join friends. If the server was unreachable, retry from the title screen.</p>' +
            btn('quit', 'Title screen'),
        )
        break
      }
      invite(state.me.crew || net.room)
      break
    }
    case 'copy':
      $('#link').select()
      navigator.clipboard
        ?.writeText($('#link').value)
        .then(() => {
          close()
          toast('Link copied')
        })
        .catch(() => $('#link').select())
      break
    case 'help':
      help()
      break
    case 'close':
      close()
      break
    case 'quit':
      save()
      location.reload()
      break
    case 'graphics':
      if (arg && scene3?.preset(arg)) {
        try { localStorage.setItem('cc:quality', arg) } catch {}
      }
      settings()
      break
    case 'meter':
      sampleAt=0;$('#performance').textContent='Measuring…'
      store('meter',!store('meter')); $('#performance').hidden=!store('meter'); close()
      break
    case 'pause': {
      const item = (go, mark, label) => btn(go, icon(mark) + label)
      show(
        'Campus menu',
        '<div class="menu">' + btn('close', 'Resume', 'primary') +
          '<h3>Play</h3>' + item('games', 'pad', 'Mini games') + item('missions', 'star', 'Missions') + item('bucket', 'list', 'Bucket list') + item('aura', 'bolt', 'Aura journal') +
          '<h3>Campus</h3>' + item('map', 'map', 'Campus map') + item('social', 'people', 'Campus life') + item('people', 'chat', 'People nearby') + item('invite', 'door', 'Invite friends') + item('phone', 'phone', 'Phone') + item('scores', 'trophy', 'Leaderboards') +
          '<h3>Game</h3>' + item('graphics', 'gear', 'Settings') + item('help', 'help', 'How to play') + btn('quit', 'Leave campus', 'wide') + '</div>',
      )
      break
    }
    case 'study':
      send('study', { value: +arg })
      close()
      break
    case 'scores':
      send('scores')
      break
    case 'joinTask':
      send('joinTask', { id: arg })
      close()
      break
    case 'missions':
      show(
        'Missions',
        p.task
          ? '<div class="tile"><b>' +
              missions[p.task.i][0] +
              '</b><p>' +
              escape(p.task.objective || missions[p.task.i][0]) + ' · ' + escape(p.task.hint) +
              '</p></div>' +
              btn('close', 'Back to mission', 'primary') +
              (p.task.i === 4 && p.task.mark ? btn('retryTask', 'Reset to last gate') : '') +
              btn('cancel', 'Leave mission')
          // A friend waiting for you comes before anything you could start alone.
          : state.runs
                .map((r) =>
                  btn(
                    'joinTask:' + r.id,
                    'Join ' + escape(r.name) + ' · ' + missions[r.i][0] + ' (' + r.count + '/' + r.max + ')',
                    'primary',
                  ),
                )
                .join('') +
              chapterMenu(p.chapter) + errandTile(state) + btn('scores', 'Leaderboards') +
              missions
                .map(
                  ([title, info], i) =>
                    `<section class="tile"><b>${title}</b><p>${info}</p>${btn('start:' + i, i ? 'Start crew • ' + (crewSize(i)[0] > 1 ? 'made for ' : '') + crewSize(i).join('–') : 'Start mission')}</section>`,
                )
                .join(''),
      )
      break
    case 'bucket':
      show('ASU bucket list', bucketPanel(state, arg))
      break
    case 'aura':
      if (p) show('Aura journal', auraPanel(p, state.auraProgress))
      break
    case 'auraTrail':
      close()
      send('aura', { op: 'trail' })
      break
    case 'go': {
      const a = items.find((a) => a.id === arg)
      point = spotOf(a)
      close()
      toast(a.how + ' · Follow the gold marker')
      break
    }
    case 'crew':
      send('crew', { id: arg })
      break
    case 'act':
      if (arg === 'jump') send('jump')
      else send('emote', { i: +arg })
      break
    case 'start':
      send('start', { i: +arg })
      close()
      break
    case 'cancel':
      send('leaveTask')
      close()
      break
    case 'map':
      show(
        'Campus map',
        '<label for="finder">Find a place</label><input id="finder" placeholder="Search by name or building code" autocomplete="off"><div id="matches"></div><canvas id="big" width="610" height="642"></canvas><p>Dots mark locations. Select one to route to its entrance. ASU University Facilities · © OpenStreetMap contributors.</p>' +
          btn('clear', 'Clear waypoint'),
      )
      map($('#big'), state, true)
      const finder=$('#finder')
      finder.oninput=()=>{
        const val=finder.value.trim()
        const results=findPlaces(val, state.me)
        $('#matches').innerHTML=results.map(a=>'<button data-site="'+escape(a.id)+'">'+escape(a.name)+' · '+Math.round(dist(a,state.me)*1.6)+' m</button>').join('')||(val?'<p>No matches</p>':'')
      }
      $('#matches').onclick=e=>{const s=sites[e.target.dataset.site];if(s){point=s;close();toast(s.name+' · Follow the gold marker')}}
      $('#big').onclick = (e) => {
        point = mapSite(e.offsetX * W / e.target.clientWidth, e.offsetY * H / e.target.clientHeight)
        toast(point.info)
        close()
      }
      break
    case 'event':
      if (state.event) point = sites[state.event.site]
      break
    case 'clear':
      point = null
      close()
      break
    default:
      communityMenu(cmd, arg, state, net, send)
  }
}
document.addEventListener('click', (e) => {
  if (opening.active()) return
  const a = e.target.closest('[data-do]')
  if (a) {
    if (!['sound', 'replay', 'walk'].includes(a.dataset.do)) beep()
    menu(a.dataset.do)
    // Someone using keys or a pad keeps their place.
    if (e.detail) a.blur()
  }
})
// Clear input when the menu takes focus. The asynchronous close event can
// arrive after a new keydown and swallow the first movement back on campus.
$('#dialog').addEventListener('focusin', () => {
  keys.clear()
  voice.press(false)
})
window.addEventListener('blur', () => {
  keys.clear()
  voice.press(false)
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (opening.active()) return opening.key(e)
  games.keyup(e)
  if (e.code === 'KeyV') voice.press(false)
})
window.addEventListener('keydown', (e) => {
  if (opening.active()) return opening.key(e)
  // Enter and Space press the button that has visible focus, not the chat or the game.
  if ((e.code === 'Enter' || e.code === 'Space') && e.target?.matches?.('button:focus-visible, a:focus-visible')) return
  if (!state && !net && !open() && !$('#lobby').hidden) {
    if(e.code==='Escape' && !e.repeat && intro.stage()!=='cast')intro.change('cast')
    if(intro.stage()==='cast' && e.target?.tagName!=='INPUT'){
      if(e.code==='ArrowLeft')choose(look-1)
      if(e.code==='ArrowRight')choose(look+1)
      if(e.code==='Digit7'&&!e.repeat)signature()
    }
  }
  if (!state || open()) return
  if (!$('#chatbox').hidden) {
    if (e.code === 'Escape') {
      $('#message').value = ''
      $('#chatbox').hidden = true
      chatBack?.()
    }
    return
  }
  if (snaps.key(e)) return
  if (pocket.key(e)) return
  if (e.code === 'Enter') {
    e.preventDefault()
    $('#channel').value=e.shiftKey?'all':'near'
    menu('chat')
    return
  }
  const k = e.code
  if (games.key(e)) return
  keys.add(k)
  if (e.repeat) return
  if (k === 'KeyV') {
    if (!voice.stream) menu('voice')
    else voice.press(true)
  }
  if (k === 'KeyM') {
    if (!voice.stream) menu('voice')
    else {
      voice.mute = !voice.mute
      voice.update()
      toast(voice.mute ? 'Mic muted' : 'Mic ready')
    }
  }
  if (k === 'KeyG') menu('games')
  if (k === 'KeyC') menu('social')
  if (k === 'KeyN') menu('pins')
  // Number keys pick an exam choice while one is on screen, instead of an emote.
  const pick = state.me.task?.choices && /^Digit[1-3]$/.test(k)
  if (pick) return send('answer', { value: +k.at(-1) - 1 })
  const choice = state.team?.choices?.find((c) => 'Digit' + c.key === k)
  if (choice) return send('crew', { id: choice.id })
  if (/^Digit[1-6]$/.test(k)) send('emote', { i: +k.at(-1) })
  if (k === 'Digit7')signature()
  if (k === EMOTE_KEY) emotes.key()
  if (k === 'KeyP') menu('people')
  if (k === 'KeyR' && state.me.vehicle) {
    station = (station + 1) % 4
    lastRadio = -1
    toast(station ? 'Station ' + station : 'Radio off')
  }
  // X answers in the finals boss and shoves everywhere else.
  if (k === 'KeyX' && state.me.task?.i !== 5) shove()
  else if (k === 'KeyZ' || k === 'KeyX') send('answer', { value: k === 'KeyZ' })
  if(k==='KeyQ')send('jump')
  if(k==='KeyF')send('sit')
  if(k==='KeyH')scene3?.center()
  if (k === 'KeyU') callScooter()
  if (k === 'KeyE') send('use')
  if (k === 'Space') {
    e.preventDefault()
    if (!FLIGHT[state.me.vehicle] || state.me.ride) send('action')
  }
  if (k === 'KeyB') menu('map')
  if (k === 'KeyL') menu('bucket')
  if (k === 'KeyJ') menu('missions')
  if (k === 'Escape') {
    e.preventDefault()
    if ($('#stats').classList.contains('open') && document.activeElement === $('#stats')) return foldStats()
    menu('pause')
  }
})
setInterval(() => {
  if (!net) return
  if (!state || open() || state.me.match || games.open() || !$('#chatbox').hidden || down(state.me, state.time)) return send('input', { x: 0, y: 0 })
  const { x, y, run, up, touchSprint } = axes(keys, scene3)
  sprinting = run||(!state.me.vehicle&&touchSprint)
  const steer = state.me.vehicle >= 3 && state.me.vehicle !== 6 && !state.me.ride && Math.abs(y) > 0.4 && scene3
  if(steer){
   const p=state.me
   const v=Math.min(1,Math.hypot(p.vx,p.vy)/(p.speed||1))
   const turn=p.vehicle===3?2.26:p.vehicle===4?1.98:p.vehicle===7?1.5:1.71
   scene3.turn(-x*turn*(1-.38*v)/TICK,0)
  }
  // Pulling back on a ride: from a standstill, that is reverse.
  const back = !!state.me.vehicle && y > 0.4
  send('input', { ...(scene3?.input(steer ? 0 : x, y) || { x, y }), run:sprinting, ...(back && { back }), ...(FLIGHT[state.me.vehicle] && { up }) })
}, 1000 / TICK)
setInterval(save, 2000)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {voice.press(false); motor(null); stopAmbience(); silence()}
})
let sampleAt=0,frameCount=0
const detailed=url.has('stats')&&!!scene3
$('#performance').hidden=!(store('meter')||detailed)||!scene3
if(detailed){
 $('#performance').classList.add('detailed')
 // Click to copy, so real numbers from a real computer are easy to send.
 $('#performance').onclick=()=>navigator.clipboard?.writeText($('#performance').textContent)
 window.ccStats=()=>scene3.stats()
 window.ccView=scene3
}
const readout=s=>`${s.fps} fps · ${s.quality} · ${s.width} × ${s.height}
frame ${s.frame} ms · slowest 5% ${s.slowest} ms · script ${s.script} ms${s.graphics===null?'':` · graphics ${s.graphics} ms`}
${s.calls} draw calls · ${(s.triangles/1e6).toFixed(2)} M triangles
geometry ${Math.round(s.geometryGpu)} MB (${Math.round(s.geometryCpu)} MB also in memory)
textures ${Math.round(s.textures)} MB (${Math.round(s.canvases)} MB of canvases)${s.heap?`
script heap ${Math.round(s.heap)} MB`:''}`
function frame(ms) {
  if(scene3&&!$('#performance').hidden){
   if(!sampleAt){sampleAt=ms;frameCount=0}
   frameCount++
   if(ms-sampleAt>1000){
    $('#performance').textContent= detailed?readout(scene3.stats()):Math.round(frameCount*1000/(ms-sampleAt))+' fps · '+scene3.quality()+' · '+$('#perspective').width+' × '+$('#perspective').height
    sampleAt=ms;frameCount=0
   }
  }
  opening.tick(ms)
  const t = ms / 1000
  if (!state) {
    // The film covers the title, so nothing is drawn underneath it.
    if (!opening.active()) {
      intro.tick(ms)
      if (scene3) scene3.draw(null, t, look, keys)
      else {
        scene(t)
        portrait(portraitCtx, look, t)
      }
    }
    // A failed first draw must leave the recovery controls available.
    cover.tick(ms, state)
    requestAnimationFrame(frame)
    return
  }
  requestAnimationFrame(frame)
  cover.tick(ms, state)
  state = net?.sample?.(t) || state
  receivePendingStory()
  state.bubbles = bubbles
  const p = state.me
  if (point && dist(p, point) < 1.75) point = null
  state.yaw = scene3?.yaw() || 0
  if (!opening.active()) deliverySounds(state)
  voice.crew(state.crew || [], p.crew)
  voice.tick(state)
  shushing(p.zone, voice)
  state.pinpoint = point
  state.champion = champion
  games.frame(state, net, bubbles)
  if (scene3) scene3.draw(state, t, look, keys)
  else draw(state, t)
  if (state.match) snaps.close()
  snaps.frame(state)
  if (ms - lastHud > 140) {
    lastHud = ms
    $('#campus').textContent = net?.online ? spell(net.room) + ' · ' + state.count + ' online · ' + (net.private ? 'Private' : 'Open') : 'Solo'
    $('#mode').textContent = !voice.stream
      ? 'Voice'
      : voice.mute
        ? 'Muted'
        : (voice.open ? 'Live mic' : touchy() ? 'Hold Talk' : 'Hold V') +
          ' · ' +
          [...voice.people.values()].filter((a) => a.gain).length
    $('#voice').classList.toggle('live', !!voice.track?.enabled)
    $('#voice').classList.toggle('on', !!voice.stream)
    motor(open()?null:p)
    ambience(open() ? null : state, !!voice.track?.enabled)
    // Your own radio on the road, the game's tune at a party.
    const party = state.music && !p.vehicle
    soundtrack(party && !open() ? 'party' : null)
    if (!opening.active()) music(party ? 0 : state.music || (p.vehicle ? station : 0), state.time)
    if (p.vehicle && station && Math.floor(state.time / 18) !== lastRadio) {
      lastRadio = Math.floor(state.time / 18)
      toast(radio(station, lastRadio))
    }
    hud(p, ranks[p.chapter] + ' · Level ' + levelAt(state.bucket.points))
    cards.tick(ms, open() || !!lesson || !!p.task, p)
    teach(p)
    if (skit && $('#loading').hidden && !opening.active()) {
      store('skitSeen', true)
      if (!skit(ms, p, open() || !!state.match)) skit = null
    }
    aim(p)
    crewPanel(state.team)
    pocket.tick(state)
    meter.show(p, state.auraProgress)
    missionHud(state, ms)
    if (p.task && touchy()) for (const id of ['#questHint', '#questStatus']) $(id).textContent = plain($(id).textContent)
    // Screen readers hear a new objective once, not every metre of the way there.
    const goal = p.task ? $('#questTitle').textContent + '. ' + $('#questWhere').textContent.split(' · ')[0] : ''
    if ($('#announce').textContent !== goal) $('#announce').textContent = goal
    map($('#radar'), state)
    if (open() && $('#big')) map($('#big'), state, true)
    $('#location').textContent =
      region(p) +
      ' · ' +
      String(Math.floor(state.hour)).padStart(2, '0') +
      ':' +
      String(Math.floor((state.hour % 1) * 60)).padStart(2, '0') +
      (state.weather ? ' · ' + state.weather.f + '°F' : '')
    const s = closest(p)
    const v = curb(state, p),
      act = options[sites[p.zone]?.job]
    const passenger = state.players.find((a) => a.vehicle && !a.summonRide && !a.ride && !(a.alt > 0.6) && state.players.filter((q) => q.ride === a.id).length < seats(a.vehicle) - 1 && dist(a, p) < 1.75)
    const deliveryOnItsWay = state.summons?.some((event) => event.owner === p.id && state.time - event.start < delivery.ready)
    const scooter = ownScooter(state, p)
    const canCall = !p.zone && canSummonDuring(p.task) && !p.carrying && !p.vehicle && !p.ride && p.seated == null && !down(p, state.time)
    summonButton.hidden = !!(state.team || state.match || !(canCall || p.summonRide))
    summonButton.disabled = !!(deliveryOnItsWay || p.scooterStep)
    const scooterAction = deliveryOnItsWay ? 'Scooter inbound' : p.summonRide ? 'Step off' : scooter ? 'Mount scooter' : 'Summon scooter'
    if (summonLabel.textContent !== scooterAction) summonLabel.textContent = scooterAction
    summonButton.lastElementChild.textContent = p.summonRide || scooter ? 'E' : 'U'
    summonButton.setAttribute('aria-keyshortcuts', p.summonRide || scooter ? 'E' : 'U')
    const brake = p.summonRide ? 'Brake' : 'Shove'
    if (brakeButton.textContent !== brake) {
      brakeButton.textContent = brake
      brakeButton.setAttribute('aria-label', brake)
    }
    const seat=closest(p,benches)
    const hint = state.team?'':p.summonRide ? callSign + ' · <kbd>Shift</kbd> Brake · <kbd>E</kbd> Step off'
      : canCall && scooter ? '<kbd>E</kbd> Mount ' + callSign + ' scooter'
      : canCall && deliveryOnItsWay ? callSign + ' inbound'
      : p.task && !p.vehicle ? ''
      :p.seated!=null?'<kbd>F</kbd> Stand up':!p.zone&&!p.task&&!p.vehicle&&seat&&dist(p,seat)<1.62?'<kbd>F</kbd> Sit on bench':p.zone
      ? '<kbd>E</kbd> Exit ' + region(p) + (act ? ' · <kbd>Space</kbd> ' + act : '') + shoveHint(state)
      : p.vehicle
        ? FLIGHT[p.vehicle] && !p.ride ? MODES[p.vehicle] + ' · <kbd>Space</kbd> Up · <kbd>Shift</kbd> Down' + (p.alt > 0.6 ? '' : ' · <kbd>E</kbd> Leave') : MODES[p.vehicle] + ' · <kbd>E</kbd> Leave · <kbd>R</kbd> Radio · <kbd>Shift</kbd> Brake'
        : v
          ? (vehicleLevels[v.mode] || 1) > levelAt(state.bucket?.points || 0) ? MODES[v.mode] + ' unlocks at level ' + vehicleLevels[v.mode] + ' · <kbd>L</kbd> Bucket list' : '<kbd>E</kbd> Ride ' + MODES[v.mode]
          : passenger
            ? '<kbd>E</kbd> Ride with ' + escape(passenger.name)
            : crewCall(state) ? crewCall(state)
            : npcHint(state) ? npcHint(state)
            : dist(p, s) < 3.3 && s.id === 'plaza'
              ? ' <kbd>E</kbd> Plaza vote · <kbd>J</kbd> Missions · <kbd>C</kbd> Social'
              : dist(p, s) < 2.35 && s.w
                ? '<kbd>E</kbd> Enter ' + s.name
                : dist(p,s)<2.45?'<kbd>E</kbd> '+escape(s.name):teaching()?'':'<kbd>WASD</kbd> Move · <kbd>J</kbd> Missions · <kbd>C</kbd> Social'+shoveHint(state)
    // A lesson says one thing at a time.
    $('#hint').innerHTML = lesson ? '' : touchy() ? touchHint(hint, p.summonRide) : hint
    // A flash mob across campus can wait until the clock has stopped.
    $('#event').hidden = !state.event || !!lesson || !!p.task
    if (state.event)
      $('#event').textContent =
        state.event.name + ' • ' + sites[state.event.site].name + ' · ' + plain(state.event.hint)
  }
}
requestAnimationFrame(frame)
