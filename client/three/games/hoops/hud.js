import game from '../../../core/games/hoops.js'
import { acts, active, GREEN, POINTS, meter, performer, winding } from '../../../core/games/hoops/timing.js'

// Little silhouettes match the eight stage props, including on systems without emoji fonts.
const icons = [
  '<path fill="#7dda6d" d="M14 34V22Q3 22 3 14V9a3 3 0 0 1 6 0v5q0 3 5 3V8a5 5 0 0 1 10 0v13q5 0 5-3v-5a3 3 0 0 1 6 0v6q0 8-11 8v7z"/><circle fill="#ff7194" cx="22" cy="5" r="4"/><path d="M16 12h1m4 0h1" stroke="#292039" stroke-width="3"/>',
  '<path fill="#fff5db" d="M5 7l22-4 5 3v25L9 35l-4-4z"/><path fill="#9b89ff" d="M5 5l22-3v25L5 31z"/><path fill="#5742b4" d="M5 5l5-1v26l-5 1z"/><path stroke="#ffd446" stroke-width="3" d="M13 11l11-2m-11 7l9-2"/>',
  '<ellipse cx="19" cy="21" rx="14" ry="13" fill="#e09650"/><path fill="#9c84fa" d="M1 7L19 1l18 6-18 6z"/><g fill="#fffbec"><circle cx="13" cy="20" r="6"/><circle cx="25" cy="20" r="6"/></g><path stroke="#302039" stroke-width="5" d="M12 20h2m10 0h2"/><path fill="#ffcb29" d="M16 25h6l-3 5z"/>',
  '<path fill="#ffcf33" d="M2 15q8 6 15 3a9 9 0 1 1 13 1Q33 33 17 33 3 33 2 15"/><path fill="#ff6731" d="M29 13l9 4-9 3z"/><circle cx="25" cy="12" r="2.3" fill="#251834"/><path fill="#fff5cf" d="M10 22q6 12 13 0z"/>',
  '<path stroke="#70ded0" stroke-width="4" fill="none" d="M17 16h13q8 0 4-6t-6 1M16 23h12q7 0 2 7t-5-1"/><circle fill="#ff873e" cx="11" cy="20" r="10"/><circle fill="#3d284c" cx="11" cy="20" r="5"/><path fill="#fff6d8" d="M16 8h8v22h-8z"/>',
  '<circle cx="19" cy="20" r="11" stroke="#e3884c" stroke-width="11" fill="none"/><circle cx="19" cy="17" r="11" stroke="#ff8bbb" stroke-width="10" fill="none"/><path stroke="#fff6b6" stroke-width="3" d="M11 10l4 2m8-7l3 3m-9 18l5 3m6-10l4-2"/>',
  '<path fill="#96eba8" d="M16 17L8 34h22l-8-17z"/><circle cx="19" cy="13" r="10" fill="#46d5cb"/><ellipse fill="#ae83ff" cx="19" cy="17" rx="18" ry="6"/><path stroke="#ffeb7d" stroke-width="3" d="M7 17h4m6 0h4m6 0h4"/>',
  '<path fill="#ffba30" d="M2 14Q1 1 14 3zm34 0Q37 1 24 3z"/><circle cx="19" cy="20" r="13" stroke="#f55d53" stroke-width="4" fill="#fff6db"/><path stroke="#39213e" stroke-width="3" fill="none" d="M19 11v10l6 3"/>',
]
const css = `
.hoops{position:absolute;inset:0;font-weight:800;line-height:1.2;color:var(--cream);--ink:#1e152ef5;--rim:#f8dbfb38;--lime:#67f2ad}
.hoops .ticket,.hoops .desk,.hoops .line,.hoops .verdict span{background:var(--ink);box-shadow:0 5px 16px #180f2838;border:1px solid var(--rim)}
#arcade:has(.hoops) #arcade-seats small{background:#17101fd9;border-radius:12px;padding:5px 9px;white-space:nowrap}
.hoops .info{position:absolute;top:max(16px,env(safe-area-inset-top));left:max(18px,env(safe-area-inset-left))}
.hoops .ticket{display:flex;align-items:center;gap:11px;border-radius:14px;padding:10px 14px}
.hoops .ticket strong{color:var(--gold);text-transform:uppercase;letter-spacing:.055em;font-size:15px}
.hoops .ticket span{font-size:14px}
.hoops .levels{display:flex;align-items:center;background:#21152ee8;border-radius:12px;padding:5px 6px 5px 10px;margin-top:6px;gap:2px;font-size:12px;pointer-events:auto}
.hoops .levels span{margin-right:6px}
#arcade .hoops .levels button{min-height:30px;padding:6px 10px;border-radius:8px;background:none;box-shadow:none;color:#fff4de}
#arcade .hoops .levels [aria-pressed=true]{background:var(--mint);color:#102a2b}
.hoops .dock{position:absolute;left:50%;transform:translateX(-50%);bottom:max(24px,env(safe-area-inset-bottom));width:min(466px,94vw);text-align:center}
.hoops .line{position:absolute;right:14px;top:67px;max-width:36vw;display:inline-block;padding:7px 12px;border-radius:12px;font-size:14px;margin-bottom:7px;color:#fff4d6}
.hoops .line b{color:var(--gold)}
.hoops .desk{padding:15px 19px 13px;border-radius:20px}
.hoops .cue{display:flex;align-items:center;gap:8px;font-size:19px}
.hoops .cue span{color:var(--gold);text-transform:uppercase;font-size:13px;letter-spacing:.06em;margin-right:auto}
.hoops .cue small{font-size:13px;color:#ded1e9}
.hoops .cue b{min-width:0;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.hoops .cue span,.hoops .cue small{flex-shrink:0}
.hoops .dial{height:23px;position:relative;margin:16px 4px 10px;border-radius:5px;background:linear-gradient(90deg,#ef6956,#ffbe52 38%,#ffbe52 62%,#ef6956);box-shadow:0 0 0 3px #120e20}
.hoops .dial:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,#36132552 0 2px,transparent 2px 5%)}
.hoops .dial i{position:absolute;left:50%;height:100%;transform:translateX(-50%);background:var(--lime);border-inline:3px solid #125952}
.hoops .dial i:after{content:"";position:absolute;width:3px;inset:0 auto 0 50%;background:#168771}
.hoops .dial b{position:absolute;top:-5px;bottom:-5px;width:9px;border-radius:5px;background:white;border:2px solid #291833;transform:translateX(-50%);box-shadow:0 1px 3px #150226aa}
.hoops .dial b:before{content:"";position:absolute;border:7px solid transparent;border-top-color:white;top:-6px;left:50%;transform:translateX(-50%)}
.hoops .labels{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#decfe9}
.hoops .labels strong{font-size:15px;color:var(--lime)}
.hoops[data-role=watch] .dock,.hoops[data-role=defend] .dock{width:min(630px,94vw)}
.hoops .deck{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;pointer-events:auto;margin:10px 0}
#arcade .hoops .deck button{position:relative;flex-direction:column;gap:0;white-space:nowrap;font-size:11px;padding:5px 0 6px;border:2px solid transparent;background:#443157;min-width:0}
.hoops .deck svg{display:block;width:33px;height:33px;margin:0 auto 4px}
#arcade .hoops .deck [aria-pressed=true]{background:#65416b;border-color:var(--gold);color:#ffe393}
#arcade .hoops .deck button:disabled{opacity:.64;cursor:default;color:#ffca60}
.hoops .deck button:disabled svg{opacity:.35}
.hoops .deck button em{position:absolute;top:11px;left:0;right:0;color:#fff;font:900 16px/1.2 Arial;text-shadow:0 1px 3px #111}
.hoops .controls{display:flex;align-items:center;gap:14px}
.hoops .controls small{flex:1;text-align:left;font-size:13px;color:var(--muted)}
#arcade .hoops .controls button{pointer-events:auto;touch-action:manipulation;background:var(--gold);color:#24172d;min-width:42%;font-size:16px}
#arcade .hoops .controls button:disabled{pointer-events:none;background:#513b65;color:#ddd0f4}
.hoops .audience .cue{font-size:16px}
.hoops .audience .dial{height:9px;margin-block:12px}
.hoops .audience .dial b:before{display:none}
.hoops .verdict{text-align:center}
.hoops .verdict strong{display:block;font:900 clamp(32px,4.9vw,58px)/1 "Arial Rounded MT Bold","Trebuchet MS",Arial,sans-serif;letter-spacing:-.03em;color:var(--gold);paint-order:stroke fill;-webkit-text-stroke:7px #24142e;text-shadow:0 6px 0 #24142e,0 12px 28px #15102d80}
.hoops .verdict span{display:inline-block;margin-top:10px;padding:8px 15px;font-size:16px;border-radius:10px}
.hoops .verdict.replay strong{color:#fff3de}
.hoops .verdict.bonus strong{color:var(--lime)}
.clean #arcade .hoops *{pointer-events:none}
@media(max-width:1059px),(pointer:coarse){
  .hoops .dock{bottom:max(77px,calc(env(safe-area-inset-bottom) + 65px))}
  .hoops .info{top:64px;left:12px}
  .hoops .ticket{padding:7px 10px;gap:8px}
  .hoops .ticket strong,.hoops .ticket span{font-size:12px}
  .hoops .levels{padding:3px 5px;font-size:11px}
  #arcade .hoops .levels button{padding:5px 7px}
}
@media(max-width:940px){
  .hoops .line{top:106px;text-align:center;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:90vw}
}
@media(max-width:720px){
  .hoops .line{top:148px;max-width:72vw}
  #arcade:has(.hoops) #arcade-cheers{top:min(37%,calc(100dvh - 424px))}
  #arcade:has(.hoops) #arcade-cheers button{min-height:34px;width:34px}
  .hoops .desk{padding:10px 12px;border-radius:15px}
  .hoops .cue,.hoops .audience .cue{font-size:15px}
  .hoops .cue small,.hoops .cue span,.hoops .labels,.hoops .controls small{font-size:11px}
  .hoops .labels strong,.hoops .line{font-size:12px}
  .hoops .deck{grid-template-columns:repeat(4,1fr);gap:4px}
  #arcade .hoops .deck button{font-size:10px;padding:3px 0}
  .hoops .deck svg{width:25px;height:25px;margin-bottom:1px}
  .hoops .controls{gap:6px}
  #arcade .hoops .controls button{font-size:14px;padding:8px}
  .hoops .info{max-width:75vw}
  #arcade:has(.hoops) #arcade-count{left:auto;right:12px;transform:none;top:66px}
}
@media(max-height:684px) and (max-width:720px){
  #arcade:has(.hoops) #arcade-cheers{top:60px;transform:none;flex-direction:column;gap:2px}
  #arcade:has(.hoops) #arcade-count{right:59px}
}
@media(max-height:565px) and (orientation:landscape){
  .hoops .dock{bottom:9px;max-width:63vw;left:54%}
  .hoops .desk{padding:7px 12px}
  .hoops .info{top:7px;left:7px}
  .hoops .ticket{display:grid;gap:3px}
  .hoops .levels{display:grid;width:74px;text-align:center}
  .hoops .deck{grid-template-columns:repeat(8,1fr);margin:5px 0;gap:3px}
  #arcade .hoops .deck button{font-size:9px;padding:1px 0}
  .hoops .deck svg{width:23px;height:23px;margin:0 auto}
  .hoops .audience .dial{margin:6px 0}
  .hoops .cue small,.hoops .audience .cue,.hoops .controls small{font-size:11px}
  .hoops .line{font-size:10px;padding:4px 7px;top:54px}
  #arcade .hoops .controls button{min-height:32px;font-size:12px;padding:6px}
}
@media(prefers-reduced-motion:reduce){#arcade .hoops button{transition:none;transform:none}}
`

