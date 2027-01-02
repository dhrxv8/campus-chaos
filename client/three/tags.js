// Name tags of people standing close together landed on top of each other. The nearest keeps
// its place, the next goes up a line, and with no line free it is left faint behind.
export const LINE = 23
export function placeTags(tags) {
  const taken = []
  for (const tag of [...tags].sort((a, b) => a.far - b.far)) {
    let y = tag.y, over
    const blocker = () => taken.find((o) => Math.abs(o.y - y) < LINE - 1 && Math.abs(o.x - tag.x) < (o.w + tag.w) / 2)
    // Step over whatever is in the way, but no more than two lines or it floats off its owner.
    while ((over = blocker()) && tag.y - y <= 2.5 * LINE) y = over.y - LINE
    tag.faint = tag.y - y > 2.5 * LINE
    tag.lift = tag.faint ? 0 : tag.y - y
    if (!tag.faint) taken.push({ x: tag.x, y, w: tag.w })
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
