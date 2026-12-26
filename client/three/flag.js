// The flag that orientation tours follow, held up beside the guide.
import { group, rod, box, bake, metal, white, gold, maroon } from './geometry.js'
export function flag() {
  const o = group()
  rod(o, [0.33, 0.62, 0.1], [0.33, 2.5, 0.1], 0.014, metal)
  box(o, 0.61, 2.3, 0.1, 0.54, 0.36, 0.018, gold)
  // A lone question mark. The rest of the words fell off.
  for (const z of [0.086, 0.114]) {
    box(o, 0.61, 2.42, z, 0.15, 0.036, 0.006, maroon)
    box(o, 0.67, 2.37, z, 0.036, 0.13, 0.006, maroon)
    box(o, 0.63, 2.31, z, 0.1, 0.036, 0.006, maroon)
    box(o, 0.6, 2.275, z, 0.036, 0.06, 0.006, maroon)
    box(o, 0.6, 2.19, z, 0.04, 0.04, 0.006, white)
  }
  bake(o)
  return o
}