const set = (el, v) => { if (el.textContent !== v) el.textContent = v }
const toggle = (el, visible) => { if (el.hidden !== !visible) el.hidden = !visible }
const pressed = (el, on) => { if (el.ariaPressed !== String(on)) el.ariaPressed = String(on) }
export function hud(kit) {
  const root = document.createElement('div')
  root.className = 'hoops'
  root.innerHTML = `<style>${css}</style>
    <div class="info"><div class="ticket"><strong></strong><span></span></div>
      <div class="levels"><span>Bot</span>${game.options[0].values.map((v, i) => `<button type="button" data-level="${i}">${v}</button>`).join('')}</div>
    </div>
    <div class="line" role="status"><b></b> <span></span></div>
    <div class="dock">
      <div class="desk">
        <div class="cue"><span></span><b></b><small></small></div>
        <div class="dial"><i style="width:${GREEN * 100}%"></i><b></b></div>
        <div class="labels"><span></span><strong></strong><span></span></div>
        <div class="pick">
          <div class="deck">${acts.map((a, i) => `<button type="button" data-act="${i}" title="${a.name} · ${a.cool}s cooldown"><svg viewBox="0 0 38 38" aria-hidden="true">${icons[i]}</svg>${a.name}<em></em></button>`).join('')}</div>
          <div class="controls"><small></small><button type="button" data-open>Open curtain</button></div>
        </div>
      </div>
      <div class="verdict" role="status"><strong></strong><span></span></div>
    </div>`
  kit.hud.append(root)
  const $ = (s) => root.querySelector(s), tiles = [...root.querySelectorAll('[data-act]')], levels = [...root.querySelectorAll('[data-level]')]
  const desk = $('.desk'), label = $('.labels'), pick = $('.pick'), tip = $('.controls small'), open = $('[data-open]'), needle = $('.dial b')
  const info = $('.ticket strong'), note = $('.ticket span'), headline = $('.cue span'), cue = $('.cue b'), help = $('.cue small')
  const line = $('.line'), verdict = $('.verdict'), bot = $('.levels'), touch = matchMedia('(pointer:coarse)')
  let selected = 0, last, sent = -Infinity, current
  const choose = (i) => {
    if (tiles[i].disabled) return
    selected = i
    kit.sfx.tick()
  }
  tiles.forEach((el, i) => { el.onclick = () => choose(i) })
  levels.forEach((el, i) => { el.onclick = () => kit.act('level', { id: current.play.id, i }) })
  open.onclick = tap
  function tap() {
    if (!current) return
    const { play: p, me, now, match } = current
    if (match.phase !== 'play' || !winding(p) || now - sent < 0.18) return
    if (me === p.seat) kit.act(p.phase, { id: p.id, at: now })
    else if (!pick.hidden && !open.disabled && !tiles[selected].disabled) kit.act('distract', { id: p.id, i: selected })
    else return
    sent = now
    kit.sfx.tick()
  }
  function key(code, down) {
    if (!down) return
    if (code === 'Space') return tap()
    if (!current || pick.hidden || desk.hidden) return
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 4, ArrowUp: -4 }[code]
    if (delta) choose((selected + delta + tiles.length) % tiles.length)
  }

  function frame(f, replay) {
    const { play: p, me, match, state } = f
    // The smoothed stage clock can drift ahead when a busy tab resumes.
    // Use one bounded time for both the visible needle and the tap. The bound sits
    // past the next snapshot, or the needle would stop and jump on every one.
    const now = Math.min(f.now, state.time + 0.06)
    current = { play: p, me, match, now }
    toggle(root, match.phase === 'play')
    if (root.hidden) return
    const mine = me === p.seat, by = performer(me, state.me.id), aim = p.phase === 'aim', live = winding(p)
    const role = mine ? 'shoot' : me < 0 ? 'watch' : 'defend'
    const spent = p.shows.some((a) => a.by === by), name = match.seats[p.seat].name
    if (last !== p.id) {
      last = p.id
      sent = -Infinity
      if (p.ready[by]?.[selected] > now) selected = acts.findIndex((_, i) => !(p.ready[by][i] > now))
      if (selected < 0) selected = 0
    }
    const props = { phase: p.phase, role, shot: p.number, round: match.rounds, shows: p.shows.length }
    for (const [k, v] of Object.entries(props)) if (root.dataset[k] !== String(v)) root.dataset[k] = v
    set(info, p.overtime ? 'Sudden death ' + (p.round - 5) : 'Shot ' + p.round + ' / 5')
    set(note, p.streak[p.seat] ? 'Streak ×' + p.streak[p.seat] : p.makes[p.seat] + ' made')
    toggle(bot, live && mine && match.seats[1 - me].bot)
    if (!bot.hidden) levels.forEach((el, i) => pressed(el, i === match.options.level))
    toggle(desk, live)
    toggle(verdict, !live && p.points != null)
    const a = p.shows.findLast((q) => active(q, now))
    toggle(line, !!a && verdict.hidden)
    if (!line.hidden) {
      const who = a.by[0] === 'w' ? match.watchers.find((w) => 'w' + w.id === a.by) : match.seats[+a.by[1]]
      set(line.firstElementChild, (who?.name || 'The crowd') + ' ·')
      set(line.lastElementChild, acts[a.i].line)
    }
    if (live) {
      desk.classList.toggle('audience', !mine)
      toggle(label, mine)
      toggle(pick, !mine && !(spent && a))
      set(headline, mine ? 'Your shot' : me < 0 ? 'Watching' : 'Your curtain')
      set(cue, mine ? aim ? 'Lock aim' : 'Set power' : name + ' · ' + (aim ? 'Aim' : 'Power'))
      set(help, mine ? aim ? '1 of 2' : '2 of 2' : spent ? 'Opened' : 'Pick an act')
      needle.style.left = (50 + 50 * meter(p, now)).toFixed(2) + '%'
      if (mine) {
        set(label.firstElementChild, aim ? 'Left' : 'Short')
        set(label.lastElementChild, aim ? 'Right' : 'Long')
        set(label.children[1], touch.matches ? 'Tap in green' : 'Click or Space in green')
      } else if (!pick.hidden) {
        tiles.forEach((el, i) => {
          const left = Math.ceil((p.ready[by]?.[i] || 0) - now)
          if (el.disabled !== (left > 0)) el.disabled = left > 0
          set(el.lastElementChild, left > 0 ? left + 's' : '')
          pressed(el, i === selected)
        })
        open.disabled = spent || tiles[selected].disabled
        set(open, spent ? 'Curtain used' : 'Open curtain')
        set(tip, spent ? 'One reveal per shot. Pick your next act.' : acts[selected].name + ' · ' + acts[selected].cool + 's cooldown')
      }
    } else if (!verdict.hidden) {
      const s = p.shot, bonus = p.points > POINTS.basket
      const steal = p.steal ? match.seats[1 - p.seat].name + '  +' + p.steal + '  ·  ' : ''
      const big = replay ? 'Air mail replay' : bonus ? 'Curtain streak ×' + p.streak[p.seat] + '!'
        : p.points ? s.rim ? 'Rattled in!' : 'Swish!' : s.rim ? 'Rim out' : 'Air ball!'
      const sub = replay ? steal + ['Next stop, the parking lot.', 'That pass was for the moon.', 'The rim marked you absent.'][p.number % 3]
        : p.points ? name + '  +' + POINTS.basket + (bonus ? '  ·  Curtain bonus +' + (p.points - POINTS.basket) : ' points')
          : steal + (Math.abs(p.aim) > Math.abs(s.power) ? p.aim < 0 ? 'Wide left' : 'Wide right' : s.power < 0 ? 'A little short' : 'Too much power')
      verdict.className = 'verdict' + (replay ? ' replay' : bonus ? ' bonus' : '')
      set(verdict.firstElementChild, big)
      set(verdict.lastElementChild, sub)
    }
  }
  return { key, frame, tap }
}
