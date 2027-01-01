// Everything around a mini game: the picker, lobby, invites, seats, crowd reactions and results.
// The game itself draws through client/three/games and owns only the #arcade-hud layer.
import { brag, gameBrag } from './camera.js'
import { games as rules, CHEERS } from './core/arcade.js'
import { art } from './arcade-art.js'
import { css } from './arcade-css.js'
import { sfx } from './arcade-audio.js'
import { gossip } from './core/slang.js'
import { colors } from './three/actors.js'
import { $, escape, icon, plain, returnFocus } from './ui.js'
import { dist } from './core/config.js'

const hex = (n) => '#' + n.toString(16).padStart(6, '0')
const button = (go, label, cls = '') => `<button type="button" class="${cls}" data-go="${escape(go)}">${label}</button>`

export function arcade(scene3, send, { url, toast }) {
  const root = $('#arcade')
  let layer, state, net, panel = '', painted = null, chips = '', shut = true, roster = [], quitting = false, looking = false
  let giveBack
  let invites = [], shamed = 0, nextJeer = 0, last = null, cleanView = false, held = new Set()
  const op = (name, data = {}) => send('match', { ...data, op: name })

  // Built on first use, so the title screen and the 2D mode never pay for it.
  function build() {
    if (layer) return layer
    const sheet = document.createElement('style')
    sheet.textContent = css
    document.head.append(sheet)
    root.innerHTML = '<div id="arcade-touch"></div><div id="arcade-hud"></div><div id="arcade-seats"></div><div id="arcade-count"></div><div id="arcade-cheers"></div><div id="arcade-float"></div><div id="arcade-panel" hidden></div><div id="arcade-invite" hidden></div>'
    root.hidden = false
    layer = Object.fromEntries(['touch', 'hud', 'seats', 'count', 'cheers', 'float', 'panel', 'invite'].map((k) => [k, $('#arcade-' + k)]))
    layer.cheers.innerHTML = CHEERS.map((c, i) => button('cheer:' + i, c)).join('')
    const at = (kind) => (e) => {
      if (!playing()) return
      if (kind === 'down') { e.preventDefault(); layer.touch.setPointerCapture(e.pointerId); document.activeElement?.blur?.() }
      scene3?.arcade.current?.pointer?.(kind, e.clientX, e.clientY, e)
    }
    layer.touch.addEventListener('pointerdown', at('down'))
    layer.touch.addEventListener('pointermove', at('move'))
    layer.touch.addEventListener('pointerup', at('up'))
    layer.touch.addEventListener('pointercancel', at('cancel'))
    layer.touch.addEventListener('wheel', (e) => scene3?.arcade.current?.wheel?.(e.deltaY), { passive: true })
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]')
      if (!b) return
      e.stopPropagation()
      sfx.tick()
      go(b.dataset.go)
      b.blur()
    })
    scene3?.arcade.wire({ send, hud: layer.hud, event })
    return layer
  }
  const playing = () => state?.match?.phase === 'play' && !quitting
  const open = () => !shut

  function go(line) {
    const [cmd, a, b] = line.split(':'), m = state?.match
    if (cmd === 'close') { shut = true; quitting = false; giveBack?.() }
    else if (cmd === 'solo') { op('create', { game: a, solo: true }); shut = true }
    else if (cmd === 'create') { op('create', { game: a }); shut = true }
    else if (cmd === 'join' || cmd === 'watch') { op(cmd, { code: a }); shut = true; invites = [] }
    else if (cmd === 'refuse') { const no = invites.shift(); if (no?.kind === 'invite') op('decline', { code: no.code }) }
    else if (cmd === 'again?') op('invite', { id: a })
    else if (cmd === 'leave') { op('leave'); quitting = false; shut = true }
    else if (cmd === 'stay') quitting = false
    else if (cmd === 'quit') quitting = true
    else if (cmd === 'cheer') op('cheer', { i: +a })
    else if (cmd === 'option') op('option', { key: a, i: +b })
    else if (cmd === 'invite') op('invite', { id: a })
    else if (cmd === 'roster') { looking = true; op('roster') }
    else if (cmd === 'link') copy(m)
    else if (cmd === 'brag') brag(gameBrag(rules[m.game].title), net)
    else op(cmd)
    painted = null
    paint()
  }
  function copy(m) {
    const to = new URL(location.pathname, location.origin)
    to.searchParams.set('room', net.room)
    to.searchParams.set('match', m.code)
    const show = () => window.prompt('Copy this link', to.href)
    if (navigator.clipboard) navigator.clipboard.writeText(to.href).then(() => toast('Link copied. Whoever opens it lands in this game.'), show)
    else show()
  }
  function picker() {
    const list = (state.matches || []).map((r) => {
      const full = r.phase === 'play' || r.taken >= r.max
      return `<li><b>${rules[r.game].title}</b><span>${escape(r.host)} · ${r.phase === 'play' ? 'playing now' : r.taken + ' of ' + r.max + ' in'}</span>${full ? button('watch:' + r.code, 'Watch') : button('join:' + r.code, 'Join', 'hot')}</li>`
    }).join('')
    return `<header><h2>Mini games</h2>${button('close', '×', 'x')}</header>
      ${list ? `<ul class="live">${list}</ul>` : ''}
      <div class="cards">${Object.values(rules).map((g) => `<article style="--tint:${g.tint}"><div class="art">${art[g.id] || ''}</div><h3>${g.title}</h3><p>${g.blurb}</p>
      <div class="row">${button('solo:' + g.id, 'Play bots')}${net?.online ? button('create:' + g.id, 'Play friends', 'hot') : ''}</div></article>`).join('')}</div>`
  }
  const face = (s) => `<i class="face" style="--c:${hex(colors[s.style.outfit ?? s.style.look] || 0xffffff)}">${escape(s.name[0] || '?')}</i>`
  const said = { waiting: 'has been asked', no: 'said not now', busy: 'is busy right now', gone: 'left the campus', quiet: 'did not answer' }
  function asked(m) {
    return m.asked.map((q) => `<div class="guest ${q.state}"><b>${escape(q.name)}</b><span>${said[q.state]}${q.state === 'waiting' ? `, ${Math.max(0, Math.ceil(q.until - state.time))} s` : ''}</span>${['busy', 'quiet'].includes(q.state) ? button('again?:' + q.id, 'Ask again') : ''}</div>`).join('')
  }
  // One rival, one question. Nobody is left staring at a Cancel button.
  function duel(m) {
    const waiting = m.asked.some((q) => q.state === 'waiting')
    return `<header><h2>${rules[m.game].title}</h2>${button('leave', 'Leave', 'x')}</header><p class="rule">${plain(rules[m.game].how)}</p>
      <div class="invite">${asked(m)}</div>
      ${m.host === state.me.id ? button('start', waiting ? 'Start with a bot instead' : 'Play a bot', waiting ? 'big' : 'hot big') + `<div class="row">${button('open', m.open ? 'Listed for campus' : 'Let anyone join')}${button('link', 'Copy invite link')}</div>` : ''}
      ${waiting ? '<p class="fine">It starts the moment they accept.</p>' : ''}`
  }
  function lobby(m) {
    if (m.duel && m.seats.length < 2) return duel(m)
    const g = rules[m.game], host = m.host === state.me.id, seated = m.you >= 0
    const empty = Math.max(0, g.seats[1] - m.seats.length)
    return `<header><h2>${g.title}</h2>${button('leave', 'Leave', 'x')}</header><p class="rule">${plain(g.how)}</p>
      <ol class="seats">${m.seats.map((s) => `<li>${face(s)}<b>${escape(s.name)}</b><span>${s.bot ? 'Bot' : s.id === m.host ? 'Host' : 'Ready'}</span></li>`).join('')}${'<li class="empty"><i class="face">+</i><b>Open seat</b></li>'.repeat(empty)}</ol>
      ${host ? (g.options || []).map((o) => `<div class="opt"><span>${o.label}</span>${o.values.map((v, i) => button(`option:${o.key}:${i}`, v, m.options[o.key] === i ? 'on' : '')).join('')}</div>`).join('') : ''}
      ${host ? `<div class="row">${empty ? button('bot', 'Add bot') : ''}${m.seats.some((s) => s.bot) ? button('unbot', 'Remove bot') : ''}${button('open', m.open ? 'Listed for campus' : 'Invite only')}</div>` : ''}
      ${net?.online ? `<div class="invite"><div class="row">${button('link', 'Copy invite link')}${button('roster', 'Who’s online?')}</div>${asked(m)}${roster.filter((q) => !m.asked.some((a) => a.id === q.id)).map((q) => `<div class="guest"><b>${escape(q.name)}</b>${q.busy ? '<span>busy</span>' : ''}${button('invite:' + q.id, 'Invite')}</div>`).join('')}</div>` : ''}
      ${host ? button('start', 'Start', 'hot big') : seated ? '<p class="wait">Waiting for the host to start</p>' : button('sit', 'Take a seat', 'hot big')}
      <p class="fine">Bots fill any seat still open${g.even ? ' and even up the teams' : ''}.</p>`
  }
  function results(m) {
    const r = m.result, seated = m.you >= 0, asked = m.again.includes(state.me.id)
    return `<div class="verdict"><small>${rules[m.game].title}</small><h2>${escape(r.headline)}</h2><p>${escape(r.sub || '')}</p></div>
      <ol class="places">${r.places.map((p) => { const s = m.seats[p.seat]; return s ? `<li class="${r.winners.includes(p.seat) ? 'won' : ''} ${p.seat === m.you ? 'me' : ''}">${face(s)}<b>${escape(s.name)}</b><span>${escape(p.label)}</span><em>${s.wins ? s.wins + (s.wins === 1 ? ' win' : ' wins') : ''}</em></li>` : '' }).join('')}</ol>
      ${seated ? button('again', asked ? 'Waiting for the others…' : 'Rematch', 'hot big') : button('sit', 'Take a seat', 'hot big')}
      <div class="row">${seated && r.winners.includes(m.you) ? button('brag', 'Share the win') : ''}${button('leave', 'Back to campus')}</div>`
  }
  function paint() {
    if (!state) return
    const m = state.match
    let html = ''
    if (quitting) html = `<header><h2>Leave the game?</h2></header><p class="rule">${m?.you >= 0 ? 'A bot takes your seat. Come back to this room before it ends and the seat is yours again.' : 'You can come back and watch any time.'}</p><div class="row">${button('stay', 'Keep playing', 'hot')}${button('leave', 'Leave')}</div>`
    else if (m?.phase === 'lobby') html = lobby(m)
    else if (m?.phase === 'done' && m.result) html = results(m)
    else if (!m && !shut) html = picker()
    if (html === painted) return
    painted = html
    layer.panel.hidden = !html
    layer.panel.innerHTML = html
    layer.panel.className = quitting ? 'small' : m?.phase === 'done' ? 'done' : m ? 'lobby' : 'pick'
    if (html && panel !== layer.panel.className) layer.panel.scrollTop = 0
    panel = layer.panel.className
  }
  function seats(m, now) {
    const talking = new Set(state.players.filter((q) => q.speaking).map((q) => q.id))
    if (state.me.speaking) talking.add(state.me.id)
    const html = m.phase === 'play' ? m.seats.map((s, i) => `<div class="${i === m.turn?.seat ? 'turn' : ''} ${i === m.you ? 'me' : ''} ${talking.has(s.id) ? 'talk' : ''}">${face(s)}<b>${escape(s.name)}${s.away ? ' (bot)' : ''}</b><strong>${escape(state.play?.score?.[i] ?? '')}</strong></div>`).join('') + (m.watchers.length ? `<small>${m.watchers.length} watching</small>` : '') + button('quit', '×', 'x') : ''
    if (html !== chips) layer.seats.innerHTML = chips = html
    const until = m.phase === 'done' ? m.againAt : m.turn?.until, left = until ? Math.ceil(until - now) : 99
    const text = m.phase === 'done' && until ? 'Next round in ' + Math.max(0, left) : left <= 8 && m.phase === 'play' ? String(Math.max(0, left)) : ''
    if (layer.count.textContent !== text) {
      layer.count.textContent = text
      if (text && m.turn?.seat === m.you && left <= 5) sfx.tick()
    }
  }
  function event(e) {
    if (e.kind === 'cheer') {
      const bit = document.createElement('span')
      bit.textContent = CHEERS[e.i]
      bit.style.left = 12 + Math.random() * 76 + '%'
      bit.style.setProperty('--tilt', Math.random() * 50 - 25 + 'deg')
      layer.float.append(bit)
      setTimeout(() => bit.remove(), 2200)
      if (e.i === 4) sfx.splash()
      else sfx.tone(500 + e.i * 90, { d: 0.08, v: 0.03, type: 'triangle' })
    }
    const s = state.match.seats[e.seat]
    if (e.kind === 'left' && s) toast(s.name + ' left. A bot is holding the seat.')
    if (e.kind === 'back' && s) toast(s.name + ' is back.')
  }
  // Campus remembers a lost mog-off for a few minutes.
  function jeer(bubbles) {
    const t = performance.now() / 1000
    if (t > shamed || t < nextJeer || state.match) return
    const near = state.npcs.filter((q) => dist(q, state.me) < 6).sort((a, b) => dist(a, state.me) - dist(b, state.me))[0]
    if (!near) return
    nextJeer = t + 13 + Math.random() * 9
    bubbles.set(near.id, { text: gossip[(Math.random() * gossip.length) | 0], end: t + 5 })
  }
  function popup() {
    const i = invites[0], html = i && !state.match ? `<span><b>${escape(i.from)}</b> ${i.duel ? 'challenges you to' : i.kind === 'invite' ? 'wants you in' : 'opened'} ${rules[i.game].title}</span>${button('join:' + i.code, 'Join', 'hot')}${button('refuse', 'Not now')}` : ''
    if (layer.invite.innerHTML !== html) { layer.invite.innerHTML = html; layer.invite.hidden = !html }
  }
  return {
    open,
    // For the phone and anything else outside this panel. Works at any distance on the same campus.
    challenge(id, game) {
      if (!scene3) return toast('Mini games need WebGL 2, which this browser does not have.')
      shut = true
      op('challenge', { id, game })
    },
    games: Object.values(rules).map(({ id, title, blurb, tint, seats }) => ({ id, title, blurb, tint, seats })),
    menu(s, n) {
      if (!scene3) return toast('Mini games need WebGL 2, which this browser does not have.')
      state = s; net = n
      build()
      giveBack = returnFocus()
      shut = false
      painted = null
      paint()
    },
    message(m) {
      if (m.kind === 'roster') { roster = m.list; if (looking && !m.list.length) toast('Nobody else to invite right now. Send them the link.'); looking = false; painted = null; paint(); return }
      if (!scene3 || !rules[m.game]) return
      build()
      invites = [m, ...invites.filter((i) => i.code !== m.code)].slice(0, 3)
      sfx.tone(880, { d: 0.12 }); sfx.tone(1175, { at: 0.12, d: 0.2 })
      const mine = invites[0]
      setTimeout(() => { invites = invites.filter((i) => i !== mine) }, m.kind === 'invite' ? (m.seconds || 30) * 1000 : 9000)
    },
    key(e) {
      if (!layer || !state) return false
      const m = state.match
      if (!m) {
        if (shut) return false
        if (e.code === 'Escape' || e.code === 'KeyG') go('close')
        return true
      }
      if (['KeyV', 'KeyM'].includes(e.code)) return false
      if (e.repeat) return true
      if (e.code === 'Escape') { if (m.phase === 'play') { quitting = !quitting; paint() } else go('leave'); return true }
      if (e.code === 'KeyH') { document.body.classList.toggle('clean', (cleanView = !cleanView)); if (cleanView) toast('Camera mode. H brings the menus back.'); return true }
      if (/^Digit[1-6]$/.test(e.code)) return go('cheer:' + (+e.code.at(-1) - 1)), true
      if (m.phase === 'done' && (e.code === 'Space' || e.code === 'KeyR')) { e.preventDefault(); if (m.you >= 0) go('again'); return true }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault()
      held.add(e.code)
      if (playing()) scene3.arcade.current?.key?.(e.code, true)
      return true
    },
    keyup(e) {
      if (held.delete(e.code)) scene3?.arcade.current?.key?.(e.code, false)
    },
    frame(s, n, bubbles) {
      state = s; net = n
      const m = s.match
      if (m && !scene3) return void (m !== last && op('leave'), last = m)
      if (m || layer) build()
      if (!layer) return
      document.body.classList.toggle('gaming', !!m)
      if (m?.phase === 'done' && last?.phase === 'play' && m.game === 'mogoff' && m.you >= 0) {
        shamed = m.result.winners.includes(m.you) ? 0 : performance.now() / 1000 + 240
        nextJeer = 0
      }
      if (!m && last) {
        cleanView = quitting = false
        held.clear()
        document.body.classList.remove('clean')
        layer.seats.innerHTML = layer.count.textContent = chips = ''
        roster = []
      }
      if (m && !last && !roster.length && n.online && m.phase === 'lobby') op('roster')
      if (m) { shut = true; seats(m, s.time) }
      last = m
      paint()
      popup()
      jeer(bubbles)
    },
  }
}
