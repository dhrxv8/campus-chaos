// Tiny pixel drawing primitives shared by the panorama and the game.
export const ink = '#21162e',
  gold = '#ffcb43',
  cream = '#fff3ce'
export function painter(c) {
  function box(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function line(x, y, u, v, color, size = 1) {
    const steps = Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y), 1))
    for (let i = 0; i <= steps; i++)
      box(x + ((u - x) * i) / steps, y + ((v - y) * i) / steps, size, size, color)
  }
  function oval(x, y, w, h, color) {
    for (let i = -Math.floor(h); i <= h; i++) {
      const a = Math.round(w * Math.sqrt(1 - (i / h) ** 2))
      box(x - a, y + i, 2 * a + 1, 1, color)
    }
  }
  function poly(points, color) {
    const ys = points.map((v) => v[1])
    for (let i = Math.round(Math.min(...ys)); i <= Math.max(...ys); i++) {
      const xs = []
      points.forEach(([x, y], j) => {
        const [a, b] = points[(j + 1) % points.length]
        if ((y <= i && b > i) || (y > i && b <= i)) xs.push(x + ((a - x) * (i - y)) / (b - y))
      })
      xs.sort((a, b) => a - b)
      for (let k = 0; k + 1 < xs.length; k += 2)
        box(xs[k], i, Math.round(xs[k + 1]) - Math.round(xs[k]) + 1, 1, color)
    }
  }
  function sky(x, y, w, h, stops) {
    const grad = c.createLinearGradient(0, y, 0, y + h)
    stops.forEach((color, i) => grad.addColorStop(i / (stops.length - 1), color))
    box(x, y, w, h, grad)
  }
  return { box, line, oval, poly, sky }
}
export function buffer(w, h, fn) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  const ctx = a.getContext('2d')
  ctx.imageSmoothingEnabled = false
  fn(ctx)
  return a
}
export function star(c, x, y, color = cream, r = 3) {
  const { box } = painter(c)
  box(x - r, y, r * 2 + 1, 1, color)
  box(x, y - r, 1, r * 2 + 1, color)
  if (r >= 3) box(x - 1, y - 1, 3, 3, color)
}
export function palm(c, x, y, h, far = false, lean = 0) {
  const { line, box } = painter(c)
  const trunk = far ? '#733956' : '#321f39',
    dark = far ? '#713654' : '#261d3b',
    low = far ? '#94435a' : '#145054',
    high = far ? '#cb645d' : '#378060'
  const k = h / 60
  const cx = x + lean,
    cy = y - h
  for (let i = 0; i < h; i++) {
    const w = Math.max(1, Math.round((3 - i / h) * k)),
      dx = x + lean * (i / h) ** 1.4
    box(dx - w, y - i, w * 2 + 1, 1, trunk)
    if (k > 0.6) {
      box(dx - w + 1, y - i, w * 0.9, 1, i % 7 < 2 ? '#69374a' : '#935045')
      box(dx + w - 1, y - i, 1, 1, '#e47b4d')
    }
  }
  for (let f = 0; f < 12; f++) {
    const dir = f % 2 ? -1 : 1,
      r = Math.floor(f / 2)
    const span = [8, 19, 27, 22, 14, 7][r] * k,
      rise = [18, 13, 7, 2, -2, -5][r] * k
    for (let i = 0; i < 25; i++) {
      let t = i / 24,
        dy =
          cy - rise * (1 - (1 - t) ** 3) + (7 + r) * k * t * t + (dir > 0 ? 1 : -1) * Math.sin(t * 4) * k
      let dx = cx + dir * t * span,
        sz = k * (1 - t) * 5
      const len = (i % 4 === 0 ? 5 : 9) * k * (1 - t * 0.65)
      line(dx, dy, dx + dir * sz, dy + len, dark, Math.max(1, Math.round(k * 1.4)))
      if (i % 3 !== 1)
        line(
          dx,
          dy,
          dx + dir * (sz + 1),
          dy + len * 0.57,
          r < 4 ? low : trunk,
          Math.max(1, Math.round(k)),
        )
      box(dx, dy, Math.max(1, k * 1.4), Math.max(1, k), r < 3 ? high : low)
    }
  }
}
export function cactus(c, x, y, k = 1, shade = '#24344b', light = '#448069') {
  const { box } = painter(c)
  for (const [a, b, w, h] of [
    [-1, -15, 3, 15],
    [-5, -8, 5, 2],
    [-6, -12, 2, 5],
    [1, -6, 5, 2],
    [5, -10, 2, 5],
  ]) {
    box(x + a * k, y + b * k, w * k, h * k, shade)
    box(x + a * k, y + b * k, k, h * k, light)
  }
}
