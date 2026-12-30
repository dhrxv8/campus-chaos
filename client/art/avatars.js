import { painter, ink, gold, cream } from './pixels.js'
import { auraOutfits } from '../core/aura-rewards.js'
export const shirts = [
  '#a51c43',
  '#f9ae27',
  '#219c9c',
  '#8557cf',
  '#4874ce',
  '#e86956',
  '#201e39',
  '#fbf0d8',
  ...auraOutfits.map((a) => a.color),
]
export const names = ['Maroon', 'Gold', 'Lagoon', 'Lilac', 'Blue', 'Coral', 'Midnight', 'Pearl']
const skin = ['#f19d61', '#ae5b3e', '#edb27f', '#854634', '#c67543', '#ffc291']
const hair = ['#422237', '#2c192a', '#873924', '#281a31', '#22172b', '#dd722c', '#f5b846', '#683e97']
export function avatar(c, p, t = 0, scale = 1, walk = false) {
  const { box: b, line, oval } = painter(c),
    i = p.look || 0,
    o = shirts[p.outfit ?? i],
    s = skin[i],
    h = hair[p.hair ?? i]
  const cap = p.hat ?? [1, 0, 0, 2, 0, 3][i],
    extras = p.extra ?? [0, 2, 1, 0, 0, 1][i]
  const m = p.emote || 0,
    step = walk ? Math.round(Math.sin(t * 13) * 1.5) : 0
  c.save()
  c.scale(scale * (p.face || 1), scale)
  // chunky hi tops
  for (const a of [-1, 1]) {
    const x = a === -1 ? -6 : 1,
      y = step * a
    b(x, -9 + y, 6, 8, ink)
    b(x + 1, -9 + y, 4, 6, '#49446b')
    b(x + 1, -6 + y, 2, 3, '#6d6591')
    b(x + (a < 0 ? -1 : 0), -4 + y, 7, 4, ink)
    b(x + (a < 0 ? 0 : 1), -3 + y, 5, 2, cream)
    b(x + 1, -3 + y, 3, 1, o)
  }
  const bob = walk ? Math.abs(step) : Math.round(Math.sin(t * 3) * 0.65)
  c.translate(0, -bob - (m === 2 ? Math.abs(Math.sin(t * 9)) * 3 : 0))
  if (m === 2) c.rotate(Math.sin(t * 9) * 0.13)
  b(-8, -17, 15, 9, ink)
  b(-7, -16, 2, 7, '#cc6435')
  b(-6, -17, 12, 10, ink)
  b(-5, -16, 10, 8, o)
  b(-4, -9, 8, 1, '#24133655')
  b(-5, -16, 1, 7, '#ffbc6055')
  for (const a of [-1, 1]) {
    c.save()
    c.translate(a * 5, -15)
    if ((m === 1 && a === 1) || m === 2 || m === 3 || m === 4 || m === 6)
      c.rotate(-a * (m === 4 ? 1.4 : 2.15 + Math.sin(t * 9) * 0.38))
    else c.rotate(a * step * 0.14)
    b(a === 1 ? 0 : -4, 0, 4, 8, ink)
    b(a === 1 ? 0 : -3, 1, 3, 3, o)
    b(a === 1 ? 0 : -3, 4, 3, 1, gold)
    b(a === 1 ? 1 : -3, 5, 2, 2, s)
    c.restore()
  }
  b(-3, -16, 6, 2, ink)
  b(-2, -16, 4, 2, s)
  b(-2, -13, 4, 1, cream)
  b(-2, -12, 1, 2, cream)
  b(-2, -10, 4, 1, cream)
  if (extras === 2) {
    b(-4, -15, 1, 4, gold)
    b(3, -15, 1, 4, gold)
    b(-3, -11, 6, 1, gold)
    b(-1, -10, 2, 2, gold)
  }
  if ([2, 5].includes(i)) {
    b(-8, -26, 15, 10, ink)
    b(-7, -24, 13, 7, h)
  }
  b(-7, -27, 14, 10, ink)
  b(-5, -29, 10, 14, ink)
  b(-8, -22, 16, 4, ink)
  b(-6, -25, 12, 7, s)
  b(-7, -21, 14, 2, s)
  b(-4, -18, 8, 2, s)
  b(4, -24, 2, 5, '#852b3040')
  b(-5, -19, 2, 1, '#ef7856')
  b(3, -19, 2, 1, '#ef7856')
  b(-6, -27, 12, 4, h)
  b(-4, -28, 8, 2, h)
  b(-6, -24, 2, 4, h)
  b(5, -25, 1, 4, h)
  b(-4, -24, 3, 2, h)
  b(0, -24, 2, 1, h)
  if ((p.hair ?? i) % 3 === 1) {
    for (let n = -5; n <= 5; n += 3) {
      oval(n, -27 + (n % 2), 3, 3, ink)
      oval(n, -27 + (n % 2), 2, 2, h)
    }
  }
  if (i === 3 || i === 5) {
    oval(-5, -29, 4, 4, ink)
    oval(-5, -29, 3, 3, h)
  }
  b(-4, -26, 4, 1, '#ffffff2b')
  for (const x of [-3, 2]) {
    b(x, -21, 2, t % 4.4 > 4.22 ? 1 : 3, ink)
    b(x, -21, 1, 1, cream)
  }
  b(0, -17, 2, 1, '#8a3d39')
  if (extras === 1 || extras === 3) {
    b(-6, -22, 13, 1, ink)
    for (const x of [-5, 1]) {
      b(x, -22, 5, 4, ink)
      b(x + 1, -21, 3, 2, extras === 3 ? '#242441' : '#9ae1ed99')
      b(x + 1, -21, 1, 1, cream)
    }
  }
  if (cap === 1 || cap === 3) {
    b(-7, -28, 14, 5, ink)
    b(-5, -30, 10, 3, ink)
    b(-6, -27, 12, 3, o)
    b(-4, -29, 8, 3, o)
    b(-4, -28, 2, 3, '#ffffff33')
    b(1, -28, 2, 3, gold)
    b(-7, -25, cap === 1 ? 17 : 14, 2, ink)
    b(-6, -25, cap === 1 ? 15 : 12, 1, cap === 1 ? gold : cream)
  } else if (cap === 2) {
    b(-7, -26, 14, 3, ink)
    b(-6, -26, 12, 2, gold)
    b(-6, -26, 12, 1, o)
  }
  if (p.kind === 'mascot' || cap === 4) {
    for (const a of [-1, 1]) {
      line(a * 4, -26, a * 8, -33, ink, 3)
      line(a * 4, -26, a * 8, -32, gold, 2)
    }
    b(-7, -28, 14, 5, '#ff9129')
    b(-4, -28, 8, 4, gold)
    b(-2, -25, 4, 2, cream)
  }
  if (m === 5) {
    b(-2, -22, 5, 5, ink)
    b(-1, -21, 3, 3, s)
  }
  if (m === 6) {
    b(-2, -35, 4, 3, '#ff4c68')
    b(-3, -36, 2, 3, '#ff4c68')
    b(1, -36, 2, 3, '#ff4c68')
    b(-1, -32, 2, 1, '#ff4c68')
  }
  c.restore()
}
