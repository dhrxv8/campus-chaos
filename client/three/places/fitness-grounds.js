// Fields, sand courts and pool of the Sun Devil Fitness Complex, measured from the June 2025 aerial.
import * as T from 'three'
import { masts } from '../../geo/plazas.js'
import { Kit, frame, nearOnly } from './town-kit.js'
import * as prop from './town-props.js'
const white = 0xf3f1ea, steel = 0x9a9da0, dark = 0x4a4d50
export function build(root, { elevation, m }) {
  const k = new Kit(root, m, 'Fitness grounds'), fine = new Kit(root, m, 'Fitness grounds detail')
  // Painted line that follows the ground.
  const line = (x0, z0, x1, z1, w = 0.09, hex = white, lift = 0.05) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(l / 2.5)), ux = (x1 - x0) / l, uz = (z1 - z0) / l, P = (t, s) => { const x = x0 + ux * t - uz * s, z = z0 + uz * t + ux * s; return [x, elevation(x, z) + lift, z] }
    for (let i = 0; i < n; i++) { const a = (i * l) / n, b = ((i + 1) * l) / n; k.quad('roof', P(a, w / 2), P(b, w / 2), P(b, -w / 2), P(a, -w / 2), hex) }
  }
  const rect = (a, b, c, d) => { line(a, b, c, b); line(c, b, c, d); line(c, d, a, d); line(a, d, a, b) }
  for (const [z0, z1] of [[1273, 1296], [1299, 1321.8], [1325, 1347.6]]) {
    rect(957.6, z0, 1014.4, z1); for (const x of [963.6, 975, 986.4, 997.8, 1009]) line(x, z0, x, z1)
    line(963.6, (z0 + z1) / 2, 1009, (z0 + z1) / 2)
  }
  const bar = (a, b, w = 0.05, hex = white) => fine.bar('solid', a, b, w, hex, 5)
  // Goals: [x, z, half width, facing south or north]
  for (const [x, z, w, s] of [[906, 1270.6, 2.3, 1], [935.6, 1280.4, 2.3, 1], [935.8, 1304.8, 2.3, -1], [918, 1322, 2.3, 1], [915.6, 1351.8, 2.3, -1], [894.6, 1346.6, 2.3, -1]]) {
    const y = elevation(x, z), h = 1.45, d = -s * 1.1
    for (const e of [-1, 1]) { bar([x + e * w, y, z], [x + e * w, y + h, z]); bar([x + e * w, y + h, z], [x + e * w, y + 0.05, z + d], 0.03); bar([x + e * w, y + 0.05, z], [x + e * w, y + 0.05, z + d], 0.03) }
    bar([x - w, y + h, z], [x + w, y + h, z]); bar([x - w, y + 0.05, z + d], [x + w, y + 0.05, z + d], 0.03)
    for (let i = 1; i < 14; i++) { const q = x - w + (i * 2 * w) / 14; bar([q, y + h, z], [q, y + 0.05, z + d], 0.008, 0xd5d5cf) }
    for (let i = 1; i < 6; i++) { const t = i / 6; bar([x - w, y + h * (1 - t), z + d * t], [x + w, y + h * (1 - t), z + d * t], 0.008, 0xd5d5cf) }
  }
  // Nets across the sand courts.
  for (const z of [1275.6, 1288.6, 1305.8, 1319.8, 1337]) {
    const a = 948.2, b = 955, y = elevation(951.6, z)
    for (const x of [a, b]) fine.drum('solid', x, y - 0.1, z, 0.06, 1.65, dark, 8)
    for (const [h, w] of [[1.52, 0.03], [0.95, 0.02]]) bar([a, y + h, z], [b, y + h, z], w, white)
    for (let i = 1; i < 20; i++) { const x = a + ((b - a) * i) / 20; bar([x, y + 0.95, z], [x, y + 1.52, z], 0.007, 0x40403e) }
    for (const h of [1.1, 1.24, 1.38]) bar([a, y + h, z], [b, y + h, z], 0.007, 0x40403e)
  }
  // Field lights: tall poles with two rows of lamps.
  for (const [x, z] of masts) {
    const y = elevation(x, z), h = 13
    k.drum('solid', x, y - 0.1, z, 0.2, h, steel, 8, 0.09)
    for (const s of [-1, 1]) for (const q of [0, 0.55]) { k.box('solid', frame(x + s * 0.25, y + h - 0.7 + q, z, s, 0), 0, 0, 0, 2.2, 0.08, 0.08, dark, { back: true }); for (let i = 0; i < 4; i++) k.box('glow', frame(x + s * 0.35, y + h - 0.66 + q, z, s, 0), -0.82 + i * 0.55, 0, 0, 0.36, 0.3, 0.16, 0xfff3d6, { back: true }) }
  }
  // Pool: three tanks parted by pale bulkheads, lane lines on the floor and ropes on the water.
  const py = Math.max(elevation(906, 1407), elevation(906, 1421), elevation(947, 1421), elevation(947, 1407), elevation(925, 1414)) + 0.05
  const lane = (a, z, b) => k.quad('roof', [a, py + 0.012, z + 0.08], [b, py + 0.012, z + 0.08], [b, py + 0.012, z - 0.08], [a, py + 0.012, z - 0.08], 0x1c6d9e)
  const water = new T.MeshStandardMaterial({ color: 0x35b4d8, roughness: 0.08, metalness: 0.1, envMapIntensity: 1.1 }), ring = [[906, 1406.8], [943.6, 1406.8], [947.4, 1409.6], [947.4, 1418.8], [944.6, 1421.6], [906, 1421.6]]
  const sheet = new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))); sheet.rotateX(-Math.PI / 2)
  const surface = new T.Mesh(sheet, water); surface.position.y = py; surface.receiveShadow = true; surface.name = 'Fitness pool'; root.add(surface)
  for (const x of [920.2, 937.6]) k.box('solid', frame(x, py - 0.05, 1414.2, 0, 1), 0, 0, 0, 1, 0.16, 14.8, white, { back: true })
  for (let z = 1408.6; z < 1421; z += 1.55) { lane(906.8, z, 919.2); lane(921.2, z, 936.6); for (let x = 921.4; x < 936.6; x += 0.5) fine.box('solid', frame(x, py + 0.01, z + 0.77, 0, 1), 0, 0, 0, 0.3, 0.05, 0.06, Math.round((x - 921.4) / 0.5) % 6 < 3 ? 0xc83a3a : white) }
  for (const [a, b, c, d] of [[905.7, 1406.6, 944, 1406.6], [905.7, 1421.8, 944.6, 1421.8], [905.8, 1406.6, 905.8, 1421.8], [947.6, 1409.6, 947.6, 1418.8], [943.6, 1406.6, 947.6, 1409.6], [947.6, 1418.8, 944.6, 1421.8]]) line(a, b, c, d, 0.34, 0xe9e2d4, 0.09)
  for (let i = 0; i < 9; i++) { const x = 904.6, z = 1407.8 + i * 1.55; k.box('solid', frame(x, elevation(x, z), z, 1, 0), 0, 0, 0, 0.42, 0.42, 0.5, 0xd8d4ca, { back: true }) }
  for (let i = 0; i < 16; i++) for (const z of [1398.6, 1400.8]) { const x = 922.6 + i * 1.05; if (i % 5 === 4) continue; fine.box('solid', frame(x, elevation(x, z) + 0.2, z, 0, 1), 0, 0, 0, 0.42, 0.07, 1.1, 0xe9e6df, { back: true }); fine.box('solid', frame(x, elevation(x, z) + 0.24, z - 0.5, 0, 1), 0, 0, 0, 0.42, 0.42, 0.07, 0xe9e6df, { back: true }) }
  for (const [x, z] of [[908, 1401.4], [913, 1400.6], [935.4, 1402.4], [918, 1402]]) prop.cafe(fine, frame(x, elevation(x, z), z, 0, 1), 0xc99a2e)
  k.flush(); const near = nearOnly(fine.flush(['solid', 'roof']), 110)
  return (t, day, x, z) => near(x, z)
}
