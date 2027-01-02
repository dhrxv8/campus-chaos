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
