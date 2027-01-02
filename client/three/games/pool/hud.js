import { D, R, X, Z, pockets, target, legal, guide, names, level, group } from '../../../core/games/pool/table.js'
import { tint } from './pieces.js'

const css = `
.pool{position:absolute;inset:0;font-weight:800;color:#fff2dc;overflow:hidden;--panel:#19152aed;--yellow:#ffcd53;--ice:#71f5cd}
.pool [hidden],#arcade .pool[hidden],#arcade .pool [hidden],#arcade-hud:has(.pool:not([hidden]))~#arcade-count{display:none!important}
body.gaming:has(.pool) #arcade-panel.lobby{max-height:min(84dvh,calc(100dvh - 130px))}
body.gaming:has(.pool[hidden]) #comms{bottom:10px}
body.gaming:has(.pool) #arcade-panel.done{bottom:max(64px,calc(env(safe-area-inset-bottom) + 58px))}
.pool .rail,.pool .dock,.pool .note,.pool .help,.pool .level{position:absolute;display:flex;align-items:center;background:var(--panel);border:1px solid #ffe3a52e;box-shadow:0 4px 12px #19091838;border-radius:20px}
.pool .rail,.pool .dock,.pool .note,.pool .help{left:50%;transform:translateX(-50%);width:max-content;max-width:96vw}
.pool .rail{top:calc(max(10px,env(safe-area-inset-top)) + 47px);gap:10px;font-size:14px;padding:5px 12px;min-height:32px}
.pool .rail strong{max-width:30vw;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;color:var(--yellow)}
.pool .rail small{font-size:14px;line-height:1.1;font-variant-numeric:tabular-nums;color:var(--ice)}
.pool .rail .late{color:#ff795b}
.pool .targets{display:flex;gap:3px}
.pool .targets i{display:grid;place-items:center;background:var(--ball);height:19px;width:19px;box-shadow:inset 0 -2px 1px #0006,inset 0 1px 1px #fff7;border-radius:50%}
.pool .targets .stripe{background:linear-gradient(#fff5dc 21%,var(--ball) 21% 79%,#fff5dc 79%)}
.pool .targets b{display:grid;place-items:center;font:900 9px Arial,sans-serif;color:#161127;background:#fffaee;width:11px;height:11px;border-radius:50%}
.pool .level{left:16px;top:14px;gap:7px;padding:3px 10px;font-size:13px;pointer-events:auto}
.pool select{color:var(--yellow);background:#231935;border:0;font:inherit;cursor:pointer;min-height:30px}
.pool .help{font-size:14px;gap:12px;min-height:32px;bottom:90px;padding:5px 12px;text-align:center}
.pool .help:has(button:not([hidden])){padding:3px 4px 3px 12px}
#arcade .pool .place{min-height:34px;pointer-events:auto;color:#182335;background:var(--ice);padding:5px 10px;border-radius:16px;font-size:14px;white-space:nowrap}
.pool .dock{bottom:max(16px,env(safe-area-inset-bottom));padding:7px 10px;gap:10px;pointer-events:auto}
.clean .pool *{pointer-events:none!important}
.pool .dock label{font-size:11px;letter-spacing:.05em;text-transform:uppercase;display:block;width:clamp(120px,18vw,208px)}
.pool .dock label b{float:right;color:var(--yellow);font-variant-numeric:tabular-nums}
.pool .dock input{display:block;appearance:none;cursor:pointer;background:transparent;width:100%;margin:0;height:28px;padding:0;accent-color:var(--yellow);touch-action:none}
.pool .dock input::-webkit-slider-runnable-track{height:10px;border-radius:9px;background:linear-gradient(to right,#54e3bd,#ffdb60 65%,#ff734c);box-shadow:0 0 0 2px #0c0c20}
.pool .dock input::-webkit-slider-thumb{appearance:none;width:13px;height:24px;border:2px solid #141324;background:#fff7db;border-radius:6px;margin-top:-7px}
#arcade .pool .spin{width:44px;height:44px;min-height:44px;flex:none;position:relative;border-radius:50%;background:radial-gradient(circle at 36% 24%,#fff,#f9e9cc 56%,#9984a6);padding:0;touch-action:none;cursor:crosshair}
.pool .spin::before,.pool .spin::after{content:"";position:absolute;left:50%;top:8%;height:84%;width:1px;background:#32254952}
.pool .spin::after{transform:rotate(90deg)}
.pool .spin i{position:absolute;background:#f04837;box-shadow:0 0 0 1px #fff;transform:translate(-50%,-50%);width:10px;height:10px;border-radius:50%;z-index:1}
#arcade .pool .nudge{font-size:23px;font-family:Arial,sans-serif;padding:0;width:34px;touch-action:none}
#arcade .pool .shoot{background:var(--yellow);font-size:17px;color:#291526;min-height:44px;padding:7px 20px}
#arcade .pool button:disabled{opacity:.58;cursor:default}
.pool .note{top:calc(max(10px,env(safe-area-inset-top)) + 86px);display:block;text-align:center;max-width:85vw;padding:8px 18px;border-radius:14px;animation:pool-note .23s ease-out}
.pool .note b{font-size:clamp(18px,3.1vw,32px);color:var(--yellow);display:block;line-height:1.08}
.pool .note span{font-size:14px}
@keyframes pool-note{from{opacity:0;transform:translate(-50%,-12px) scale(.93)}}
.pool .guide{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 1px 1px #00161e66)}
#arcade .pool .call{position:absolute;pointer-events:auto;transform:translate(-50%,-50%);padding:0;min-height:38px;width:38px;height:38px;border-radius:50%;font-size:14px;background:#1a172d88;box-shadow:0 0 0 2px #ffdb6b;color:#fff1af}
#arcade .pool .call.chosen{background:var(--yellow);color:#201629;box-shadow:0 0 0 3px #fff,0 0 28px 6px #ffc6329c}
#arcade .pool .call:disabled{opacity:1;pointer-events:none}
body.gaming:has(.pool:not([hidden])) #comms span{display:none}
body.gaming:has(.pool:not([hidden])) #comms{bottom:22px;right:13px;left:auto}
@media(max-width:1040px){
  body.gaming:has(.pool:not([hidden])) #comms{bottom:8px;left:8px;right:auto}
  .pool .dock{bottom:55px}
  .pool .help{bottom:126px}
  .pool .level{top:auto;bottom:8px;right:10px;left:auto;z-index:1}
}
@media(max-width:610px){
  .pool .rail{font-size:12px;gap:6px;max-width:99vw;padding:6px 9px}
  .pool .targets{gap:2px}.pool .targets i{width:16px;height:16px}.pool .targets b{width:10px;height:10px;font-size:8px}
  .pool .rail strong{max-width:30vw;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.1}
  .pool .dock{gap:6px;padding:6px 8px;width:96vw;max-width:420px;justify-content:center}
  #arcade .pool .shoot{font-size:15px;padding:7px 11px}
  .pool .dock label{flex:1;width:auto;min-width:65px}
  .pool .help{font-size:12px;bottom:120px;gap:7px}
  .pool .level{padding:2px 6px;gap:2px;font-size:12px}
  .pool .note span{font-size:12px}
  #arcade .pool .call{width:33px;height:33px;min-height:33px}
  body.gaming:has(.pool:not([hidden])) #comms{gap:3px}
  body.gaming:has(.pool:not([hidden])) #campus{max-width:28vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
}
@media(max-height:550px) and (min-width:611px){
  .pool .dock{bottom:7px;padding:4px 8px;gap:6px}
  .pool .help{bottom:65px;font-size:12px;padding:3px 8px;min-height:24px}
  .pool .rail{top:53px;min-height:26px;padding:3px 10px;font-size:12px}
  .pool .level{top:6px;bottom:auto;left:6px;right:auto}
  #arcade .pool .shoot{font-size:15px;padding:7px 12px}
  body.gaming:has(.pool:not([hidden])) #comms{bottom:5px;right:5px;left:auto;display:grid;grid-template-columns:repeat(3,34px)}
  body.gaming:has(.pool:not([hidden])) #campus{grid-column:span 3;max-width:110px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  body.gaming:has(.pool:not([hidden])) #arcade-cheers{gap:2px;top:44%}
  body.gaming:has(.pool:not([hidden])) #arcade-cheers button{min-height:32px;width:34px;font-size:16px}
}
@media(prefers-reduced-motion:reduce){.pool .note{animation:none}}
`

