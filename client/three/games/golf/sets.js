// The six sets. Each builder dresses one hole and returns frame(now, dt, t, ball) for its moving parts.
// "now" is game time, so obstacles sit exactly where the rules think they are.
import * as T from 'three'
import { box, ball, cyl, rod, mesh, group, own, parts, soft, lathe, tube, scatter, words, turf, skirt, skin, rail, eyes, puff, leafy, tuft, grassy, ease, mix } from './look.js'
import { materials } from '../../materials.js'
import { texture } from '../../geometry.js'
import { rng } from '../../../core/config.js'
const TAU = Math.PI * 2
const wrap = (v, n) => ((v % n) + n) % n
const cream = 0xfaeed3, coral = 0xf0603f, teal = 0x1f9d92, sun = 0xffc23d, plum = 0x5b3a74, sky = 0x7cc7e8, wood = 0xc98a50, dark = 0x3a2b38
const yellow = { bg: '#ffcf45', fg: '#3a2430' }, green = { bg: '#1f7f78', fg: '#fff6e0' }, red = { bg: '#d8402c', fg: '#fff6e0', edge: '#fff6e0' }

// ---- Shared ground, planting and lights --------------------------------------------------------
// Every hole stands on a broad garden terrace, itself on a brick pavilion, so campus stays a view.
function terrace(root, hole, o) {
  const { x0, x1, z0, z1 } = o, y = hole.base, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, mats = materials(), p = parts(root)
  if (o.ground) {
    const m = new T.Mesh(own(new T.PlaneGeometry(w - 0.3, d - 0.3)), o.ground)
    m.rotation.x = -Math.PI / 2; m.position.set(cx, y + 0.003, cz); m.receiveShadow = true; m.userData.temporary = true
    root.add(m)
  } else box(p.tex, cx, y - 0.2, cz, w - 0.3, 0.4, d - 0.3, mats[o.floor || 'pavers'])
  box(p.tex, cx, y - 0.8, cz, w - 0.1, 1.2, d - 0.1, mats.brick)
  for (const [a, b, c, e] of [[cx, z0, w + 0.3, 0.5], [cx, z1, w + 0.3, 0.5], [x0, cz, 0.5, d + 0.3], [x1, cz, 0.5, d + 0.3]]) {
    soft(p.matte, a, y + 0.13, b, c, 0.32, e, 0xf0dcb8, 0.1)
    soft(p.matte, a, y - 1.42, b, c, 0.24, e, 0xe3c9a0, 0.1)
  }
  box(p.tex, cx, y - 7, cz, w - 3, 11.4, d - 3, mats.brick)
  for (const h of [3.2, 6.4]) {
    soft(p.matte, cx, y - h - 1.5, cz, w - 2.7, 0.22, d - 2.7, 0xe8cfa8, 0.06)
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      const u = x0 + 2.6 + ((w - 5.2) * i) / 7, v = z0 + 2.6 + ((d - 5.2) * i) / 7
      soft(p.glow, u, y - h, cz + s * (d / 2 - 1.49), 1.1, 1.6, 0.05, i % 3 ? 0x8a5c2c : 0x4a3a30, 0.02)
      soft(p.glow, cx + s * (w / 2 - 1.49), y - h, v, 0.05, 1.6, 1.1, i % 3 ? 0x84562a : 0x46372e, 0.02)
    }
  }
  p.done()
  if (o.hedge !== false) {
    // Planters round the edge, lower on the side the sun comes from.
    const spots = [], r = rng(31 + Math.round(w))
    for (let x = x0 + 0.5; x < x1; x += 0.62) spots.push([x, z0 + 0.72], ...(o.open ? [] : [[x, z1 - 0.72]]))
    for (let z = z0 + 0.9; z < z1 - 0.6; z += 0.62) spots.push([x0 + 0.72, z], [x1 - 0.72, z])
    scatter(root, puff(), leafy, spots.length * 2, (i, m) => {
      const [x, z] = spots[i >> 1], s = 0.38 + r() * 0.2, low = x > x1 - 1 ? 0.75 : 1
      m.position.set(x + (r() - 0.5) * 0.3, y + 0.24 + (i & 1 ? s * 0.45 : 0), z + (r() - 0.5) * 0.24)
      m.scale.set(s, s * 0.95 * low, s); m.rotation.y = r() * 6
      return new T.Color().setHSL(0.26 + r() * 0.07, 0.6 + r() * 0.12, 0.2 + r() * 0.07)
    })
    const petals = [0xffd257, 0xff7d6b, 0xffffff, 0xe98cc0]
    scatter(root, new T.IcosahedronGeometry(0.055, 1), new T.MeshStandardMaterial({ roughness: 0.6 }), 130, (i, m) => {
      const [x, z] = spots[(r() * spots.length) | 0]
      m.position.set(x + (r() - 0.5) * 0.6, y + 0.62 + r() * 0.24, z + (r() - 0.5) * 0.5); m.scale.setScalar(0.7 + r() * 0.7)
      return petals[(r() * 4) | 0]
    }, false)
  }
  festoon(root, [[x0 + 0.7, z1 - 0.7], [x0 + 0.7, cz], [x0 + 0.7, z0 + 0.7], [cx, z0 + 0.7], [x1 - 0.7, z0 + 0.7]], y, 3.4)
}
function festoon(root, posts, y, high) {
  const p = parts(root), bulbs = []
  posts.forEach(([x, z], i) => {
    cyl(p.matte, x, y + high / 2, z, 0.045, 0.06, high, 0x5a4038, 12)
    ball(p.metal, x, y + high + 0.05, z, 0.08, 0.08, 0.08, 0xe8b04a)
    if (!i) return
    const [a, b] = posts[i - 1], n = Math.round(Math.hypot(x - a, z - b) / 0.75), pts = []
    for (let k = 0; k <= n; k++) { const u = k / n, q = [mix(a, x, u), y + high - Math.sin(u * Math.PI) * 0.8, mix(b, z, u)]; pts.push(q); if (k && k < n) bulbs.push(q) }
    tube(p.matte, pts, 0.012, 0x33262b, 28)
  })
  for (const [x, by, z] of bulbs) { ball(p.glow, x, by - 0.1, z, 0.062, 0.075, 0.062, 0xffc676); cyl(p.matte, x, by - 0.03, z, 0.026, 0.026, 0.06, 0x33262b, 8) }
  p.done()
}
// Little clumps where the plinth meets the ground, so nothing looks dropped there.
function skirting(root, hole, seed, color = 0x79b84a) {
  const r = rng(seed), w = hole.walls.filter((q) => q.len > 0.05 && q.high < 0.5)
  scatter(root, tuft(), grassy, 210, (i, m) => {
    const q = w[(r() * w.length) | 0], k = r(), l = Math.sqrt(q.len), x = q.ax + q.dx * k, z = q.az + q.dz * k
    let nx = -q.dz / l, nz = q.dx / l
    if (hole.floor(x + nx * 0.3, z + nz * 0.3)) { nx = -nx; nz = -nz }
    const d = 0.16 + r() * 0.22
    m.position.set(x + nx * d, hole.base, z + nz * d); m.rotation.y = r() * 6; m.scale.setScalar(1.1 + r() * 1.3)
    return color
  }, false)
}
function rails(root, hole, hue, o) {
  const p = parts(root)
  for (const r of hole.rails) {
    if (r.prop) continue
    rail(root, r, hue, o)
    if (!r.shut) for (const [x, y, z] of [r.line[0], r.line.at(-1)]) { // turned posts where a rail stops
      cyl(p.gloss, x, y - 0.02, z, 0.1, 0.11, 0.6, o?.post ?? coral, 20)
      ball(p.metal, x, y + 0.34, z, 0.1, 0.1, 0.1, 0xf0ba52)
    }
  }
  const { x, y, z } = hole.tee
  for (const k of [-1, 1]) soft(p.gloss, x + k * 0.62, y + 0.045, z, 0.2, 0.09, 0.09, sun, 0.035)
  p.done()
}
function plinth(root, hole, patches, mat, to = hole.base - 0.05) {
  const p = parts(root)
  for (const f of patches) skirt(mat.isMaterial ? p.tex : p.gloss, f, to, mat)
  p.done()
}
function board(root, lines, x, y, z, ry, w, h, o = {}) { // a sign on two legs
  const g = group(root, x, y, z), p = parts(g)
  g.rotation.y = ry
  soft(p.gloss, 0, 1 + h / 2, -0.035, w + 0.14, h + 0.14, 0.06, wood, 0.03)
  for (const k of [-1, 1]) cyl(p.matte, k * w * 0.36, 0.55, -0.05, 0.035, 0.04, 1.2, 0x8a5a38, 10)
  p.done()
  words(g, lines, w, h, o).position.set(0, 1 + h / 2, 0.002)
}

