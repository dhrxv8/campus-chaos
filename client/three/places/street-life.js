// Draws the club tables and the boats of geo/life.js.
import * as T from 'three'
import { booths, tent, rental, adrift, dragon } from '../../geo/life.js'
import { sites } from '../../core/world.js'
import { Kit, Atlas, frame, at, shift, turned } from './town-kit.js'

const dark = 0x2b2a28, white = 0xf4f1e8, wood = 0x8a5f3f, css = (hex) => '#' + hex.toString(16).padStart(6, '0')
const lettering = (ground, ink, big, small) => (c, w, h) => {
  c.fillStyle = ground; c.fillRect(0, 0, w, h)
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
  let size = 62
  do c.font = `800 ${(size -= 2)}px Arial,sans-serif`; while (c.measureText?.(big)?.width > w - 30)
  c.fillText(big, w / 2, h * (small ? 0.36 : 0.5))
  if (small) { c.font = '600 30px Georgia,serif'; c.fillText(small, w / 2, h * 0.76) }
}
// A pointed hull lying along the frame's out direction.
function hull(k, f, length, width, height, hex, deck = hex) {
  const l = length / 2, w = width / 2
  const line = (y, s) => [at(f, 0, y, -l * s), at(f, w * s, y, -l * 0.55 * s), at(f, w * s, y, l * 0.55 * s), at(f, 0, y, l * s), at(f, -w * s, y, l * 0.55 * s), at(f, -w * s, y, -l * 0.55 * s)]
  const keel = line(-0.04, 0.8), rim = line(height, 1)
  for (let i = 0; i < 6; i++) k.quad('roof', keel[i], keel[(i + 1) % 6], rim[(i + 1) % 6], rim[i], hex)
  k.quad('roof', rim[0], rim[1], rim[2], rim[3], deck); k.quad('roof', rim[0], rim[3], rim[4], rim[5], deck)
}
function boat(k, f, kind, hex) {
  if (kind === 'kayak') {
    hull(k, f, 2, 0.48, 0.17, hex)
    k.box('solid', f, 0, 0.17, -0.1, 0.24, 0.03, 0.46, dark)
    k.bar('solid', at(f, -0.6, 0.23, 0.22), at(f, 0.6, 0.29, 0.22), 0.018, dark, 3)
    for (const s of [-1, 1]) k.box('solid', f, s * 0.62, 0.23 + s * 0.03, 0.22, 0.14, 0.025, 0.2, white)
    return
  }
  hull(k, f, 1.5, 0.95, 0.26, hex, white)
  for (const s of [-1, 1]) {
    k.box('solid', f, s * 0.2, 0.26, -0.12, 0.28, 0.07, 0.26, dark); k.box('solid', f, s * 0.2, 0.26, -0.28, 0.28, 0.3, 0.06, dark)
    for (const z of [-0.42, 0.34]) k.bar('solid', at(f, s * 0.42, 0.24, z), at(f, s * 0.42, 1.05, z), 0.016, dark, 3)
  }
  k.box('roof', f, 0, 1.05, -0.04, 0.98, 0.05, 0.92, hex)
}
export function build(root, { elevation, m }) {
  const signs = booths.flatMap(([, , , , name, small, hex], i) => [
    { id: 'club' + i, w: 512, h: 150, paint: lettering('#f4f1e8', css(0x2b2a28), name, small) },
    { id: 'top' + i, w: 512, h: 80, paint: lettering(css(hex), hex === 0xffc232 ? '#2b2a28' : '#fff6e2', name) },
  ])
  const atlas = new Atlas(2048, [...signs, { id: 'rental', w: 768, h: 190, glow: 0.5, paint: lettering('#1f4e5f', '#fff6e2', rental.sign, rental.small) }])
  const k = new Kit(root, m, 'Street life', atlas, 256) // wide tiles: few, small things
  for (const [i, [x, z, nx, nz, , , hex]] of booths.entries()) {
    const y = elevation(x, z), f = frame(x, y, z, nx, nz), r = tent.leg
    for (const u of [-r, r]) for (const o of [-r, r]) k.bar('solid', at(f, u, -0.05, o), at(f, u, 1.42, o), 0.022, 0xd7d7d2, 4)
    // Canopy: a short skirt and four slopes to the peak.
    const c = [at(f, -r, 1.42, r), at(f, r, 1.42, r), at(f, r, 1.42, -r), at(f, -r, 1.42, -r)], low = c.map(([a, b, d]) => [a, b - 0.17, d]), peak = at(f, 0, 1.92, 0)
    for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; k.quad('roof', c[j], c[n], peak, peak, hex, null, j % 2 ? 0.9 : 1); k.quad('roof', low[j], low[n], c[n], c[j], hex) }
    k.sign(f, 'top' + i, 0, 1.25, r + 0.012, r * 1.9, 0.17)
    // Table with a cloth, the banner on its front, a stack of flyers and two folding chairs.
    k.box('solid', f, 0, 0, 0.5, 1.15, 0.47, 0.46, hex)
    k.box('solid', f, 0, 0.47, 0.5, 1.17, 0.025, 0.48, white)
    k.sign(f, 'club' + i, 0, 0.08, 0.741, 1.08, 0.32)
    k.box('solid', f, -0.3, 0.495, 0.46, 0.2, 0.05, 0.14, 0xf2c14e); k.box('solid', f, 0.28, 0.495, 0.55, 0.16, 0.14, 0.16, 0x2e86ab)
    for (const u of [-0.32, 0.32]) {
      k.box('solid', f, u, 0.27, 0.02, 0.26, 0.03, 0.24, dark); k.box('solid', f, u, 0.3, -0.1, 0.26, 0.24, 0.03, dark)
      for (const a of [-0.11, 0.11]) for (const o of [-0.08, 0.11]) k.bar('solid', at(f, u + a, 0, o), at(f, u + a, 0.27, o), 0.012, 0x9a9a96, 3)
    }
  }
  // The dock runs out from the shore, with its sign at the landward end and boats tied on both sides.
  const level = elevation(sites.lake.cx, sites.lake.cy) + 0.18
  const land = elevation(rental.x, rental.z + 1), f = frame(rental.x, level, rental.z, 0, -1)
  k.box('solid', f, 0, 0.06, rental.length / 2, 1.3, 0.1, rental.length, wood)
  for (let o = 0.4; o < rental.length; o += 1.6) for (const u of [-0.66, 0.66]) k.bar('solid', at(f, u, -0.5, o), at(f, u, 0.34, o), 0.06, 0x5d4632, 5)
  for (const [u, o, kind, hex] of [[-1.35, 3, 'pedal', 0xe4572e], [-1.35, 5, 'pedal', 0x2e86ab], [-1.35, 7, 'pedal', 0xf2c14e], [1.15, 2.6, 'kayak', 0xf2c14e], [1.15, 5, 'kayak', 0xe4572e], [1.15, 7.4, 'kayak', 0x4d7a4a]]) boat(k, shift(f, u, 0, o), kind, hex)
  const post = frame(rental.x, land, rental.z + 0.6, 0, 1)
  for (const u of [-1, 1]) k.bar('solid', at(post, u, -0.2, 0), at(post, u, 1.5, 0), 0.045, dark, 5)
  k.sign(post, 'rental', 0, 0.9, 0.05, 2.3, 0.57); k.box('solid', post, 0, 0.88, 0, 2.34, 0.61, 0.06, 0x1f4e5f)
  // Dragon boat: a long low hull, a head at the bow, a tail and rows of benches.
  const d = turned(dragon.x, level, dragon.z, dragon.heading)
  hull(k, d, 7.4, 0.85, 0.3, 0xb8322a, 0x6d4a2c)
  for (let o = -2.4; o <= 2.4; o += 0.6) k.box('solid', d, 0, 0.3, o, 0.62, 0.05, 0.16, wood)
  k.box('solid', d, 0, 0.26, 3.6, 0.18, 0.62, 0.2, 0x2c6e49); k.box('solid', d, 0, 0.86, 3.75, 0.3, 0.26, 0.46, 0x2c6e49)
  k.box('solid', d, 0, 0.9, 4.02, 0.22, 0.09, 0.16, 0xffc232); k.box('solid', d, 0, 0.26, -3.65, 0.14, 0.55, 0.16, 0xffc232)
  k.flush(['solid', 'roof'])
  // Boats out on the water ride the same small swell as the lake.
  const afloat = new T.Group(); afloat.name = 'boats adrift'; root.add(afloat)
  const a = new Kit(afloat, m, 'Boats adrift', undefined, 256)
  for (const [x, z, heading, kind, hex] of adrift) boat(a, turned(x, level, z, heading), kind, hex)
  a.flush()
  return (t, day) => { afloat.position.y = 0.03 * Math.sin(t); atlas.night(day) }
}
