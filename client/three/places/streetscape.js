// Kerbs, lane paint, signals, signs, lamps, rail stations, parked cars and small furniture.
// Rendering only. Positions come from tools/build_streets.py and nothing here has collision.
import { fine } from '../detail.js'
import { slim } from '../slim.js'
import * as T from 'three'
import * as data from '../../geo/streets-data.js'
import { unpack } from '../../geo/unpack.js'
export { unpack }
import { texture } from '../geometry.js'
import { Batch, templates, signal, canopy, mast, bike, LAMP } from './street-kit.js'
import { cars } from './street-cars.js'
import { bays } from '../../geo/bays.js'
import { parked, hash, kindOf } from '../../geo/parked.js'
// OSM building ids whose walls and roof this file draws itself. blocks() skips them.
export const owns = []
// [name pattern, facade style, wall colour, roof colour?, shop?] tried before finishes.js.
export const looks = []
const CELL = 96
export function polyline(q) {
  let x = q[0], z = q[1]
  const out = [[x / 20, z / 20]]
  for (let i = 2; i < q.length; i += 2) out.push([(x += q[i]) / 20, (z += q[i + 1]) / 20])
  return out
}
// [line width, dash, gap, colour]
const paints = {
  white: [.075, 0, 0, 0xd9d6cb], dash: [.075, 1.9, 5.7, 0xd9d6cb], yellow: [.075, 0, 0, 0xd2982a], yellowdash: [.075, 1.9, 5.7, 0xd2982a],
  stop: [.34, 0, 0, 0xdcd9cf], lines: [1.7, 0, 0, 0xdcd9cf], ladder: [1.7, 0, 0, 0xdcd9cf], brick: [1.7, 0, 0, 0x99593f],
}
// Flat symbols pointing along +z; +x is the driver's left.
const head = (x, z, a, k = 1) => [[-.27, 0], [.27, 0], [0, .72]].map(([u, v]) => [x + (u * Math.cos(a) + v * Math.sin(a)) * k, z + (v * Math.cos(a) - u * Math.sin(a)) * k])
const bar = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), a = ((z1 - z0) / l) * w / 2, b = ((x1 - x0) / l) * w / 2; return [[x0 + a, z0 - b], [x1 + a, z1 - b], [x1 - a, z1 + b], [x0 - a, z0 + b]] }
const turn = (k) => [bar(0, -1.1, 0, .45, .13), bar(0, .4, k * .3, .55, .13), head(k * .28, .55, (k * Math.PI) / 2, .85)]
const ringOf = (z) => Array.from({ length: 10 }, (_, i) => bar(.2 * Math.cos(i * .628), z + .2 * Math.sin(i * .628), .2 * Math.cos((i + 1) * .628), z + .2 * Math.sin((i + 1) * .628), .045))
const symbols = {
  left: turn(1), right: turn(-1),
  leftthrough: [...turn(1), bar(0, .4, 0, .9, .13), head(0, .85, 0, .8)], rightthrough: [...turn(-1), bar(0, .4, 0, .9, .13), head(0, .85, 0, .8)],
  bike: [...ringOf(-.3), ...ringOf(.3), bar(0, -.3, .16, -.08, .045), bar(.16, -.08, .16, .2, .045), bar(.16, .2, 0, .3, .045), bar(.16, -.08, 0, 0, .045), bar(0, 0, .16, .2, .045), bar(0, 1, 0, 1.4, .08), head(0, 1.35, 0, .55)],
}
// Lane markings as canvas paint, for maps or for terrain tiles. The 3D view uses geometry instead.
export function paint(c, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.lineCap = 'butt'
  for (const [kind, rows] of Object.entries(data.marks)) for (const row of rows) {
    const [width, on, off, hex] = paints[kind], p = polyline(row)
    if (p.every(([a]) => a < x - 2) || p.every(([a]) => a > x + w + 2) || p.every(([, b]) => b < y - 2) || p.every(([, b]) => b > y + h + 2)) continue
    c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)))
    c.setLineDash(kind === 'ladder' ? [.38, .5] : on ? [on, off] : []); c.lineWidth = width; c.strokeStyle = '#' + hex.toString(16)
    if (kind === 'lines') { c.stroke(); c.lineWidth = 1.3; c.strokeStyle = '#6b6764' }
    c.stroke()
  }
  c.restore()
}
const small = new Set(['rack', 'bin', 'bollard', 'planter', 'callbox', 'hydrant', 'meter', 'bench'])
// A car this many map units (about 30 m) from where you are has its full shape, five times the
// triangles of the light one. It goes by the car, not by its block of street: a block is 150 m across,
// and a whole car park at full detail was most of what the view over the theatre cost.
const CLOSE = 20
// Shares one street's cars of one kind between the light mesh and the full one.
export function shareCars(light, x, z) {
  const { full, list, places, tones } = light.userData.cars
  let a = 0, b = 0
  list.forEach(([cx, cz], i) => {
    const mesh = (cx - x) ** 2 + (cz - z) ** 2 < CLOSE ** 2 ? full : light, n = mesh === full ? a++ : b++
    mesh.instanceMatrix.array.set(places.subarray(i * 16, i * 16 + 16), n * 16)
    mesh.instanceColor.array.set(tones.subarray(i * 3, i * 3 + 3), n * 3)
  })
  full.count = a; light.count = b
  for (const mesh of [full, light]) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true }
}

