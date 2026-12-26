// Tooker House, Palo Verde, San Pablo and Manzanita, north of University Drive.
// Shapes follow the OSM outline and the lidar roofs. Wall systems come from published photos.
import * as T from 'three'
import { elevation } from '../../geo/navigation.js'
import { Kit, find, nameOf, place, clear } from './halls-kit.js'
import { Campus, M } from './campus/kit.js'
export const owns = [900000017, 590166117, 590166118, 590166119, 1123251436, 1221655690, 3444657, 3444658, 71887, 30420472, 256984986]

const stone = 0xcbb08e, copper = 0xb08362, umber = 0x5f4136, bronze = 0x3b322d
// Copper blades in front of a wall. Each storey steps in and out, so the screen ripples.
function blades(k, e, y0, y1, gap = 0.46) {
  const n = Math.floor(e.l / gap), rows = Math.round((y1 - y0) / e.floor), h = (y1 - y0) / rows
  for (let i = 0; i <= n; i++) {
    const u = 0.06 + (i * (e.l - 0.12)) / n
    for (let j = 0; j < rows; j++) {
      const fold = Math.sin(u * 0.33 + j * 0.95) * 0.5 + 0.5, deep = 0.2 + 0.32 * fold
      k.on(e, u, y0 + (j + 0.5) * h, 0.12 + deep / 2, 0.075, h - 0.03, deep, (i + j) % 5 ? (fold > 0.55 ? 0xb37f5e : 0x9c6a4c) : 0x855640, 'frl')
    }
  }
  for (let j = 0; j <= rows; j++) k.on(e, e.l / 2, y0 + j * h, 0.12, e.l, 0.09, 0.2, umber)
}
// South front of the dining wing, from the architects' and the university's published photos: a sandstone
// picture frame round five floors of copper mesh at the west corner, then seven columns of window boxes, each
// half glass and half a rust panel that leans out of the wall.
function framed(k, e, lo, hi) {
  const sand = 0xd9b88c, rust = 0x7c3827, seam = 0x3a302c, floors = 5, h = (hi - lo - 1.3) / floors, y0 = lo + 0.4, p0 = 0.95, p1 = 9.75
  k.face(e, 0, p0, lo, hi, 'stone', sand); k.face(e, p0, p1, lo, y0, 'stone', sand); k.face(e, p0, p1, y0 + h * floors, hi, 'stone', sand)
  mesh(k, e, p0, p1, y0, y0 + h * floors, floors, 6, -0.55)
  for (const u of [p0 - 0.02, p1 + 0.02]) k.on(e, u, y0 + (h * floors) / 2, -0.28, 0.04, h * floors, 0.56, 0xc09a70, 'lr')
  k.on(e, (p0 + p1) / 2, y0 - 0.02, -0.28, p1 - p0, 0.04, 0.56, 0xc09a70, 'u'); k.on(e, (p0 + p1) / 2, y0 + h * floors + 0.02, -0.28, p1 - p0, 0.04, 0.56, 0xa8835c, 'b')
  const n = 7, first = 12.9, step = (e.l - 3.4 - first) / (n - 1)
  for (let i = 0; i < n; i++) {
    const c = first + i * step, u0 = i ? c - step / 2 : p1, u1 = i < n - 1 ? c + step / 2 : e.l
    k.face(e, u0, c - 0.98, lo, hi, 'stone', sand); k.face(e, c + 0.98, u1, lo, hi, 'stone', sand)
    k.face(e, c - 0.98, c + 0.98, lo, y0 + h * 0.18, 'stone', sand); k.face(e, c - 0.98, c + 0.98, y0 + h * (floors - 0.12), hi, 'stone', sand)
    for (let j = 0; j < floors; j++) {
      const a = y0 + h * (j + 0.18), b = y0 + h * (j + 0.88)
      if (j) k.face(e, c - 0.98, c + 0.98, a - h * 0.3, a, 'stone', sand)
      k.hole(e, c - 0.98, c + 0.98, a, b, 0, { in: 0.75, cols: 3, frame: seam, reveal: rust })
      const q = [k.P(e, c + 0.28, a, -0.44), k.P(e, c + 0.96, a, 0.16), k.P(e, c + 0.96, b, 0.16), k.P(e, c + 0.28, b, -0.44)]
      k.quad('paint', ...q, 0xb4552f); k.on(e, c + 0.97, (a + b) / 2, 0.08, 0.05, b - a, 0.18, rust, 'frltu')
      k.on(e, c - 0.97, (a + b) / 2, 0.04, 0.05, b - a, 0.1, rust, 'frltu')
    }
  }
}
// Copper mesh in tall panels, with a dark steel line at every floor.
function mesh(k, e, u0, u1, y0, y1, floors, cols, w) {
  const h = (y1 - y0) / floors, b = (u1 - u0) / cols
  for (let j = 0; j < floors; j++) for (let i = 0; i < cols; i++) k.face(e, u0 + i * b, u0 + (i + 1) * b, y0 + j * h, y0 + (j + 1) * h, 'paint', [0xa8694a, 0xb27452, 0xa06244][(i * 2 + j) % 3], w)
  for (let i = 0; i <= cols * 2; i++) k.on(e, u0 + (i * b) / 2, (y0 + y1) / 2, w + 0.02, i % 2 ? 0.025 : 0.045, y1 - y0, 0.04, 0x6f4231, 'frl')
  for (let j = 0; j <= floors; j++) k.on(e, (u0 + u1) / 2, y0 + j * h, w + 0.05, u1 - u0, 0.13, 0.1, 0x3a3230, 'ftu')
}
// Part of a side between two distances from its left end.
const span = (e, u0, u1) => ({ ...e, a: [e.a[0] + e.t[0] * u0, e.a[1] + e.t[1] * u0], l: u1 - u0 })
// North sides of Tooker, from street photos of February 2019: pale render with blue window pairs edged in
// yellow, copper panels over the lower floors, and a dark glass ground floor at the entrance corners.
const render = 0xe6d8c0, copperPanel = 0xdb9a66, blush = 0xdcc4b0
const pairs = { w: 2.15, h: 1.8, sill: 0.8, in: 0.14, cols: 2, frame: 0x4a4442, tint: 0x7f9fc4 }
function rooms(k, e, y0, y1, rows, hex, pitch) {
  const n = Math.max(1, Math.round(e.l / pitch)), w = e.l / n, h = (y1 - y0) / rows, trim = hex === render
  k.zone(e, y0, y1, { type: 'open', mat: 'panel', hex, rows, count: n, margin: 0, win: { ...pairs, reveal: trim ? 0xe0b155 : hex } })
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * w, y = y0 + j * h + (0.8 + 0.9) * M
    if (trim) for (const s of [-1, 1]) k.on(e, c + s * 1.17 * M, y, 0.02, 0.17 * M, 1.95 * M, 0.05, 0xe3b75c, 'frl')
    k.on(e, c, y - 0.76 * M, -0.05, 2.05 * M, 0.26 * M, 0.06, 0x3f3a39, 'ft')
  }
}
function tooker(root, m) {
  const k = new Campus('Tooker House', m), A = 590166117, B = 590166118, C = 590166119, D = 1123251436
  const kind = (id, e) => {
    const [nx, nz] = e.n, slant = Math.abs(nx) > 0.25 && Math.abs(nz) > 0.25
    if (id === D) return nx > 0.8 ? 'dock' : 'dining'
    if (id === 1221655690) return 'stone'
    if (slant && id === B && nz < 0 && ![13, 14, 15, 16].includes(e.i)) return 'court'
    if (slant && id === C) return 'glass'
    if (id === B && [13, 14, 15, 16].includes(e.i)) return 'lift'
    if (slant && id === A) return 'corner'
    if (slant) return 'prow'
    if (nx > 0.9 && (id === B || id === C) && e.mid[0] > 915) return 'east'
    if (e.l < 6) return id === A ? 'prow' : 'notch'
    if (Math.abs(nx) > 0.9) return 'end'
    if (nz > 0) return id === C ? 'fold' : 'screen'
    return 'plain'
  }
  // Sandstone, copper blades and tan render, from the architects' published photos.
  const sand = 0xe3bd8c, tan = 0xe0bb8d, rust = 0x9c4a30, dark = 0x3a332f
  const small = { w: 1.25, h: 1.75, sill: 0.95, in: 0.22, frame: dark, cols: 2, reveal: 0xb98f63 }
  const lobbyBack = { col: 1.6, lines: [0.72], frame: dark }
  const ground = (z) => ({ h: 4.6, ...z })
  const looks = {
    screen: [ground({ type: 'curtain', col: 1.8, lines: [0.7], frame: dark, tint: 0x7f8284 }), { type: 'open', mat: 'stucco', hex: 0x94704f, bay: 3.1, win: { ...small, in: 0.1 } }],
    prow: [ground({ type: 'arcade', mat: 'panel', hex: dark, in: 2.2, col: { every: 5, w: 0.7, round: true, hex: 0x8c6350 }, back: lobbyBack }), { type: 'curtain', col: 1.5, tint: 0xd9b69a, frame: dark }],
    corner: [ground({ type: 'curtain', col: 1.2, lines: [0.62], frame: 0x6b5344, tint: 0x39393b, storey: 99 }), { type: 'curtain', col: 1.5, tint: 0xd9b69a, frame: dark }],
    glass: [ground({ h: 6.2, type: 'arcade', mat: 'panel', hex: 0x8a5a44, in: 3.2, lintel: 0.9, col: { every: 5, w: 0.8, round: true, hex: 0x8c6350 }, back: lobbyBack, soffit: 0xa06a4c }), { type: 'none' }],
    lift: [{ type: 'curtain', col: 1.5, tint: 0xd79a72, frame: 0x8d5d46, spandrel: { h: 0.3, hex: dark } }],
    notch: [ground({ mat: 'stone', hex: sand }), { type: 'curtain', mat: 'panel', col: 1.4, tint: 0xc98d68, frame: rust }],
    end: [{ mat: 'stone', hex: sand }],
    stone: [{ mat: 'stone', hex: sand }],
    east: [{ type: 'none' }],
    fold: [ground({ h: 6.2, type: 'arcade', mat: 'panel', hex: 0x8a5a44, in: 2.6, lintel: 0.8, col: { every: 6.2, w: 0.75, round: true, hex: 0x8c6350 }, back: lobbyBack, soffit: 0xa06a4c }), { type: 'none' }],
    plain: [{ type: 'none' }],
    court: [ground({ type: 'arcade', mat: 'panel', hex: 0xb9a68e, in: 3, lintel: 0.7, col: { every: 5.5, w: 0.9, round: true, hex: 0xc9a27c }, back: lobbyBack, soffit: 0xc9b69c }), { type: 'none' }],
    dockTop: [{ type: 'curtain', col: 1.9, rows: 2, frame: 0xc9ced2, tint: 0x7d9aa0 }],
    dock: [{ h: 5.6, mat: 'stone', hex: 0xece7dd }, { type: 'curtain', col: 1.9, rows: 2, frame: 0xc9ced2, tint: 0x7d9aa0 }],
    dining: [ground({ type: 'curtain', col: 1.5, lines: [0.7], frame: dark }), { type: 'curtain', col: 1.5, frame: dark, tint: 0xe6dccb }],
  }
  const built = {}
  for (const id of [A, B, C, D, 1221655690]) for (const row of find(id)) { built[id] = k.tower(row, (e, level) => (level && kind(id, e) === 'dock' ? looks.dockTop : looks[kind(id, e)]), { roof: 0xf0eee8, storey: 3.35, plant: { mat: 'panel', hex: 0xb7c3bd }, parapet: { h: 0.7, hex: id === D ? 0x5c4a40 : sand } }); built[id].floor = 3.35 * M }
  for (let e of k.edges) {
    if (e.level) continue
    const what = kind(e.id, e), top = e.y1
    const g = e.base + 4.6 * M, rows = Math.max(1, Math.round((top - g) / (3.35 * M))), f = (top - g) / rows
    if (what === 'east') {
      // East ends, from street photos: beside the stair a strip of dark glass, then a plain tiled wall held up
      // over an open ground floor. The set-back half is plain pale panel down to the ground.
      const tile = e.id === B ? 0xd9935f : 0xeee3d2, low = e.base + 4.9 * M
      if (e.mid[0] < 919) k.zone(e, e.base - 0.1, top, { mat: 'panel', hex: 0xefe4d0 })
      else {
        k.zone(span(e, 0, 0.55), low, top, { type: 'curtain', col: 0.9, rows, frame: 0xe6ddd0, tint: 0x39465c })
        k.zone(span(e, 0.55, e.l), low, top, { mat: 'panel', hex: tile })
        k.zone(e, e.base - 0.1, low, { type: 'arcade', mat: 'panel', hex: tile, in: 3, lintel: 0.3, soffit: 0xb98a6c, col: { every: 8, w: 0.8, hex: 0xeae4d8 }, back: { col: 3, frame: 0x4a423d, tint: 0x3c3a3a } })
      }
    }
    if (what === 'court') {
      // Ribbons of glass between pale bands turn the corner; the rest has rooms.
      if (e.mid[0] > 870) k.zone(e, g, top, { type: 'open', mat: 'panel', hex: render, rows, count: 1, margin: 0, win: { w: e.l / M - 0.5, h: 2, sill: 0.75, in: 0.12, cols: Math.max(2, Math.round(e.l / M / 1.5)), frame: 0x3a3634, tint: 0x6f8bb0, reveal: 0xcdbfa8 } })
      else rooms(k, e, g, top, rows, render, 2.9)
    }
    if (what === 'plain') {
      const at = (x0, x1) => { const u = [x0, x1].map((x) => Math.min(e.l, Math.max(0, (x - e.a[0]) / e.t[0]))); return span(e, u[0], u[1]) }
      const glass = { type: 'curtain', col: 1.2, lines: [0.62], frame: 0x6b5344, tint: 0x39393b, storey: 99 }
      if (e.id === A) {
        k.zone(at(866, 853), e.base, g, glass); rooms(k, at(853, 818), e.base, g, 1, copperPanel, 4.7)
        rooms(k, at(866, 857), g, g + 2 * f, 2, render, 3); rooms(k, at(857, 818), g, g + 2 * f, 2, copperPanel, 4.7)
        rooms(k, at(866, 835.3), g + 2 * f, top, rows - 2, render, 4.6); rooms(k, at(835.3, 830.6), g + 2 * f, top, rows - 2, copperPanel, 4.7); rooms(k, at(830.6, 818), g + 2 * f, top, rows - 2, render, 4.6)
      } else if (e.id === B) {
        k.zone(at(893.2, 880), e.base, g, glass); k.zone(at(921, 893.2), e.base, g, { mat: 'panel', hex: 0x55453c })
        rooms(k, at(921, 908.4), g, top, rows, render, 3.8)
        k.zone(at(908.4, 906), g, top, { mat: 'panel', hex: 0x8c4d38 })
        rooms(k, at(906, 902.8), g, top, rows, render, 3.6)
        rooms(k, at(902.8, 893), g, g + 2 * f, 2, blush, 3.6); rooms(k, at(902.8, 893), g + 2 * f, top, rows - 2, render, 3.6)
        rooms(k, at(893, 880), g, top, rows, render, 3.4)
      } else { k.zone(e, e.base, g, { mat: 'panel', hex: render }); rooms(k, e, g, top, rows, render, 3.6) }
    }
    if (what === 'screen' || what === 'prow' || what === 'corner') blades(k, e, e.base + 4.6 * M, top + 1.7)
    // The south front is mapped as two pieces in one line. It is drawn once, along both.
    if (what === 'fold' && e.l > 20) {
      const short = k.edges.find((o) => o.id === C && !o.level && o !== e && kind(C, o) === 'fold')
      const e0 = e; if (short) e = { ...e0, a: short.a, l: short.l + e0.l }
      framed(k, e, e.base + 6.2 * M, top + 0.45)
      // Thin copper canopy over the terrace, deepest at the corner.
      const y = e.base + 5.6 * M, q = (y) => [[0, 0], [0, 2.6], [e.l * 0.72, 0.9], [e.l * 0.72, 0]].map(([u, w]) => k.P(e, u, y, w))
      k.quad('paint', ...q(y + 0.14), 0x8a5a44); k.quad('paint', ...q(y).reverse(), 0xa56a4a)
      const a = q(y), b = q(y + 0.14); for (const i of [0, 1, 2]) k.quad('paint', a[i], a[i + 1], b[i + 1], b[i], 0x5a3a2e)
      // The top of the corner bay is open to the sky behind copper slats.
      for (let i = 0; i < 26; i++) k.on(e, 0.6 + i * 0.4, top + 0.42, -1.75, 0.24, 0.05, 3.1, 0xa8694a, 'frltu')
    }
    if (what === 'glass') {
      // Tan render with pairs of narrow windows, a rust strip, then the copper mesh that turns the corner.
      const lo = e.base + 6.2 * M, hi = top + 0.45, cut = e.l * 0.66, h = (hi - lo - 0.9) / 5, tanWall = { ...e, l: cut }
      k.zone(tanWall, lo, lo + 5 * h, { type: 'open', mat: 'stucco', hex: 0xe3cfae, rows: 5, count: 2, win: { ...small, w: 0.9, h: 2.1, sill: 0.5 } }); k.face(e, 0, cut, lo + 5 * h, hi, 'stucco', 0xe3cfae)
      k.on(e, cut + 0.35, (lo + hi) / 2, 0.1, 0.7, hi - lo, 0.2, 0x7c3827, 'frltu'); mesh(k, e, cut + 0.7, e.l, lo, hi, 5, 3, 0)
    }
  }
  // Brick stairwells at both east ends. Narrow dark slots climb with the flights inside, one to a storey.
  for (const [id, ring] of [[B, [[918.2, 852], [921, 852], [921, 847.3], [918.2, 847.3]]], [C, [[916.6, 874.6], [921.2, 874.6], [921.2, 872.9], [916.6, 872.9]]]]) {
    const { high, main, floor } = built[id], g = high + 4.6 * M
    const b = k.tower(['stair' + id, [ring], main - high], () => [{ mat: 'brick', hex: 0xc88158 }], { base: high, main: main - 0.1, tiers: [], roof: 0xb0603f, parapet: { h: 0.4, w: 0.2, out: 0.02, hex: 0xb87350 } })
    for (const e of b.edges) {
      const climbs = id === B ? e.n[0] > 0.9 : e.n[1] > 0.9, flat = id === B ? e.n[1] > 0.9 : e.n[0] > 0.9
      if (!climbs && !flat) continue
      for (let y = g - floor * 0.45; y < main - floor * 0.6; y += floor) {
        const line = climbs ? [[0.12, y], [e.l * 0.25, y], [e.l * 0.72, y + floor * 0.42], [e.l, y + floor * 0.42]] : id === B ? [[0, y], [e.l, y]] : [[0, y + floor * 0.42], [e.l, y + floor * 0.42]]
        for (let i = 1; i < line.length; i++) k.bar(e, ...line[i - 1], ...line[i], 0.01, 0.2, 0.05, 0x33251f)
      }
    }
  }
  // Copper balconies step out at the north-east corner of A.
  { const e = k.edges.find((o) => o.id === A && !o.level && kind(A, o) === 'corner' && o.l > 8), s = e && (e.t[1] < 0 ? 1 : 0)
    if (e) for (let j = 0; j < 6; j++) { const y = e.base + 4.6 * M + j * 3.35 * M, u = s ? e.l - 1.3 : 1.3; k.on(e, u, y, 0.9, 2.4, 0.16, 1.2, 0x6a5348); k.on(e, u, y + 0.42, 1.48, 2.4, 0.72, 0.05, 0xbd8468, 'frltub'); for (const v of [-1.2, 1.2]) k.on(e, u + v, y + 0.42, 0.9, 0.05, 0.72, 1.2, 0xbd8468, 'frltub') } }
  // Service block on the north side: sandstone tiles over a dark shop front with a roller door.
  for (const row of find(900000017)) {
    const b = k.tower(row, () => [{ type: 'none' }], { roof: 0xf0eee8, tiers: [], parapet: { h: 0.02, w: 0.2, out: 0.01, hex: 0xd9b88c } })
    for (const e of b.edges) {
      const g = b.high + 3.2 * M; if (e.n[1] > 0.8) continue
      k.face(e, 0, e.l, g, b.main, 'stone', 0xe3c193, 0.06); k.on(e, e.l / 2, g, 0.03, e.l, 0.1, 0.16, 0x4a3c36, 'ftb')
      if (e.l < 6) { k.zone(e, b.high - 0.1, g, { mat: 'stone', hex: 0xd9b88c }); continue }
      k.zone(e, b.high - 0.1, g, { type: 'curtain', col: 1.7, lines: [0.72], frame: 0x55453c, tint: 0x2f3133, storey: 99 })
      for (const u of [e.l * 0.38, e.l * 0.78]) { k.on(e, u, b.high + 0.9, 0.05, 2.1, 1.8, 0.1, 0x6e5a4f, 'frlt'); for (let i = 1; i < 12; i++) k.on(e, u, b.high + i * 0.15, 0.105, 2, 0.02, 0.02, 0x574740, 'f') }
    }
  }
  // Stacked glazed links between the wings, with two storeys of free height below.
  const y = built[B].high, link = (a, d) => {
    const l = Math.hypot(d[0] - a[0], d[1] - a[1]), t = [(d[0] - a[0]) / l, (d[1] - a[1]) / l]
    for (const s of [1, -1]) {
      const n = [-t[1] * s, t[0] * s], e = { a: [a[0] + n[0] * 0.65, a[1] + n[1] * 0.65], t: [t[0] * s, t[1] * s], n, l }
      if (s < 0) e.a = [d[0] + n[0] * 0.65, d[1] + n[1] * 0.65]
      for (let j = 2; j < 7; j++) {
        const at = y + j * built[B].floor
        k.pane(e, l / 2, at + 1.2, 0, l, built[B].floor - 0.35, j === 3 ? 'lobby' : 'glass'); k.on(e, l / 2, at + 0.06, 0, l, 0.32, 0.12, bronze)
        for (let u = 0.3; u < l; u += 0.42) k.on(e, u, at + 1.2, 0.12, 0.05, built[B].floor - 0.3, 0.14, copper, 'frl')
      }
    }
    const a2 = Math.atan2(-t[1], t[0]), c = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2]
    k.box(c[0], y + 7 * built[B].floor + 0.05, c[1], l + 0.4, 0.2, 1.6, 0xe6e2da, a2); k.box(c[0], y + 2 * built[B].floor - 0.08, c[1], l + 0.4, 0.16, 1.4, bronze, a2)
  }
  link([861.7, 849.7], [867.6, 855.6]); link([874.8, 864.2], [880.6, 869.4])
  const stoneSign = { fg: '#3a2c24', bg: '#e6c99b' }
  const door = (ids, id, o) => { const s = place(id), f = k.facing(ids, s.x, s.y); return f && k.entrance(...f, { name: nameOf(id), frame: bronze, canopy: umber, sign: stoneSign, ...o }) }
  door([A], 'TKRHA', { wide: 2.2, canopy: 0, lamps: false, sign: { ...stoneSign, w: 2.4, h: 0.34 } }); door([C], 'TKRHC', { wide: 6 })
  const b = place('dorm'), f = k.facing([B], b.x, b.y)
  k.entrance(...f, { name: nameOf('dorm'), wide: 7, high: 2.3, frame: bronze, canopy: umber, sign: stoneSign, deep: 1.7 })
  // The dining hall fills the gap between B and C. Its slanted west end is the open front.
  const front = k.edges.filter((e) => e.id === D && !e.level && Math.abs(e.n[0]) > 0.6 && e.n[0] < 0).sort((p, q) => q.l - p.l)[0]
  k.entrance(front, front.l / 2, { name: nameOf('TKRHD'), wide: Math.min(9, front.l - 1), high: 2.6, deep: 2.2, frame: bronze, canopy: copper, sign: { w: 6.4, h: 0.72 } })
  // The hall's convenience market. The published floor plan puts it at the south-east corner.
  const shop = k.facing([C], 913, 882)
  if (shop) k.entrance(...shop, { name: 'POD MARKET', wide: 6.4, high: 2.5, deep: 1.5, frame: bronze, canopy: 0x7c2338, sign: { w: 4.4, h: 0.62, fg: '#ffffff', bg: '#7c2338' } })
  k.patio(870, 866, 889, 878, [0xb4532f, 0xd8a24a], { step: 2.7, max: 10 })
  // Shaded court between A and the south wing: sails, long planters and tables.
  for (const x of [829, 838, 847]) if (clear(x, 859.5, 1)) k.planter(x, 860.6, 4.4, 1, 0, 0xa58a66)
  k.patio(826, 856.4, 858, 857.4, [0xe0b15c, 0xb4532f], { step: 3.4, max: 9 })
  for (const [x, z] of [[833, 858], [842, 858], [851, 858]]) sail(k, x, z, 3.4, 0xd9a05b)
  return k.build(root)
}
// Triangular fabric sail on three thin masts.
export function sail(k, x, z, r, hex, turn = 0) {
  const y = elevation(x, z), P = [0, 1, 2].map((i) => { const a = turn + (i * Math.PI * 2) / 3; return [x + r * Math.sin(a), y + 2.7 + (i === 0 ? 0.8 : 0), z + r * Math.cos(a)] })
  if (P.some((p) => !clear(p[0], p[2], 0.06))) return
  const c = [x, y + 2.75, z]
  for (let i = 0; i < 3; i++) {
    const a = P[i], b = P[(i + 1) % 3], q = [(a[0] + b[0]) / 2 * 0.82 + x * 0.18, (a[1] + b[1]) / 2 - 0.12, (a[2] + b[2]) / 2 * 0.82 + z * 0.18]
    k.quad('paint', a, q, c, c, hex); k.quad('paint', q, b, c, c, hex)
    k.post(a[0], a[2], y - 0.05, a[1] + 0.15, 0.06, 0x4b4d4f, 6)
  }
}
function paloVerde(root, m) {
  const k = new Campus('Palo Verde', m), brick = 0xd98f62, cream = 0xf3e6c8, white = 0xf4efe2
  for (const [id, site] of [[3444658, 'PVW'], [3444657, 'PVE']]) {
    for (const row of find(id)) {
      const ring = row[1][0]
      if (ring.length > 18) { dome(k, ring); continue }
      // The four short wing tips are plain brick. Everything between them is open to rooms.
      const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length
      const tip = (e) => { const v = [e.mid[0] - cx, e.mid[1] - cz], l = Math.hypot(...v); return l > 9.5 && (v[0] * e.n[0] + v[1] * e.n[1]) / l > 0.8 }
      // Published photos: tan brick ends split by a pale rib, cream panel walls with tall narrow dark
      // windows between ribs and ledges, and a set-back ribbed metal storey under a deep white fascia.
      const crown = { h: 4.2, mat: 'ribbed', hex: cream }
      const b = k.tower(row, (e) => tip(e) || e.l < 1.6 ? [{ mat: 'brick', hex: brick }, crown]
        : [{ h: 3.6, type: 'open', mat: 'paint', hex: cream, rows: 1, bay: 2.9, margin: 0.15, win: { w: 0.95, h: 2.7, sill: 0.25, in: 0.28, at: 0.18, rows: [0.42], frame: 0x3c3a38, tint: 0x8d979d, reveal: cream }, fins: { every: 2.9, w: 0.24, out: 0.42, hex: white, margin: 0.15 }, bands: { h: 0.2, out: 0.62, hex: white } },
          { type: 'open', mat: 'paint', hex: cream, storey: 3.2, bay: 2.9, margin: 0.15, win: { w: 0.95, h: 2.35, sill: 0.3, in: 0.28, at: 0.18, rows: [0.42], frame: 0x3c3a38, tint: 0x8d979d, reveal: cream },
            fins: { every: 2.9, w: 0.24, out: 0.42, hex: white, margin: 0.15 }, bands: { h: 0.2, out: 0.62, hex: white } }, crown],
        { roof: 0xd9dbd8, storey: 3.2, parapet: { h: 1.25, w: 0.5, out: 0.55, hex: white } })
      for (const e of b.edges) {
        const top = b.main - 4.2 * M
        if (tip(e)) k.on(e, e.l / 2, (b.high + top) / 2 + 0.35, 0.1, 0.42, top - b.high + 0.7, 0.3, white)
        // Handrail on the ledge under the metal storey, and raised panels beside each window.
        for (const h of [0.35, 0.65]) k.on(e, e.l / 2, top + h, 0.42, e.l + 0.5, 0.03, 0.03, white, 'ftu')
        if (tip(e) || e.l < 1.6) { k.on(e, e.l / 2, top, 0.12, e.l + 0.2, 0.14, 0.3, white); continue }
        const n = Math.max(1, Math.round((e.l - 0.18) / (2.9 * M))), w = (e.l - 0.18) / n, rows = Math.round((top - b.high - 3.6 * M) / (3.2 * M)), h = (top - b.high - 3.6 * M) / rows
        for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) k.on(e, 0.09 + (i + 0.27) * w, b.high + 3.6 * M + (j + 0.52) * h, 0.03, w * 0.34, h * 0.62, 0.06, 0xf8ecd2, 'frltu')
      }
    }
    const s = place(site), f = k.facing([id], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site), wide: 5, canopy: cream, frame: 0x4b4d4f, sign: { fg: '#5a2130', bg: '#f0e8d8' } })
  }
  return k.build(root)
}
// Round halls beside the towers. The survey puts their crowns about 6.6 m above the ground,
// not at the seven storeys that the outline inherits from the towers.
function dome(k, ring) {
  const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
  const r = ring.reduce((s, p) => s + Math.hypot(p[0] - x, p[1] - z), 0) / ring.length, y = Math.max(...ring.map((p) => elevation(...p)))
  k.lathe(x, z, [[r - 0.15, y - 0.5], [r - 0.15, y + 0.35]], 0xb98563, 40)
  k.lathe(x, z, [[r - 0.2, y + 0.35], [r - 0.2, y + 2.15]], 0xffffff, 40, 0, 'glass')
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20, X = x + Math.sin(a) * (r - 0.1), Z = z + Math.cos(a) * (r - 0.1)
    if (i % 5) k.box(X, y + 1.1, Z, 0.07, 2.2, 0.16, 0xe9e2d4, a); else k.box(X, y + 1.1, Z, 1.5, 2.2, 0.2, 0xc58c68, a)
  }
  k.lathe(x, z, [[r - 0.2, y + 2.15], [r + 0.45, y + 2.2], [r + 0.45, y + 2.6], [r * 0.82, y + 3.15], [r * 0.6, y + 3.62], [r * 0.34, y + 3.98], [r * 0.1, y + 4.1], [0, y + 4.1]], [0xd9d2c4, 0xf6f2ea, 0xf1ede4, 0xf1ede4, 0xf1ede4, 0xf1ede4, 0xe6e1d6], 40)
  k.post(x, z, y + 4, y + 4.35, 0.5, 0xbfc2c0, 10)
}
function sanPablo(root, m) {
  const k = new Campus('San Pablo', m), block = 0xc3b3a0, red = 0x9a4a35
  // Street photo April 2013: rough split-face block for two storeys, smooth block above, tall narrow windows.
  const one = { w: 1.1, h: 1.75, sill: 0.85, in: 0.12, rows: [0.5], frame: 0xd9d6cc, reveal: 0xb9ab97, tint: 0x9aa7a6 }
  const wall = (mat) => ({ type: 'open', mat, hex: block, bay: 4.4, storey: 3.3, margin: 0.8, win: one })
  // Open stair gaps under rusty roofs, where the aerial photo shows the corridors reach the outer walls.
  const gaps = [[980, 893.2], [981, 878.6], [969.7, 905.2], [969.9, 873.3], [957.7, 898.4]]
  for (const id of [71887, 30420472]) for (const row of find(id)) {
    const b = k.tower(row, () => [{ type: 'none' }], { roof: 0xb7aca2, storey: 3.3, parapet: { h: 0.35, w: 0.3, out: 0.05, hex: 0x8d8073 } })
    for (const e of b.edges) {
      if (e.level) { k.zone(e, e.y0, e.y1, { mat: 'block', hex: block }); continue }
      const y0 = b.high, y1 = e.y1, two = Math.min(y1, y0 + 6.7 * M)
      const run = (u0, u1) => {
        if (u1 - u0 < 0.05) return
        const s = span(e, u0, u1)
        if (s.l < 2) return k.zone(s, y0, y1, { mat: id === 71887 ? 'block' : 'splitblock', hex: block })
        k.zone(s, y0, two, wall('splitblock')); if (y1 - two > 0.3) k.zone(s, two, y1, wall('block'))
      }
      const cut = id === 71887 && e.l > 4 ? gaps.map(([x, z]) => [(x - e.a[0]) * e.t[0] + (z - e.a[1]) * e.t[1], Math.abs((x - e.a[0]) * e.n[0] + (z - e.a[1]) * e.n[1])]).filter(([u, w]) => w < 1.2 && u > 1.16 && u < e.l - 1.16).map(([u]) => u).sort((p, q) => p - q) : []
      let from = 0
      for (const c of cut) {
        run(from, c - 1.15); from = c + 1.15
        k.hole(e, c - 1.15, c + 1.15, y0, y1 + 0.3, 0, { in: 1.5, cols: 2, frame: 0x54483f, reveal: 0xa89a86 })
        k.face(e, c - 1.15, c + 1.15, y0, y1 + 0.3, 'paint', 0x5d5048, -0.86)
        for (const h of [3.3, 6.6]) { k.on(e, c, y0 + h * M, -0.75, 2.3, 0.2, 1.5, 0xb9ad9b, 'ftb'); for (const t of [0.25, 0.42, 0.62]) k.on(e, c, y0 + h * M + t, -0.06, 2.3, 0.035, 0.035, 0x6d5b50, 'ftb') }
        k.on(e, c, y1 + 0.42, -0.3, 2.8, 0.16, 2.2, 0xa9603c)
      }
      run(from, e.l)
    }
  }
  const s = place('PABLO'), f = k.facing([71887], s.x, s.y)
  if (f) {
    const [e, u] = f, y = e.base
    // Red block portal rising the full height, with a rust steel trellis over the door.
    for (const v of [-1.7, 1.7]) k.on(e, u + v, y + 2.9, 0.35, 0.8, 5.8, 0.7, red)
    for (const h of [3, 4.9]) k.on(e, u, y + h, 0.3, 3.4, 0.5, 0.6, red)
    k.entrance(e, u, { name: nameOf('PABLO'), wide: 2.7, canopy: 0x97523d, deep: 1.7, sign: { w: 2.5, h: 0.34, lift: -0.22, fg: '#5b3a2c', bg: '#d8c6ae' } })
    for (let i = -4; i <= 4; i++) k.on(e, u + i * 0.42, y + 2.4, 1, 0.08, 0.12, 2, 0x97523d)
  }
  const t = place('PABLO224'), g = k.facing([30420472], t.x, t.y)
  if (g) k.entrance(...g, { wide: 3, canopy: 0x97523d })
  return k.build(root)
}
function manzanita(root, m) {
  const k = new Campus('Manzanita Hall', m), row = find(256984986)[0], ring = row[1][0]
  const clay = 0xb87358, sandy = 0xa17f69, cast = 0xd6c8b2, high = Math.max(...ring.map((p) => elevation(...p))), low = Math.min(...ring.map((p) => elevation(...p)))
  // The long concave south face is a smooth sweep. The lidar steps along it are cell noise.
  const sweep = new T.CatmullRomCurve3([[1008.55, 906.35], [1017.66, 906.6], [1024.8, 907.7], [1030.9, 910.9], [1036.4, 915.6], [1041.7, 922.1]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal')
  const south = sweep.getSpacedPoints(20).map((p) => [p.x, p.z])
  const north = [[1049.3, 915.55], [1041.36, 906.48], [1040.43, 903.68], [1040.65, 901.2], [1042.22, 898.08], [1036.72, 894.13], [1033.58, 892.65], [1029.94, 891.4], [1028.33, 894.46], [1026.31, 896.44], [1008.32, 897.51]]
  const plan = [...south, ...north], top = 29.16, first = 2.4, rows = 14, h = (top - high - first) / rows
  const sides = k.sides([plan]), lattice = (e) => e.i < 20 || e.i === 21 || e.i === 30
  for (const e of sides) {
    e.id = row[0]; e.base = high; e.level = 0; e.floor = h; e.y0 = high; e.y1 = top
    k.wall(e, low - 0.4, high, 'flat', clay)
    if (!lattice(e)) { const plain = e.n[0] < -0.5; k.face(e, 0, e.l, high, top, plain ? 'concrete' : 'brick', plain ? 0xe6dccb : clay); if (plain) { k.on(e, e.l / 2, top + 0.45, -0.1, e.l, 0.9, 0.3, 0xe6dccb, 'fbtrl'); continue } k.on(e, e.l / 2, top + 0.45, -0.1, e.l, 0.9, 0.3, clay, 'fbtrl'); continue }
    k.wall(e, high, high + first, 'shop', sandy, { base: high, floor: first })
    k.wall(e, high + first, top, 'trellis', cast, { base: high + first, floor: h })
    // Cast concrete trellis standing clear of the glass, in register with the wall sheet.
    const w = e.l / e.bays, visible = e.i >= 20 || true
    if (visible) for (let r = 0; r < rows; r++) {
      const y = high + first + r * h
      for (let i = 0; i < 2 * e.bays; i++) { const rise = (i + r) % 2 === 0; k.bar(e, i * w / 2, rise ? y : y + h, (i + 1) * w / 2, rise ? y + h : y, 0.2, 0.17, 0.24, cast) }
      k.on(e, e.l / 2, y, 0.17, e.l, 0.13, 0.32, cast, 'ftu')
    }
    k.on(e, e.l / 2, top + 0.1, 0.12, e.l, 0.5, 0.4, cast, 'fbtu')
    // The lattice comes down to the ground as V struts.
    if (e.i >= 20) for (let i = 0; i < e.bays; i += 2) for (const s of [-1, 1]) k.bar(e, (i + 1) * w, high, (i + 1 + s) * w, high + first, 0.45, 0.2, 0.26, cast, 'frltu')
  }
  k.cap([plan], top, 0xf0eee8)
  for (const [y, scale, x, z] of [[30.91, 1, 1030.5, 901], [32.25, 0.62, 1031, 901.6]]) k.box(x, (top + y) / 2, z, 13 * scale, y - top, 6.5 * scale, 0xd5cfc4, -0.42)
  // One-storey podium: ribbed precast wall, lobby on the west walk, dining room under a low dome.
  const base = [...ring.slice(1, 27), ...south.slice(1).reverse()], roof = 5.3
  for (const e of k.sides([base])) {
    if (e.i >= 26) continue
    e.id = row[0]; e.base = high; e.level = 0; e.floor = 2.3; e.y0 = high; e.y1 = roof
    k.wall(e, low - 0.4, high, 'flat', sandy, { shade: 0.8 })
    e.i === 0 ? k.wall(e, high, roof, 'shop', sandy, { base: high, floor: 2.5 }) : k.face(e, 0, e.l, high, roof, 'ribbed', 0xa57e69)
    // Street photo October 2025: brown ribbed panels with a few tall slits of glass.
    if (e.i > 1 && e.i < 20 && e.i % 4 === 1 && e.l > 1.2) { k.on(e, e.l / 2, high + 1.5, 0.02, 0.5, 2.4, 0.05, cast, 'frlt'); k.pane(e, e.l / 2, high + 1.5, 0.06, 0.38, 2.28, 'glass') }
    k.on(e, e.l / 2, roof + 0.08, 0.04, e.l + 0.1, 0.26, 0.3, 0xa57e69, 'fbt')
    k.edges.push(e)
  }
  k.cap([base], roof, 0xd9cdb9)
  k.lathe(1028.8, 919, [[6.3, roof], [6.3, roof + 0.55], [5, roof + 1], [3, roof + 1.38], [0, roof + 1.5]], [cast, 0xf6f2ea, 0xf6f2ea, 0xf6f2ea], 36)
  const s = place('MANZH'), f = k.facing([row[0]], s.x, s.y)
  if (f) k.entrance(...f, { name: nameOf('MANZH'), wide: 5.6, high: 2.4, canopy: cast, deep: 1.8, sign: { fg: '#6b3324', bg: '#f0e6d4' } })
  const west = k.edges.find((e) => e.i === 1 && e.y1 === roof)
  if (west) k.entrance(west, west.l * 0.45, { name: 'DINING', wide: 5, high: 2.3, canopy: clay, deep: 1.5, sign: { w: 2.8, h: 0.42 } })
  // Rust shade slats west of the lobby and a yellow canopy on the north side.
  k.canopy(1000, 907.5, 1014, 909.4, 2.75, 0xb8602f, { slats: 0.6, gap: 4.6 }); k.canopy(1000, 911.6, 1014, 913.6, 2.75, 0xb8602f, { slats: 0.6, gap: 4.6 })
  k.canopy(1010.5, 891.6, 1021, 896.2, 2.9, 0xe0b049, { slats: 0.7, gap: 5 })
  k.patio(1002, 914.5, 1015, 924, [0xc96a35, 0xe0b049], { step: 2.7, max: 9 })
  return k.build(root)
}
export const north = [tooker, paloVerde, sanPablo, manzanita]
