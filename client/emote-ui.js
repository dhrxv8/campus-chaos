// The emote panel. Tap Y to open it, or hold Y, point at a move and let go. It is not a modal
// dialog, so the campus keeps running and walking still works while it is open.
import { emotes } from './core/emotes.js'
import { sketch } from './three/emotes.js'
import { returnFocus } from './ui.js'
export const EMOTE_KEY = 'KeyY'
const css = `
#emotes { position: fixed; z-index: 7; left: 50%; bottom: 92px; transform: translateX(-50%); width: min(560px, calc(100vw - 16px)); max-height: calc(100dvh - 110px); overflow: auto; padding: 12px; border-radius: 10px; background: linear-gradient(110deg, #141922f5, #111521f0); border: 1px solid #ece8ed35; box-shadow: 0 10px 34px #0009; color: #fff; pointer-events: auto; font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif; }
#emotes div { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; }
#emotes div + div { grid-template-columns: repeat(7, minmax(0, 1fr)); margin-top: 8px; padding-top: 8px; border-top: 1px solid #ffffff24; }
#emotes button { flex-direction: column; gap: 2px; min-width: 0; min-height: 44px; padding: 6px 2px; font-size: 12px; line-height: 1.15; font-weight: 600; border: 1px solid #ffffff1f; border-radius: 7px; background: #ffffff12; box-shadow: none; color: #fff; }
#emotes button:is(:hover, :focus-visible) { background: #7a193a; border-color: #f7ba44; transform: none; filter: none; }
#emotes svg { width: 48px; height: 48px; color: #ffd360; }
#emotes kbd { font: 700 12px monospace; color: #ffd360; background: none; box-shadow: none; padding: 0; border: 0; }
@media (pointer: coarse) { #emotes kbd { display: none; } }
@media (max-width: 760px) {
  #emotes { bottom: 74px; padding: 9px; }
  #emotes div { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  #emotes div + div { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  #emotes svg { width: 40px; height: 40px; }
}
@media (max-height: 520px) { #emotes { bottom: calc(var(--strip) + 4px); max-height: calc(100dvh - var(--strip) - 12px); } #emotes svg { width: 30px; height: 30px; } }`
// The moment in each gag that says it best.
const best = { 'aura-farm': 3.8, 'frame-check': 2, 'locked-in': 1.1, cooked: 3.2, nonchalant: 1.2, 'grindset-jog': 0.72, 'main-character': 2.7, buffering: 1.3, 'group-project': 0.5, 'parking-rage': 3.7, 'npc-mode': 3.95 + 0.2, 'key-shake': 0.95 }
export function emotePanel(play) {
  const style = document.createElement('style'), panel = document.createElement('section')
  style.textContent = css
  document.head?.append(style)
  panel.id = 'emotes'
  panel.hidden = true
  panel.ariaLabel = 'Emotes'
  const face = ({ i, id }) => {
    const { x, y, path } = sketch(i, best[id])
    return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/><circle cx="${x}" cy="${y}" r="3.4" fill="currentColor"/></svg>`
  }
  const button = (e) => `<button type="button" data-emote="${e.i}">${e.i > 7 ? face(e) : `<kbd>${e.i}</kbd>`}<span>${e.name}</span></button>`
  panel.innerHTML = [emotes.filter((e) => e.i > 7), emotes.filter((e) => e.i < 8)].map((list) => '<div>' + list.map(button).join('') + '</div>').join('')
  document.querySelector('#game').append?.(panel)
  let pressed = 0, over = null
  let giveBack
  const close = () => { panel.hidden = true; pressed = 0; over = null; giveBack?.(); giveBack = null }
  const open = () => { giveBack = returnFocus(); panel.hidden = false }
  const pick = (el) => { const b = el?.closest?.('[data-emote]'); if (b) { close(); b.blur(); play(+b.dataset.emote) } }
  panel.addEventListener('click', (e) => pick(e.target))
  panel.addEventListener('pointerover', (e) => { over = e.target })
  panel.addEventListener('pointerleave', () => { over = null })
  // Tapping the campus, the chat or any other button puts it away.
  window.addEventListener('pointerdown', (e) => { if (!panel.hidden && !e.target.closest?.('#emotes, [data-do=emotes]')) close() }, true)
  window.addEventListener('blur', close)
  // Runs before the game's own keys, so Esc closes this and not the campus menu as well.
  window.addEventListener('keydown', (e) => {
    if (panel.hidden) return
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return close() }
    if (panel.contains(document.activeElement) && ['Enter', 'Space'].includes(e.code)) return e.stopImmediatePropagation()
    if (/^(Enter|Digit[1-7]|Key[BCJNP])$/.test(e.code)) close()
  }, true)
  window.addEventListener('keyup', (e) => {
    if (e.code !== EMOTE_KEY || panel.hidden || !pressed) return
    const held = performance.now() - pressed > 280
    pressed = 0
    if (!held) return
    if (over?.closest('[data-emote]')) pick(over)
    else close()
  })
  return {
    key() { if (panel.hidden) { open(); pressed = performance.now() } else close() },
    toggle() { panel.hidden ? open() : close() },
  }
}
