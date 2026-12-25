// The golf layer: hole title, stroke chip, power meter, call-outs and the scorecard strip.
import { holes } from '../../../core/games/golf/holes.js'
import { verdict } from '../../../core/games/golf.js'
const css = `
#arcade-hud .golf{position:absolute;inset:0;font-family:ui-rounded,"Arial Rounded MT Bold",Nunito,Arial,sans-serif;color:#fff8e8;pointer-events:none}
#arcade-hud .golf>*{position:absolute;transition:opacity .25s,transform .45s cubic-bezier(.2,1.4,.4,1)}
#arcade-hud .golf .off{opacity:0}
#arcade-hud .golf .title{left:max(26px,env(safe-area-inset-left));bottom:13%;max-width:min(560px,84vw);text-shadow:0 3px 18px #2a0f2299}
#arcade-hud .golf .title.off{transform:translateX(-60px)}
#arcade-hud .golf .title i{font-style:normal;font-weight:900;font-size:15px;background:#ef5b3c;border-radius:99px;padding:5px 13px}
#arcade-hud .golf .title h1{margin:10px 0 2px;font-size:clamp(38px,7vw,78px);line-height:.98;font-weight:900;letter-spacing:-.02em}
#arcade-hud .golf .title p{margin:6px 0;font-size:clamp(16px,2vw,21px);font-weight:700}
#arcade-hud .golf .title small{opacity:.8;font-size:14px;font-weight:700}
#arcade-hud .golf .info{left:max(14px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));background:#2b1b33e0;border-radius:16px;padding:9px 15px;line-height:1.25;font-weight:800}
#arcade-hud .golf .info b{display:block;font-size:17px;font-weight:900}#arcade-hud .golf .info span{font-size:14px;color:#ffd257}
#arcade-hud .golf .meter{left:50%;bottom:max(74px,calc(env(safe-area-inset-bottom) + 74px));width:min(330px,72vw);margin-left:calc(min(330px,72vw)/-2);height:24px;border-radius:99px;background:#2b1b33e0;padding:4px;box-shadow:0 4px 20px #0005}
#arcade-hud .golf .meter.off{transform:translateY(24px)}
#arcade-hud .golf .meter div{height:100%;border-radius:99px;overflow:hidden;position:relative;background:#fff2}
#arcade-hud .golf .meter div:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#5fc96a,#ffd257 55%,#ff7a3c 80%,#e6334a);clip-path:inset(0 calc(100% - var(--p)) 0 0 round 99px)}
#arcade-hud .golf .meter em{position:absolute;left:0;right:0;top:-27px;text-align:center;font-style:normal;font-weight:900;font-size:16px;text-shadow:0 2px 6px #0009}
#arcade-hud .golf .tip{left:0;right:0;bottom:max(112px,calc(env(safe-area-inset-bottom) + 112px));text-align:center;font-weight:800;font-size:16px;text-shadow:0 2px 8px #000b;padding:0 60px}
#arcade-hud .golf .pop{left:0;right:0;top:17%;text-align:center;text-shadow:0 5px 0 #7a2130,0 10px 30px #0007}
#arcade-hud .golf .pop b{display:block;font-size:clamp(40px,8.5vw,96px);font-weight:900;letter-spacing:-.02em;color:#ffd257;line-height:1}
#arcade-hud .golf .pop span{font-size:clamp(17px,2.3vw,25px);font-weight:800;text-shadow:0 2px 8px #000a}
#arcade-hud .golf .pop.off{transform:scale(.6)}
#arcade-hud .golf .pop.bad b{color:#ff9d8a}
#arcade-hud .golf .card{left:50%;top:50%;transform:translate(-50%,-50%);background:#fff6e2;color:#3a2430;border-radius:22px;padding:16px 20px;box-shadow:0 18px 60px #1b0a2488;max-width:94vw;box-sizing:border-box}
#arcade-hud .golf .card.off{transform:translate(-50%,-30%) scale(.9)}
#arcade-hud .golf .card h2{margin:0 0 8px;font-size:22px;font-weight:900}
#arcade-hud .golf table{border-collapse:collapse;font-weight:800;font-size:16px}
#arcade-hud .golf th,#arcade-hud .golf td{padding:6px 9px;text-align:center;font-variant-numeric:tabular-nums}
#arcade-hud .golf th{font-size:13px;color:#8a6a62}#arcade-hud .golf tr>:first-child{text-align:left;max-width:128px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#arcade-hud .golf tbody tr{border-top:2px solid #f0dfc0}#arcade-hud .golf tbody tr.me{background:#ffe9b0}
#arcade-hud .golf td i{display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:9px;font-style:normal}
#arcade-hud .golf td .under{background:#5fc96a;color:#fff;border-radius:50%}#arcade-hud .golf td .over{background:#f6b7a4}#arcade-hud .golf td .max{background:#e6334a;color:#fff}
#arcade-hud .golf td:last-child{font-size:20px;font-weight:900}
@media(max-width:760px){#arcade-hud .golf .info{top:66px;padding:6px 12px}#arcade-hud .golf .info b{font-size:15px}#arcade-hud .golf .title{bottom:20%}#arcade-hud .golf .pop{top:21%}#arcade-hud .golf .meter{bottom:104px}#arcade-hud .golf .tip{bottom:142px;font-size:15px;padding:0 52px}#arcade-hud .golf th,#arcade-hud .golf td{padding:5px 6px}#arcade-hud .golf table{font-size:14px}}
@media(prefers-reduced-motion:reduce){#arcade-hud .golf>*{transition:opacity .1s}}`
let sheet
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export function hud(host) {
  if (!sheet) { sheet = document.createElement('style'); sheet.textContent = css; document.head.append(sheet) }
  const root = document.createElement('div')
  root.className = 'golf'
  root.innerHTML = '<div class="title off"></div><div class="info off"></div><div class="meter off"><em></em><div></div></div><div class="tip off"></div><div class="pop off"></div><div class="card off"></div>'
  host.append(root)
  const el = Object.fromEntries(['title', 'info', 'meter', 'tip', 'pop', 'card'].map((k) => [k, root.querySelector('.' + k)])), was = {}
  let popEnd = 0
  const show = (k, on, html) => {
    if (on && html !== undefined && was[k] !== html) el[k].innerHTML = was[k] = html
    if (was[k + '?'] !== !!on) el[k].classList.toggle('off', !(was[k + '?'] = !!on))
  }
  return {
    pop(big, small = '', bad = false, seconds = 2) { el.pop.classList.toggle('bad', bad); show('pop', true, `<b>${safe(big)}</b><span>${safe(small)}</span>`); popEnd = performance.now() + seconds * 1000 },
    hush() { show('pop', false) },
    frame({ match, play, me, touch, aiming, power, note }) {
      if (performance.now() > popEnd) show('pop', false)
      const h = holes[play.hole], playing = match.phase === 'play' && h
      const waiting = playing && me >= 0 && play.phase === 'intro' && !play.skip?.includes(me)
      show('title', playing && play.phase === 'intro', h && `<i>Hole ${play.at + 1} of ${play.order.length} · Par ${h.par}</i><h1>${safe(h.name)}</h1><p>${safe(h.joke)}</p><small>${waiting ? (touch ? 'Tap to skip' : 'Click or press Space to skip') : '&nbsp;'}</small>`)
      const on = playing && (play.phase === 'aim' || play.phase === 'shot'), seat = play.phase === 'shot' ? play.shot?.seat : match.turn?.seat
      show('info', on, h && seat !== undefined ? `<b>${safe(h.name)}</b><span>Hole ${play.at + 1}/${play.order.length} · Par ${h.par} · Stroke ${play.phase === 'shot' ? play.shot.n : (play.strokes[seat] || 0) + 1}</span>` : undefined)
      show('meter', on && aiming, undefined)
      if (aiming) { el.meter.style.setProperty('--p', Math.round(power * 100) + '%'); el.meter.firstChild.textContent = power < 0.02 ? 'Let go to cancel' : Math.round(power * 100) + '%' }
      show('tip', on && !!note && !aiming, note && safe(note))
      show('card', playing && (play.phase === 'card' || play.phase === 'end'), playing && play.card?.length ? this.table(match, play, me) : undefined)
    },
    table(match, play, me) {
      const order = match.seats.map((_, i) => i).sort((a, b) => play.score[a] - play.score[b]), done = play.card.length
      const cell = (v, par) => (v === undefined ? '·' : `<i class="${v >= 7 ? 'max' : v < par ? 'under' : v > par ? 'over' : ''}">${v}</i>`)
      const lead = match.seats[order[0]].name
      return `<h2>${done === play.order.length ? 'Final card' : safe(play.score[order[0]] === play.score[order[1]] ? 'All square at the top' : lead + ' leads. Unbearable.')}</h2><table><thead><tr><th>Hole</th>${play.order.map((_, i) => `<th>${i + 1}</th>`).join('')}<th>Total</th></tr><tr><th>Par</th>${play.order.map((h) => `<th>${holes[h].par}</th>`).join('')}<th>${play.order.reduce((s, h) => s + holes[h].par, 0)}</th></tr></thead><tbody>${order.map((i) => `<tr class="${i === me ? 'me' : ''}"><td>${safe(match.seats[i].name)}</td>${play.order.map((h, k) => `<td>${cell(play.card[k]?.[i], holes[h].par)}</td>`).join('')}<td>${play.score[i]}</td></tr>`).join('')}</tbody></table>`
    },
    verdict,
  }
}