// ---- 1. Keep off the grass ---------------------------------------------------------------------
function lawn(root, hole) {
  const mats = materials(), y = hole.base
  terrace(root, hole, { x0: -8, x1: 7, z0: -20.5, z1: 5.5, floor: 'grass' })
  turf(root, hole, hole.floors)
  plinth(root, hole, hole.floors, mats.brick)
  rails(root, hole, () => cream)
  skirting(root, hole, 4, 0x7fbf4e)
  const p = parts(root)
  // The stone in front of the cup, and the only puddle in Tempe.
  const [sx, sy, sz] = hole.rails[1].line[0]
  soft(p.matte, sx + 0.33, sy + 0.1, sz, 0.95, 0.42, 0.3, 0xb7a591, 0.13)
  const px = -3.1, pz = -4
  soft(p.matte, px, y + 0.02, pz, 2.5, 0.2, 3.5, 0xc9b191, 0.1)
  // Duck, unbothered.
  const duck = group(root, px + 0.1, y + 0.17, pz + 0.3), d = parts(duck)
  ball(d.gloss, 0, 0.12, 0, 0.2, 0.15, 0.26, sun); ball(d.gloss, 0, 0.36, 0.14, 0.13, 0.13, 0.13, sun); ball(d.gloss, 0, 0.34, 0.28, 0.06, 0.03, 0.07, 0xff7a2e); ball(d.gloss, 0, 0.2, -0.24, 0.07, 0.08, 0.1, sun)
  d.done()
  const look = [eyes(duck, 0, 0.4, 0.235, 0.036, 1.5)]
  for (let i = 0; i < 3; i++) tube(p.gloss, Array.from({ length: 14 }, (_, k) => [4.4 + Math.cos((k / 14) * TAU) * (0.62 - i * 0.1), y + 0.06 + i * 0.06, -2 + Math.sin((k / 14) * TAU) * (0.62 - i * 0.1)]), 0.04, teal, 48, true)
  soft(p.matte, 4.4, y + 0.4, -3.1, 0.24, 0.9, 0.24, wood, 0.05); cyl(p.metal, 4.4, y + 0.72, -2.92, 0.035, 0.035, 0.22, 0xe8b04a).rotation.x = Math.PI / 2
  p.done()
  board(root, ['KEEP OFF', 'THE GRASS'], -2.9, y, -0.6, 0.5, 1.5, 0.8)
  board(root, ['Watering 5:00 to 5:00'], 4.1, y, -7.6, -0.55, 1.5, 0.42, green)
  const water = new T.Mesh(own(new T.CircleGeometry(1, 40)), new T.MeshPhysicalMaterial({ color: 0x4fb3c9, roughness: 0.06, metalness: 0.1, clearcoat: 1 }))
  water.rotation.x = -Math.PI / 2; water.position.set(px, y + 0.14, pz); water.scale.set(1.05, 1.55, 1); water.userData.temporary = true
  root.add(water)
  // Sprinkler heads: periscopes with opinions. They rise, shiver, then let go.
  const heads = hole.jets.map((j) => {
    const g = group(root, j.x + j.side * 0.16, 0, j.z), base = parts(g), pop = group(g), q = parts(pop)
    cyl(base.gloss, 0, -0.35, 0, 0.17, 0.2, 1.1, 0x2f7f59, 24); lathe(base.metal, [[0, 0.24], [0.15, 0.24], [0.185, 0.2], [0.185, 0.14]], 0xe8b04a)
    base.done()
    cyl(q.metal, 0, 0.2, 0, 0.075, 0.075, 0.55, 0xf0c060, 20)
    ball(q.gloss, 0, 0.56, 0, 0.2, 0.18, 0.2, coral)
    lathe(q.gloss, [[0, 0.78], [0.1, 0.76], [0.2, 0.68], [0.235, 0.62], [0.2, 0.61]], 0xd64a2e)
    cyl(q.metal, -j.side * 0.19, 0.5, 0, 0.05, 0.035, 0.14, 0xf0c060, 16).rotation.z = Math.PI / 2
    q.done()
    const e = eyes(pop, -j.side * 0.13, 0.6, 0, 0.075, 0.95, 0xd64a2e)
    e.root.rotation.y = -j.side * Math.PI / 2
    look.push(e)
    return { j, pop, e }
  })
  const N = 90, drops = scatter(root, new T.IcosahedronGeometry(0.022, 1), new T.MeshPhysicalMaterial({ color: 0xd8f4ff, roughness: 0.1, transparent: true, opacity: 0.85, emissive: 0x6fb6cc, emissiveIntensity: 0.35 }), N * 3, () => {}, false)
  const o = new T.Object3D()
  return {
    look,
    frame(now, dt, t) {
      duck.position.y = y + 0.15 + Math.sin(t * 1.6) * 0.02; duck.rotation.y = 0.9 + Math.sin(t * 0.4) * 0.6; duck.rotation.z = Math.sin(t * 1.3) * 0.06
      heads.forEach(({ j, pop, e }, h) => {
        const k = wrap(now + j.phase, 4.4), on = k < 1.9, up = on ? 1 : k > 3.7 ? ease((k - 3.7) / 0.35) : 1 - ease((k - 1.9) / 0.5)
        pop.position.y = -0.38 + up * 0.42 + (k > 4 ? Math.sin(t * 60) * 0.012 : 0)
        pop.scale.y = on ? 0.96 + Math.sin(t * 40) * 0.03 : 1 + Math.max(0, k - 4) * 0.35
        pop.rotation.z = on ? j.side * -0.14 : 0
        e.brow.position.y = on ? -0.02 : 0.02
        for (let i = 0; i < N; i++) {
          const u = wrap(now * 1.55 + i * 0.618, 1), born = k - u / 1.55, live = born > 0 && born < 1.9
          o.position.set(j.x - j.side * (0.1 + u * 3.7), live ? Math.max(0.02, 0.56 + u * 1.5 - u * u * (1.95 + Math.cos(i * 7) * 0.12) + Math.sin(i * 5) * 0.1 * u) : -30, j.z + Math.sin(i * 12.9) * 0.5 * (0.25 + u))
          o.scale.setScalar(live ? 0.6 + ((i * 7) % 5) * 0.2 : 0.001)
          o.updateMatrix(); drops.setMatrixAt(h * N + i, o.matrix)
        }
      })
      drops.instanceMatrix.needsUpdate = true
    },
  }
}