export function build(root, { geo, elevation }) {
  const cells = new Map()
  const cell = (x, z) => {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), k = i + j * 64
    if (!cells.has(k)) cells.set(k, { x: i * CELL, z: j * CELL, items: [], small: [], kerbs: [], marks: [], arrows: [], plates: [], cars: [], wires: [], platforms: [], layers: null })
    return cells.get(k)
  }
  for (const [kind, text] of Object.entries(data.props)) for (const [x, z, a] of unpack(text)) cell(x, z)[small.has(kind) ? 'small' : 'items'].push([kind, x, z, a])
  for (const s of data.signals) cell(s[0], s[1]).items.push(['signal', ...s])
  for (const s of data.masts) cell(s[0], s[1]).items.push(['mast', ...s])
  for (const s of data.plates) cell(s[0], s[1]).plates.push(s)
  for (const [ring, name, covers, tram] of data.platforms) { const p = polyline(ring); cell(...p[0]).platforms.push([p, name, covers, tram]) }
  for (const [kind, text] of Object.entries(data.arrows)) for (const [x, z, a] of unpack(text)) cell(x, z).arrows.push([kind, x, z, a])
  for (const car of parked) cell(car[0], car[1]).cars.push(car)
  // Cut every line into short steps so that it follows the terrain and lands in its own cell.
  function steps(row, max, fn, on = 0, off = 0) {
    const p = polyline(row); let run = 0
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1], [X, Z] = p[i], l = Math.hypot(X - x, Z - z)
      for (let s = 0; s < l - 1e-6;) {
        const phase = on ? (run + s) % (on + off) : 0, e = Math.min(l, s + max, on ? s + (phase < on ? on - phase : on + off - phase) + 1e-6 : l)
        if (!on || phase < on) { const a = s / l, b = e / l; fn([x + (X - x) * a, z + (Z - z) * a, x + (X - x) * b, z + (Z - z) * b], i === 1 && s === 0, i === p.length - 1 && e >= l - 1e-6) }
        s = e
      }
      run += l
    }
  }
  for (const row of data.kerbs) steps(row, 2, (s, first, last) => cell(s[0], s[1]).kerbs.push([...s, first, last]))
  for (const row of data.wires) steps(row, 12, (s) => cell(s[0], s[1]).wires.push(s))
  // Parking bays, where the aerial photo shows them.
  for (const [x, z, deg, n, step] of bays) {
    const a = deg * Math.PI / 180, c = Math.cos(a), d = Math.sin(a)
    for (let i = 0; i <= n; i++) {
      const X = x + c * step * i, Z = z + d * step * i
      for (const f of [0, 1.6]) cell(X - d * f, Z + c * f).marks.push([X - d * f, Z + c * f, X - d * (f + 1.6), Z + c * (f + 1.6), .09, 0xd9d6cc, .026])
    }
  }
  for (const [kind, rows] of Object.entries(data.marks)) for (const row of rows) {
    const [w, on, off, hex] = paints[kind], add = (s, width = w, tint = hex, lift = .026) => cell(s[0], s[1]).marks.push([...s, width, tint, lift])
    if (kind === 'lines' || kind === 'ladder') {
      const [[x, z], [X, Z]] = polyline(row), l = Math.hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l
      // Asphalt first, because the terrain sheet paints the footpath straight across the road.
      steps(row, 1.9, (s) => add(s, 1.76, 0x4a4a4b, .01))
      for (const k of [-.8, .8]) steps([(x - v * k) * 20, (z + u * k) * 20, (X - x) * 20, (Z - z) * 20], 1.9, (s) => add(s, .15))
      if (kind === 'ladder') for (let s = .35; s < l - .2; s += .85) add([x + u * s, z + v * s, x + u * (s + .36), z + v * (s + .36)], 1.6)
    } else steps(row, 1.9, (s) => add(s), on, off)
  }

  // Height of the drawn terrain: the same two-unit triangles as terrain.js, not the smooth survey.
  const ground = (x, z) => {
    const i = Math.floor(x / 2) * 2, j = Math.floor(z / 2) * 2, u = (x - i) / 2, v = (z - j) / 2, b = elevation(i, j + 2), d = elevation(i + 2, j)
    if (u + v <= 1) { const a = elevation(i, j); return a + (d - a) * u + (b - a) * v - .018 }
    const c = elevation(i + 2, j + 2); return c + (b - c) * (1 - u) + (d - c) * (1 - v) - .018
  }

  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .12 })
  const flat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
  const levels = { value: new Float32Array(13).fill(1) }
  const glow = new T.MeshBasicMaterial({ vertexColors: true })
  glow.onBeforeCompile = (s) => {
    s.uniforms.levels = levels
    s.vertexShader = 'attribute float glow;uniform float levels[13];\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor*=levels[int(glow+.5)];')
  }
  const body = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .1, shadowSide: T.DoubleSide })
  // The flag is 1 on paint, which takes the colour of the car, and 2 on panes and lamps, which are smoother.
  body.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float body;varying float sheen;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor=color;sheen=body;\n#ifdef USE_INSTANCING_COLOR\nvColor=mix(color,color*instanceColor.xyz,step(.5,body)*step(body,1.5));\n#endif')
    s.fragmentShader = 'varying float sheen;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=sheen>1.5?.07:sheen>.5?.26:.62;')
  }
  const halo = texture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop?.(0, '#ffd59a'); g.addColorStop?.(.45, '#7a5a30'); g.addColorStop?.(1, '#000000')
    c.fillStyle = g; c.fillRect(0, 0, 64, 64)
  })
  const pool = new T.MeshBasicMaterial({ map: halo, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })

  // One sheet for every sign, so that signs cost one draw call for each cell.
  const labels = [...data.names, ...new Set(data.platforms.map((p) => p[1]).filter(Boolean))], rows = Math.ceil(labels.length / 2), tall = 160 + rows * 64
  const sheet = texture(1024, tall, (c) => {
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = '#b3181e'; c.beginPath()
    for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; c.lineTo(80 + 78 * Math.cos(a), 80 + 78 * Math.sin(a)) }
    c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke()
    c.fillStyle = '#fff'; c.font = 'bold 50px Arial, sans-serif'; c.fillText('STOP', 80, 83)
    c.fillStyle = '#24506f'; c.fillRect(176, 0, 128, 160); c.fillStyle = '#fff'; c.fillRect(200, 26, 80, 62); c.fillStyle = '#24506f'; c.fillRect(208, 36, 64, 26)
    c.fillStyle = '#fff'; c.fillRect(208, 86, 14, 12); c.fillRect(258, 86, 14, 12); c.font = 'bold 34px Arial, sans-serif'; c.fillText('BUS', 240, 130)
    labels.forEach((name, i) => {
      const x = (i % 2) * 512, y = 160 + Math.floor(i / 2) * 64
      c.fillStyle = i < data.names.length ? '#0f6147' : '#3b3f44'; c.fillRect(x, y, 512, 64)
      c.strokeStyle = '#f4f4ee'; c.lineWidth = 3; c.strokeRect(x + 4, y + 4, 504, 56)
      c.fillStyle = '#fbfbf5'; c.font = 'bold 42px Arial, sans-serif'; c.fillText(name, x + 256, y + 34, 480)
    })
  }, fine())
  sheet.userData.final = true
  const signs = new T.MeshStandardMaterial({ map: sheet, alphaTest: .5, roughness: .5, vertexColors: true })
  function board(b, u0, v0, u1, v1, x, y, z, w, h, a, off = 0, both = true) {
    const uv = [[u0 / 1024, 1 - v1 / tall], [u1 / 1024, 1 - v1 / tall], [u1 / 1024, 1 - v0 / tall], [u0 / 1024, 1 - v0 / tall]]
    for (const t of both ? [a, a + Math.PI] : [a]) {
      const c = Math.cos(t), s = Math.sin(t), at = (q, r) => [x + q * c + off * s, y + r, z - q * s + off * c]
      b.quad(at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2), 0xffffff, uv)
    }
  }
  const label = (b, i, ...at) => i >= 0 && board(b, (i % 2) * 512, 160 + Math.floor(i / 2) * 64, (i % 2) * 512 + 512, 224 + Math.floor(i / 2) * 64, ...at)
  const bikes = [0x8c1f34, 0x2f5f7c, 0xd0d2d0, 0x3a3d40, 0x4d7a4a].map(bike)

  function lay(b, s, w, hex, lift) {
    const [x, z, X, Z] = s, l = Math.hypot(X - x, Z - z) || 1, a = ((Z - z) / l) * w / 2, c = ((X - x) / l) * w / 2
    const at = (p, q) => [p, ground(p, q) + lift, q]
    b.quad(at(x - a, z + c), at(X - a, Z + c), at(X + a, Z - c), at(x + a, z - c), hex)
  }
  const tone = new T.Color(), stamp = new T.Object3D()
  const coats = [0xf2f2ee, 0xf2f2ee, 0xe6e6e2, 0xb9bcbe, 0xa3a7aa, 0x75797c, 0x4b4e52, 0x1f2123, 0x1a1c20, 0x7c1c22, 0x27436b, 0x3f6a8c, 0xa99878, 0x45523f]
  // Each step fills one draw call, and a cell spreads its steps over several frames.
  const jobs = {
    main(q) {
      const b = new Batch(), g = new Batch(), h = new Batch(), n = new Batch()
      for (const [x, z, X, Z, first, last] of q.kerbs) {
        // Asphalt lies to the right of the kerb's direction. Ends ramp down to the pavement.
        const l = Math.hypot(X - x, Z - z) || 1, rx = -(Z - z) / l, rz = (X - x) / l, at = (p, r, o, y) => [p + rx * o, ground(p + rx * o, r + rz * o) + y, r + rz * o]
        const y0 = first ? .012 : .085, y1 = last ? .012 : .085
        b.quad(at(x, z, .02, -.05), at(X, Z, .02, -.05), at(X, Z, 0, y1), at(x, z, 0, y0), 0xa9a297)
        b.quad(at(x, z, 0, y0), at(X, Z, 0, y1), at(X, Z, -.11, y1), at(x, z, -.11, y0), 0xc4bcaf)
        b.quad(at(X, Z, -.115, -.05), at(x, z, -.115, -.05), at(x, z, -.11, y0), at(X, Z, -.11, y1), 0xa9a297)
      }
      const light = (x, z, r) => {
        for (let i = -2; i < 2; i++) for (let j = -2; j < 2; j++) {
          const at = (u, v) => [x + (u * r) / 2, ground(x + (u * r) / 2, z + (v * r) / 2) + .035, z + (v * r) / 2], uv = (u, v) => [u / 4 + .5, v / 4 + .5]
          h.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), 0xffffff, [uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j), uv(i, j)])
        }
      }
      for (const [kind, x, z, a, ...more] of q.items) {
        const y = ground(x, z), s = Math.sin(a), c = Math.cos(a)
        let t = templates[kind === 'pedhead' && Math.abs(s) < Math.abs(c) ? 'pedhead2' : kind]
        if (kind === 'signal') {
          const [arm, heads, name, axis] = more; t = signal(arm, heads, axis)
          if (name >= 0) label(n, name, x - c * Math.min(1.25, arm * .4), y + 3.37, z + s * Math.min(1.25, arm * .4), 1.5, .27, a, .03)
          light(x - c * 1.5, z + s * 1.5, 5)
        } else if (kind === 'mast') t = { solid: mast(...more) }
        b.stamp(t.solid, x, y, z, a)
        if (t.glow) g.stamp(t.glow, x, y, z, a)
        if (kind === 'cobra') light(x + s * 1.6, z + c * 1.6, 6.5)
        if (kind === 'lamp' || kind === 'shelter') light(x, z, 3.2)
        if (kind === 'stop') { board(n, 2, 2, 158, 158, x, y + 1.4, z, .48, .48, a, .026, false); b.box(x - s * .02, y + 1.4, z - c * .02, .05, .4, .05, 0x8d9194) }
        if (kind === 'busstop') board(n, 176, 0, 304, 160, x, y + 1.5, z, .32, .4, a, .024)
      }
      for (const [x, z, a, i, d, j] of q.plates) {
        const y = ground(x, z); b.stamp(templates.plate.solid, x, y, z)
        label(n, i, x, y + 1.72, z, .98, .16, a, .008); label(n, j, x, y + 1.89, z, .98, .16, d, .008)
      }
      for (const [p, name, covers, tram] of q.platforms) {
        const pts = p.slice(0, -1).map(([x, z]) => new T.Vector2(x, z)), top = .07
        const tile = (A, B, C, k) => {
          const m = (P, Q) => new T.Vector2((P.x + Q.x) / 2, (P.y + Q.y) / 2)
          if (k < 9 && Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) > 2.6) { const e = [[A, B], [B, C], [C, A]].sort((u, v) => v[0].distanceTo(v[1]) - u[0].distanceTo(u[1]))[0], M = m(...e), O = [A, B, C].find((v) => !e.includes(v)); tile(e[0], M, O, k + 1); tile(M, e[1], O, k + 1); return }
          const up = (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) > 0, f = up ? [A, B, C] : [A, C, B]
          b.i.push(...f.map((v) => b.vert(v.x, ground(v.x, v.y) + top, v.y, 0, 1, 0, 0xc9beac)))
        }
        for (const [i, j, k] of T.ShapeUtils.triangulateShape(pts, [])) tile(pts[i], pts[j], pts[k], 0)
        const turnSign = Math.sign(T.ShapeUtils.area(pts))
        for (let i = 1; i < p.length; i++) {
          const [x, z] = p[i - 1], [X, Z] = p[i], l = Math.hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l
          for (let s = 0; s < l; s += 2) {
            const e = Math.min(l, s + 2), A = [x + u * s, z + v * s], B = [x + u * e, z + v * e], at = (q2, y) => [q2[0], ground(...q2) + y, q2[1]]
            const w = [at(A, -.1), at(B, -.1), at(B, top), at(A, top)]; b.quad(...(turnSign > 0 ? [w[1], w[0], w[3], w[2]] : w), 0x9c9489)
            // Warning strip along the long edges.
            const o = .2 * turnSign
            if (l > 8) lay(b, [A[0] - v * o, A[1] + u * o, B[0] - v * o, B[1] + u * o], .26, 0xd6a52c, top + .025)
          }
        }
        covers.forEach(([x, z, a, depth], i) => {
          const t = canopy(depth), y = ground(x, z) + top; b.stamp(t.solid, x, y, z, a); g.stamp(t.glow, x, y, z, a); light(x, z, 4)
          if (name && i % 2 === 0) label(n, labels.lastIndexOf(name), x, y + 1.93, z, 2.1, .26, a, .04)
        })
      }
      for (const [x, z, X, Z] of q.wires) for (const h2 of [3.55, 4]) b.rod([x, ground(x, z) + h2, z], [X, ground(X, Z) + h2, Z], .01, 0x3b3d40, 3)
      return [[b.geometry(), solid, 170, true], [g.geometry('glow'), glow, 170], [n.geometry('uv', 2), signs, 110], [h.geometry('uv', 2), pool, 110, false, true]]
    },
    paint(q) {
      const b = new Batch()
      for (const [x, z, X, Z, w, hex, lift] of q.marks) lay(b, [x, z, X, Z], w, hex, lift)
      for (const [kind, x, z, a] of q.arrows) {
        const c = Math.cos(a), s = Math.sin(a)
        for (const shape of symbols[kind]) {
          const f = shape.map(([u, v]) => { const X = x + u * c + v * s, Z = z + v * c - u * s; return b.vert(X, ground(X, Z) + .026, Z, 0, 1, 0, 0xd9d6cb) })
          const [A, B, C] = shape, up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0
          for (let k = 2; k < f.length; k++) b.i.push(f[0], ...(up ? [f[k - 1], f[k]] : [f[k], f[k - 1]]))
        }
      }
      return [[b.geometry(), flat, 150]]
    },
    small(q) {
      const b = new Batch(), g = new Batch()
      for (const [kind, x, z, a] of q.small) {
        const y = ground(x, z), t = templates[kind]
        b.stamp(t.solid, x, y, z, a); g.stamp(t.glow, x, y, z, a)
        if (kind === 'rack') for (let k = 0; k < 6; k++) {
          const r = hash(x + k, z)
          if (r > .42) continue
          const o = -.6 + Math.floor(k / 2) * .6 + (k % 2 ? .1 : -.1), v = (hash(z, x + k) - .5) * .2
          b.stamp(bikes[Math.floor(r * 97) % 5], x + o * Math.cos(a) + v * Math.sin(a), y, z - o * Math.sin(a) + v * Math.cos(a), a + (k % 2 ? Math.PI : 0))
        }
      }
      return [[b.geometry(), solid, 110, true], [g.geometry('glow'), glow, 110]]
    },
    cars(q) {
      const kinds = [[], [], []]
      for (const c of q.cars) kinds[kindOf(c[0], c[1])].push(c)
      return kinds.flatMap((list, k) => {
        if (!list.length) return []
        const o = new T.InstancedMesh(cars[k][1], body, list.length)
        list.forEach(([x, z, a], i) => {
          const s = Math.sin(a), c = Math.cos(a), f = ground(x + s, z + c), r = ground(x - s, z - c), m = ground(x + c * .5, z - s * .5), n = ground(x - c * .5, z + s * .5)
          stamp.position.set(x, (f + r) / 2 + .005, z); stamp.rotation.set(Math.atan2(r - f, 2), a, Math.atan2(m - n, 1), 'YXZ'); stamp.updateMatrix()
          o.setMatrixAt(i, stamp.matrix); o.setColorAt(i, tone.setHex(coats[Math.floor(hash(z, x) * coats.length)]))
        })
        o.computeBoundingSphere()
        // A second mesh for the ones close enough to need the full shape. Both keep the whole street's bounds.
        const full = new T.InstancedMesh(cars[k][0], body, list.length)
        full.boundingSphere = o.boundingSphere
        full.instanceColor = new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3)
        full.count = 0
        o.userData.cars = { full, list, places: o.instanceMatrix.array.slice(), tones: o.instanceColor.array.slice() }
        return [[o, body, 150, true], [full, body, 150, true]]
      })
    },
  }
  const reach = (q, x, z) => Math.hypot(Math.max(q.x - x, 0, x - q.x - CELL), Math.max(q.z - z, 0, z - q.z - CELL))
  function work(q) {
    const name = q.todo.shift()
    for (const [made, mat, far, shade, night] of jobs[name](q)) {
      if (!made) continue
      const o = made.isMesh ? made : new T.Mesh(made, mat)
      o.castShadow = !!shade; o.receiveShadow = mat !== glow && mat !== pool; o.name = 'Streets ' + name
      if (night) o.renderOrder = 2
      root.add(o); q.layers.push({ o, far, night })
      if (!o.isInstancedMesh) slim(o)
    }
  }
  function refresh(x, z, budget) {
    let next = null, best = 178
    for (const q of cells.values()) {
      q.d = reach(q, x, z)
      if (q.d > 230 && q.layers) {
        for (const { o } of q.layers) { o.removeFromParent(); o.isInstancedMesh ? o.dispose() : o.geometry.dispose() }
        q.layers = null
      } else if (q.d < 178 && !q.layers) { q.layers = []; q.todo = ['main', 'paint', 'cars', 'small'] }
      if (q.layers && q.todo.length && q.d < best) { best = q.d; next = q }
    }
    if (next) { work(next); if (budget > 1 && best < 60) refresh(x, z, budget - 1) }
  }
  let px = -1e4, pz = -1e4
  refresh(...geo.spawn, 40)
  return (t, day, x, z) => {
    // Fill the surroundings at once after a jump. Otherwise do one piece of work for each frame.
    refresh(x, z, Math.hypot(x - px, z - pz) > 40 ? 40 : 1); px = x; pz = z
    const dark = 1 - day, l = levels.value, s = t % 26, axis = s < 13 ? 0 : 1, at = s % 13
    l[LAMP] = .62 + dark * 1.7; l[8] = .7 + dark * 1.5
    for (let a = 0; a < 2; a++) {
      const go = a === axis && at < 9.5, amber = a === axis && at >= 9.5 && at < 12, on = 1.1 + dark * .5
      l[1 + a * 3] = go || amber ? .07 : on; l[2 + a * 3] = amber ? on : .07; l[3 + a * 3] = go ? on : .07
      l[9 + a * 2] = go && at < 5 ? .05 : at > 5 && at < 9.5 && go && t % 1 > .5 ? .05 : on; l[10 + a * 2] = go && at < 5 ? on : .05
    }
    pool.opacity = dark * .42
    for (const q of cells.values()) if (q.layers) for (const { o, far, night } of q.layers) {
      o.visible = q.d < far && (!night || dark > .15)
      // Shared out again every few steps. A street too far off to hold a close car is left as it is.
      const share = o.userData.cars
      if (share && (q.d < CLOSE || share.full.count) && !(Math.hypot(x - share.x, z - share.z) < 3)) {
        share.x = x; share.z = z
        shareCars(o, x, z)
      }
    }
  }
}
