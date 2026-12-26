// Court in front of the campus store on Orange Street: gold umbrellas, white tables and bike racks,
// placed from the June 2025 aerial and an April 2025 street photo.
import { Kit, frame, nearOnly } from './town-kit.js'
import * as prop from './town-props.js'
export function build(root, { elevation, m }) {
  const k = new Kit(root, m, 'Store court')
  for (const [x, z] of [[912.4, 1204.4], [915.6, 1204.6], [912.4, 1207.4], [915.8, 1207.6]]) prop.cafe(k, frame(x, elevation(x, z), z, 0, -1), 0xd9a441)
  const hues = [0x3c6f9c, 0x8c2f38, 0x4b4f52, 0xc9c6bd, 0x4f7d5a, 0xb5652f]
  for (let i = 0; i < 9; i++) {
    const x = 932.6 + i * 1.02, z = 1207.6, y = elevation(x, z)
    if (i % 2 === 0) { k.bar('solid', [x, y, z - 0.35], [x, y + 0.55, z - 0.35], 0.03, 0x8d9295, 6); k.bar('solid', [x, y + 0.55, z - 0.35], [x, y + 0.55, z + 0.35], 0.03, 0x8d9295, 6); k.bar('solid', [x, y + 0.55, z + 0.35], [x, y, z + 0.35], 0.03, 0x8d9295, 6) }
    if (i !== 4) prop.bike(k, frame(x + 0.2, y, z, 1, 0), hues[i % 6])
  }
  const near = nearOnly(k.flush(), 110)
  return (t, day, x, z) => near(x, z)
}