// ---- 2. Right of way ---------------------------------------------------------------------------
function scooterModel(parent, col) {
  const p = parts(parent)
  soft(p.gloss, 0, 0.13, -0.05, 0.19, 0.055, 0.78, col, 0.027)
  soft(p.matte, 0, 0.162, -0.08, 0.15, 0.014, 0.56, 0x2a2630, 0.006)
  rod(p.gloss, [0, 0.1, 0.42], [0, 1.02, 0.3], 0.03, col, 0.024)
  rod(p.matte, [-0.24, 1.02, 0.3], [0.24, 1.02, 0.3], 0.02, 0x2a2630)
  for (const k of [-1, 1]) rod(p.gloss, [k * 0.15, 1.02, 0.3], [k * 0.26, 1.02, 0.3], 0.028, 0x2a2630)
  ball(p.glow, 0, 0.9, 0.345, 0.045, 0.045, 0.03, 0xfff0c0); ball(p.glow, 0, 0.16, -0.46, 0.03, 0.02, 0.015, 0xff4030)
  for (const z of [-0.42, 0.46]) { mesh(p.matte, own(new T.TorusGeometry(0.072, 0.03, 10, 22)), 0x241f28, 0, 0.1, z).rotation.y = Math.PI / 2; cyl(p.metal, 0, 0.1, z, 0.045, 0.045, 0.05, 0xd8d2c8, 14).rotation.z = Math.PI / 2 }
  p.done()
}
function cone(root, [x, y, z], look) {
  const g = group(root, x, y, z), p = parts(g)
  soft(p.gloss, 0, 0.03, 0, 0.4, 0.06, 0.4, 0xe2542b, 0.03)
  lathe(p.gloss, [[0.155, 0.05], [0.142, 0.14], [0.118, 0.26]], 0xff6a2f); lathe(p.gloss, [[0.119, 0.255], [0.092, 0.4]], 0xfff4e0); lathe(p.gloss, [[0.093, 0.395], [0.055, 0.55], [0.03, 0.585], [0, 0.592]], 0xff6a2f)
  p.done()
  look.push(eyes(g, 0, 0.33, 0.1, 0.05, 0.95))
  return { g, x, z, bump: 0 }
}
function scooter(root, hole, kit) {
  const mats = materials(), y = hole.base, look = []
  terrace(root, hole, { x0: -7.5, x1: 12.5, z0: -21.5, z1: 5.5, floor: 'pavers' })
  turf(root, hole, hole.floors, '#2f8f63', '#5cbd72')
  plinth(root, hole, hole.floors, mats.brick)
  rails(root, hole, () => 0x27a79a, { post: sun })
  skirting(root, hole, 9)
  // Crossings: asphalt decks level with the turf, painted by someone in a hurry.
  const p = parts(root)
  for (const [x0, x1, z] of [[-3.7, -1.58, -3.6], [1.58, 3.4, -3.6], [1.7, 3.42, -12.8], [6.58, 8.5, -12.8]]) {
    box(p.tex, (x0 + x1) / 2, -0.24, z, x1 - x0, 0.46, 1.2, mats.asphalt)
    box(p.tex, (x0 + x1) / 2, y / 2 - 0.25, z, x1 - x0 - 0.1, -y - 0.4, 1.1, mats.brick)
  }
  for (const [x, z] of [[0, -3.6], [5, -12.8]]) for (let i = 0; i < 5; i++) soft(p.matte, x + (i - 2) * 0.62, 0.066, z, 0.34, 0.02, 0.5, 0xfdf3dc, 0.008).castShadow = false
  p.done()
  const cones = hole.rails.filter((r) => r.prop === 'cone').map((r) => cone(root, r.line[0], look))
  board(root, ['LOOK BOTH', 'WAYS. THEN', 'GIVE UP.'], -3.3, y, -0.8, 0.45, 1.4, 1, yellow)
  board(root, ['SCOOTERS', 'DO NOT YIELD'], 8.6, y, -9.6, -0.6, 1.6, 0.72, green)
  const riders = hole.movers.map((m, i) => {
    const g = group(root), who = kit.body({ look: [1, 3, 4][i], outfit: [2, 5, 3][i], hair: [2, 5, 1][i], hat: [0, 2, 0][i], skin: i * 2, extra: i === 1 ? 1 : 0 })
    scooterModel(g, [coral, sky, sun][i])
    who.root.position.set(0, 0.16, -0.12)
    g.add(who.root)
    const ph = parts(who.root)
    soft(ph.glow, 0.03, 1.17, 0.47, 0.075, 0.14, 0.012, 0x8fd8ff, 0.005); soft(ph.gloss, 0.03, 1.17, 0.48, 0.085, 0.15, 0.016, 0x2a2430, 0.008)
    ph.done()
    return { m, g, who, turn: 0 }
  })
  return {
    look, block: riders.map((r) => [r.g, r.g, 1.9]),
    bump(kind, at) { if (kind === 'cone') for (const c of cones) if (Math.hypot(c.x - at.x, c.z - at.z) < 0.5) c.bump = 1 },
    frame(now, dt, t) {
      for (const c of cones) { c.bump *= Math.exp(-dt * 3); c.g.rotation.x = Math.sin(t * 24) * 0.25 * c.bump; c.g.scale.y = 1 - Math.abs(Math.sin(t * 20)) * 0.14 * c.bump }
      for (const r of riders) {
        const a = r.m.at(now), x = (a.ax + a.bx) / 2, z = (a.az + a.bz) / 2, f = hole.floor(x, z)
        // Swing round at the ends of the lane instead of flipping.
        r.turn += ((a.v > 0 ? 0 : Math.PI) - r.turn) * (1 - Math.exp(-dt * 7))
        r.g.position.set(x, f ? f.h(x, z) : 0, z)
        r.g.rotation.set(0, (r.m.axis === 'x' ? Math.PI / 2 : 0) + r.turn, Math.sin(r.turn) * 0.24)
        r.who.animate(t, { pose: {
          spine: [0.12, 0, 0], neck: [0.52 + Math.sin(t * 0.9) * 0.05, 0.05, Math.sin(t * 2.2) * 0.04],
          shoulder1: [-1.02, 0, 0.1], elbow1: [-0.5, 0, 0], 'shoulder-1': [-0.86, 0, 0.26], 'elbow-1': [-1.2, 0, 0.1],
          hip1: [-0.18, 0, 0.03], knee1: [0.3, 0, 0], 'hip-1': [0.16, 0, 0.02], 'knee-1': [0.2, 0, 0],
        } })
      }
    },
  }
}

