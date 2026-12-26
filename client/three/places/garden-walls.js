// Low garden walls beside walks, with a cap to sit on. Lines come from the 2025 aerial and street
// photos; people walk around them (see gardenWalls in geo/plazas.js).
import { gardenWalls } from '../../geo/plazas.js'
import { Kit, frame } from './town-kit.js'
export function build(root, { elevation, m }) {
  const k = new Kit(root, m, 'Garden wall')
  for (const [path, w, h, hex, cap] of gardenWalls) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, n = Math.max(1, Math.round(l / 2.4)), s = l / n
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) * s, x = a[0] + ux * t, z = a[1] + uz * t, y = Math.max(elevation(x - (ux * s) / 2, z - (uz * s) / 2), elevation(x + (ux * s) / 2, z + (uz * s) / 2)), f = frame(x, y, z, uz, -ux)
      k.box('solid', f, 0, -0.5, 0, s + (path.length > 2 && (!j || j === n - 1) ? w : 0), h + 0.44, w, hex, { back: true, under: false })
      k.box('solid', f, 0, h - 0.06, 0, s - 0.03, 0.08, w + 0.08, cap, { back: true })
    }
  }
  k.flush()
}
