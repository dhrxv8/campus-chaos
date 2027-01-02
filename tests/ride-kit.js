// Drives a real browser player along a line of map points with the keys a person would hold.
// Where the player is comes from the server, so the check also works when drawing is slow.
import { dist } from '../client/core/config.js'
const bend = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function pilot(page, p, line) {
  const down = new Set(), at = [0]
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const spot = (s) => {
    let i = 1
    while (i < at.length - 1 && s > at[i]) i++
    const [a, b] = [line[i - 1], line[i]], k = Math.min(1, (s - at[i - 1]) / (at[i] - at[i - 1]))
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k }
  }
  let along = 0, view = 0
  const hold = async (want) => {
    for (const k of [...down]) if (!want.includes(k)) { down.delete(k); await page.keyboard.up(k) }
    for (const k of want) if (!down.has(k)) { down.add(k); await page.keyboard.down(k) }
  }
  return {
    get along() { return along },
    length: at.at(-1),
    stop: () => hold([]),
    // One decision. Returns true at the end of the line.
    async step() {
      while (along < at.at(-1) && dist(spot(along + 0.5), p) <= dist(spot(along), p)) along += 0.5
      if (along > at.at(-1) - 1.5) { await hold([]); return true }
      // Holding only W sends the way the camera looks, which is how far the player has turned.
      if (Math.hypot(p.input.x, p.input.y) > 0.5) view = Math.atan2(-p.input.x, -p.input.y)
      const to = spot(Math.min(at.at(-1), along + 5)), off = bend(Math.atan2(p.x - to.x, p.y - to.y) - view)
      const turn = Math.abs(off) < 0.09 ? [] : [p.vehicle >= 3 ? (off > 0 ? 'a' : 'd') : off > 0 ? 'ArrowLeft' : 'ArrowRight']
      await hold(['w', ...turn])
      return false
    },
  }
}
