// The aura readout: total, title, the pot while posing, and a pop for every gain or loss.
import { tier } from './core/aura.js'
import { sfx } from './arcade-audio.js'
import { $, escape } from './ui.js'
const n = (v) => v.toLocaleString('en-US')
const css = `
#aura{position:absolute;left:24px;top:158px;width:258px;padding:9px 16px;border-radius:5px;font-size:13px;z-index:3}
#aura b{font-size:19px;font-weight:900;color:#ffd360;font-variant-numeric:tabular-nums;margin-right:8px}#aura.debt b{color:#8fa4ff}
#aura .pot{display:block;margin-top:4px;color:var(--mint);font-weight:800}#aura .pot.risky{color:#ff8d6b}
#aura-pops{position:fixed;left:50%;top:24%;transform:translateX(-50%);z-index:12;pointer-events:none;text-align:center;display:grid;justify-items:center}
#aura-pops div{grid-area:1/1;animation:aura-pop 2.6s cubic-bezier(.2,1.1,.4,1) forwards;text-shadow:0 3px 14px #000c}
#aura-pops strong{display:block;white-space:nowrap;font-size:min(46px,10vw);line-height:1.05;font-weight:900;color:#ffd360}#aura-pops .down strong{color:#9db0ff}#aura-pops span{font-size:17px}
@keyframes aura-pop{0%{transform:scale(.4);opacity:0}12%{transform:scale(1.12);opacity:1}22%{transform:none}78%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-34px)}}
#aura-pops .down{animation-name:aura-drop}@keyframes aura-drop{0%{transform:translateY(-40px) rotate(0);opacity:0}15%{transform:none;opacity:1}60%{transform:rotate(-3deg);opacity:1}100%{transform:translateY(90px) rotate(-11deg);opacity:0}}
body:has(#arcade-panel.done:not([hidden])) #aura-pops{top:7%}
.gaming #aura,.clean #aura-pops{display:none!important}
@media(max-width:760px),(max-height:520px){#aura{left:10px;top:auto;bottom:210px;width:auto;padding:6px 11px}#aura small{display:none}}
@media(prefers-reduced-motion:reduce){#aura-pops div,#aura-pops .down{animation-name:none;animation-duration:2.4s}}`
export function auraMeter() {
  let pops, last
  function build() {
    if (pops) return
    const sheet = document.createElement('style')
    sheet.textContent = css
    document.head?.append(sheet)
    pops = document.createElement('div')
    pops.id = 'aura-pops'
    document.body.append?.(pops)
  }
  return {
    show(p) {
      const f = p.farm, html = `<b>✦ ${n(p.aura || 0)}</b><small>${tier(p.aura || 0)}</small>` +
        (f?.pot ? `<span class="pot ${f.hold > 8 ? 'risky' : ''}">+${n(f.pot)} farming · ${f.hold > 8 ? 'they’re getting bored' : f.crowd + ' watching'}</span>` : '')
      if (html === last) return
      build()
      last = html
      $('#aura').hidden = false
      $('#aura').className = 'dark' + (p.aura < 0 ? ' debt' : '')
      $('#aura').innerHTML = html
    },
    change({ d, text }) {
      build()
      const el = document.createElement('div')
      if (d < 0) el.className = 'down'
      el.innerHTML = `<strong>${d > 0 ? '+' : '−'}${n(Math.abs(d))} aura</strong><span>${escape(text)}</span>`
      pops.append?.(el)
      setTimeout(() => el.remove(), 2600)
      if (d > 0) { sfx.tone(660, { to: 990, d: 0.18, v: 0.06, type: 'triangle' }); sfx.tone(1320, { at: 0.12, d: 0.3, v: 0.05, type: 'triangle' }) }
      else sfx.tone(300, { to: 90, d: 0.55, v: 0.09, type: 'sawtooth' })
    },
  }
}