// ---- 3. Roof closed ----------------------------------------------------------------------------
function roof(root, hole) {
  const mats = materials(), y = hole.base, H = hole.roof, look = []
  terrace(root, hole, { x0: -10, x1: 10, z0: -26, z1: 8.4, floor: 'grass', open: true })
  const [top, ramp, greens, pad, awn] = hole.floors
  turf(root, hole, [top, ramp], '#d8693c', '#f08a4b')
  turf(root, hole, [greens])
  const p = parts(root), W = 10.4, z0 = -1.3, z1 = 7.4, cz = (z0 + z1) / 2, D = z1 - z0
  // Dorm: rounded brick block, bright trim, somebody home in every other window.
  box(p.tex, 0, (H - 0.1 + y) / 2, cz, W, H - 0.1 - y, D, mats.brick)
  box(p.tex, 0, H - 0.12, cz, W - 0.3, 0.06, D - 0.3, mats.concrete)
  for (const [a, b, c, d] of [[-3.55, z0, 3.4, 0.36], [3.55, z0, 3.4, 0.36], [0, z1, W + 0.2, 0.36], [-W / 2, cz, 0.36, D + 0.2], [W / 2, cz, 0.36, D + 0.2]]) soft(p.matte, a, H + 0.08, b, c, 0.5, d, cream, 0.12)
  const pane = (x, fy, z, side, on) => {
    const g = group(p.matte, x, fy, z), k = group(on ? p.glow : p.gloss, x, fy, z)
    g.rotation.y = k.rotation.y = side
    soft(g, 0, 0, 0.02, 1.32, 1.66, 0.16, cream, 0.06); soft(k, 0, 0, 0.07, 1.06, 1.4, 0.12, on ? 0xc07a34 : 0x49677c, 0.04)
    soft(g, 0, 0, 0.13, 0.05, 1.4, 0.05, cream, 0.02); soft(g, 0, 0.12, 0.13, 1.06, 0.05, 0.05, cream, 0.02); soft(g, 0, -0.88, 0.16, 1.5, 0.12, 0.34, cream, 0.05)
  }
  for (let f = 0; f < 3; f++) {
    const fy = y + 1.75 + f * 2.75
    if (f) soft(p.matte, 0, fy - 1.32, cz, W + 0.2, 0.2, D + 0.2, cream, 0.08)
    for (let i = 0; i < 5; i++) if (f || i !== 2) pane(-4 + i * 2, fy, z0, Math.PI, (i * 7 + f * 5) % 3 !== 0)
    for (let i = 0; i < 4; i++) { pane(-W / 2, fy, z0 + 1.3 + i * 2, -Math.PI / 2, (i + f) % 3 !== 0); pane(W / 2, fy, z0 + 1.3 + i * 2, Math.PI / 2, (i + f) % 2) }
  }
  soft(p.matte, 0, y + 1.25, z0 - 0.05, 1.9, 2.6, 0.24, cream, 0.1); soft(p.gloss, 0, y + 1.12, z0 - 0.12, 1.5, 2.2, 0.2, teal, 0.06); ball(p.metal, 0.5, y + 1.1, z0 - 0.26, 0.06, 0.06, 0.06, 0xf0ba52)
  // The ramp: scaffolding by the engineering club, unapproved.
  const under = (i) => ramp.h(0, -1.3 - i) - 0.22
  for (let i = 0; i < 6; i++) {
    const z = -1.3 - i, deep = 1.1 - i * 0.16
    rod(p.gloss, [-1.6, under(i) - 0.04, z], [1.6, under(i) - 0.04, z], 0.05, 0xf0a030)
    if (i < 5) for (const s of [-1, 1]) {
      rod(p.gloss, [s * 1.6, under(i), z], [s * 1.6, under(i + 1), z - 1], 0.075, sun)
      rod(p.gloss, [s * 1.6, under(i) - deep, z], [s * 1.6, under(i + 1) - deep + 0.16, z - 1], 0.06, sun)
      rod(p.gloss, [s * 1.6, under(i) - deep, z], [s * 1.6, under(i + 1), z - 1], 0.045, 0xf0a030)
    }
  }
  for (const s of [-1, 1]) rod(p.gloss, [s * 1.6, under(4.4) - 0.3, -5.7], [s * 1.6, H - 5, z0], 0.09, sun)
  // Rooftop junk drawer: air conditioner, water tank, two chairs, one very stolen flamingo.
  soft(p.gloss, -3.6, H + 0.5, 4, 1.7, 1.1, 1.3, 0xd9d4c6, 0.12); lathe(p.matte, [[0, 0.58], [0.45, 0.58], [0.5, 0.5]], 0x6c6a66, -3.6, H + 0.5, 4)
  cyl(p.gloss, 3.7, H + 1.45, 5.4, 0.95, 0.95, 1.6, 0xb0724a, 28); lathe(p.gloss, [[0, 0.75], [0.5, 0.42], [1.08, 0]], coral, 3.7, H + 2.24, 5.4)
  for (let i = 0; i < 4; i++) { const c = Math.cos(i * 1.57 + 0.8), s = Math.sin(i * 1.57 + 0.8); rod(p.matte, [3.7 + c * 0.8, H - 0.1, 5.4 + s * 0.8], [3.7 + c * 0.7, H + 0.7, 5.4 + s * 0.7], 0.06, 0x6b4630) }
  for (const x of [-3.7, -2.8]) { soft(p.gloss, x, H + 0.32, 1.6, 0.6, 0.1, 0.6, sky, 0.05); soft(p.gloss, x, H + 0.68, 1.92, 0.6, 0.76, 0.1, sky, 0.05).rotation.x = 0.3; for (const k of [-1, 1]) rod(p.metal, [x + k * 0.26, H - 0.08, 1.3], [x + k * 0.26, H + 0.5, 1.9], 0.02, 0xd8d2c8) }
  // A van that is definitely not leaving on time.
  const vx = -6.2, vz = -11.5
  soft(p.gloss, vx, y + 1.6, vz + 0.6, 2.2, 2.4, 4, 0xfff0d2, 0.24); soft(p.gloss, vx, y + 1.1, vz - 2.1, 2.1, 1.4, 1.7, coral, 0.32); soft(p.gloss, vx + 0.03, y + 1.5, vz - 2.2, 2.12, 0.55, 1.1, 0x4a6a80, 0.12); soft(p.gloss, vx + 1.12, y + 1.6, vz + 0.6, 0.04, 0.5, 3.4, coral, 0.02)
  for (const z of [-2.1, 1.7]) for (const k of [-1, 1]) { lathe(p.matte, [[0, 0.16], [0.24, 0.16], [0.42, 0.13], [0.46, 0.05], [0.46, -0.05], [0.42, -0.13], [0, -0.13]], 0x2d2630, vx + k * 0.98, y + 0.46, vz + z).rotation.z = Math.PI / 2; cyl(p.metal, vx + k * 1.1, y + 0.46, vz + z, 0.2, 0.2, 0.1, 0xe0d8c8, 18).rotation.z = Math.PI / 2 }
  const r = rng(6)
  for (let i = 0; i < 9; i++) { const s = 0.5 + r() * 0.3, up = i > 5; soft(p.matte, -3.9 + (i % 3) * 0.75, y + (up ? 0.62 : 0) + s / 2, -8.6 + (up ? 0.3 : (i % 2) * 0.7), s, s, s, [0xd3a067, 0xc99258, 0xdcae78][i % 3], 0.05).rotation.y = r() - 0.5 }
  soft(p.matte, 6.4, y + 0.42, -15.5, 1.1, 0.5, 2.4, 0x8d5fa8, 0.2); soft(p.matte, 6.85, y + 0.85, -15.5, 0.4, 0.95, 2.4, 0x9a6bb5, 0.18); for (const k of [-1, 1]) soft(p.matte, 6.35, y + 0.7, -15.5 + k * 1.15, 1.1, 0.55, 0.34, 0x9a6bb5, 0.16)
  cyl(p.metal, 6.3, y + 0.9, -13.4, 0.025, 0.025, 1.7, 0xe8b04a); cyl(p.metal, 6.3, y + 0.03, -13.4, 0.2, 0.22, 0.06, 0xe8b04a, 20); lathe(p.glow, [[0.18, 0.4], [0.32, 0]], 0xf0b060, 6.3, y + 1.6, -13.4)
  // Coffee cart whose awning doubles as a second chance.
  const ax = 3.8, az = -10.7
  soft(p.gloss, ax, y + 0.75, az + 0.1, 2.2, 1.3, 1.6, teal, 0.16); soft(p.matte, ax, y + 1.44, az + 0.1, 2.4, 0.12, 1.8, 0xe2b47c, 0.05)
  for (const s of [-1, 1]) for (const k of [-1, 1]) rod(p.matte, [ax + s * 1.2, y, az + k * 1.2], [ax + s * 1.2, awn.h(0, az + k * 1.2) - 0.05, az + k * 1.2], 0.045, cream)
  for (let i = 0; i < 4; i++) lathe(p.gloss, [[0, 0], [0.07, 0], [0.09, 0.2], [0.1, 0.21], [0.02, 0.23]], i % 2 ? cream : coral, ax - 0.7 + i * 0.4, y + 1.5, az + 0.1, 16)
  p.done()
  plinth(root, hole, [greens], 0xd9b98c)
  const cloth = (patch, w, h, paint) => {
    const map = texture(w, h, paint)
    map.wrapS = map.wrapT = T.RepeatWrapping
    const m = new T.Mesh(skin(hole, [patch], 0.2, 0.01), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.82, map }))
    m.castShadow = m.receiveShadow = true; m.userData.temporary = true
    return m
  }
  root.add(cloth(awn, 256, 32, (c, w, h) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff4dc' : '#f0603f'; c.fillRect((i * w) / 4, 0, w / 4, h) } }))
  const bed = group(root), bp = parts(bed)
  bed.add(cloth(pad, 256, 256, (c, w, h) => { c.fillStyle = '#fbf3e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fb9d6'; for (let i = 0; i < 4; i++) c.fillRect(i * 64 + 8, 0, 14, h); c.fillStyle = '#c9b9a0'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(i * 64 + 44, j * 64 + 32, 6, 0, 7); c.fill() } }))
  const [, , b0, b1] = pad.box, bz = (b0 + b1) / 2, bl = b1 - b0 + 0.06
  for (let i = 0; i < 2; i++) soft(bp.matte, 0, y + 0.24 + i * 0.4, bz, 2.7, 0.44, bl, i ? 0xf3e7cf : 0xe9c9a6, 0.17)
  for (const x of [-0.65, 0.65]) soft(bp.matte, x, 0.28, b0 + 0.3, 0.95, 0.22, 0.46, 0xfffaf0, 0.11)
  bp.done()
  rails(root, hole, () => cream)
  // Hedge backstop.
  const h = hole.rails[1].line, r2 = rng(8)
  scatter(root, puff(), leafy, h.length * 4, (i, m) => { const [x, , z] = h[(i / 4) | 0], a = Math.atan2(z + 18, x); m.position.set(x + Math.cos(a) * 0.12, y + 0.3 + (i % 4) * 0.62, z + Math.sin(a) * 0.12); m.scale.setScalar(0.42 + r2() * 0.12); m.rotation.y = r2() * 6; return new T.Color().setHSL(0.29, 0.62, 0.2 + r2() * 0.06) })
  board(root, ['ROOF', 'CLOSED'], -2.6, H - 0.1, -0.7, 0.3, 1.1, 0.8, red)
  board(root, ['MOVE-OUT DAY', 'was yesterday'], -3.6, y, -14.4, 0.5, 1.7, 0.8, yellow)
  festoon(root, [[-4.9, 7.1], [-4.9, -1], [4.9, -1], [4.9, 7.1]], H, 2.6)
  const f = group(root, 2.9, H - 0.08, 0.4), fp = parts(f)
  for (const k of [-1, 1]) rod(fp.metal, [k * 0.06, 0, 0], [k * 0.05, 0.6, 0], 0.012, 0xd8d2c8)
  ball(fp.gloss, 0, 0.75, 0, 0.15, 0.17, 0.27, 0xff7fa0); tube(fp.gloss, [[0, 0.8, 0.2], [0, 1.02, 0.36], [0, 1.2, 0.26], [0, 1.32, 0.3]], 0.042, 0xff7fa0); ball(fp.gloss, 0, 1.36, 0.33, 0.075, 0.075, 0.09, 0xff7fa0); ball(fp.gloss, 0, 1.31, 0.45, 0.03, 0.04, 0.07, 0x2d2630)
  fp.done()
  f.rotation.y = -1.9
  look.push(eyes(f, 0, 1.4, 0.38, 0.036, 1.4))
  let squash = 0, v = 0
  return {
    look,
    bump(kind) { if (kind === 'pad') v = -7 },
    frame(now, dt) {
      for (let i = 0, s = dt / 4; i < 4; i++) { v += (-squash * 420 - v * 9) * s; squash += v * s }
      bed.scale.y = 1 + squash * 0.35; bed.position.y = y * (1 - bed.scale.y)
    },
  }
}