export function hud(host, controls) {
  const sheet = document.createElement('style'), root = document.createElement('div')
  sheet.textContent = css
  document.head.append(sheet)
  root.className = 'pool'
  root.hidden = true
  root.innerHTML = `<svg class="guide" fill="none" stroke-linecap="round" aria-hidden="true">
    <path stroke="#fff9dd" stroke-width="2" stroke-dasharray="5 6"/><circle stroke-width="2"/><path stroke-width="2.6"/>
    <circle stroke="#ffdb65" stroke-width="2"/></svg>
    <div class="pockets">${pockets.map((_, i) => `<button type="button" class="call" aria-label="Call pocket ${i + 1}">${i + 1}</button>`).join('')}</div>
    <div class="rail"><strong></strong><span></span><div class="targets"></div><small></small></div>
    <div class="note" role="status" hidden><b></b><span></span></div>
    <label class="level">Bot <select aria-label="Bot difficulty">${level.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select></label>
    <div class="help"><span></span><button type="button" class="place">Move cue</button></div>
    <div class="dock">
      <button type="button" class="spin" aria-label="Cue spin" title="Spin · up for follow, down for draw, sideways for English. Tap centre to reset."><i></i></button>
      <button type="button" class="nudge" aria-label="Aim left">‹</button>
      <button type="button" class="nudge" aria-label="Aim right">›</button>
      <label>Power <b></b><input type="range" min="4" max="100" step="1" aria-label="Power"></label>
      <button type="button" class="shoot">Shoot</button>
    </div>`
  host.append(root)
  const $ = (s) => root.querySelector(s)
  const rail = $('.rail'), clock = $('small'), tips = $('.help'), tip = $('.help span'), place = $('.place'), levelBox = $('.level'), select = $('select')
  const svg = $('.guide'), [lead, ghost, line, halo] = svg.children, calls = [...$('.pockets').children]
  const dock = $('.dock'), spin = $('.spin'), meter = $('input'), power = $('.dock b'), shoot = $('.shoot'), note = $('.note')
  const text = (el, s) => { if (el.textContent !== s) el.textContent = s }
  const attr = (el, fields) => { for (const [k, v] of Object.entries(fields)) if (el.getAttribute(k) !== String(v)) el.setAttribute(k, v) }
  const circle = (node, [cx, cy], r) => attr(node, { cx, cy, r })
  const segment = (node, from, to) => attr(node, { d: 'M' + from + 'L' + to })
  let prior = '', until = 0
  calls.forEach((el, i) => { el.onclick = () => controls.call(i) })
  select.onchange = () => { controls.level(+select.value); select.blur() }
  meter.oninput = () => controls.power(+meter.value / 100)
  shoot.onclick = () => controls.shoot()
  place.onclick = () => controls.place()
  root.querySelectorAll('.nudge').forEach((b, i) => { b.onclick = () => controls.nudge(i ? 1 : -1) })
  function english(e) {
    const rect = spin.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width * 2 - 1, z = 1 - (e.clientY - rect.top) / rect.height * 2
    const d = Math.hypot(x, z), scale = d < 0.16 ? 0 : 1 / Math.max(d, 0.8)
    controls.spin(x * scale, z * scale)
  }
  spin.onpointerdown = (e) => { spin.setPointerCapture(e.pointerId); english(e) }
  spin.onpointermove = (e) => { if (spin.hasPointerCapture(e.pointerId)) english(e) }

  function draw(p, aim, set, screen, hit) {
    const [x, z] = p.balls[0], from = screen(x, z), to = screen(hit.x, hit.z)
    const radius = (a, b, center) => Math.max(...[screen(a + R, b), screen(a, b + R)].map(([x, y]) => Math.hypot(x - center[0], y - center[1])))
    circle(halo, from, radius(x, z, from) + 4)
    circle(ghost, to, radius(hit.x, hit.z, to))
    const color = !hit.id || legal(set, hit.id) ? '#ffdb65' : '#ff715e'
    attr(ghost, { stroke: color })
    segment(lead, screen(x + R * Math.cos(aim.angle), z + R * Math.sin(aim.angle)), to)
    line.style.display = hit.id ? '' : 'none'
    if (!hit.id) return
    const [a, b] = p.balls[hit.id], dx = (a - hit.x) / D, dz = (b - hit.z) / D
    let length = Math.min(0.64, (X - Math.sign(dx) * a) / Math.abs(dx), (Z - Math.sign(dz) * b) / Math.abs(dz))
    // Stop the short object-ball guide at a blocker, including the break rack.
    for (const [i, q] of p.balls.entries()) {
      if (!i || !q || i === hit.id) continue
      const x = q[0] - a, z = q[1] - b, t = dx * x + dz * z, off = dx * z - dz * x
      if (t > 0 && Math.abs(off) < D) length = Math.min(length, t - Math.sqrt(D * D - off * off))
    }
    if (length <= R) { line.style.display = 'none'; return }
    attr(line, { stroke: color })
    segment(line, screen(a + R * dx, b + R * dz), screen(a + length * dx, b + length * dz))
  }
  return {
    dismiss() { until = 0; note.hidden = true },
    say(title, sub, end) {
      until = end
      text(note.firstChild, title); text(note.lastChild, sub)
      note.hidden = false
    },
    frame({ match, play: p, me, now }, aim, mine, moving, screen) {
      root.hidden = match.phase !== 'play' || !p.balls
      if (root.hidden) { until = 0; return }
      const aiming = p.phase === 'aim', set = target(p), call = set === 8 && aiming && !moving
      const who = match.seats[p.seat]?.name || '', left = Math.max(0, Math.ceil((match.turn?.until ?? now) - now))
      note.hidden = now > until
      levelBox.hidden = me < 0 || !match.seats[1 - me]?.bot
      const option = String(match.options.level)
      if (select.value !== option) select.value = option
      text(rail.firstChild, mine ? 'Your turn' : me < 0 ? 'Watching · ' + who : who)
      text(rail.children[1], p.break ? 'Break' : set === 8 ? 'On the 8' : names[set])
      text(clock, aiming ? left + 's' : '')
      clock.className = left < 9 ? 'late' : ''
      const key = [p.id, set, p.phase].join()
      if (key !== prior) {
        prior = key
        const ids = set === 8 ? [8] : set ? Array.from({ length: 7 }, (_, i) => i + (set === 2 ? 9 : 1)).filter((i) => p.balls[i]) : []
        rail.children[2].innerHTML = ids.map((i) => `<i style="--ball:${tint(i)}" class="${i > 8 ? 'stripe' : ''}"><b>${i}</b></i>`).join('')
      }
      svg.style.display = aiming && aim && !moving ? '' : 'none'
      const hit = aiming && aim && !moving && guide(p.balls, aim.angle)
      if (hit) draw(p, aim, set, screen, hit)
      for (const [i, el] of calls.entries()) {
        el.hidden = !call || (!mine && aim?.pocket !== i)
        if (!el.hidden) {
          const [a, b] = pockets[i]
          const [x, y] = screen(a + Math.sign(a) * 0.083, b + Math.sign(b) * 0.092)
          el.style.left = x + 'px'; el.style.top = y + 'px'
          el.disabled = !mine
          el.classList.toggle('chosen', aim?.pocket === i)
        }
      }
      dock.hidden = tips.hidden = !mine
      if (!mine) return
      place.hidden = !p.hand
      text(place, moving ? 'Cancel' : 'Move cue')
      const need = call && aim.pocket < 0
      const first = hit?.id, wrong = first && !legal(set, first)
      const ball = first ? 'Ball ' + first + (first === 8 ? '' : ' · ' + names[group(first)]) : 'Cushion first'
      text(tip, moving ? p.kitchen ? 'Tap behind the head line' : 'Tap a clear spot on the felt'
        : need ? 'Call the 8 · tap a pocket' : wrong ? 'Wrong first hit · ball ' + first
        : call ? 'Pocket ' + (aim.pocket + 1) + ' called · drag to aim'
        : p.hand && !p.break ? 'Ball in hand · move or aim'
        : p.break ? 'Tap or drag to aim · white pad for spin' : ball + ' · arrows fine-tune')
      tip.style.color = wrong && !need ? '#ff9685' : ''
      shoot.disabled = moving || need
      text(shoot, p.break ? 'Break' : 'Shoot')
      const value = Math.round(aim.power * 100)
      if (+meter.value !== value) meter.value = value
      text(power, value + '%')
      spin.firstChild.style.left = (50 + aim.side * 38) + '%'
      spin.firstChild.style.top = (50 - aim.follow * 38) + '%'
    },
    dispose() { sheet.remove(); root.remove() },
  }
}
