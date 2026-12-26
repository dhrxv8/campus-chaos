// The round wipe between two scenes, as in old cartoons. It covers the picture at once, waits for
// the next scene to be built and then opens on it, so that pause is never seen.
const OPEN = 0.5
export function wipe(doc = globalThis.document) {
  let sheet, at = -1
  return {
    // Answers whether the picture is covered. Not for people who asked for less motion.
    close() {
      if (!doc?.querySelector || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
      if (!sheet) {
        const under = doc.querySelector('#labels')
        if (!under?.after) return false
        sheet = doc.createElement('div')
        sheet.id = 'wipe'
        Object.assign(sheet.style, { position: 'fixed', inset: 0, pointerEvents: 'none' })
        // Above the world, below every panel and menu.
        under.after(sheet)
      }
      sheet.style.background = '#2a0f1e'
      sheet.hidden = false
      at = 0
      return true
    },
    tick(dt) {
      if (at < 0) return
      at += dt / OPEN
      if (at >= 1) { at = -1; sheet.hidden = true; return }
      const r = at * at * (3 - 2 * at) * 78
      sheet.style.background = `radial-gradient(circle at 50% 56%, transparent ${r}vmax, #2a0f1e calc(${r}vmax + 2px))`
    },
  }
}