// ---- 4. Dish return ----------------------------------------------------------------------------
function dining(root, hole) {
  const y = hole.base, look = []
  const cloth = texture(512, 512, (c, w, h) => { c.fillStyle = '#fff5e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#e4503fb0'; for (let i = 0; i < 4; i += 2) { c.fillRect((i * w) / 4, 0, w / 4, h); c.fillRect(0, (i * h) / 4, w, h / 4) } c.strokeStyle = '#7a201018'; for (let i = 0; i < w; i += 4) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke() } })
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping; cloth.repeat.set(9, 13); cloth.anisotropy = 8
  terrace(root, hole, { x0: -8.5, x1: 9.5, z0: -20.5, z1: 5.5, ground: new T.MeshStandardMaterial({ map: cloth, roughness: 0.9 }) })
  const [a, , b] = hole.floors
  turf(root, hole, [a, b], '#3a9a5a', '#69c46a')
  plinth(root, hole, [a, b], 0xe88b3c)
  const p = parts(root)
  // The course sits on two lunch trays, joined by a conveyor.
  soft(p.gloss, 0, y + 0.12, -1.7, 4.2, 0.24, 6.9, 0xf2a04a, 0.12); soft(p.gloss, 0, y + 0.12, -11.4, 7.6, 0.24, 8.9, 0xf2a04a, 0.12)
  soft(p.metal, 0.15, -0.34, -6.1, 8.2, 0.5, 3.04, 0xc9c4ba, 0.1); soft(p.gloss, 0.15, -0.7, -6.1, 7.4, 0.5, 2.6, 0x4c5a66, 0.1)
  for (const x of [-3.9, 4.2]) cyl(p.metal, x, -0.18, -6.1, 0.17, 0.17, 3, 0xe4ded2, 24).rotation.x = Math.PI / 2
  // Table furniture for giants.
  lathe(p.gloss, [[0, 0], [0.62, 0], [0.7, 0.1], [0.7, 1.5], [0.62, 1.8], [0.36, 2.05], [0.34, 2.2]], 0xe23d2e, -5.4, y, -12.6); lathe(p.gloss, [[0.38, 2.18], [0.38, 2.4], [0.12, 2.75], [0.07, 3], [0, 3.02]], 0xfff4dc, -5.4, y, -12.6)
  lathe(p.gloss, [[0, 0], [0.5, 0], [0.58, 0.1], [0.58, 1.25], [0.5, 1.5], [0.3, 1.7], [0.28, 1.85]], sun, -6.2, y, -10.6); lathe(p.gloss, [[0.32, 1.83], [0.32, 2], [0.1, 2.3], [0, 2.55]], 0xfff4dc, -6.2, y, -10.6)
  const kx = 5.6, kz = -1.6
  soft(p.matte, kx, y + 0.02, kz - 0.2, 1.5, 0.04, 6.4, 0xfffaf0, 0.02)
  rod(p.metal, [kx, y + 0.12, kz + 2.6], [kx, y + 0.12, kz - 1.2], 0.12, 0xe9e4da, 0.09); soft(p.metal, kx, y + 0.12, kz - 1.5, 0.72, 0.12, 0.6, 0xe9e4da, 0.06); for (let i = 0; i < 4; i++) rod(p.metal, [kx - 0.27 + i * 0.18, y + 0.12, kz - 1.7], [kx - 0.27 + i * 0.18, y + 0.12, kz - 3], 0.05, 0xe9e4da, 0.03)
  const s = hole.sauce // slow, sticky, unavoidable
  for (const [dx, dz, q] of [[0, 0, 0.72], [0.42, 0.3, 0.33], [-0.45, 0.24, 0.3], [0.1, -0.52, 0.32]]) ball(p.gloss, s.x + dx, 0.004, s.z + dz, q, 0.022, q, 0xd8301f).castShadow = false
  p.done()
  const weave = texture(128, 128, (c, w, h) => { c.fillStyle = '#59636c'; c.fillRect(0, 0, w, h); c.fillStyle = '#414b55'; c.fillRect(0, 0, 16, h); c.fillStyle = '#7d8890'; c.fillRect(16, 0, 6, h) })
  weave.wrapS = weave.wrapT = T.RepeatWrapping; weave.repeat.set(16, 6)
  const top = new T.Mesh(own(new T.PlaneGeometry(8, 2.98)), new T.MeshStandardMaterial({ map: weave, roughness: 0.6 }))
  top.rotation.x = -Math.PI / 2; top.position.set(0.2, -0.004, -6.1); top.receiveShadow = true; top.userData.temporary = true
  root.add(top)
  // Fries for rails, shoulder to shoulder.
  const line = hole.rails.filter((r) => r.kind === 'fries').flatMap((r) => r.line.slice(1).flatMap((v, i) => { const u = r.line[i], n = Math.max(1, Math.round(Math.hypot(v[0] - u[0], v[2] - u[2]) / 0.17)); return Array.from({ length: n }, (_, k) => [mix(u[0], v[0], (k + 0.5) / n), mix(u[2], v[2], (k + 0.5) / n), Math.atan2(v[0] - u[0], v[2] - u[2])]) }))
  const rr = rng(3), fry = soft(new T.Group(), 0, 0, 0, 0.16, 0.62, 0.16, cream, 0.035).geometry.clone()
  scatter(root, fry, new T.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.35, emissive: 0x6b3500, emissiveIntensity: 0.22 }), line.length, (i, m) => { const [x, z, q] = line[i]; m.position.set(x, -0.06 + rr() * 0.1, z); m.rotation.set((rr() - 0.5) * 0.12, q + (rr() - 0.5) * 0.15, (rr() - 0.5) * 0.12); return [0xffc64a, 0xf7b638, 0xffd069, 0xf2a92e][(rr() * 4) | 0] })
  // The burger, on a lazy susan, armed.
  const bun = group(root, 0, 0, -11.2), q = parts(bun)
  cyl(q.metal, 0, 0.02, 0, 1.02, 1.04, 0.05, 0xd8d2c8, 48)
  lathe(q.gloss, [[0, 0.03], [0.96, 0.03], [1.04, 0.12], [1, 0.27], [0, 0.29]], 0xe0964a, 0, 0, 0, 48)
  lathe(q.matte, [[0, 0.27], [0.98, 0.27], [1.06, 0.36], [0.99, 0.46], [0, 0.47]], 0x6b3a26, 0, 0, 0, 48)
  soft(q.gloss, 0, 0.485, 0, 1.62, 0.05, 1.62, 0xffb52e, 0.024).rotation.y = 0.5
  cyl(q.gloss, 0, 0.56, 0, 0.94, 0.96, 0.1, 0xe5402f, 40)
  const lettuce = own(new T.TorusGeometry(0.93, 0.1, 10, 90)), la = lettuce.attributes.position
  for (let i = 0; i < la.count; i++) la.setZ(i, la.getZ(i) * 0.45 + Math.sin(Math.atan2(la.getY(i), la.getX(i)) * 17) * 0.05)
  lettuce.computeVertexNormals()
  mesh(q.gloss, lettuce, 0x7cc342, 0, 0.64, 0).rotation.x = Math.PI / 2
  lathe(q.gloss, [[0.96, 0.66], [1.05, 0.75], [1.02, 0.92], [0.86, 1.12], [0.55, 1.28], [0.2, 1.34], [0, 1.345]], 0xe8a052, 0, 0, 0, 48)
  for (let i = 0; i < 46; i++) { const u = i * 2.4, k = Math.sqrt(i / 46) * 0.86; ball(q.matte, Math.cos(u) * k, 1.35 - k * k * 0.33, Math.sin(u) * k, 0.035, 0.018, 0.022, 0xfff0cf).rotation.y = u }
  q.done()
  const face = group(bun)
  look.push(eyes(face, 0, 0.98, 0.93, 0.15, 0.95, 0xc77f38))
  const arms = group(bun), ap = parts(arms)
  for (let i = 0; i < 3; i++) {
    const c = Math.cos((i * TAU) / 3), k = Math.sin((i * TAU) / 3)
    rod(ap.gloss, [c * 0.7, 0.16, k * 0.7], [c * 2.02, 0.12, k * 2.02], 0.045, 0xf3d9a4)
    ball(ap.gloss, c * 1.98, 0.13, k * 1.98, 0.13, 0.13, 0.13, i === 1 ? 0xe5402f : 0x8fae3c); ball(ap.gloss, c * 1.72, 0.13, k * 1.72, 0.1, 0.1, 0.1, 0x6f9a34)
  }
  ap.done()
  const sodas = hole.rails.filter((r) => r.prop === 'soda').map((r) => {
    const [x, , z] = r.line[0], g = group(root, x, 0, z), c = parts(g)
    lathe(c.gloss, [[0, 0], [0.27, 0], [0.33, 0.06], [0.38, 0.95], [0.41, 0.98], [0.41, 1.04], [0.36, 1.08], [0, 1.1]], coral, 0, 0, 0, 36); lathe(c.gloss, [[0.35, 0.3], [0.374, 0.7]], cream, 0, 0, 0, 36); rod(c.gloss, [0.06, 1.05, 0], [0.16, 1.6, 0.03], 0.035, 0xfff4dc)
    c.done()
    look.push(eyes(g, 0, 0.55, 0.33, 0.085, 0.95))
    return { g, x, z, bump: 0 }
  })
  // Stacks of plates, alive and judging.
  const dishes = hole.movers.filter((m) => m.kind === 'dish').map((m, k) => {
    const g = group(root), d = parts(g)
    for (let i = 0; i < 5; i++) lathe(d.gloss, [[0, 0], [0.16, 0], [0.27, 0.035], [0.3, 0.05], [0.27, 0.052], [0, 0.02]], [cream, sky, cream, 0xffb0a0, cream][i], Math.sin(i * 5 + k) * 0.02, i * 0.055, Math.cos(i * 3) * 0.02)
    lathe(d.gloss, [[0, 0.29], [0.1, 0.29], [0.19, 0.4], [0.2, 0.47], [0.18, 0.47], [0, 0.4]], [teal, coral, plum][k]); rod(d.metal, [0.05, 0.4, 0], [0.24, 0.62, 0.05], 0.014, 0xe4ded2)
    d.done()
    look.push(eyes(g, 0, 0.4, 0.175, 0.055, 0.95))
    return { m, g }
  })
  board(root, ['TODAY’S', 'SPECIAL:', 'yesterday’s'], -4.1, y, -1.8, 0.5, 1.5, 1.05, { bg: '#2f4a40', fg: '#fff3d6', edge: '#c98a50' })
  board(root, ['LINE: 47 MIN'], 5.2, y, -8.6, -0.6, 1.7, 0.5, yellow)
  rails(root, { ...hole, rails: [] })
  let gulp = 0
  return {
    look, block: [[bun, bun, 1.9], ...dishes.map((d) => [d.g, d.g, 1]), ...sodas.map((s) => [s.g, s.g, 1])],
    bump(kind, at) {
      if (kind === 'bun' || kind === 'pick') gulp = 1
      if (kind === 'cup') for (const c of sodas) if (Math.hypot(c.x - at.x, c.z - at.z) < 0.7) c.bump = 1
    },
    frame(now, dt, t, target) {
      weave.offset.x = -wrap(now * 1.05 * 2, 1)
      arms.rotation.y = -now * 0.95
      gulp *= Math.exp(-dt * 3.5)
      const breathe = Math.sin(t * 2.4) * 0.012, jelly = gulp * 0.06 * Math.sin(t * 26)
      bun.scale.set(1 - breathe + jelly, 1 + breathe * 1.6 - gulp * 0.12 * Math.abs(Math.sin(t * 15)), 1 - breathe + jelly)
      const turn = Math.atan2(target.x, target.z + 11.2) - face.rotation.y
      face.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 3))
      for (const { m, g } of dishes) {
        const x = m.at(now).x, k = x + 2.9
        // Plates pop out of one hatch and into the other, so nobody sees them loop.
        g.position.set(x, 0, -6.1); g.scale.setScalar(Math.max(0.001, ease(k / 0.3) * ease((6.3 - k) / 0.3))); g.rotation.set(0, Math.sin(t * 0.7 + x) * 0.3, Math.sin(t * 7 + x) * 0.03)
      }
      for (const c of sodas) { c.bump *= Math.exp(-dt * 4); const w = c.bump * Math.sin(t * 28) * 0.12; c.g.scale.set(1 + w, 1 - w, 1 + w); c.g.rotation.z = w * 0.7 }
    },
  }
}

