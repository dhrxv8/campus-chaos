// Wind through the palms, made in code as one stereo loop, so there is no recording to keep track of.
// Every gust period divides the length and the noise is crossfaded over the join, so it repeats without a seam.
export const PALMS = 26 // seconds
const RATE = 16000, BLEND = 2, LEVEL = 0.053 // about -25.5 dB

// The same noise every time.
function white(seed, n) {
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    out[i] = seed / 2147483648
  }
  return out
}
const pole = (hz) => 1 - Math.exp((-2 * Math.PI * hz) / RATE) // one-pole low-pass
const gust = (t) => 0.78 + 0.14 * Math.sin((2 * Math.PI * 2 * t) / PALMS) + 0.08 * Math.sin((2 * Math.PI * 5 * t) / PALMS + 1.7)

// Dry fronds knocking together: short bursts, more of them and louder while it blows.
function rustle(seed, n) {
  const count = 16 * PALMS, r = white(seed, 3 * count), out = new Float32Array(n)
  for (let b = 0; b < count; b++) {
    const at = Math.floor(((r[b * 3] + 1) / 2) * n), length = Math.floor(RATE * (0.02 + 0.05 * (r[b * 3 + 1] + 1)))
    const loud = ((r[b * 3 + 2] + 1) / 2) ** 2 * gust(at / RATE) ** 3
    for (let i = 0; i < length && at + i < n; i++) out[at + i] += loud * Math.sin((Math.PI * i) / length) ** 2
  }
  return out
}

function side(shared, seed, n) {
  const own = white(seed, n), knocks = rustle(seed + 7, n), out = new Float32Array(n)
  const a = pole(260), b = pole(900), c = pole(160), d = pole(3200), e = pole(1100)
  let deep = 0, deeper = 0, near = 0, body = 0, soft = 0, dry = 0, drier = 0, under = 0, wind = 0
  for (let i = 0; i < n; i++) {
    const x = 0.6 * shared[i] + 0.8 * own[i]
    deep += a * (x - deep)
    deeper += a * (deep - deeper)
    near += b * (x - near)
    body += b * (near - body)
    soft += c * (body - soft)
    dry += d * (x - dry)
    drier += d * (dry - drier)
    under += e * (drier - under)
    if (!(i % 256)) wind = gust(i / RATE)
    out[i] = (deeper * 2.1 + (body - soft) * 1.25) * wind + (drier - under) * (0.012 + knocks[i] * 0.06)
  }
  return out
}

export function palmLoop(ctx) {
  const size = PALMS * RATE, blend = BLEND * RATE, shared = white(11, size + blend)
  const buffer = ctx.createBuffer(2, size, RATE)
  let power = 0
  const sides = [23, 47].map((seed, channel) => {
    const long = side(shared, seed, size + blend), out = buffer.getChannelData(channel)
    for (let i = 0; i < size; i++) {
      // The run past the end fades into the start.
      const at = i < blend ? (i / blend) * (Math.PI / 2) : Math.PI / 2
      out[i] = i < blend ? long[i] * Math.sin(at) + long[size + i] * Math.cos(at) : long[i]
      power += out[i] * out[i]
    }
    return out
  })
  const gain = LEVEL / Math.sqrt(power / (2 * size))
  for (const out of sides) for (let i = 0; i < size; i++) out[i] *= gain
  return buffer
}
