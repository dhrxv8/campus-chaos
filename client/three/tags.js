// Name tags of people standing close together landed on top of each other. The nearest keeps
// its place, the next goes up a line, and with no line free it is left faint behind.
export const LINE = 23
// What people say takes room too: a bubble covers a neighbour's name, or a neighbour's name cuts
// into it. Each box is {x, y, w, h, far} around its middle, and a bubble has the `tag` of its owner.
export function placeTags(tags, said = []) {
  const taken = []
  const boxes = [...tags, ...said].sort((a, b) => a.far - b.far)
  for (const box of boxes) {
    const speech = said.includes(box), h = box.h ?? LINE - 1
    // A bubble rides up with its owner's name, and climbs much higher than a name before giving up.
    const from = box.y - (speech ? box.tag?.lift || 0 : 0), reach = (speech ? 9 : 2.5) * LINE
    let y = from, over
    const blocker = () => taken.find((o) => Math.abs(o.y - y) < (o.h + h) / 2 && Math.abs(o.x - box.x) < (o.w + box.w) / 2)
    // Step over whatever is in the way, but not so far that it floats off its owner.
    while ((over = blocker()) && from - y <= reach) y = over.y - (over.h + h) / 2 - 1
    const lost = from - y > reach
    if (speech) {
      // Words are never dimmed: with no room they stay where their owner is.
      if (lost) y = from
      box.lift = box.y - y
    } else {
      box.faint = lost
      box.lift = lost ? 0 : box.y - y
    }
    if (speech || !lost) taken.push({ x: box.x, y, w: box.w, h })
  }
  // Farthest first, so whoever is nearer is painted over them.
  return [...tags].sort((a, b) => b.far - a.far)
}

// The quest card is drawn over the canvas, so a goal label behind it cannot be read. It goes under
// the card, or beside it where the card takes most of the height.
export function besideCard(x, y, half, card, h, w) {
  if (!card || x - half > card.right + 4 || x + half < card.left - 4 || y - 11 > card.bottom + 4 || y + 11 < card.top - 4) return [x, y]
  if (card.bottom + 19 < h * 0.7) return [x, card.bottom + 19]
  return [Math.min(w - half, card.right + half + 6), y]
}