// ---- 5. Permit required ------------------------------------------------------------------------
function carModel(root, at, y, col, booted, look) {
  const g = group(root, at.x, y, at.z), p = parts(g)
  g.rotation.y = -at.a
  soft(p.gloss, 0, 0.36, 0, 1.36, 0.44, 2.82, col, 0.2); soft(p.gloss, 0, 0.68, 0.12, 1.16, 0.5, 1.55, col, 0.24); soft(p.gloss, 0, 0.7, 0.12, 1.19, 0.3, 1.24, 0x35505f, 0.1); soft(p.gloss, 0, 0.7, 0.12, 0.92, 0.28, 1.6, 0x35505f, 0.12)
  for (const z of [-1.38, 1.38]) { soft(p.metal, 0, 0.24, z, 1.24, 0.13, 0.12, 0xe4ded2, 0.05); for (const k of [-1, 1]) ball(z < 0 ? p.glow : p.gloss, k * 0.46, 0.43, z, 0.11, 0.085, 0.05, z < 0 ? 0xd6b870 : 0xd8301f) }
  for (const z of [-0.86, 0.86]) for (const k of [-1, 1]) { lathe(p.matte, [[0, 0.09], [0.17, 0.09], [0.24, 0.06], [0.255, 0], [0.24, -0.06], [0, -0.06]], 0x2b2530, k * 0.62, 0.25, z).rotation.z = Math.PI / 2; cyl(p.metal, k * 0.69, 0.25, z, 0.12, 0.12, 0.05, 0xe4ded2, 14).rotation.z = Math.PI / 2 }
  p.done()
  if (!booted) return
  // The boot: big, yellow, delighted with itself.
  const b = group(g, 0.72, 0.28, 0.86), q = parts(b)
  soft(q.gloss, 0.08, 0, 0, 0.16, 0.62, 0.62, sun, 0.09); soft(q.gloss, -0.02, 0.33, 0, 0.34, 0.13, 0.5, 0xf0a51f, 0.05); for (const k of [-1, 1]) soft(q.gloss, -0.02, -0.16, k * 0.33, 0.3, 0.24, 0.12, 0xf0a51f, 0.05)
  soft(q.gloss, 0.17, -0.14, 0, 0.03, 0.08, 0.3, dark, 0.014); for (let i = 0; i < 4; i++) soft(q.gloss, 0.188, -0.125, -0.1 + i * 0.066, 0.014, 0.04, 0.045, 0xfff7e4, 0.006)
  q.done()
  const e = eyes(b, 0.17, 0.1, 0, 0.085, 0.95, 0xf0a51f)
  e.root.rotation.y = Math.PI / 2
  look.push(e)
}
function garage(root, hole) {
  const mats = materials(), y = hole.base, look = [], deck = hole.cup.y
  terrace(root, hole, { x0: -7, x1: 13.5, z0: -20, z1: 5.5, floor: 'asphalt' })
  turf(root, hole, hole.floors, '#4a8f4d', '#74b85c')
  plinth(root, hole, hole.floors, mats.concrete)
  rails(root, hole, (d) => (((d + 0.01) * 2) | 0) % 2 ? 0x37303c : 0xffc93f, { post: 0x37303c })
  const p = parts(root)
  for (let i = 0; i < 6; i++) { soft(p.matte, 10.6, y + 0.006, -16 + i * 2.6, 3.4, 0.016, 0.09, 0xfff3d6, 0.006); if (i < 5) soft(p.matte, -4.9, y + 0.006, -15.4 + i * 2.6, 2.6, 0.016, 0.09, 0xfff3d6, 0.006) }
  for (let i = 0; i < 4; i++) { soft(p.gloss, 0.2 + i * 2.35, y + 0.92, -15.12, 1.7, 1.24, 0.12, 0x2b2530, 0.05); soft(p.glow, 0.2 + i * 2.35, y + 1.36, -15.2, 1.2, 0.07, 0.04, 0xfff0c0, 0.02) }
  p.done()
  hole.rails.filter((r) => r.car).forEach((r, i) => carModel(root, r.car, deck, i ? coral : 0x3f8fc4, !i, look))
  carModel(root, { x: 10.6, z: -9.4, a: Math.PI / 2 }, y, 0x9a6bb5, false, look); carModel(root, { x: 10.6, z: -14.6, a: Math.PI / 2 + 0.25 }, y, 0xfff0d2, true, look); carModel(root, { x: -4.9, z: -11.5, a: -Math.PI / 2 }, y, teal, false, look)
  // Barrier machine: a face, a slot, and a grudge.
  const post = group(root, -2.05, 0, -3), q = parts(post)
  soft(q.gloss, 0, 0.12, 0, 0.62, 2, 0.6, coral, 0.16); soft(q.gloss, 0, 1.2, 0, 0.7, 0.16, 0.68, 0xd64a2e, 0.07); soft(q.gloss, 0, 0.42, 0.31, 0.34, 0.07, 0.03, dark, 0.02); soft(q.matte, 0.04, 0.34, 0.36, 0.2, 0.2, 0.012, 0xfff7e4, 0.004)
  q.done()
  const face = eyes(post, 0, 0.8, 0.3, 0.115, 0.95, 0xd64a2e)
  look.push(face)
  const lamp = parts(post, 0, 1.36, 0); ball(lamp.glow, 0, 0, 0, 0.1, 0.12, 0.1, 0xff9a2a); lamp.done()
  const arm = group(root, -1.72, 0.2, -3), ap = parts(arm)
  for (let i = 0; i < 9; i++) soft(ap.gloss, 0.1 + i * 0.36, 0, 0, 0.37, 0.13, 0.1, i % 2 ? coral : 0xfff7e4, 0.03)
  ball(ap.metal, 0, 0, 0, 0.13, 0.13, 0.13, 0xe8b04a); ball(ap.glow, 3.22, 0, 0, 0.055, 0.055, 0.055, 0xff5040)
  ap.done()
  board(root, ['FIRST HOUR:', 'ONE KIDNEY'], 3.6, y, -4.4, -0.45, 1.8, 0.95, { bg: '#2c4f86', fg: '#fff6e0', edge: '#fff6e0' })
  board(root, ['LOT FULL', '(it isn’t)'], -3.2, y, -0.9, 0.5, 1.3, 0.8, red)
  let hit = 0
  return {
    look, block: [[post, post, 1.9], [arm, post, 3]],
    bump(kind) { if (kind === 'arm') hit = 1 },
    frame(now, dt, t) {
      const up = hole.movers[0].lift(now), k = wrap(now, 5)
      hit *= Math.exp(-dt * 4)
      // Anticipation before it drops, a shudder when it lands.
      const land = k < 0.5 ? Math.sin(k * 40) * 0.03 * (1 - k * 2) : 0, wind = k > 4.15 && k < 4.4 ? Math.sin((k - 4.15) * 12.6) * 0.06 : 0
      arm.rotation.z = up * 1.32 + land + wind + hit * Math.sin(t * 40) * 0.05
      post.scale.set(1 - wind, 1 + wind * 1.4 - Math.abs(land) * 1.5, 1)
      post.rotation.z = hit * Math.sin(t * 30) * 0.05
      face.brow.position.y = up > 0.5 ? 0.02 : -0.02
      lamp.root.visible = up < 0.05 || (t * 4) % 1 < 0.5
    },
  }
}

