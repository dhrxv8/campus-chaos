// Cactus Patrol's golf cart: a desert-green cart with a beacon bar and a plastic cactus that is technically an antenna.
import * as T from 'three'
import { vehicle } from './actors.js'
import { box, cyl, metal, white } from './geometry.js'
const lamps = [0x3df0c0, 0xffb32e].map((color) => new T.MeshBasicMaterial({ color }))
const unlit = new T.MeshBasicMaterial({ color: 0x24433d })
export function patrolCart() {
  const o = vehicle(4, 0x1f7a5f)
  box(o, 0, 2.08, 0.12, 0.92, 0.05, 0.2, metal)
  const bulbs = [-1, 1].map((k) => box(o, k * 0.25, 2.15, 0.12, 0.38, 0.1, 0.17, lamps[0]))
  for (const k of [-1, 1]) box(o, k * 0.697, 0.62, -0.1, 0.012, 0.13, 1.5, white)
  const green = 0x3fa04f
  cyl(o, 0, 2.25, -0.4, 0.06, 0.07, 0.42, green)
  for (const k of [-1, 1]) {
    cyl(o, k * 0.1, 2.24 + k * 0.04, -0.4, 0.03, 0.03, 0.13, green).rotation.z = Math.PI / 2
    cyl(o, k * 0.15, 2.3 + k * 0.04, -0.4, 0.032, 0.032, 0.16, green)
  }
  o.userData.flash = (t) => bulbs.forEach((b, i) => (b.material = Math.floor(t * 5) % 2 === i ? lamps[i] : unlit))
  o.userData.flash(0)
  return o
}
