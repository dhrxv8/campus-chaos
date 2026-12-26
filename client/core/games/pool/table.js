// Metres from the centre of the cloth. Ball number is always its index, 0 is the cue.
export const X = 1.32, Z = X / 2, R = 0.034, D = R * 2, MOUTH = 0.084
export const pockets = [-Z, Z].flatMap((z) => [-X, 0, X].map((x) => [x, z]))
export const group = (i) => i === 8 ? 8 : i > 8 ? 2 : i ? 1 : 0
export const names = ['Open table', 'Solids', 'Stripes']
export const level = ['Easy', 'Medium', 'Hard']
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const snap = (n) => Math.round(n * 10000) / 10000 || 0
export const point = (x, z) => [snap(x), snap(z)]
export const left = (balls, set) => balls.reduce((n, b, i) => n + !!(b && group(i) === set), 0)
export function target(p) {
  const set = p.groups[p.seat]
  if (!set && !p.balls.some((b, i) => b && i && i !== 8)) return 8
  return set && !left(p.balls, set) ? 8 : set
}
export const legal = (set, id) => !!id && (set ? group(id) === set : id !== 8)

export function rack(rand) {
  const balls = [[-X / 2, 0]], bag = []
  for (let i = 1; i <= 15; i++) if (i !== 8) bag.push(i)
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[bag[i], bag[j]] = [bag[j], bag[i]]
  }
  // Opposite groups in the back corners. The eight sits in the middle.
  const a = bag.pop(), b = bag.splice(bag.findIndex((i) => group(i) !== group(a)), 1)[0]
  const gap = D + 0.0003
  for (let row = 0; row < 5; row++) for (let k = 0; k <= row; k++) {
    const id = row === 2 && k === 1 ? 8 : row === 4 && k === 0 ? a : row === 4 && k === 4 ? b : bag.pop()
    balls[id] = point(X / 2 + row * gap * Math.sqrt(0.75), (k - row / 2) * gap)
  }
  return balls
}
export function free(balls, q, kitchen = false) {
  return Math.abs(q[0]) <= X - R && Math.abs(q[1]) <= Z - R && (!kitchen || q[0] <= -X / 2)
    && pockets.every((p) => distance(p, q) > MOUTH)
    && balls.every((b, i) => !i || !b || distance(q, b) >= D)
}
// Search out from the head or foot spot. Respot the eight along the long string first.
export function spot(balls, foot = false) {
  const start = (foot ? X : -X) / 2
  for (let row = 0; row <= 8; row++) for (let k = 0; k <= 28; k++) for (const side of [1, -1]) {
    const q = point(start + side * k * (D + 0.001), row * (D + 0.001))
    if (free(balls, q, !foot) && (!foot || !balls[0] || distance(balls[0], q) >= D)) return q
  }
}

// First contact for the aiming line. This is a ray, never a second simulation.
export function guide(balls, angle) {
  const [x, z] = balls[0], dx = Math.cos(angle), dz = Math.sin(angle)
  let along = Math.min((X - R - Math.sign(dx) * x) / Math.abs(dx), (Z - R - Math.sign(dz) * z) / Math.abs(dz)), id = 0
  for (let i = 1; i < balls.length; i++) {
    if (!balls[i]) continue
    const a = balls[i][0] - x, b = balls[i][1] - z, near = a * dx + b * dz, off = a * dz - b * dx
    if (near <= 0 || Math.abs(off) >= D) continue
    const t = Math.max(0, near - Math.sqrt(D * D - off * off))
    if (t <= along) { along = t; id = i }
  }
  return { id, x: x + dx * along, z: z + dz * along }
}
