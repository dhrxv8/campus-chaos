// The thin layer of interface over the game: the pull meter, racks left, big words and the swat ring.
import { LOB, TABLE } from './shared.js'
import { TEAMS } from './cups.js'
const css = `
#arcade-hud .pong{position:absolute;inset:0;font-weight:800;color:#fff4de;overflow:hidden}
#arcade-hud .pong>*{position:absolute}
.pong .racks{top:66px;left:max(14px,env(safe-area-inset-left));display:grid;gap:8px}
.pong .rack{display:flex;align-items:center;gap:9px;background:#17101fc9;border-radius:12px;padding:6px 12px 6px 8px}
.pong .rack svg{width:44px;height:38px;display:block}.pong .rack b{font-size:22px;line-height:1;font-variant-numeric:tabular-nums}.pong .rack small{display:block;font-size:12px;opacity:.75}
.pong .rack.hit{animation:pong-hit .4s}@keyframes pong-hit{30%{transform:scale(1.13)}}
.pong .say{left:50%;top:62px;transform:translateX(-50%);text-align:center;width:min(92vw,720px);pointer-events:none}
.pong .say b{display:block;font:900 clamp(34px,5.6vw,66px)/.95 "Arial Rounded MT Bold","Trebuchet MS",Arial,sans-serif;letter-spacing:-.02em;color:var(--c,#ffcd42);paint-order:stroke fill;-webkit-text-stroke:8px #1d0f2b;text-shadow:0 7px 0 #1d0f2b,0 14px 34px #000a}
.pong .say span{display:inline-block;margin-top:9px;padding:5px 14px;border-radius:9px;background:#17101fe0;font-size:clamp(14px,2.4vw,19px)}
.pong .say.in{animation:pong-in .42s cubic-bezier(.2,1.7,.4,1) both}.pong .say.out{transition:opacity .25s,transform .25s;opacity:0;transform:translate(-50%,-18px)}
@keyframes pong-in{from{opacity:0;transform:translateX(-50%) scale(.5) rotate(-4deg)}}
.pong .foot{left:50%;bottom:max(20px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(340px,76vw);text-align:center;text-shadow:0 2px 5px #000c;font-size:17px}
.pong .bar{position:relative;height:18px;margin-top:9px;border-radius:9px;background:#17101fd9;overflow:hidden;box-shadow:0 0 0 2px #17101fd9;display:none}
.pong .aiming .bar{display:block}
.pong .bar i{position:absolute;top:0;bottom:0;opacity:.42}.pong .bar .soft{left:10%;width:36%;background:#3fe0cc}.pong .bar .hard{left:58%;width:34%;background:#ffcd42}
.pong .bar u{position:absolute;top:-1px;bottom:-1px;width:7px;margin-left:-3px;border-radius:4px;background:#fff;box-shadow:0 0 8px #fff}
.pong .keys{display:none;justify-content:space-between;font-size:13px;margin-top:4px;padding:0 13% 0 17%}.pong .aiming .keys{display:flex}
.pong svg.sling{inset:0;width:100%;height:100%}
.pong .ring{left:0;top:0;width:86px;height:86px;margin:-43px;border-radius:50%;display:none;place-items:center;font-size:19px;text-shadow:0 2px 4px #000}
.pong .ring::before,.pong .ring::after{content:"";position:absolute;inset:0;border-radius:50%;border:5px solid #fff8;transform:scale(var(--k,1))}
.pong .ring::after{transform:none;border-color:#ffcd42}.pong .ring.hot{color:#17101f;text-shadow:none}.pong .ring.hot::after{background:#3fe0cc;border-color:#fff;z-index:-1}
@media(max-width:760px){.pong .racks{top:auto;bottom:max(150px,calc(env(safe-area-inset-bottom) + 140px));gap:6px}.pong .rack{padding:5px 9px 5px 6px}.pong .rack svg{width:34px;height:30px}.pong .rack b{font-size:18px}.pong .say{top:104px}.pong .foot{font-size:16px;bottom:max(66px,calc(env(safe-area-inset-bottom) + 58px))}}
@media(prefers-reduced-motion:reduce){.pong .say.in{animation-duration:.01s}}
`
const hex = (n) => '#' + n.toString(16).padStart(6, '0')
export function interface2d(host) {
  const sheet = document.createElement('style')
  sheet.textContent = css
  document.head.append(sheet)
  const root = document.createElement('div')
  root.className = 'pong'
  root.innerHTML = `<svg class="sling" aria-hidden="true"><line stroke="#ffcd42" stroke-width="5" stroke-linecap="round"/><circle r="13" fill="none" stroke="#fff4de" stroke-width="4"/><circle r="17" fill="#ffcd42"/></svg>
    <div class="racks"></div><div class="say out" role="status"><b></b><span></span></div>
    <div class="ring"><em style="font-style:normal"></em></div>
    <div class="foot"><div class="tip"></div><div class="bar"><i class="soft"></i><i class="hard"></i><u></u></div><div class="keys"><span>Bounce</span><span>Lob</span></div></div>`
  host.append(root)
  const $ = (s) => root.querySelector(s), sling = $('.sling'), [a, b] = sling.querySelectorAll('circle'), line = $('line')
  const say = $('.say'), foot = $('.foot'), tip = $('.tip'), mark = $('.bar u'), ring = $('.ring'), word = ring.firstChild, racks = $('.racks')
  let drawn = '', left = [-1, -1], timer
  const set = (el, k, v) => { if (el[k] !== v) el[k] = v }
  return {
    say(big, small = '', color = '#ffcd42', ms = 1700) {
      say.style.setProperty('--c', color)
      say.firstElementChild.textContent = big
      say.lastElementChild.textContent = small
      say.lastElementChild.hidden = !small
      say.className = 'say'
      void say.offsetWidth
      say.className = 'say in'
      clearTimeout(timer)
      timer = setTimeout(() => (say.className = 'say out'), ms)
    },
    tip(text, aiming) { set(tip, 'textContent', text); set(foot, 'className', aiming ? 'foot aiming' : 'foot') },
    power(p) { mark.style.left = p * 100 + '%'; mark.style.background = p > 0.06 ? (p < LOB ? '#3fe0cc' : '#ffcd42') : '#fff' },
    pull(from, to) {
      sling.style.display = from ? '' : 'none'
      if (!from) return
      for (const [el, [x, y]] of [[a, from], [b, to]]) { el.setAttribute('cx', x); el.setAttribute('cy', y) }
      line.setAttribute('x1', from[0]); line.setAttribute('y1', from[1]); line.setAttribute('x2', to[0]); line.setAttribute('y2', to[1])
    },
    ring(x, y, k, hot, text) {
      ring.style.display = x === null ? 'none' : 'grid'
      if (x === null) return
      ring.style.transform = `translate(${x}px,${y}px)`
      ring.style.setProperty('--k', k)
      ring.classList.toggle('hot', hot)
      set(word, 'textContent', text)
    },
    // Mine on top. Each dot is a cup still standing in that rack.
    racks(play, mine) {
      const key = JSON.stringify([play.cups, mine])
      if (key === drawn) return
      drawn = key
      if (!play.cups?.length) { racks.innerHTML = ''; return }
      const watching = mine < 0, order = watching ? [0, 1] : [1 - mine, mine]
      racks.innerHTML = order.map((t) => {
        const cups = play.cups[t], n = cups.filter((c) => c[3]).length, s = t ? -1 : 1, hit = left[t] > n
        left[t] = n
        return `<div class="rack ${hit ? 'hit' : ''}"><svg viewBox="-24 0 48 42">${cups.map(([x, z, , up]) => `<circle cx="${(x * s * 80).toFixed(1)}" cy="${((TABLE.length / 2 - z * s) * 80 - 3).toFixed(1)}" r="4.5" fill="${up ? hex(TEAMS[t]) : 'none'}" stroke="${hex(TEAMS[t])}" stroke-width="1.4" opacity="${up ? 1 : 0.4}"/>`).join('')}</svg><span><b>${n}</b><small>${watching ? (t ? 'orange cups' : 'teal cups') : t === mine ? 'yours' : 'to clear'}</small></span></div>`
      }).join('')
    },
    remove() { clearTimeout(timer); sheet.remove(); root.remove() },
  }
}
