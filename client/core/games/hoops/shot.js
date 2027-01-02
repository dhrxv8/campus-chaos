// Court coordinates in metres, looking down -z. Only the match runs flight().
export const BALL = 0.12, RIM = 0.24, HEIGHT = 3.05, BOARD = -0.41, LINE = 4.25
export const WINDUP = 0.32, REPLAY = 2.15
const G = 9.81, T = 1.16, STEP = 1 / 240
const mm = (n) => Math.round(n * 1000) / 1000

// Give the marked sweet spot a little forgiveness, then open out to a full air ball.
const offset = (v, width) => Math.sign(v) * (Math.min(0.19, Math.abs(v)) * 0.31 + Math.max(0, Math.abs(v) - 0.19) * width)

export function flight(aim, power) {
  let x = 0, y = 2.05, z = LINE - 0.39
  let vx = offset(aim, 1.18) / T, vy = (HEIGHT - y) / T + G * T / 2, vz = (-z - offset(power, 1.45)) / T
  const path = [], hits = []
  let made = false, rim = false, verdict = 0, t = 0
  const record = () => path.push([mm(t), mm(x), mm(y), mm(z)])
  function hit(kind) {
    if (hits.length < 10 && (hits.at(-1)?.[1] !== kind || t - hits.at(-1)[0] > 0.065)) hits.push([mm(t), kind])
  }
  record()
  for (let i = 1; i <= 540; i++) {
    const before = y, contacts = hits.length
    t = i * STEP
    x += vx * STEP
    z += vz * STEP
    y += (vy - G * STEP / 2) * STEP
    vy -= G * STEP
    if (!verdict) {
      if (z < BOARD + BALL && vz < 0 && y > HEIGHT - 0.15 && y < HEIGHT + 1.15 && Math.abs(x) < 1.05) {
        z = BOARD + BALL
        vz *= -0.65
        hit('board')
      }
      // Closest point on the steel ring, then reflect only the incoming normal speed.
      const r = Math.hypot(x, z), d = Math.hypot(r - RIM, y - HEIGHT)
      if (d < BALL + 0.014 && d > 0) {
        const nx = (r - RIM) * x / (r * d), nz = (r - RIM) * z / (r * d), ny = (y - HEIGHT) / d
        const normal = vx * nx + vy * ny + vz * nz
        if (normal < 0) {
          vx -= 1.64 * normal * nx
          vy -= 1.64 * normal * ny
          vz -= 1.64 * normal * nz
          hit('rim')
          rim = true
        }
      }
      if (before >= HEIGHT && y < HEIGHT && r < RIM - BALL) {
        made = true
        verdict = t
        hit('net')
        vx *= 0.12
        vz *= 0.12
        vy *= 0.65
      } else if ((y < HEIGHT - 0.24 && vy < 0) || t >= 1.95) verdict = t
    }
    if (y <= BALL) {
      y = BALL
      vy *= -0.64
      vx *= 0.8
      vz *= 0.8
      hit('floor')
    }
    if (i % 10 === 0 || contacts !== hits.length) record()
  }
  return { path, hits, verdict: mm(verdict), made, rim, bad: !made && !rim && Math.max(Math.abs(aim), Math.abs(power)) >= 0.61 }
}

// Replay the very same samples for every camera, including the slow-motion cut.
export function sample(path, t) {
  let lo = 0, hi = path.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (path[mid][0] > t) hi = mid
    else lo = mid
  }
  const a = path[lo], b = path[hi], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))
  return [1, 2, 3].map((i) => a[i] + k * (b[i] - a[i]))
}