// ---- 6. Leg day --------------------------------------------------------------------------------
function saguaro(root, x, y, z, s, look, { face = null, band = false } = {}) {
  const g = group(root, x, y, z), p = parts(g)
  g.scale.setScalar(s)
  const rib = (pts, r) => {
    const curve = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), geo = own(new T.TubeGeometry(curve, 26, r, 28, false)), a = geo.attributes.position, n = geo.attributes.normal, c = new T.Vector3()
    for (let i = 0; i < a.count; i++) {
      const k = i % 29, u = ((i / 29) | 0) / 26, cap = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.86) / 0.14) ** 2)), w = r * cap * (k % 4 === 0 ? 0.87 : k % 2 ? 1 : 1.05)
      curve.getPointAt(u, c)
      a.setXYZ(i, c.x + n.getX(i) * w, c.y + n.getY(i) * w, c.z + n.getZ(i) * w)
    }
    geo.computeVertexNormals()
    mesh(p.matte, geo, 0x4f9a55, 0, 0, 0)
  }
  rib([[0, -0.1, 0], [0, 0.8, 0], [0.02, 1.7, 0], [0, 2.4, 0]], 0.3)
  rib([[0.1, 0.95, 0], [0.62, 1, 0], [0.7, 1.35, 0], [0.7, 1.95, 0]], 0.17)
  rib([[-0.1, 1.2, 0], [-0.55, 1.25, 0], [-0.64, 1.5, 0], [-0.64, 1.85, 0]], 0.15)
  for (let i = 0; i < 5; i++) ball(p.gloss, Math.cos(i * 1.26) * 0.13, 2.4, Math.sin(i * 1.26) * 0.13, 0.07, 0.05, 0.07, i % 2 ? 0xffa6c0 : 0xfff2d8)
  if (band) { const m = mesh(p.gloss, own(new T.TorusGeometry(0.31, 0.055, 10, 30)), coral, 0, 2.02, 0); m.rotation.x = Math.PI / 2; m.scale.z = 1.4 }
  p.done()
  if (face !== null) { look.push(eyes(g, 0, 1.72, 0.27, 0.1, 0.95, 0x3f8248)); g.rotation.y = face }
  return g
}
function butte(root, hole) {
  const mats = materials(), y = hole.base, look = [], r = rng(14), TAIL = TAU - hole.span
  terrace(root, hole, { x0: -10.5, x1: 10.5, z0: -10.5, z1: 10.5, floor: 'desert', hedge: false })
  turf(root, hole, hole.floors, '#5d9a48', '#8cc258')
  // Banded sandstone, built as skins that hug the underside of the climb and the summit wall.
  const pos = [], uv = [], ix = []
  const layers = texture(512, 512, (c, w, h) => {
    const hues = ['#b9573a', '#dc8350', '#c9693f', '#eda869', '#b5533a', '#e2945a', '#d0733f', '#f2b57a'], wave = (x, k) => Math.sin((x / w) * TAU * 2 + k * 2) * 7 + Math.sin((x / w) * TAU * 5 + k) * 3
    for (let k = 0; k < 17; k++) { c.fillStyle = hues[k % 8]; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, k * 32 - 16 + (k % 16 ? wave(x, k) : 0)); c.lineTo(w, h); c.fill() }
    const q = rng(3); for (let i = 0; i < 1500; i++) { c.fillStyle = q() > 0.5 ? '#ffe0b014' : '#5a1f1a14'; c.fillRect(q() * w, q() * h, 10 + q() * 50, 2 + q() * 3) }
  })
  layers.wrapS = layers.wrapT = T.RepeatWrapping; layers.anisotropy = 8
  const sheet = (from, to, n, m, at) => {
    const s0 = pos.length / 3
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const a = mix(from, to, i / n), [rad, h] = at(a, j / m)
      pos.push(Math.cos(a) * rad, h, Math.sin(a) * rad)
      uv.push((a * 8) / TAU, h * 0.36)
      if (i < n && j < m) { const s = s0 + i * (m + 1) + j; ix.push(s, s + m + 1, s + 1, s + 1, s + m + 1, s + m + 2) }
    }
  }
  const past = (a) => ease((a - hole.span) / TAIL), rim = (a) => (a <= hole.span ? hole.track(a) + hole.wide : mix(hole.track(hole.span) + hole.wide, 4.75, past(a))), high = (a) => (a <= hole.span ? hole.climb(a) : mix(hole.top, 0, past(a)))
  sheet(0, TAU, 160, 14, (a, v) => { const h = mix(high(a) - 0.06, y - 0.1, v); const start = ease(a / 0.7); return [rim(a) - 0.03 + (v * 0.95 + (Math.sin(a * 9 + h * 2) * 0.12 + Math.sin(a * 23 + h * 5) * 0.05 + Math.sin(h * 7) * 0.07) * Math.min(1, v * 4)) * start, h] })
  const cliff = (inner) => (a, v) => { const h = mix(high(a) - 0.06, hole.top - 0.02, v); return [mix(inner(a), 2.24, ease(v)) + Math.sin(a * 13 + h * 6) * 0.05 * Math.sin(v * Math.PI), h] }
  sheet(0, hole.span - 0.9, 90, 6, cliff((a) => hole.track(a) - hole.wide))
  sheet(hole.span, TAU, 24, 6, cliff((a) => rim(a) - 0.02))
  const geo = own(new T.BufferGeometry())
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals()
  const rock = new T.Mesh(geo, new T.MeshStandardMaterial({ map: layers, roughness: 0.92, side: T.DoubleSide }))
  rock.castShadow = rock.receiveShadow = true; rock.userData.temporary = true
  root.add(rock)
  plinth(root, hole, [hole.floors[0]], mats.rock)
  rails(root, hole, () => 0xd9975a, { down: 0.16, post: teal })
  // Boulders for the inside kerb.
  const line = hole.rails.filter((q) => q.prop === 'rock').flatMap((q) => q.line), stone = new T.SphereGeometry(1, 14, 10), sa = stone.attributes.position
  for (let i = 0; i < sa.count; i++) { const k = 1 + Math.sin(sa.getX(i) * 5 + sa.getY(i) * 3) * 0.09; sa.setXYZ(i, sa.getX(i) * k, sa.getY(i) * k * 0.85, sa.getZ(i) * k) }
  stone.computeVertexNormals()
  const rockMat = new T.MeshStandardMaterial({ roughness: 0.88 }), hues = [0xd27a4c, 0xe39a62, 0xc06a44]
  scatter(root, stone, rockMat, line.length * 2, (i, m) => { const q = line[i >> 1], a = Math.atan2(q[2], q[0]), big = i & 1, o = big ? 0.1 : 0; m.position.set(q[0] - Math.cos(a) * o, q[1] + 0.06 + o * 0.6, q[2] - Math.sin(a) * o); m.scale.setScalar(big ? 0.17 + r() * 0.05 : 0.11 + r() * 0.03); m.rotation.set(r() * 3, r() * 3, 0); return hues[(r() * 3) | 0] })
  scatter(root, stone.clone(), rockMat, 34, (i, m) => { const a = r() * TAU, d = 8 + r() * 1.7, s = 0.12 + r() * r() * 0.5; m.position.set(Math.cos(a) * d, y + 0.05, Math.sin(a) * d); m.scale.set(s, s * 0.8, s); m.rotation.y = r() * 6; return hues[(r() * 3) | 0] })
  // Agaves: a rosette of fat soft leaves.
  const leafGeo = new T.ConeGeometry(0.09, 0.62, 7, 3); leafGeo.translate(0, 0.3, 0)
  scatter(root, leafGeo, new T.MeshStandardMaterial({ roughness: 0.7 }), 12 * 16, (i, m) => { const k = (i / 16) | 0, a = k * 2.41 + 0.4, d = 8.2 + (k % 3) * 0.55, l = i % 16; m.position.set(Math.cos(a) * d, y + 0.02, Math.sin(a) * d); m.rotation.set(0.35 + (l / 16) * 0.75, l * 2.4, 0, 'YXZ'); m.scale.setScalar(0.8 + (k % 4) * 0.12); return [0x6fae8e, 0x5f9f86, 0x84bd8c][l % 3] })
  const cacti = [saguaro(root, 8.6, y, -7.4, 1.05, look, { face: -0.6 }), saguaro(root, -8.3, y, 6.6, 1.25, look, { face: 2.2 }), saguaro(root, -8.6, y, -7.2, 1, look, { face: 0.9, band: true }), saguaro(root, 3.2, y, 9.2, 0.8, look, { face: Math.PI + 0.2 })]
  const p = parts(root)
  for (let i = 0; i < 11; i++) { // trail lanterns up the outside rail
    const a = 0.25 + i * 0.49, rad = hole.track(a) + hole.wide + 0.14, x = Math.cos(a) * rad, z = Math.sin(a) * rad, h = hole.climb(a)
    rod(p.matte, [x, h - 0.3, z], [x, h + 0.62, z], 0.035, 0x6b4630); ball(p.glow, x, h + 0.74, z, 0.085, 0.11, 0.085, 0xffb455); lathe(p.gloss, [[0, 0.15], [0.07, 0.12], [0.13, 0.05], [0.1, 0.04]], teal, x, h + 0.78, z, 16)
  }
  p.done()
  board(root, ['TRAIL', 'DIFFICULTY:', 'personal'], 8.3, y, -2.4, -0.9, 1.4, 1, green)
  board(root, ['CARDIO', 'STARTS HERE'], 3.6, y, -5, Math.PI + 0.25, 1.4, 0.75, yellow)
  return { look, frame(now, dt, t) { cacti.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.018 }) } }
}
export const sets = { lawn, scooter, roof, dining, garage, butte }

