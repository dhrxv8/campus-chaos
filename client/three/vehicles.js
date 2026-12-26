import { maroon } from './geometry.js'
import { scooter, longboard, bicycle } from './vehicles-light.js'
import { cart } from './vehicles-cart.js'
import { car } from './vehicles-car.js'
import { jetpack, helicopter, sport } from './vehicles-prizes.js'

// Forward is +Z, wheels rest on y = 0. Geometry and materials are built once per
// colour and shared, so callers may add, clone and drop these groups freely.
const fleet = [, scooter, longboard, bicycle, cart, car, jetpack, helicopter, sport]
export function vehicle(mode, col = maroon) {
  return fleet[mode](col)
}
