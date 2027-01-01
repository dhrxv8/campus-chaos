import { introduction, showCast, silence, quip, speakLine, orientation, chapterMenu, chapterResult, tutorial } from './story-ui.js'
import { wordmark } from './start.js'
import { loading } from './loading.js'
import { arrival, firstArrival, soundButton } from './arrival.js'
import { hearNpcs, npcHint, shoveHint, ahead } from './npc-ui.js'
import { down } from './core/falls.js'
import { ranks } from './core/story.js'
import {benches} from './geo/navigation.js'
import { crewPanel, cue } from './crew-ui.js'
import { crewSize } from './core/crew.js'
import { bucketPanel, cards } from './bucket-ui.js'
import { items, spotOf, levelAt, vehicleLevels } from './core/bucket.js'
import { controls } from './controls.js'
import { invite, communityMenu } from './social-ui.js'
import { motor, music, beep, toggle, sound, win, radio, shh } from './audio.js'
import { tourUI } from './three/tour.js'
import { view } from './three/view.js'
import { Voice } from './voice.js'
import { emotePanel, EMOTE_KEY } from './emote-ui.js'
import { title, portrait } from './art/title.js'
import { renderer, map } from './art/world.js'
import { connect } from './network.js'
import { closest, region, sites,places,mapSite } from './core/world.js'
import { W, H, TICK, dist, MODES, FLIGHT, seats } from './core/config.js'
import { options, curb } from './core/streets.js'
import { missions } from './core/missions.js'
import { phone, spell } from './phone-ui.js'
import { camera } from './camera.js'
import { auraMeter } from './aura-ui.js'
import { arcade } from './arcade-ui.js'
import { library } from './library.js'
import { $, initIcons, show, close, hud, btn, toast, escape } from './ui.js'
const store = (key, v) => {
  try {
    if (v === undefined) return JSON.parse(localStorage.getItem('cc:' + key))
    localStorage.setItem('cc:' + key, JSON.stringify(v))
  } catch {
    return null
  }
}
const scene3 = view($('#perspective'), $('#labels'))
document.body.classList.add(scene3 ? 'three' : 'flat')
if (scene3) tourUI(scene3, $)
const keys = new Set(),
  scene = scene3 ? null : title(),
  portraitCtx = $('#student').getContext('2d')
let station = 1,
  lastRadio = -1
let look = store('look') ?? 0,
  state,
  net,
  draw,
  point,
  lastHud = 0
const bubbles = new Map(),
  url = new URLSearchParams(location.search)
if (url.get('room')) {
  $('#room').value = url.get('room')
  $('#inviteField').hidden = false
  $('#play').textContent = 'Join room'
}
if (!scene3) toast('WebGL 2 unavailable. Using the 2D compatibility mode.')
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
}
const open = () => $('#dialog').open || opening.active() || !$('#loading').hidden,
  send = (t, props = {}) => net?.send({ t, ...props })
