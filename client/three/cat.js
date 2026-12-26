// Dean Whiskers. A small stand-in built from the shared primitives: same call shape as
// student(), so a better model can replace it without touching anything else.
import { group, ball, cyl, rod, bake, metal, white, gold, maroon } from './geometry.js'
export function cat() {
  const root = group(), body = group(root), head = group(root, 0, 0.47, 0.2), tail = group(root, 0, 0.3, -0.24)
  const fur = 0x34343c, legs = []
  ball(body, 0, 0.29, -0.02, 0.125, 0.125, 0.26, fur)
  ball(body, 0, 0.3, 0.15, 0.105, 0.13, 0.1, white)
  bake(body)
  ball(head, 0, 0, 0, 0.125, 0.112, 0.112, fur)
  ball(head, 0, -0.036, 0.083, 0.062, 0.046, 0.05, white)
  ball(head, 0, -0.018, 0.13, 0.015, 0.012, 0.012, 0xd98989)
  for (const k of [-1, 1]) {
    cyl(head, k * 0.073, 0.115, -0.005, 0.004, 0.047, 0.1, fur, 5)
    ball(head, k * 0.048, 0.02, 0.095, 0.027, 0.02, 0.02, gold)
    ball(head, k * 0.048, 0.02, 0.112, 0.007, 0.018, 0.008, metal)
    // Heavy lids. He has seen your transcript.
    ball(head, k * 0.048, 0.037, 0.099, 0.033, 0.012, 0.023, fur)
    for (const y of [-0.045, -0.028]) rod(head, [k * 0.04, -0.036, 0.12], [k * 0.17, y, 0.1], 0.0025, white, 0.001, 4)
  }
  // Mortarboard and a bow tie. Nobody gave them to him.
  cyl(head, 0, 0.108, -0.005, 0.08, 0.085, 0.045, maroon, 12)
  cyl(head, 0, 0.14, -0.005, 0.17, 0.17, 0.016, maroon, 4)
  rod(head, [0, 0.15, 0], [0.13, 0.145, 0.03], 0.005, gold)
  rod(head, [0.13, 0.145, 0.03], [0.135, 0.06, 0.035], 0.009, gold)
  for (const k of [-1, 1]) rod(head, [0, -0.115, 0.07], [k * 0.065, -0.12, 0.066], 0.008, maroon, 0.028, 6)
  bake(head)
  rod(tail, [0, 0, 0], [0, 0.17, -0.12], 0.028, fur)
  rod(tail, [0, 0.17, -0.12], [0, 0.36, -0.08], 0.026, fur, 0.018)
  bake(tail)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const leg = group(root, x * 0.068, 0.24, z * 0.145)
    cyl(leg, 0, -0.11, 0, 0.034, 0.03, 0.22, fur, 8)
    ball(leg, 0, -0.215, 0.015, 0.038, 0.024, 0.05, white)
    bake(leg)
    legs.push([leg, x * z])
  }
  root.scale.setScalar(1.25)
  root.userData.animate = (t, speed) => {
    const go = Math.min(1, speed)
    for (const [leg, k] of legs) leg.rotation.x = Math.sin(t * (6 + speed * 2.4)) * 0.65 * k * go
    tail.rotation.z = Math.sin(t * 1.7) * 0.38
    head.rotation.z = (1 - go) * Math.sin(t * 0.6) * 0.09
    body.position.y = Math.abs(Math.sin(t * 9)) * 0.018 * go
  }
  return root
}
