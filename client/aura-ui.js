import { achievements, auraTrail, tier, tiers, trailPeak } from './core/aura.js'
import { auraOutfits } from './core/aura-rewards.js'
import { sfx } from './arcade-audio.js'
import { $, btn, escape } from './ui.js'

const n = (value) => value.toLocaleString('en-US')
const signed = (value) => (value > 0 ? '+' : '−') + n(Math.abs(value))
const css = `
#aura{position:absolute;min-width:64px;min-height:44px;max-width:min(258px,calc(100vw - 32px));padding:5px 13px;border-radius:14px;font-size:13px;z-index:3;text-align:left;display:block}
#aura:hover,#aura:focus-visible{border-color:#ffd360}
/* A score until something happens to it, then the rank and progress for a few seconds. */
#aura :is(small,.progress){display:none}
#aura:is(.open,:focus-visible,:hover) :is(small,.progress){display:block}
#aura .summary{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
#aura strong{font-size:18px;font-weight:900;color:#ffd360;font-variant-numeric:tabular-nums;white-space:nowrap}
#aura.debt strong{color:#aabaff}
#aura small{font-size:11px;color:#f5eaff;text-align:right;line-height:1.2}
#aura .progress{display:block;margin-top:4px;height:3px;border-radius:6px;background:#ffffff30;overflow:hidden}
#aura .progress i{display:block;height:100%;background:#ffd360}
#aura .pot{display:block;margin-top:4px;color:var(--mint);font-weight:800}
#aura .pot.risky{color:#ff9b82}
#aura-pops{position:fixed;left:50%;top:23%;transform:translateX(-50%);width:min(340px,89vw);z-index:12;pointer-events:none;display:grid;gap:4px;justify-items:center}
#aura-pops .aura-pop{display:grid;max-width:100%;padding:8px 18px;gap:2px;border-left:3px solid #f6c354;border-radius:8px;background:#21172fed;box-shadow:0 4px 18px #1a0f2c69;text-align:center;animation:aura-pop 3.2s cubic-bezier(.2,1.1,.4,1) forwards}
#aura-pops strong{font-size:clamp(19px,4vw,27px);line-height:1.05;font-weight:900;color:#ffd360}
#aura-pops .down{border-color:#aabaff}
#aura-pops .down strong{color:#aabaff}
#aura-pops span,#aura-pops small{font-size:13px;color:#fff}
#aura-pops small{color:#c7f8df}
@keyframes aura-pop{0%{transform:translateY(8px) scale(.86);opacity:0}8%{transform:translateY(-2px) scale(1.05);opacity:1}16%,85%{transform:none;opacity:1}100%{opacity:0;transform:translateY(-12px)}}
body:has(#arcade-panel.done:not([hidden])) #aura-pops{top:7%}
.gaming #aura,.clean #aura-pops{display:none!important}
.aura-journal progress{width:100%;height:9px;margin:4px 0 8px;accent-color:#e9b044}
.aura-journal ul{padding-left:20px;margin:5px 0 0}
.aura-journal li{margin:6px 0;line-height:1.35}
.aura-journal li strong{color:var(--gold)}
.aura-journal li.locked strong{color:#d4cbe3}
.aura-journal .aura-loss{color:#aabaff}
@media(max-width:760px){#aura strong{font-size:15px}#aura small{font-size:10px}#aura .pot{font-size:10px}}
@media(prefers-reduced-motion:reduce){#aura-pops .aura-pop{animation:none}}
`