const voice = new Voice(send)
const shove = () => send('shove', scene3 ? { look: ahead(scene3.yaw()) } : {})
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
const axes = controls(send, voice, menu, shove)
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
function setSound(on) {
  silence()
  if (on !== sound()) toggle()
  soundButton($('#sound'), on)
}
setSound(false)
$('#nick').value = store('name') || ''
function choose(i) {
  look = (i + 6) % 6
  showCast(look)
}
choose(look)
if (scene3) wordmark($('#wordmark'))
const cover = loading($, scene3)
const invited = !!(url.get('room') || url.get('party') || url.get('match'))
const intro = introduction(scene3, invited)
const opening = arrival({
  store, sound, setSound,
  ready: () => $('#loading').hidden,
  unavailable: () => toast('The opening is unavailable. You can still play.'),
})
let lastLook
let pendingStory=false, nextQuip=0, lesson=null, sprinting=false, lastTask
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
  lesson?.note('signed')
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
  store('oriented', true)
}
function receivePendingStory(){
  if(!pendingStory || !net || !state || open() || document.hidden)return
  pendingStory=false
  if(state.me.zone||state.me.task)return
  // Count a launch once the campus accepts the player, even if playback failed.
  store('arrivalSeen', true)
  if(!$('#orientationField').hidden && $('#practice').checked) lesson = orientation(scene3)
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
function teach(p) {
  if (!lesson) return
  // Starting any mission or joining friends ends the tutorial without a fuss.
  if (p.task || p.zone) return endLesson()
  if (lesson.tick(p, scene3?.yaw() || 0, sprinting) && !open()) {
    endLesson()
    send('story')
  }
}
let champion = null // last month's winning house, marked on campus
function receive(m) {
  if (m.t === 'champion') champion = m.id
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
    if (!opening.active()) hearNpcs(state, bubbles, document.hidden || !!voice.track?.enabled)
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
  if (['offline', 'reject'].includes(m.t)) {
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
    lesson?.end()
    lesson = null
    state = null
    net = null
    $('#game').hidden = true
    $('#lobby').hidden = false
    toast(m.text)
    return
  }
  if (m.t === 'offline' || m.t === 'tip') toast(m.text)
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
  if (m.t === 'news' && !lesson) toast('Campus Announcements · ' + m.text)
  if (['arrive', 'bucket', 'weather'].includes(m.t)) cards.add(m)
  if (m.t === 'trivia') toast(m.title + '  /  ' + m.text)
  if (m.t === 'hosted') {
    if (net.online) invite(net.room, m.key)
    else toast('Party started. Use Campus life to change music.')
  }
  if (m.t === 'result') {
    save()
    if (m.reward) {
      scene3?.burst()
      win()
    }
    show(
      m.title,
      `<strong style="font-size:55px;color:var(--gold);text-align:center">${m.grade}</strong><p>You earned $${m.reward} in flex dollars.</p>` + (m.note ? '<p>' + escape(m.note) + '</p>' : '') +
        (m.again === undefined ? '' : btn('start:' + m.again, 'Play again', 'primary')) +
        chapterResult(m) + btn('missions', 'More missions',m.story===undefined&&m.again===undefined?'primary':'') +
        btn('close', 'Back to campus'),
    )
  }
}
function save() {
  if (net && !net.online && state) {
    const { aura, chapter, cash, gpa, score, outfit, hair, hat, extra, owned, look, skin, shoes, features, pack } = state.me
    const { points, ...list } = state.bucket
    store('solo', { list, aura, chapter, cash, gpa, score, look, style: { outfit, hair, hat, extra, owned, skin, shoes, features, pack } })
  }
}
window.addEventListener('pagehide', () => {
  save()
  voice.stop()
  net?.stop()
})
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
  $('#lobby').hidden = true
  $('#game').hidden = false
  if (!scene3) draw = renderer($('#world'))
  net = connect(profile, receive)
}
if (store('campus') === 'private') $('#pickPrivate').checked = true
const help = () =>
  show(
    'How to play',
    `<p>Hang out on Palm Walk, beat the bell and find your people. Murdock Lecture Hall is west of Palm Walk.</p>
<div class="tile"><div><kbd>WASD</kbd> Move · <kbd>Shift</kbd> Sprint or brake</div><div><kbd>E</kbd> Enter or leave · <kbd>Space</kbd> Action</div>
<div><kbd>Q</kbd> Jump · <kbd>F</kbd> Sit on a bench · <kbd>X</kbd> Shove a character</div><div>Drag to look · Arrow keys to orbit · Scroll to zoom · H to reset</div><div><kbd>Enter</kbd> Nearby · Shift + Enter campus chat</div><div><kbd>V</kbd> Talk · <kbd>M</kbd> Mute · <kbd>P</kbd> People</div><div><kbd>C</kbd> Social · <kbd>N</kbd> Notes · <kbd>1–6</kbd> Emotes · <kbd>7</kbd> Signature · <kbd>Y</kbd> All emotes</div><div><kbd>T</kbd> Phone · <kbd>G</kbd> Mini games · <kbd>B</kbd> Map · <kbd>J</kbd> Missions · <kbd>L</kbd> Bucket list · <kbd>Esc</kbd> Menu</div></div><p>Follow the gold marker. Cool off under palms or duck inside when your heat meter fills.</p>` +
      btn('close', 'Got it', 'primary'),
  )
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
})
function menu(a) {
  const [cmd, arg] = a.split(':'),
    p = state?.me
  if (a === 'emote:7') { close(); return signature() }
  switch (cmd) {
    case 'phone':
      pocket.toggle()
      break
    case 'skipLesson':
      endLesson()
      send('story')
      break
    case 'replay':
      silence()
      opening.play()
      break
    case 'title':
      $('#inviteField').hidden = true
      $('#play').textContent = 'Walk around campus'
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
      send('story')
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
      $('#inviteField').hidden = !$('#inviteField').hidden
      intro.change('cast')
      $('#play').textContent=$('#inviteField').hidden?'Walk around campus':'Join room'
      if(!$('#inviteField').hidden)$('#room').focus()
      break
    case 'sound':
      setSound(!sound())
      if ($('#dialog').open) menu('pause')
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
      if(!scene3) return toast("WebGL is unavailable")
      if(arg){
        scene3.preset(arg)
        try{localStorage.setItem('cc:quality',arg)}catch{}
      }
      show('Graphics', '<p>Render at up to 1920 × 1080. Your choice is saved on this device.</p>'+
        ['low','medium','high'].map((label,i)=>btn('graphics:'+label,(scene3.quality()===label?'✓  ':'')+['Low · 720p, soft shadows','Medium · 1080p, ambient occlusion, bloom','High · 1080p, sharper shadows, deeper contrast'][i],scene3.quality()===label?'primary':'')).join('')+btn('meter',store('meter')?'Hide frame rate':'Show frame rate')+btn('close','Back'))
      break
    case 'meter':
      sampleAt=0;$('#performance').textContent='Measuring…'
      store('meter',!store('meter')); $('#performance').hidden=!store('meter'); close()
      break
    case 'pause':
      show(
        'Campus menu',
        btn('close', 'Resume', 'primary') +
          btn('social', 'Campus life') +
          btn('games', 'Mini games') +
          btn('missions', 'Missions') +
          btn('bucket', 'ASU bucket list') +
          btn('map', 'Campus map') +
          btn('scores', 'Leaderboards') + (scene3?btn('graphics','Graphics · '+scene3.quality()):'') +
          btn('help', 'How to play') +
          btn('sound', sound() ? 'Turn sound off' : 'Turn sound on') +
          btn('quit', 'Leave campus'),
      )
      break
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
              escape(p.task.hint) +
              '</p></div>' +
              btn('close', 'Back to mission', 'primary') +
              btn('cancel', 'Leave mission')
          : chapterMenu(p.chapter) + btn('scores', 'Leaderboards') +
              state.runs
                .map((r) =>
                  btn(
                    'joinTask:' + r.id,
                    'Join ' + escape(r.name) + ' · ' + missions[r.i][0] + ' (' + r.count + '/' + r.max + ')',
                    'primary',
                  ),
                )
                .join('') +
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
      lesson?.note('mapped')
      show(
        'Campus map',
        '<label for="finder">Find a place</label><input id="finder" placeholder="Search 314 locations or building codes" autocomplete="off"><div id="matches"></div><canvas id="big" width="610" height="642"></canvas><p>Dots mark locations. Select one to route to its entrance. ASU University Facilities · © OpenStreetMap contributors.</p>' +
          btn('clear', 'Clear waypoint'),
      )
      map($('#big'), state, true)
      const finder=$('#finder')
      finder.oninput=()=>{
        const val=finder.value.trim().toLowerCase()
        const results=val?places.filter(a=>(a.name+' '+a.code).toLowerCase().includes(val)).sort((a,b)=>dist(a,state.me)-dist(b,state.me)).slice(0,8):[]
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
    a.blur()
  }
})
$('#dialog').addEventListener('close', () => keys.clear())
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
  send('input', { ...(scene3?.input(steer ? 0 : x, y) || { x, y }), run:sprinting, ...(FLIGHT[state.me.vehicle] && { up }) })
}, 1000 / TICK)
setInterval(save, 2000)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {voice.press(false); motor(null)}
})
let sampleAt=0,frameCount=0
$('#performance').hidden=!store('meter')||!scene3
function frame(ms) {
  if(scene3&&!$('#performance').hidden){
   if(!sampleAt){sampleAt=ms;frameCount=0}
   frameCount++
   if(ms-sampleAt>1000){
    $('#performance').textContent= Math.round(frameCount*1000/(ms-sampleAt))+' fps · '+scene3.quality()+' · '+$('#perspective').width+' × '+$('#perspective').height
    sampleAt=ms;frameCount=0
   }
  }
  requestAnimationFrame(frame)
  cover.tick(ms, state)
  opening.tick(ms)
  const t = ms / 1000
  if (!state) {
    if (opening.active()) return
    intro.tick(ms)
    if (scene3) scene3.draw(null, t, look, keys)
    else {
      scene(t)
      portrait(portraitCtx, look, t)
    }
    return
  }
  state = net?.sample?.() || state
  receivePendingStory()
  state.bubbles = bubbles
  const p = state.me
  if (point && dist(p, point) < 1.75) point = null
  state.yaw = scene3?.yaw() || 0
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
        : (voice.open ? 'Live mic' : 'Hold V') +
          ' · ' +
          [...voice.people.values()].filter((a) => a.gain).length
    $('#voice').classList.toggle('live', !!voice.track?.enabled)
    motor(open()?null:p)
    if (!opening.active()) music(state.music || (p.vehicle ? station : 0), state.time)
    if (p.vehicle && station && Math.floor(state.time / 18) !== lastRadio) {
      lastRadio = Math.floor(state.time / 18)
      toast(radio(station, lastRadio))
    }
    hud(p, ranks[p.chapter] + ' · Level ' + levelAt(state.bucket.points))
    cards.tick(ms, open() || !!lesson || !!p.task, p)
    teach(p)
    aim(p)
    crewPanel(state.team)
    pocket.tick(state)
    meter.show(p)
    if(p.task?.story!==undefined)$('#quest').innerHTML=tutorial(p)+$('#quest').innerHTML
    $('#answers').hidden = p.task?.i !== 5
    if (state.race)
      $('#quest').innerHTML +=
        '<div>' + state.race.map((a) => escape(a.name) + ' ' + a.points).join(' · ') + '</div>'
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
    const passenger = state.players.find((a) => a.vehicle && !a.ride && !(a.alt > 0.6) && state.players.filter((q) => q.ride === a.id).length < seats(a.vehicle) - 1 && dist(a, p) < 1.75)
    const seat=closest(p,benches)
    $('#hint').innerHTML = state.team?'':p.seated!=null?'<kbd>F</kbd> Stand up':!p.zone&&!p.task&&!p.vehicle&&seat&&dist(p,seat)<1.62?'<kbd>F</kbd> Sit on bench':p.zone
      ? '<kbd>E</kbd> Exit ' + region(p) + (act ? ' · <kbd>Space</kbd> ' + act : '') + shoveHint(state)
      : p.vehicle
        ? FLIGHT[p.vehicle] && !p.ride ? MODES[p.vehicle] + ' · <kbd>Space</kbd> Up · <kbd>Shift</kbd> Down' + (p.alt > 0.6 ? '' : ' · <kbd>E</kbd> Leave') : MODES[p.vehicle] + ' · <kbd>E</kbd> Leave · <kbd>R</kbd> Radio · <kbd>Shift</kbd> Brake'
        : v
          ? (vehicleLevels[v.mode] || 1) > levelAt(state.bucket?.points || 0) ? MODES[v.mode] + ' unlocks at level ' + vehicleLevels[v.mode] + ' · <kbd>L</kbd> Bucket list' : '<kbd>E</kbd> Ride ' + MODES[v.mode]
          : passenger
            ? '<kbd>E</kbd> Ride with ' + escape(passenger.name)
            : npcHint(state) ? npcHint(state)
            : dist(p, s) < 3.3 && s.id === 'plaza'
              ? ' <kbd>E</kbd> Plaza vote · <kbd>J</kbd> Missions · <kbd>C</kbd> Social'
              : dist(p, s) < 2.35 && s.w
                ? '<kbd>E</kbd> Enter ' + s.name
                : p.task
                  ? 'Hold <kbd>Shift</kbd> to sprint'
                  : dist(p,s)<2.45?'<kbd>E</kbd> '+escape(s.name):'<kbd>WASD</kbd> Move · <kbd>J</kbd> Missions · <kbd>C</kbd> Social'+shoveHint(state)
    $('#event').hidden = !state.event
    if (state.event)
      $('#event').textContent =
        state.event.name + ' • ' + sites[state.event.site].name + ' · ' + state.event.hint
  }
}
requestAnimationFrame(frame)