// Flyovers in hole space: camera, then target. The controller adds the tee view at the end.
export const flights = {
  lawn: [[[5.5, 2.2, -18], [0.6, 0.2, -13]], [[-4.4, 3, -9], [0, 0.2, -9]], [[2.4, 3.2, 1], [0, 0, -5]]],
  scooter: [[[9.4, 2.4, -18.6], [5, 0.2, -14]], [[8.8, 4.8, -6], [3, 0, -8]], [[2.2, 3.4, 3], [0, 0, -4]]],
  roof: [[[3, 1.5, -14.4], [-0.4, 1.1, -18.4]], [[-9.5, 6.4, -13], [0, 5.4, -4]], [[-4.4, 12, 1.5], [0, 8, -5]]],
  dining: [[[4.8, 1.5, -16.5], [0, 0.7, -11.4]], [[-5, 3.2, -8], [0, 0.3, -8]], [[2.4, 3.4, 2], [0, 0, -5]]],
  garage: [[[11, 3.2, -15.5], [5.6, 1.3, -12.5]], [[4.6, 4.4, -7], [2.4, 1, -12]], [[2.6, 3, 2], [0, 0.4, -5]]],
  butte: [[[-7.5, 2.4, -8.5], [-0.4, 1.6, 0]], [[-7.6, 5.4, 6.6], [0, 1.2, 0]], [[7.2, 4.6, 6.6], [2, 0.8, 0.5]]],
}
