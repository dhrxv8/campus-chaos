import * as T from 'three'
import { cityHall as plan } from '../../geo/navigation.js'
import { group, box, rod } from '../geometry.js'
import { finish, lettering } from '../materials.js'
import { Sheet } from './kit.js'
// Tempe Municipal Building: an inverted pyramid of bronze solar glass at 45 degrees, standing on
// a small base in the middle of a square court. Plan numbers are shared with the collision map.
const steel = 0x5a4334, slabs = 0xb9ab98, green = 0x5d7146
export function cityHall(root, height, m, name) {
  const { x: X, y: Z, half, foot, rise: H, tower, margin } = plan
  const base = height(X, Z)
  const o = group(root, X, base, Z)
  o.name = 'Tempe City Hall'
  o.rotation.y = Math.PI / 4
  const at = (y) => foot + ((half - foot) * y) / H
  // Inside: slabs, ceilings, columns and a lit core, seen through the glass.
  box(o, 0, H / 2, 0, 3.6, H, 3.6, 0x8d7c6a)
  // Rows of ceiling lights, brightest after dark.
  const ceiling = (y, r) => {
    for (let z = -r + 1; z < r - 0.6; z += 1.35) box(o, 0, y, z, 2 * r - 1.8, 0.05, 0.2, m.lit)
  }
  // Floors face down only, so a raised camera inside the overhang still sees its player.
  const under = new Sheet(new T.MeshStandardMaterial({ color: slabs, roughness: 0.9 }))
  for (const y of [2.6, 5.2]) {
    const r = at(y) - 0.28
    under.quad([-r, y - 0.13, -r], [r, y - 0.13, -r], [r, y - 0.13, r], [-r, y - 0.13, r])
    ceiling(y - 0.15, r)
  }
  box(o, 0, H - 0.15, 0, 2 * at(H - 0.4) - 0.4, 0.05, 2 * at(H - 0.4) - 0.4, 0xa79a86)
  ceiling(H - 0.2, at(H - 0.4))
  for (const [y0, y1] of [[0, 2.5], [2.7, 5.1], [5.3, H - 0.2]]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const r = at(y0) - 1.1
    box(o, a * r, (y0 + y1) / 2, b * r, 0.3, y1 - y0, 0.3, slabs)
    // Office partitions break up the long views through the floors.
    box(o, a * (r + 1.8) * 0.5, y0 + 0.75, b * 1.9, r - 1.8, 1.5, 0.08, 0x9c8a76)
  }
  // Steel frame. Every bar is a slim box lying in the plane of the glass.
  const bays = 18
  for (let k = 0; k < 4; k++) {
    const side = group(o)
    side.rotation.y = (k * Math.PI) / 2
    for (let i = 0; i <= bays; i++) {
      const u = (i / bays) * 2 - 1, w = i % 3 ? 0.032 : 0.06
      rod(side, [u * foot, 0.3, at(0.3) + 0.04], [u * half, H, half + 0.04], w, steel, w, 4)
    }
    for (let j = 1; j <= 11; j++) {
      const y = (j * H) / 12, r = at(y)
      const floor = Math.abs(y - 2.6) < 0.1 || Math.abs(y - 5.2) < 0.1
      const bar = box(side, 0, y, r + 0.03, 2 * r, floor ? 0.3 : 0.055, 0.075, steel)
      bar.rotation.x = Math.PI / 4
    }
    box(side, 0, 0.16, foot + 0.12, 2 * foot + 0.5, 0.62, 0.42, m.concrete)
    // Roof edge: soffit lip, deep steel fascia, pale coping.
    box(side, 0, H + 0.02, half - 0.05, 2 * half + 0.24, 0.14, 0.4, 0x6b5a4a)
    box(side, 0, H + 0.24, half + 0.08, 2 * half + 0.36, 0.42, 0.12, steel)
    for (let i = 0; i <= bays; i++) box(side, ((i / bays) * 2 - 1) * half, H + 0.24, half + 0.15, 0.05, 0.42, 0.04, 0x5a463a)
    box(side, 0, H + 0.47, half - 0.02, 2 * half + 0.3, 0.07, 0.36, 0xb0a08c)
  }
  // Entrance porches stay inside the collision margin.
  for (const k of [1, 3]) {
    const porch = group(o)
    porch.rotation.y = (k * Math.PI) / 2
    const z = foot + 0.42
    for (const s of [-1, 1]) box(porch, s * 1.05, 0.82, z, 0.16, 1.64, 0.92, m.concrete)
    box(porch, 0, 1.68, z, 2.26, 0.16, 0.98, m.concrete)
    box(porch, 0, 0.8, z + 0.05, 1.94, 1.5, 0.05, m.glass)
    for (const u of [-0.96, 0, 0.96]) box(porch, u, 0.8, z + 0.09, 0.05, 1.5, 0.05, steel)
    for (const u of [-0.1, 0.1]) box(porch, u, 0.78, z + 0.13, 0.025, 0.42, 0.03, 0xc9b28a)
    if (k === 1) lettering(porch, name, 0, 1.68, z + 0.5, 2.1, 0.15, '#2f2621')
  }
  // Roof: pale membrane with the small central plant deck of the survey.
  box(o, 0, H + 0.36, 0, 2 * half - 0.2, 0.1, 2 * half - 0.2, 0xcfc2a8)
  box(o, 0, H + 0.52, 0, 2.6, 0.3, 2.6, 0xbdb19c)
  box(o, 0.9, H + 0.6, 1.9, 0.9, 0.42, 0.7, 0x8f9a9c)
  // Free-standing concrete stair tower, joined to the upper floors by two bridges.
  const [near, far, w] = tower, mid = (near + far) / 2, top = 10.1
  box(o, 0, top / 2 - 0.2, mid, 2 * w, top + 0.4, far - near, m.concrete)
  for (const s of [-1, 1]) box(o, s * (w + 0.02), top / 2 + 0.3, mid + 0.7, 0.05, top - 1.6, 0.5, m.glass)
  for (const y of [2.6, 5.2, H - 0.2]) for (const s of [-1, 1]) box(o, s * (w + 0.01), y, mid, 0.05, 0.08, far - near + 0.04, 0x8d7c68)
  box(o, 0, top + 0.06, mid, 2 * w + 0.24, 0.16, far - near + 0.24, 0xa99a86)
  for (const y of [2.6, 5.2]) {
    const a = at(y) - 0.1
    box(o, 0, y, (a + near) / 2, 1.5, 0.22, near - a, m.concrete)
    if (y > 5) for (const s of [-1, 1]) for (const h of [0.35, 0.62]) box(o, s * 0.7, y + h, (a + near) / 2, 0.04, 0.04, near - a, steel)
  }
  court(o, height, m, base)
  finish(o)
  // One pane of reflective glass per face. Faces point outwards only: a camera that swings
  // under the overhang and ends up inside looks straight through to the player.
  const glass = new Sheet(new T.MeshStandardMaterial({
    color: 0x57483a, metalness: 0.8, roughness: 0.13, transparent: true, opacity: 0.8,
    emissive: 0x2a1c10, emissiveIntensity: 0.25,
  }))
  for (let k = 0; k < 4; k++) {
    const c = Math.cos((k * Math.PI) / 2), s = Math.sin((k * Math.PI) / 2)
    const P = (u, y, r) => [u * c + r * s, y, -u * s + r * c]
    glass.quad(P(-at(0.3), 0.3, at(0.3)), P(at(0.3), 0.3, at(0.3)), P(half, H, half), P(-half, H, half))
  }
  under.add(o, 'City Hall floors').castShadow = false
  const pane = glass.add(o, 'City Hall glass')
  pane.castShadow = false
}
// The real court is sunk about a storey. The terrain here is level, and visitors walk on it, so
// the court is drawn at street level: tiled floor, planted border and step-high kerbs, without
// anything tall that has no collision.
function court(o, height, m, base) {
  const g = group(o)
  g.rotation.y = -Math.PI / 4
  const X = plan.x, Z = plan.y, W0 = -17.8, W1 = 19.7, N = -17, S = 21.4
  const y = (x, z) => height(X + x, Z + z) - base
  const floor = new Sheet(m.tile), trim = new Sheet(m.pavers), soil = new Sheet(m.desert)
  // Leave the mapped walks, which cross the border in the middle of the north and south sides.
  const walk = (x, z) => (z < -14 && Math.abs(x) < 6.5) || (z > 12 && Math.abs(Math.abs(x) - 3 - (z - 14) * 0.36) < 1.4)
  const step = 1.25, nx = Math.round((W1 - W0) / step), nz = Math.round((S - N) / step)
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = W0 + ((W1 - W0) * i) / nx, x1 = W0 + ((W1 - W0) * (i + 1)) / nx, z0 = N + ((S - N) * j) / nz, z1 = N + ((S - N) * (j + 1)) / nz
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, edge = Math.min(cx - W0, W1 - cx, cz - N, S - cz)
    const open = walk(cx, cz)
    const bed = !open && edge > 1.3 && edge < 3.7 && Math.abs(cz) > 2 && Math.abs(cx) > 2
    const lift = bed ? 0.1 : 0.05, P = (x, z) => [x, y(x, z) + lift, z]
    ;(bed ? soil : (edge > 3.7 && edge < 5) || edge < 1.3 ? trim : floor).quad(P(x0, z0), P(x0, z1), P(x1, z1), P(x1, z0))
    if (edge < 1.3 && !open) {
      const horizontal = Math.min(cz - N, S - cz) === edge
      box(g, horizontal ? cx : cx < 0 ? W0 : W1, y(cx, cz) + 0.03, horizontal ? (cz < 0 ? N : S) : cz, horizontal ? step : 0.3, 0.2, horizontal ? 0.3 : step, m.concrete)
    }
    if (bed && (i * 7 + j * 5) % 4 === 0) {
      // Low agaves, brittlebush and boulders: all below knee height.
      const h = y(cx, cz) + 0.1
      if ((i + j) % 3) for (let k = 0; k < 7; k++) {
        const a = k * 0.9 + i, r = 0.26
        rod(g, [cx, h, cz], [cx + r * Math.cos(a), h + 0.26 + 0.05 * (k % 3), cz + r * Math.sin(a)], 0.05, k % 2 ? green : 0x7d8f63, 0.008, 4)
      }
      else box(g, cx, h + 0.06, cz, 0.42, 0.24, 0.34, m.rock).rotation.y = i
    }
  }
  floor.add(g, 'Court paving').castShadow = false
  trim.add(g, 'Court brick').castShadow = false
  soil.add(g, 'Court beds').castShadow = false
}