function tierProgress(peak) {
  const next = tiers.find(([at]) => at > peak)
  if (!next) return { next, percent: 100 }
  const last = tiers.findLast(([at]) => at <= peak)[0]
  return { next, percent: (peak - last) / (next[0] - last) * 100 }
}
export function auraPanel(p, { peak = 0, badges = [], trail = -1, history = [] } = {}) {
  const { next, percent } = tierProgress(peak)
  const note = next ? next[1] + ' at ' + n(next[0]) + ' Aura' : 'Highest tier reached'
  const current = auraTrail[trail]
  const trailInfo = peak < trailPeak ? '<p>Unlocks at 500 Aura.</p>' : trail >= auraTrail.length
    ? '<p>You visited all three hidden spots.</p>'
    : `<p>${current ? escape(current.clue) + ' · ' + trail + '/3 found' : 'Find three tucked-away campus spots.'}</p>` +
      btn('auraTrail', current ? 'Follow the next clue' : 'Start the trail', 'primary')
  const recent = history.length ? '<section class="tile"><b>Recent Aura</b><ul>' + history.map((item) =>
    `<li><strong class="${item.d < 0 ? 'aura-loss' : ''}">${signed(item.d)}</strong> · ${escape(item.text)}</li>`).join('') + '</ul></section>' : ''
  return `<div class="aura-journal">
    <section class="tile"><b>${n(p.aura || 0)} Aura · ${tier(p.aura || 0)}</b>
      <p>Lifetime peak · ${n(peak)}</p><progress aria-label="Aura tier progress" value="${percent}" max="100"></progress><small>${note}</small></section>
    ${recent}
    <section class="tile"><b>Hidden Tempe</b>${trailInfo}</section>
    <section class="tile"><b>Wardrobe rewards</b><ul>${auraOutfits.map((item) => `
      <li class="${item.peak > peak ? 'locked' : ''}"><strong>${item.name}</strong> · ${item.peak > peak ? n(item.peak) + ' Aura' : 'Unlocked'}</li>`).join('')}</ul>${btn('outfits', 'Open wardrobe')}</section>
    <section class="tile"><b>Achievements · ${badges.length}/${Object.keys(achievements).length}</b><ul>${Object.entries(achievements).map(([id, [name, how]]) =>
      `<li class="${badges.includes(id) ? '' : 'locked'}"><strong>${name}</strong> · ${badges.includes(id) ? 'Earned' : how}</li>`).join('')}</ul></section>
    <section class="tile"><b>Keep the streak going</b><p>Switch between missions, exploration, social encounters, performances, scooter skills, arcade wins and campus events within 90 seconds. Your second activity earns 1.25× and the third earns 1.5×.</p>
    <p>Outside a mission, ride a summoned scooter briskly over 40 m, then hold the brake until you stop. Carve left and right on the way for a bigger bonus.</p></section>
  </div>`
}
export function auraMeter() {
  let pops, last, fold
  function build() {
    if (pops) return
    const sheet = document.createElement('style')
    sheet.textContent = css
    document.head.append(sheet)
    pops = document.createElement('div')
    pops.id = 'aura-pops'
    pops.setAttribute('role', 'log')
    pops.setAttribute('aria-label', 'Aura changes')
    document.body.append(pops)
  }
  return {
    show(p, { peak = 0, streak = 0 } = {}) {
      const f = p.farm
      const label = streak > 1 ? streak + '-activity streak' : tier(p.aura || 0)
      const html = `<span class="summary"><strong>✦ ${n(p.aura || 0)}</strong><small>${label}</small></span><span aria-hidden="true" class="progress"><i style="width:${tierProgress(peak).percent}%"></i></span>` +
        (f?.pot ? `<span class="pot ${f.hold > 8 ? 'risky' : ''}">${f.hold > 8 ? 'Bank it before the crowd turns' : f.crowd + ' watching · release to bank'}</span>` : '')
      if (html === last) return
      build()
      last = html
      const button = $('#aura')
      button.classList.toggle('debt', p.aura < 0)
      button.hidden = false
      button.innerHTML = html
      button.setAttribute('aria-label', 'Aura ' + n(p.aura || 0) + ', ' + label + '. Open the journal')
      button.classList.add('open')
      clearTimeout(fold)
      fold = setTimeout(() => button.classList.remove('open'), 4000)
    },
    change({ d, total, text, multiplier, earned = [], unlocked = [] }) {
      build()
      const el = document.createElement('div')
      el.className = 'aura-pop' + (d < 0 ? ' down' : '')
      const caption = d ? signed(d) + ' Aura' : 'Achievement earned'
      const bonus = multiplier > 1 ? ' · ' + multiplier + '× streak' : ''
      const rewards = [...earned.map((id) => achievements[id]?.[0]).filter(Boolean), ...unlocked]
      el.innerHTML = `<strong>${caption}</strong><span>${escape(text)}${bonus}</span>` +
        (rewards.length ? `<small>${escape(rewards.join(' · '))}</small>` : '')
      if (d) el.setAttribute('aria-label', caption + '. ' + text + '. Total ' + n(total))
      pops.prepend(el)
      if (pops.children.length > 3) pops.lastElementChild.remove()
      setTimeout(() => el.remove(), 3200)
      if (d > 0) {
        sfx.tone(660, { to: 990, d: 0.18, v: 0.06, type: 'triangle' })
        sfx.tone(1320, { at: 0.12, d: 0.3, v: 0.05, type: 'triangle' })
      } else if (d < 0) sfx.tone(300, { to: 90, d: 0.55, v: 0.09, type: 'sawtooth' })
    },
  }
}
