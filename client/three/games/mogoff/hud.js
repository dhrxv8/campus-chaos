// The prompt lane, pose buttons, round pips and big words. Drawn over the scene, so no
// camera move can ever hide a prompt.
import { drawPose } from './glyph.js'
import { LEAD } from '../../../core/games/mogoff/chart.js'
export const tints = ['#45d6ff', '#5bf0a5', '#ffb03a', '#ff6fb1']
export const names = ['Fencer', 'Gargoyle', 'Skyline', 'Swoon']
const css = `
#arcade-hud .mog{position:absolute;inset:0;font-family:inherit;color:#fff4e2;user-select:none;-webkit-user-select:none;--lane:132px;--keys:74px;--foot:14px}
#arcade-hud .mog .lane{position:absolute;left:50%;bottom:calc(var(--foot) + var(--keys) + 6px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(780px,96vw);height:var(--lane);transition:opacity .25s}
#arcade-hud .mog canvas{width:100%;height:100%;display:block}
#arcade-hud .mog .keys{position:absolute;left:50%;bottom:calc(var(--foot) + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:8px;transition:opacity .25s}
#arcade-hud .mog .key{width:92px;height:var(--keys);border-radius:14px;background:#17101fd9;border:2px solid var(--c);display:grid;place-items:center;position:relative;transition:transform .06s,background .1s;box-sizing:border-box}
#arcade-hud .mog .key.down{transform:scale(.92);background:var(--c)}
#arcade-hud .mog .key canvas{width:46px;height:46px}
#arcade-hud .mog .key b{position:absolute;left:8px;top:5px;font-size:17px;line-height:1;color:var(--c)}#arcade-hud .mog .key.down b{color:#17101f}
#arcade-hud .mog .key small{position:absolute;bottom:3px;font-size:11px;color:#fff4e2b8}#arcade-hud .mog .key canvas{margin-bottom:12px}
#arcade-hud .mog .tug{position:absolute;top:calc(58px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(430px,78vw);display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;transition:opacity .25s}
#arcade-hud .mog .bar{height:11px;border-radius:9px;background:linear-gradient(90deg,#8a4b00,#ffb52b);overflow:hidden;box-shadow:0 0 0 2px #17101fd9;position:relative}
#arcade-hud .mog .bar i{position:absolute;inset:0 0 0 auto;width:50%;background:linear-gradient(90deg,#8f7bff,#4a33d6);box-shadow:0 0 12px 2px #fff}
#arcade-hud .mog .pips{display:flex;gap:5px}#arcade-hud .mog .pips i{width:13px;height:13px;border-radius:50%;background:#17101fd9;box-shadow:inset 0 0 0 2px #fff4e266}
#arcade-hud .mog .pips i.a{background:#ffb52b;box-shadow:0 0 9px #ffb52b}#arcade-hud .mog .pips i.b{background:#8f7bff;box-shadow:0 0 9px #8f7bff}
#arcade-hud .mog .word{position:absolute;left:50%;top:27%;transform:translate(-50%,-50%);text-align:center;width:94vw;text-wrap:balance;font-weight:900;font-style:italic;font-size:clamp(34px,8vw,92px);line-height:.95;text-shadow:0 4px 0 #17101f,0 10px 34px #000}
#arcade-hud .mog .word small{display:block;font-size:clamp(16px,2.3vw,25px);font-style:normal;font-weight:700;line-height:1.3;margin-top:12px;text-shadow:0 2px 8px #000}
#arcade-hud .mog .word.hit{animation:mog-in .34s cubic-bezier(.2,1.5,.4,1)}
#arcade-hud .mog .off{opacity:0}
@media(min-width:761px){body.gaming:has(.mog) #comms{left:auto;right:14px;bottom:14px;flex-direction:column;align-items:flex-end}body.gaming:has(.mog) #comms span,body.gaming:has(.mog) #campus{display:none}}
#arcade-hud .mog .flash{position:absolute;inset:0;background:#fff;opacity:0}
#arcade-hud .mog .bars{position:absolute;inset:0;border:0 solid #000;border-width:0;transition:border-width .35s cubic-bezier(.3,1,.4,1)}#arcade-hud .mog.film .bars{border-width:9vh 0}
@keyframes mog-in{from{transform:translate(-50%,-50%) scale(1.8);opacity:0}}
@media(max-width:760px){#arcade-hud .mog{--lane:104px;--keys:112px;--foot:70px}#arcade-hud .mog .keys{width:96vw;gap:7px}#arcade-hud .mog .key{flex:1;width:auto}#arcade-hud .mog .key canvas{width:60px;height:60px}#arcade-hud .mog .word{top:23%}}
@media(max-height:480px){#arcade-hud .mog{--lane:84px;--keys:58px;--foot:6px}#arcade-hud .mog .key small{display:none}#arcade-hud .mog .key canvas{margin:0;width:40px;height:40px}}
@media(prefers-reduced-motion:reduce){#arcade-hud .mog .word.hit{animation:none}#arcade-hud .mog .bars{transition:none}}
`
let sheet
const arrows = ['←', '↓', '↑', '→']
export function makeHud(host, { gentle }) {
  if (!sheet) { sheet = document.createElement('style'); sheet.textContent = css; document.head.append(sheet) }
  const el = document.createElement('div')
  el.className = 'mog'
  el.innerHTML = `<div class="bars"></div><div class="tug off"><span class="pips"><i></i><i></i></span><div class="bar"><i></i></div><span class="pips"><i></i><i></i></span></div><div class="word"></div><div class="lane off"><canvas></canvas></div><div class="keys off">${arrows.map((a, i) => `<div class="key" style="--c:${tints[i]}"><b>${a}</b><canvas width="140" height="140"></canvas><small>${names[i]}</small></div>`).join('')}</div><div class="flash"></div>`
  host.append(el)
  const $ = (s) => el.querySelector(s), lane = $('.lane'), canvas = $('.lane canvas'), c = canvas.getContext('2d'), keys = [...el.querySelectorAll('.key')], word = $('.word'), flash = $('.flash'), bar = $('.bar i'), pips = [...el.querySelectorAll('.pips i')]
  keys.forEach((k, i) => drawPose(k.querySelector('canvas').getContext('2d'), i, 70, 70, 128, '#fff4e2'))
  // Prompt tiles are painted once and stamped every frame.
  const tiles = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const s = document.createElement('canvas'), z = 192
    s.width = s.height = z
    const g = s.getContext('2d'), tint = tints[i] || (i === 4 ? '#d9d4e8' : '#ffd05a')
    g.lineWidth = 9
    g.fillStyle = i < 4 ? '#1d1430' : i === 4 ? '#17101f' : '#ffc23a'
    g.strokeStyle = tint
    if (i === 4) g.setLineDash([20, 13])
    g.beginPath(); g.roundRect(9, 9, z - 18, z - 18, 40); g.fill(); g.stroke()
    g.setLineDash([])
    if (i < 4) { g.globalAlpha = 0.26; g.fillStyle = tint; g.fill(); g.globalAlpha = 1 }
    drawPose(g, i, z / 2 + (i < 4 ? 14 : 0), z / 2 + (i === 4 ? -12 : 0), i < 4 ? 138 : 128, i > 4 ? '#2a1a12' : '#fff')
    if (i < 4) {
      g.fillStyle = tint; g.font = '900 62px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'
      g.lineWidth = 12; g.strokeStyle = '#1d1430'; g.strokeText(arrows[i], 46, 44); g.fillText(arrows[i], 46, 44)
    } else if (i === 4) { g.fillStyle = '#fff'; g.font = '900 27px Arial'; g.textAlign = 'center'; g.fillText('DO NOTHING', z / 2, z - 26) }
    return s
  })
  let ratio = 1, w = 0, h = 0, shown = '', sparks = [], pop = null, flashing = 0, ringKick = 0
  function size() {
    const r = Math.min(2, devicePixelRatio || 1), W = lane.clientWidth, H = lane.clientHeight
    if (W === w && H === h && r === ratio) return
    w = W; h = H; ratio = r
    canvas.width = W * r; canvas.height = H * r
  }
  const spot = () => (w > 600 ? w * 0.27 : w * 0.21)
  const words = { perfect: ['PERFECT', '#ffe27a'], good: ['GOOD', '#8ff0c4'], miss: ['MISS', '#ff8d7a'], flinch: ['FLINCHED', '#ff6fb1'], chill: ['UNBOTHERED', '#d9d4e8'], early: ['TOO SOON', '#ff8d7a'], held: ['HELD', '#ffe27a'] }
  return {
    el, keys,
    hit(x, y) {
      if (keys[0].parentNode.classList.contains('off')) return -1
      return keys.findIndex((k) => { const r = k.getBoundingClientRect(); return x > r.left - 5 && x < r.right + 5 && y > r.top - 12 && y < r.bottom + 14 })
    },
    press(i, down) { keys[i].classList.toggle('down', down) },
    show(on) { lane.classList.toggle('off', !on.lane); keys[0].parentNode.classList.toggle('off', !on.keys); $('.tug').classList.toggle('off', !on.tug); el.classList.toggle('film', !!on.film) },
    say(text, sub = '') {
      const html = text ? `${text}${sub ? `<small>${sub}</small>` : ''}` : ''
      if (html === shown) return
      shown = html
      word.innerHTML = html
      word.classList.remove('hit')
      if (html) { void word.offsetWidth; word.classList.add('hit') }
    },
    push(v, wins) {
      bar.style.width = ((1 - v) * 100).toFixed(1) + '%'
      pips.forEach((p, i) => { p.className = i < 2 ? (wins[0] > 1 - i ? 'a' : '') : wins[1] > i - 2 ? 'b' : '' })
    },
    flash(v) { flashing = Math.max(flashing, gentle ? v * 0.15 : v) },
    grade(kind, points, streak) {
      pop = { kind, points, streak, age: 0 }
      ringKick = kind === 'perfect' ? 1 : kind === 'good' ? 0.6 : -0.5
      const [, tint] = words[kind] || words.good
      if (kind === 'perfect' || kind === 'good') for (let i = 0; i < (kind === 'perfect' ? 16 : 8); i++) sparks.push({ a: i * 2.4, v: 90 + (i % 5) * 40, age: 0, tint })
    },
    draw({ song, chart, done, held, dt, beat }) {
      flashing *= Math.exp(-dt * 7)
      flash.style.opacity = flashing < 0.01 ? 0 : flashing.toFixed(3)
      if (!chart) return
      size()
      if (!w) return
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.clearRect(0, 0, w, h)
      const x0 = spot(), y0 = h * 0.6, z = Math.min(76, h * 0.68), track = w - x0 - z * 0.3, { spb, t0, beats } = chart
      const at = (t) => (t0 + t * spb - song) / (LEAD * spb)
      const g = c.createLinearGradient(0, 0, w, 0)
      g.addColorStop(0, '#17101f00'); g.addColorStop(0.1, '#17101fd9'); g.addColorStop(0.9, '#17101fd9'); g.addColorStop(1, '#17101f00')
      c.fillStyle = g
      c.fillRect(0, y0 - z * 0.58, w, z * 1.16)
      // Beat ticks run under the prompts, so silence still has a pulse.
      for (let b = Math.ceil((song - t0) / spb); b < (song - t0) / spb + LEAD + 1; b++) {
        const x = x0 + at(b) * track
        c.fillStyle = b % 4 ? '#ffffff1c' : '#ffffff55'
        c.fillRect(x - 1, y0 - z * 0.5, 2, z)
      }
      for (let i = beats.length - 1; i >= 0; i--) {
        const b = beats[i], f = at(b.t), mark = done[i]
        if (f > 1.25) continue
        const tail = b.h ? at(b.t + b.h) : f
        if (tail < -0.2) continue
        const past = mark ? mark.age ?? 0 : 0, x = x0 + f * track, big = b.k === 2 ? 1.28 : 1, card = b.k === 1 ? 4 : b.k === 2 ? 5 + b.p : b.p
        if (b.h && tail > 0 && !(mark && mark.kind !== 'perfect' && mark.kind !== 'good') && !(held && held.beat === i && held.over)) {
          const on = held?.beat === i, from = Math.max(x0, x), to = x0 + tail * track
          c.lineCap = 'round'
          c.lineWidth = z * (on ? 0.5 : 0.36)
          c.strokeStyle = tints[b.p] + (on ? 'ee' : '77')
          if (to > from) { c.beginPath(); c.moveTo(from, y0); c.lineTo(to, y0); c.stroke() }
        }
        if (mark && mark.kind !== 'chill') {
          if (past > 0.3) continue
          const good = mark.kind === 'perfect' || mark.kind === 'good', k = past / 0.3
          c.globalAlpha = 1 - k
          const s = z * big * (good ? 1 + k * 0.6 : 1)
          c.drawImage(tiles[card], (good ? x0 : x) - s / 2, y0 - s / 2 + (good ? 0 : k * 26), s, s)
          c.globalAlpha = 1
          continue
        }
        if (f < -0.12) continue
        const pop = f > 1 ? Math.max(0, 1 - (f - 1) * 4) : 1 + 0.35 * Math.exp(-(1 - f) * 16), s = z * big * pop
        if (f < 0) c.globalAlpha = Math.max(0, 1 + f * 8)
        c.drawImage(tiles[card], x - s / 2, y0 - s / 2, s, s)
        c.globalAlpha = 1
      }
      // The frame: four corners that close on the beat.
      ringKick *= Math.exp(-dt * 9)
      const next = beats.find((b, i) => !done[i] && at(b.t) > -0.06), near = next ? Math.max(0, Math.min(1, at(next.t) * LEAD)) : 1
      const r = z * (next?.k === 2 ? 0.72 : 0.58) + near * 13 + ringKick * 9 + 3 * Math.max(0, 1 - (beat % 1) * 3), l = r * 0.5
      c.lineWidth = 5
      c.lineCap = c.lineJoin = 'round'
      c.strokeStyle = ringKick > 0.15 ? '#ffe27a' : ringKick < -0.1 ? '#ff8d7a' : '#fff4e2'
      c.shadowColor = '#000'; c.shadowBlur = 8
      for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { c.beginPath(); c.moveTo(x0 + a * r, y0 + b * (r - l)); c.lineTo(x0 + a * r, y0 + b * r); c.lineTo(x0 + a * (r - l), y0 + b * r); c.stroke() }
      c.shadowBlur = 0
      sparks = sparks.filter((s) => (s.age += dt) < 0.4)
      for (const s of sparks) { const d = r + s.v * s.age; c.globalAlpha = 1 - s.age / 0.4; c.fillStyle = s.tint; c.beginPath(); c.arc(x0 + Math.cos(s.a) * d, y0 + Math.sin(s.a) * d * 0.7, 3.4 * (1 - s.age * 1.6), 0, 7); c.fill() }
      c.globalAlpha = 1
      if (pop && (pop.age += dt) < 0.75) {
        const [text, tint] = words[pop.kind] || words.good, k = pop.age, s = 1 + 0.5 * Math.exp(-k * 18)
        c.globalAlpha = Math.min(1, (0.75 - k) * 5)
        c.font = `italic 900 ${Math.round(h * 0.2 * s)}px "Arial Black",Arial,sans-serif`
        c.textAlign = 'left'; c.textBaseline = 'middle'
        c.lineWidth = 6; c.strokeStyle = '#17101f'
        const line = text + (pop.streak > 5 ? '  ×' + (1 + Math.min(3, Math.floor(pop.streak / 6))) : ''), y = h * 0.12
        c.strokeText(line, x0 - z * 0.55, y); c.fillStyle = tint; c.fillText(line, x0 - z * 0.55, y)
        if (pop.points) { const x = x0 - z * 0.55 + c.measureText(line).width + 14; c.font = `900 ${Math.round(h * 0.15)}px Arial`; const p = (pop.points > 0 ? '+' : '−') + Math.abs(pop.points); c.strokeText(p, x, y); c.fillStyle = '#fff4e2'; c.fillText(p, x, y) }
        c.globalAlpha = 1
      }
    },
    remove() { el.remove() },
  }
}
