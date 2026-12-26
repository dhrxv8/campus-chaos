// The inside of every building: a warm film set per kind of place. The plan in core/rooms.js says what
// stands where. Everything here is in metres from the middle of the room, and north (-z) is what a
// player sees on walking in, so the best things live on that wall.
import * as T from 'three'
import { texture, mesh, group, rod, ball, cyl, bake } from './geometry.js'
import { surface } from './materials.js'
import { lathe } from './games/pong/kit.js'
import { planks, rugMap, board, neon, greenery } from './games/pong/set.js'
import { plans, planOf } from '../core/rooms.js'
import { rng } from '../core/config.js'
const M = 1.6, V = (...a) => new T.Vector3(...a)
const wood = 0x9a6238, dark = 0x3b2a26, iron = 0x26242d, cream = 0xf3e6cf, maroon = 0x8c1d40, gold = 0xffb629, steel = 0xaab0b8, leafy = 0x3f7a4c
const round = "'Arial Rounded MT Bold','SF Pro Rounded',Arial,sans-serif"

// ---- Shapes -----------------------------------------------------------------------------------
const cut = new Map()
// A box with soft edges, standing on y. Film furniture has no hard corners.
function block(o, x, y, z, w, h, d, col, r = 0.04) {
  const e = Math.min(0.02, h / 3, w / 5, d / 5), k = Math.min(r, w / 2 - e * 1.2, d / 2 - e * 1.2), key = [w, h, d, k].map((n) => n.toFixed(3)).join()
  if (!cut.has(key)) {
    const s = new T.Shape(), a = w / 2 - e, b = d / 2 - e
    s.moveTo(-a + k, -b).lineTo(a - k, -b).absarc(a - k, -b + k, k, -Math.PI / 2, 0).lineTo(a, b - k).absarc(a - k, b - k, k, 0, Math.PI / 2)
    s.lineTo(-a + k, b).absarc(-a + k, b - k, k, Math.PI / 2, Math.PI).lineTo(-a, -b + k).absarc(-a + k, -b + k, k, Math.PI, Math.PI * 1.5)
    cut.set(key, new T.ExtrudeGeometry(s, { depth: h - e * 2, bevelSize: e, bevelThickness: e, bevelSegments: 2, curveSegments: 3 }).rotateX(-Math.PI / 2).translate(0, e, 0))
  }
  return mesh(o, cut.get(key), col, x, y, z)
}
const legs = (o, w, d, h, col = iron, t = 0.022) => { for (const a of [-1, 1]) for (const b of [-1, 1]) rod(o, [a * w * 0.86, h, b * d * 0.8], [a * w, 0, b * d], t, col) }
const turned = (o, x, z, turn = 0, y = 0) => { const g = group(o, x, y, z); g.rotation.y = turn; return g }

// ---- Pictures ---------------------------------------------------------------------------------
const poster = (w, h, bg, lines, art) => texture(w, h, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h)
  art?.(c, w, h)
  c.textAlign = 'center'
  for (const [text, y, size, col = '#fff6df'] of lines) { c.font = `900 ${size}px ${round}`; c.fillStyle = col; c.fillText(text, w / 2, y, w - 40) }
})
const outside = () => texture(512, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512)
  for (const [p, k] of [[0, '#8fc7ee'], [0.55, '#d6ecf2'], [0.75, '#ffe9c4']]) g.addColorStop(p, k)
  c.fillStyle = g; c.fillRect(0, 0, 512, 512)
  const r = rng(5)
  c.fillStyle = '#d9b594'; c.beginPath(); c.moveTo(0, 400); for (let x = 0; x <= 512; x += 32) c.lineTo(x, 372 - 34 * Math.sin(x / 90) - r() * 14); c.lineTo(512, 512); c.lineTo(0, 512); c.fill()
  for (let i = 0; i < 60; i++) { c.fillStyle = ['#6f9a4e', '#4f7f45', '#8bb05a'][i % 3]; c.beginPath(); c.arc(r() * 512, 420 + r() * 80, 26 + r() * 26, 0, 7); c.fill() }
  for (const x of [120, 390]) {
    c.strokeStyle = '#8b6748'; c.lineWidth = 13; c.beginPath(); c.moveTo(x, 512); c.quadraticCurveTo(x + 8, 330, x + 4, 200); c.stroke()
    c.strokeStyle = '#5f9148'; c.lineWidth = 9
    for (let i = 0; i < 11; i++) { const a = -Math.PI * (i / 10); c.beginPath(); c.moveTo(x + 4, 200); c.quadraticCurveTo(x + Math.cos(a) * 60, 190 + Math.sin(a) * 66, x + Math.cos(a) * 104, 222 + Math.sin(a) * 40); c.stroke() }
  }
})
const checks = (a, b) => (c, r) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * 64, j * 64, 64, 64)
    c.fillStyle = `rgba(${r() > 0.5 ? '255,250,230' : '40,20,20'},.05)`; c.fillRect(i * 64, j * 64, 64, 64)
    c.strokeStyle = '#2a1a1a30'; c.lineWidth = 2; c.strokeRect(i * 64, j * 64, 64, 64)
  }
}
const bricks = (cols) => (c, r) => {
  for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) {
    c.fillStyle = cols[Math.floor(r() * cols.length)]
    c.beginPath(); c.roundRect((i + (j % 2) / 2) * 64 + 2, j * 32 + 2, 60, 28, 4); c.fill()
    c.fillStyle = '#fff2d81c'; c.fillRect((i + (j % 2) / 2) * 64 + 5, j * 32 + 3, 54, 3)
  }
}
const tiles = (cols, n = 8) => (c, r) => {
  const s = 512 / n
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    c.fillStyle = cols[Math.floor(r() * cols.length)]; c.beginPath(); c.roundRect(i * s + 2, j * s + 2, s - 4, s - 4, 5); c.fill()
    c.fillStyle = '#ffffff24'; c.fillRect(i * s + 6, j * s + 5, s - 12, 3)
  }
}
const specks = (cols, n = 9000, size = 3) => (c, r) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(r() * 512, r() * 512, 1 + r() * size, 1 + r() * size) } }
const plaster = (c, r) => { for (let i = 0; i < 260; i++) { c.strokeStyle = r() > 0.5 ? '#ffffff08' : '#7a4a2a07'; c.lineWidth = 20 + r() * 50; const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 60 * r(), y + 50 * r(), x + 150 * r(), y); c.stroke() } }
const panels = (c) => {
  for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#00000010' : '#ffdfae0c'; c.fillRect(i * 128, 0, 128, 512) }
  for (let k = 0; k < 900; k++) { c.strokeStyle = k % 2 ? '#2a120a1c' : '#ffd9a010'; const x = (k * 97) % 512; c.lineWidth = 1 + (k % 3); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512); c.stroke() }
  for (let i = 0; i < 4; i++) { c.fillStyle = '#1a0a0680'; c.fillRect(i * 128, 0, 5, 512); c.fillStyle = '#ffdfae30'; c.fillRect(i * 128 + 5, 0, 2, 512) }
}
const bark = surface // same cache as the campus, so a second visit costs nothing
const looks = {
  coffee: () => bark('room plaster coffee', '#e8cba4', 3, plaster), white: () => bark('room plaster white', '#efe5d3', 3, plaster), blush: () => bark('room plaster blush', '#e9b48f', 3, plaster),
  teal: () => bark('room plaster teal', '#4f9a94', 3, plaster), dusk: () => bark('room plaster dusk', '#4a3560', 3, plaster), sage: () => bark('room plaster sage', '#b9c7a2', 3, plaster), sand: () => bark('room plaster sand', '#e2c391', 3, plaster),
  brick: () => bark('room brick', '#5e3429', 2.1, bricks(['#a4523a', '#b45f42', '#96472f', '#bd6d4d'])), pale: () => bark('room pale brick', '#b7a48c', 2.1, bricks(['#e6d3b6', '#dcc6a6', '#efdfc6'])),
  panel: () => bark('room panels', '#8a4f2c', 1.6, panels), night: () => bark('room night panels', '#4d2b2c', 1.6, panels),
  checker: () => bark('room checker', '#fff', 4.4, checks('#b3303a', '#f6ead2'), { roughness: 0.35 }), slate: () => bark('room slate', '#8f8a84', 4.8, tiles(['#b9aea0', '#c4b9a9', '#b0a597'], 8), { roughness: 0.4 }),
  clay: () => bark('room clay tile', '#7c4a35', 3.2, tiles(['#c9764f', '#d3835a', '#bd6a45'], 8), { roughness: 0.5 }), rubber: () => bark('room rubber', '#33343c', 2.2, specks(['#53565f', '#3f7f8c', '#d8a13c', '#2a2b32'])),
  carpet: () => bark('room carpet', '#5b2436', 1.7, specks(['#6d2c42', '#4b1d2d', '#8a4a3c', '#5b2436'], 16000, 4), { roughness: 1 }), grey: () => bark('room grey carpet', '#4d5a66', 1.7, specks(['#5b6975', '#44505b', '#70808c'], 16000, 4), { roughness: 1 }),
  talavera: () => bark('room talavera', '#f4ead4', 1.2, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64, y = j * 128 + 64; c.fillStyle = (i + j) % 2 ? '#1f7f9a' : '#e5963a'; c.fillRect(x - 60, y - 60, 120, 120); c.fillStyle = '#f7efdc'; c.beginPath(); c.arc(x, y, 48, 0, 7); c.fill(); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#c2456f' : '#1f7f9a'; c.beginPath(); c.ellipse(x + Math.cos((k * Math.PI) / 4) * 26, y + Math.sin((k * Math.PI) / 4) * 26, 15, 8, (k * Math.PI) / 4, 0, 7); c.fill() } c.fillStyle = '#ffb629'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill() } }, { roughness: 0.3 }),
}
let oak
const oakFloor = () => (oak ??= Object.assign(new T.MeshStandardMaterial({ map: planks(), roughness: 0.72, color: 0xffeedd }), { userData: { span: 2 } }))

// ---- One room under construction ---------------------------------------------------------------
function set(root, plan) {
  const [w, d] = plans[plan].size, W = (w + 0.95) * M, D = (d + 0.95) * M
  const matte = group(root), gloss = group(root), glow = group(root), plants = [], ticks = [], glass = []
  const plane = (o, geoW, geoH, mat, x, y, z, rx = 0, ry = 0, shadow = true) => {
    const g = new T.PlaneGeometry(geoW, geoH), span = mat.userData?.span
    if (span) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * geoW) / span, (uv.getY(i) * geoH) / span) }
    const m = mesh(o, g, mat, x, y, z)
    m.rotation.set(rx, ry, 0)
    m.castShadow = false
    m.receiveShadow = shadow
    return m
  }
  // Places something against a wall: side 0 north, 1 east, 2 south, 3 west.
  const on = (side, along, y, out = 0) => {
    const g = group(root), a = [[along, y, -D + out, 0], [W - out, y, along, -Math.PI / 2], [-along, y, D - out, Math.PI], [-W + out, y, -along, Math.PI / 2]][side]
    g.position.set(a[0], a[1], a[2])
    g.rotation.y = a[3]
    return g
  }
  const kit = {
    root, matte, gloss, glow, W, D, plants, ticks, plane, on,
    shell({ floor, wall, hero = wall, H = 4.2, low = null, lowH = 1.05, trim = cream, ceiling = 0xf1e4cc, beams = 0 }) {
      kit.H = H
      plane(root, W * 2, D * 2, floor, 0, 0, 0, -Math.PI / 2)
      plane(root, W * 2, D * 2, new T.MeshStandardMaterial({ color: ceiling, roughness: 1 }), 0, H, 0, Math.PI / 2, 0, false)
      for (let i = 0; i < 4; i++) {
        const long = i % 2 ? D : W, g = on(i, 0, 0)
        plane(g, long * 2, H, i ? wall : hero, 0, H / 2, 0)
        if (low) plane(g, long * 2, lowH, low, 0, lowH / 2, 0.02)
        const t = group(matte)
        t.position.copy(g.position); t.rotation.copy(g.rotation)
        block(t, 0, 0, 0.035, long * 2, 0.16, 0.07, trim, 0.01)
        block(t, 0, H - 0.16, 0.06, long * 2, 0.16, 0.12, trim, 0.01)
        if (low) block(t, 0, lowH, 0.05, long * 2, 0.07, 0.1, trim, 0.01)
      }
      for (let i = 0; i < beams; i++) block(matte, 0, H - 0.3, -D + ((i + 0.5) * D * 2) / beams, W * 2, 0.3, 0.22, wood, 0.02)
    },
    // A window with the desert outside. Its light goes down with the sun.
    window(side, along, y, w, h, col = cream) {
      const g = on(side, along, y, 0.03), mat = new T.MeshBasicMaterial({ map: (kit.view ??= outside()) })
      plane(g, w, h, mat, 0, h / 2, 0.01, 0, 0, false)
      glass.push(mat)
      const f = group(matte)
      f.position.copy(g.position); f.rotation.copy(g.rotation)
      for (const k of [-1, 1]) block(f, (k * w) / 2, -0.06, 0.06, 0.12, h + 0.12, 0.12, col, 0.02)
      for (const k of [-1 / 6, 1 / 6]) block(f, k * w, 0, 0.04, 0.05, h, 0.06, col, 0.01)
      block(f, 0, h, 0.06, w + 0.12, 0.12, 0.12, col, 0.02); block(f, 0, h * 0.62, 0.04, w, 0.05, 0.06, col, 0.01)
      block(f, 0, -0.1, 0.12, w + 0.3, 0.08, 0.26, col, 0.02)
    },
    // A framed picture.
    frame(side, along, y, w, h, map, col = wood, lit = 0.12) {
      const g = on(side, along, y, 0.05), f = group(matte)
      plane(g, w, h, new T.MeshStandardMaterial({ map, roughness: 0.85, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: lit }), 0, h / 2, 0.03)
      f.position.copy(g.position); f.rotation.copy(g.rotation)
      for (const k of [-1, 1]) block(f, (k * w) / 2, -0.03, 0.02, 0.07, h + 0.06, 0.08, col, 0.015)
      for (const y0 of [-0.05, h - 0.02]) block(f, 0, y0, 0.02, w + 0.07, 0.07, 0.08, col, 0.015)
    },
    neon(side, along, y, w, h, draw, power = 1.7) { return neon(on(side, along, y, 0.12), 0, h / 2, 0, w, h, power, draw) },
    // A hanging lamp: shade, bulb, and the warm pool it throws.
    lamp(x, z, y = 2.5, col = maroon, s = 1) {
      rod(matte, [x, y + 0.2 * s, z], [x, kit.H, z], 0.01, iron, 0.01, 6)
      lathe(gloss, [[0.05, 0.24], [0.1, 0.2], [0.26, 0.04], [0.3, 0], [0.285, 0], [0.24, 0.05], [0.09, 0.19]].map(([a, b]) => [a * s, b * s]), col, x, y, z, 22)
      ball(glow, x, y + 0.04, z, 0.075 * s, 0.075 * s, 0.075 * s, bulb)
      kit.pools.push([x, z, 1.5 * s])
    },
    pools: [],
    festoon(a, b, sag = 0.35, n = 11, cols = null) {
      const at = (k) => V(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k)
      mesh(matte, new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => at(i / 8))), 18, 0.008, 4), iron, 0, 0, 0)
      for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); ball(glow, p.x, p.y - 0.06, p.z, 0.045, 0.055, 0.045, cols ? tint(cols[i % cols.length]) : bulb) }
    },
    // Bunting: little flags on a string.
    flags(a, b, cols, sag = 0.3, n = 14) {
      const flag = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0.1, -0.24, 0, -0.1, -0.24, 0], 3)).setIndex([0, 2, 1, 0, 3, 2])
      flag.computeVertexNormals()
      const turn = Math.atan2(b[2] - a[2], b[0] - a[0])
      for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; mesh(matte, flag, cols[i % cols.length], a[0] + (b[0] - a[0]) * k, a[1] - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k).rotation.y = -turn }
    },
    pot(x, z, s = 1, kind = 'fern', col = 0xb9603c) {
      lathe(matte, [[0, 0], [0.17, 0], [0.19, 0.02], [0.25, 0.3], [0.285, 0.33], [0.29, 0.39], [0.25, 0.39], [0.245, 0.34], [0, 0.34]].map(([a, b]) => [a * s, b * s]), col, x, 0, z, 20)
      plants.push([x, 0.33 * s, z, kind, s * 1.5])
    },
    rug(x, z, w, d, turn = 0) { const m = plane(root, w, d, new T.MeshStandardMaterial({ map: (kit.carpet ??= rugMap()), roughness: 1 }), x, 0.012, z, -Math.PI / 2); m.rotation.z = turn },
  }
  kit.finish = () => {
    for (const [o, mat] of [[matte, mattePaint], [gloss, glossPaint]]) bake(o, mat)
    if (plants.length) greenery(root, plants)
    // Lamp pools on the floor, one draw for all of them.
    if (kit.pools.length) {
      const inst = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), pool, kit.pools.length), m = new T.Matrix4()
      kit.pools.forEach(([x, z, s], i) => inst.setMatrixAt(i, m.makeScale(s, 1, s).setPosition(x, 0.02, z)))
      inst.renderOrder = 2
      root.add(inst)
    }
    kit.daylight = (day) => { for (const m of glass) m.color.setRGB(0.05 + day * 1.25, 0.06 + day * 1.2, 0.14 + day * 1.06) }
  }
  return kit
}
const mattePaint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide })
const glossPaint = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.25, side: T.DoubleSide })
const bulb = new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.1, 1.05) })
const tint = (hex, k = 2.2) => { const c = new T.Color(hex).multiplyScalar(k); return new T.MeshBasicMaterial({ color: c }) }
const halo = typeof document === 'undefined' ? null : texture(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffffff55'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
const pool = new T.MeshBasicMaterial({ map: halo, color: new T.Color(0.42, 0.24, 0.1), transparent: true, depthWrite: false, blending: T.AdditiveBlending })

// ---- Furniture. Each piece faces south, towards whoever walks in -------------------------------
const chair = (o, x, z, turn, col = wood) => {
  const g = turned(o, x, z, turn)
  legs(g, 0.18, 0.18, 0.44, iron, 0.016)
  block(g, 0, 0.44, 0, 0.44, 0.06, 0.42, col, 0.1)
  block(g, 0, 0.62, -0.2, 0.42, 0.3, 0.05, col, 0.02).rotation.x = -0.14
  for (const k of [-1, 1]) rod(g, [k * 0.16, 0.46, -0.18], [k * 0.16, 0.66, -0.22], 0.014, iron)
}
const cup = (o, x, y, z, col) => { lathe(o, [[0, 0], [0.028, 0], [0.04, 0.1], [0.036, 0.1], [0.03, 0.012], [0, 0.012]], col, x, y, z, 12); cyl(o, x, y + 0.105, z, 0.042, 0.042, 0.016, cream, 12) }
const plate = (o, x, y, z, food) => { cyl(o, x, y + 0.008, z, 0.13, 0.09, 0.016, cream, 20); ball(o, x, y + 0.025, z, 0.075, 0.035, 0.07, food) }
const laptop = (o, x, y, z, turn, col = steel) => { const g = turned(o, x, z, turn, y); block(g, 0, 0, 0, 0.32, 0.016, 0.22, col, 0.015); const s = block(g, 0, 0.012, -0.115, 0.32, 0.21, 0.014, col, 0.01); s.rotation.x = -0.25; return g }
const books = (o, x, y, z, n, r) => { let h = 0; for (let i = 0; i < n; i++) { const t = 0.03 + r() * 0.035; block(o, x, y + h, z, 0.2 + r() * 0.05, t, 0.15 + r() * 0.03, [0xb8323f, 0x1f7f7a, 0xe5963a, 0x3a4f8c, 0xf1dfc0][Math.floor(r() * 5)], 0.008).rotation.y = r() * 0.6 - 0.3; h += t } }
const screen = (o, x, y, z, w, h, map, power = 0.95) => { const m = mesh(o, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, color: new T.Color(power, power, power) }), x, y, z); m.castShadow = false; return m }
const makers = {
  counter(g, k, i, { top = 0xe8d6b8, face = wood, stripe = null }) {
    block(g, 0, 0.1, 0, 6.5, 0.92, 0.8, face, 0.06); block(g, 0, 0, 0, 6.3, 0.12, 0.66, dark, 0.03)
    block(k.gloss.add(g.gloss) && g.gloss, 0, 1.02, 0.02, 6.7, 0.07, 0.96, top, 0.08)
    for (let j = -5; j <= 5; j++) block(g, j * 0.58, 0.2, 0.41, 0.5, 0.72, 0.03, stripe && j % 2 ? stripe : face, 0.02)
  },
  bar(g, k) {
    block(g, 0, 0.1, 0, 7.2, 0.98, 0.7, 0x5b2f25, 0.06); block(g.gloss, 0, 1.08, 0.04, 7.5, 0.08, 1, 0x8a4a2a, 0.1)
    for (let j = -5; j <= 5; j++) block(g, j * 0.64, 0.22, 0.36, 0.54, 0.74, 0.03, 0x733b2b, 0.02)
    rod(g.gloss, [-3.5, 0.24, 0.52], [3.5, 0.24, 0.52], 0.028, 0xd6a040)
    for (let j = -3; j <= 3; j++) { const x = j * 1.02; cyl(g.gloss, x, 0.02, 1.02, 0.2, 0.22, 0.04, steel, 20); cyl(g.gloss, x, 0.38, 1.02, 0.028, 0.028, 0.7, steel, 10); cyl(g, x, 0.78, 1.02, 0.2, 0.18, 0.1, maroon, 20) }
  },
  round(g, k, i, { top = 0xe9d3ae, seat = wood }) {
    cyl(g, 0, 0.03, 0, 0.27, 0.3, 0.05, iron, 22); cyl(g, 0, 0.38, 0, 0.035, 0.045, 0.7, iron, 12); cyl(g.gloss, 0, 0.75, 0, 0.5, 0.48, 0.045, top, 32)
    const a = i * 1.1
    for (let j = 0; j < 3; j++) { const t = a + (j * Math.PI * 2) / 3; chair(g, Math.sin(t) * 0.74, Math.cos(t) * 0.74, t + Math.PI, Array.isArray(seat) ? seat[j % seat.length] : seat) }
    cup(g.gloss, 0.16, 0.773, 0.1, maroon); cup(g.gloss, -0.2, 0.773, -0.08, 0x1f7f7a); plate(g.gloss, -0.02, 0.773, -0.24, 0xc98a45)
  },
  long(g, k, i, { top = 0xc98f58, seat = wood }) {
    const r = rng(i + 3)
    block(g.gloss, 0, 0.72, 0, 3.6, 0.07, 0.86, top, 0.12)
    for (const s of [-1, 1]) {
      block(g, s * 1.35, 0, 0, 0.1, 0.72, 0.62, iron, 0.03)
      block(g, 0, 0.42, s * 0.78, 3.4, 0.07, 0.34, seat, 0.1)
      for (const q of [-1, 1]) block(g, q * 1.3, 0, s * 0.78, 0.07, 0.42, 0.26, iron, 0.02)
    }
    for (let j = 0; j < 4; j++) { const x = -1.3 + j * 0.87 + r() * 0.2, z = j % 2 ? 0.2 : -0.2; block(g.gloss, x, 0.79, z, 0.42, 0.02, 0.3, [0x1f7f7a, maroon, 0xe5963a][j % 3], 0.04); plate(g.gloss, x - 0.07, 0.81, z, [0xd8a13c, 0x6c9a3c, 0xc1561a][j % 3]); cup(g.gloss, x + 0.14, 0.81, z - 0.05, [gold, cream, 0xc2456f][j % 3]) }
  },
  booth(g, k, i, { seat = 0xb8323f, top = 0xf3e6cf }) {
    for (const s of [-1, 1]) { block(g, 0, 0.08, s * 0.82, 1.75, 0.36, 0.5, dark, 0.05); block(g.gloss, 0, 0.42, s * 0.8, 1.75, 0.14, 0.54, seat, 0.09); for (let j = -2; j <= 2; j++) block(g.gloss, j * 0.35, 0.52, s * 1.08, 0.34, 0.72, 0.14, seat, 0.06) }
    cyl(g, 0, 0.37, 0, 0.04, 0.05, 0.72, steel, 12); block(g.gloss, 0, 0.72, 0, 1.6, 0.055, 0.74, top, 0.1)
    cup(g.gloss, 0.5, 0.775, 0.12, 0xb8323f); cup(g.gloss, -0.35, 0.775, -0.14, 0x1f7f7a); cyl(g.gloss, 0.05, 0.79, 0.05, 0.22, 0.2, 0.02, steel, 24); cyl(g, 0.05, 0.806, 0.05, 0.19, 0.19, 0.016, 0xf0b13e, 24)
    for (let j = 0; j < 6; j++) cyl(g, 0.05 + Math.cos(j * 2.4) * 0.11, 0.818, 0.05 + Math.sin(j * 2.4) * 0.1, 0.03, 0.03, 0.01, 0xb8323f, 10)
  },
  booths(g, k, i, o) { makers.sofa(g, k, i, { cloth: 0x6d2c52, ...o }) },
  sofa(g, k, i, { cloth = 0xd17a3f }) {
    block(g, 0, 0.1, 0, 2.2, 0.28, 0.86, cloth, 0.12); block(g, 0, 0.3, -0.34, 2.2, 0.55, 0.26, cloth, 0.11)
    for (const s of [-1, 1]) { block(g, s * 1.02, 0.12, 0.02, 0.24, 0.5, 0.86, cloth, 0.1); block(g, s * 0.45, 0.36, 0.06, 0.88, 0.17, 0.64, new T.Color(cloth).lerp(new T.Color(0xffffff), 0.1).getHex(), 0.13) }
    block(g, -0.68, 0.55, -0.1, 0.4, 0.36, 0.14, gold, 0.06).rotation.set(-0.3, 0.3, 0.1); block(g, 0.7, 0.55, -0.1, 0.38, 0.34, 0.14, 0x1f7f7a, 0.06).rotation.set(-0.3, -0.25, -0.1)
  },
  low(g, k, i) { const r = rng(i); block(g.gloss, 0, 0.36, 0, 1.15, 0.06, 0.66, 0xa4683a, 0.16); legs(g, 0.42, 0.22, 0.36, dark, 0.024); books(g, -0.25, 0.42, 0, 3, r); cup(g.gloss, 0.25, 0.42, 0.1, gold) },
  row(g, k, i) {
    block(g.gloss, 0, 0.72, 0.24, 4.9, 0.05, 0.46, 0xd2a26a, 0.08); block(g, 0, 0.18, 0.06, 4.8, 0.54, 0.04, wood, 0.01)
    for (const s of [-1, 0, 1]) block(g, s * 2.3, 0, 0.2, 0.06, 0.72, 0.4, iron, 0.02)
    const r = rng(i * 7 + 1)
    for (let j = 0; j < 6; j++) { const x = -2.05 + j * 0.82; const c = turned(g, x, -0.24, Math.PI); legs(c, 0.17, 0.16, 0.44, iron, 0.016); block(c, 0, 0.44, 0, 0.46, 0.07, 0.42, maroon, 0.12); block(c, 0, 0.56, -0.2, 0.44, 0.42, 0.06, maroon, 0.025).rotation.x = -0.12; const q = r(); if (q < 0.3) laptop(g.gloss, x, 0.77, 0.24, Math.PI, [steel, 0x3a3f4c][j % 2]); else if (q < 0.65) books(g, x, 0.77, 0.24, 2, r); else if (q < 0.85) cup(g.gloss, x + 0.1, 0.77, 0.2, gold) }
  },
  podium(g, k) { block(g, 0, 0, 0, 0.7, 1.05, 0.5, 0x7a4326, 0.05); const t = block(g.gloss, 0, 1.06, 0.03, 0.8, 0.05, 0.6, 0x9a5a34, 0.05); t.rotation.x = 0.2; rod(g, [0.2, 1.1, -0.1], [0.12, 1.42, 0.1], 0.01, iron); ball(g, 0.12, 1.43, 0.11, 0.03, 0.045, 0.03, iron) },
  teacher(g, k, i) { block(g.gloss, 0, 0.74, 0, 2.1, 0.06, 0.8, 0xa4683a, 0.08); for (const s of [-1, 1]) block(g, s * 0.8, 0, 0, 0.42, 0.74, 0.66, 0x7a4326, 0.03); block(g, 0, 0.2, 0.3, 1.3, 0.5, 0.04, 0x7a4326, 0.01); laptop(g.gloss, 0.1, 0.8, 0, Math.PI); books(g, -0.65, 0.8, 0.05, 5, rng(i)); ball(g.gloss, 0.66, 0.86, 0.1, 0.055, 0.055, 0.055, 0xc2332f) },
  carrel(g, k, i) {
    block(g.gloss, 0, 0.72, 0, 2.9, 0.05, 0.62, 0xe0c394, 0.05)
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.96; block(g, x + 0.48 * (j || 1), 0.72, -0.05, 0.03, 0.5, 0.56, 0x6d8f8a, 0.01)
      block(g, x, 0.83, -0.1, 0.62, 0.38, 0.03, iron, 0.02); cyl(g, x, 0.79, -0.13, 0.09, 0.11, 0.08, iron, 14); block(g, x, 0.772, 0.14, 0.42, 0.016, 0.13, 0x3a3f4c, 0.02)
      screen(k.glow.add(g.lit) && g.lit, x, 1.02, -0.083, 0.57, 0.33, k.desktop ??= poster(256, 160, '#183a5c', [['PAPER_FINAL_v9', 60, 28], ['(real final)', 100, 24, '#ffcf5a']], (c, w) => { c.fillStyle = '#ffffff22'; for (let q = 0; q < 5; q++) c.fillRect(20, 114 + q * 8, w - 40 - q * 24, 3) }))
      chair(g, x, 0.62, Math.PI, 0x1f7f7a)
    }
    for (const s of [-1, 1]) block(g, s * 1.38, 0, 0, 0.05, 0.72, 0.56, 0xb98f5c, 0.01)
  },
  shelf(g, k, i) {
    const r = rng(i * 13 + 5)
    block(g, 0, 0, -0.2, 3, 2.3, 0.04, 0x6d452a, 0.01)
    for (const s of [-1, 1]) block(g, s * 1.49, 0, 0, 0.06, 2.36, 0.44, 0x8a5a35, 0.015)
    for (let y = 0; y < 6; y++) {
      block(g, 0, y * 0.44 + 0.06, 0, 2.94, 0.04, 0.42, 0x9a6840, 0.01)
      if (y < 5) for (let x = -1.42; x < 1.36;) { const t = 0.03 + r() * 0.035; if (r() > 0.93) { x += 0.12; continue } const h = 0.24 + r() * 0.12; mesh(g, book, [0xb8323f, 0x1f7f7a, 0xe5963a, 0x3a4f8c, 0xe9dcc0, 0x5b2436, 0x6c8a4a][Math.floor(r() * 7)], x + t / 2, y * 0.44 + 0.1 + h / 2, 0.02, t * 0.92, h, 0.26); x += t }
    }
  },
  workbench(g, k, i) {
    const r = rng(i + 20)
    block(g, 0, 0.82, 0, 2.9, 0.09, 0.95, 0xc08a52, 0.03); legs(g, 1.3, 0.38, 0.82, 0x3f6f8c, 0.04); block(g, 0, 0.2, 0, 2.6, 0.04, 0.7, 0x8a6440, 0.02)
    block(g, -0.9, 0.24, 0, 0.5, 0.3, 0.4, 0xe5963a, 0.04); block(g, 0.3, 0.24, 0, 0.6, 0.24, 0.4, 0x3a4f8c, 0.04)
    if (i % 2) { // a printer making a very small bridge
      block(g.gloss, 0.5, 0.91, 0, 0.62, 0.06, 0.55, iron, 0.03); for (const s of [-1, 1]) rod(g.gloss, [0.5 + s * 0.27, 0.95, -0.1], [0.5 + s * 0.27, 1.55, -0.1], 0.02, steel); rod(g.gloss, [0.23, 1.55, -0.1], [0.77, 1.55, -0.1], 0.02, steel); block(g, 0.5, 1.2, -0.08, 0.12, 0.14, 0.12, 0xe5673a, 0.02); block(g, 0.5, 0.97, 0, 0.26, 0.09, 0.12, 0x35b0a0, 0.02)
    } else { laptop(g.gloss, 0.45, 0.91, 0.05, 0.2); block(g, 0.95, 0.91, -0.15, 0.2, 0.3, 0.2, 0x35b0a0, 0.03) }
    for (let j = 0; j < 4; j++) { const x = -1.2 + j * 0.3; rod(g.gloss, [x, 0.93, 0.1 + r() * 0.2], [x + 0.1, 0.93, -0.2], 0.014, [steel, 0xe5963a][j % 2]) }
    for (const s of [-1, 1]) { const x = s * 0.7; cyl(g, x, 0.62, 0.85, 0.17, 0.16, 0.07, maroon, 18); for (let q = 0; q < 3; q++) rod(g, [x, 0.6, 0.85], [x + Math.sin(q * 2.1) * 0.2, 0, 0.85 + Math.cos(q * 2.1) * 0.2], 0.014, iron) }
  },
  robot(g, k) { // half built, already tired
    block(g, 0, 0, 0, 1.2, 0.14, 1.2, 0x4d5a66, 0.05); for (const s of [-1, 1]) block(g.gloss, s * 0.2, 0.14, 0, 0.18, 0.62, 0.22, steel, 0.05)
    block(g.gloss, 0, 0.76, 0, 0.72, 0.62, 0.42, gold, 0.1); block(g, 0, 0.92, 0.215, 0.4, 0.26, 0.02, dark, 0.01); block(g.gloss, 0, 1.46, 0, 0.5, 0.36, 0.38, cream, 0.1)
    for (const s of [-1, 1]) { ball(g.lit, s * 0.11, 1.64, 0.2, 0.05, 0.03, 0.02, k.eye ??= tint(0x45d8e8, 2)); rod(g.gloss, [s * 0.4, 1.3, 0], [s * 0.62, 0.9, 0.12], 0.06, steel); ball(g, s * 0.62, 0.86, 0.12, 0.08, 0.08, 0.08, dark) }
    rod(g, [0, 1.8, 0], [0.05, 2.02, 0], 0.012, iron); ball(g, 0.05, 2.04, 0, 0.035, 0.035, 0.035, 0xe5463a)
  },
  rack(g, k) { for (const s of [-1, 1]) block(g, s * 1.5, 0, 0, 0.08, 1, 0.5, iron, 0.02); for (const [y, z, n] of [[0.3, 0.1, 6], [0.62, 0, 7], [0.92, -0.1, 8]]) { block(g, 0, y, z, 3, 0.05, 0.26, 0x44464f, 0.02); for (let j = 0; j < n; j++) { const x = -1.3 + (j * 2.6) / (n - 1), s = 0.05 + (1 - y) * 0.06; for (const q of [-1, 1]) { const c = cyl(g.gloss, x, y + 0.05 + s, z + q * 0.1, s, s, 0.09, [0x2f3038, 0xb8323f, 0x1f7f9a][j % 3], 14); c.rotation.x = Math.PI / 2 } rod(g.gloss, [x, y + 0.05 + s, z - 0.08], [x, y + 0.05 + s, z + 0.08], 0.016, steel) } } },
  treadmill(g, k) { block(g, 0, 0.08, 0.1, 0.8, 0.14, 1.75, 0x3a3f4c, 0.06); block(g, 0, 0.215, 0.14, 0.54, 0.012, 1.55, 0x1b1c22, 0.02); for (const s of [-1, 1]) { rod(g.gloss, [s * 0.36, 0.2, -0.6], [s * 0.34, 1.25, -0.75], 0.032, steel); rod(g, [s * 0.35, 1.02, -0.7], [s * 0.35, 1.0, -0.2], 0.026, iron) } block(g, 0, 1.18, -0.78, 0.76, 0.36, 0.08, iron, 0.03).rotation.x = -0.25; screen(k.glow.add(g.lit) && g.lit, 0, 1.38, -0.75, 0.56, 0.24, k.tread ??= poster(256, 110, '#12343c', [['STILL GOING?', 48, 34, '#7af0d0'], ['0.02 mi', 90, 30, '#ffcf5a']])).rotation.x = -0.25 },
  press(g, k) { block(g.gloss, 0, 0.42, 0.15, 0.36, 0.1, 1.3, maroon, 0.08); for (const z of [-0.4, 0.65]) block(g, 0, 0, z, 0.4, 0.42, 0.08, iron, 0.02); for (const s of [-1, 1]) { rod(g.gloss, [s * 0.5, 0, -0.45], [s * 0.5, 1.15, -0.45], 0.035, 0x44464f); for (const [x, r, c] of [[0.86, 0.24, 0xb8323f], [0.94, 0.2, 0x1f7f9a], [1.01, 0.14, gold]]) { const p = cyl(g.gloss, s * x, 1.18, -0.42, r, r, 0.055, c, 26); p.rotation.z = Math.PI / 2 } } rod(g.gloss, [-1.12, 1.18, -0.42], [1.12, 1.18, -0.42], 0.018, steel) },
  bag(g, k) { rod(g, [0, 1.75, 0], [0, k.H, 0], 0.014, iron); lathe(g.gloss, [[0, 0], [0.2, 0.02], [0.24, 0.12], [0.24, 1.05], [0.2, 1.16], [0, 1.18]], 0xb8323f, 0, 0.62, 0, 22); lathe(g, [[0.245, 0], [0.247, 0.16], [0.243, 0.16]], cream, 0, 1.2, 0, 22) },
  bed(g, k, i) { const c = i ? 0x1f7f7a : 0xc2456f; block(g, 0, 0.16, 0, 1.15, 0.2, 2.1, wood, 0.03); legs(g, 0.5, 0.9, 0.2, wood, 0.04); block(g, 0, 0.2, -1.06, 1.18, 0.75, 0.08, wood, 0.02); block(g, 0, 0.36, 0, 1.08, 0.22, 2.02, cream, 0.1); block(g, 0, 0.44, 0.32, 1.16, 0.18, 1.4, c, 0.12); block(g, 0, 0.6, -0.34, 1.16, 0.05, 0.24, cream, 0.02); block(g, 0, 0.57, -0.74, 0.72, 0.16, 0.42, 0xfff6e4, 0.13).rotation.x = 0.16; block(g, 0.12, 0.62, 0.5, 0.42, 0.09, 0.34, gold, 0.06).rotation.y = 0.6 },
  desk(g, k, i) { block(g.gloss, 0, 0.72, -0.2, 1.4, 0.05, 0.66, 0xd2a26a, 0.05); block(g, 0.45, 0, -0.2, 0.42, 0.72, 0.58, wood, 0.03); for (const y of [0.1, 0.32, 0.54]) { block(g, 0.45, y, 0.1, 0.36, 0.16, 0.02, 0xb77c4c, 0.01); ball(g, 0.45, y + 0.08, 0.12, 0.016, 0.016, 0.016, gold) } block(g, -0.64, 0, -0.2, 0.05, 0.72, 0.56, wood, 0.01); laptop(g.gloss, -0.12, 0.77, -0.2, 0); books(g, 0.48, 0.77, -0.25, 4, rng(i + 2)); rod(g, [-0.55, 0.77, -0.38], [-0.48, 1.14, -0.3], 0.012, gold); lathe(g.gloss, [[0.03, 0.12], [0.1, 0]], gold, -0.44, 1.08, -0.26, 16); ball(g.lit, -0.44, 1.09, -0.26, 0.04, 0.04, 0.04, bulb); chair(g, -0.1, 0.42, Math.PI, 0x3a4f8c) },
  lockers(g, k, i) { block(g, 0, 0, 0, 4.5, 0.1, 0.56, dark, 0.02); for (let j = 0; j < 7; j++) { const x = -1.92 + j * 0.64; block(g.gloss, x, 0.1, 0, 0.61, 2, 0.5, j % 2 ? maroon : 0xa3304f, 0.03); for (let q = 0; q < 4; q++) block(g, x, 1.74 + q * 0.07, 0.25, 0.32, 0.025, 0.012, dark, 0.004); block(g.gloss, x + 0.2, 1.05, 0.26, 0.04, 0.14, 0.03, gold, 0.01) } if (i) block(g, 0.4, 2.1, 0.02, 0.5, 0.26, 0.34, 0x3a4f8c, 0.1); else ball(g.gloss, -0.7, 2.24, 0.02, 0.17, 0.15, 0.2, gold) },
  seat(g, k, i) { block(g.gloss, 0, 0.42, 0, 2.3, 0.08, 0.42, 0xd2a26a, 0.06); for (const s of [-1, 1]) block(g, s * 0.85, 0, 0, 0.08, 0.42, 0.34, iron, 0.02); block(g, 0.5, 0.5, 0, 0.5, 0.05, 0.32, i % 2 ? cream : gold, 0.03); if (i % 2) block(g, -0.4, 0.5, 0.02, 0.6, 0.3, 0.32, maroon, 0.12) },
  island(g, k) { block(g, 0, 0, 0, 2.7, 0.9, 0.86, 0x2f6f73, 0.04); block(g.gloss, 0, 0.9, 0, 2.95, 0.07, 1.06, 0xf1e6d2, 0.06); for (let j = 0; j < 7; j++) cup(g.gloss, -1.1 + (j % 4) * 0.16, 0.97, -0.2 + Math.floor(j / 4) * 0.2, [0xb8323f, 0xb8323f, 0x3a4f8c][j % 3]); for (let j = 0; j < 3; j++) { block(g, 0.75, 0.97 + j * 0.055, 0.05, 0.62, 0.05, 0.62, [0xe9d3ae, 0xd9bf93][j % 2], 0.02).rotation.y = j * 0.12 } lathe(g.gloss, [[0, 0], [0.14, 0], [0.24, 0.13], [0.22, 0.13], [0.13, 0.02], [0, 0.02]], cream, 0, 0.97, 0.1, 22); for (let j = 0; j < 12; j++) ball(g, Math.sin(j * 2.4) * 0.1, 1.09 + (j % 3) * 0.02, 0.1 + Math.cos(j * 2.4) * 0.1, 0.05, 0.03, 0.05, 0xe5a13a) },
  speaker(g, k) { block(g, 0, 0, 0, 0.66, 1.5, 0.58, 0x1d1a26, 0.05); for (const [y, r] of [[0.42, 0.24], [0.98, 0.18], [1.3, 0.08]]) { const c = cyl(g.gloss, 0, y, 0.29, r, r * 0.9, 0.05, 0x55506a, 26); c.rotation.x = Math.PI / 2; ball(g.gloss, 0, y, 0.3, r * 0.5, r * 0.5, 0.05, 0x2c2838) } },
  cart(g, k, i) { block(g.gloss, 0, 0.3, 0, 2, 0.06, 0.8, steel, 0.05); block(g.gloss, 0, 0.92, 0, 2, 0.06, 0.8, steel, 0.05); for (const a of [-1, 1]) for (const b of [-1, 1]) { rod(g.gloss, [a * 0.92, 0.1, b * 0.33], [a * 0.92, 1.05, b * 0.33], 0.02, steel); ball(g, a * 0.92, 0.07, b * 0.33, 0.06, 0.07, 0.03, iron) } for (let j = 0; j < 5; j++) lathe(g.gloss, [[0, 0], [0.1, 0], [0.15, 0.1], [0.13, 0.1], [0.09, 0.02], [0, 0.02]], [0xb8323f, 0x6c9a3c, 0xe5963a, 0x1f7f7a, 0xf1dfc0][j], -0.75 + j * 0.37, 0.98, 0, 18); for (let j = 0; j < 4; j++) block(g, -0.6 + j * 0.42, 0.36, 0, 0.34, 0.2, 0.5, cream, 0.03) },
}
const book = new T.BoxGeometry(1, 1, 1)

// Shelves of coloured bottles, jars or cups against the north wall.
function display(k, x, y, w, rows, cols, r, tall = 0.26) {
  for (let j = 0; j < rows; j++) {
    block(k.matte, x, y + j * 0.5, -k.D + 0.2, w, 0.05, 0.34, wood, 0.02)
    for (let q = -w / 2 + 0.16; q < w / 2 - 0.1; q += 0.15 + r() * 0.07) { const h = tall * (0.7 + r() * 0.5), c = cols[Math.floor(r() * cols.length)]; lathe(k.gloss, [[0, 0], [0.05, 0], [0.052, h * 0.6], [0.022, h * 0.78], [0.022, h], [0, h]], c, x + q, y + 0.05 + j * 0.5, -k.D + 0.2, 10) }
  }
}
// ---- The sets ----------------------------------------------------------------------------------
// mood: how the room is lit. key is the sun through the windows, lamp the warm light overhead.
const sets = {
  cafe(k, r) {
    k.shell({ floor: oakFloor(), wall: looks.coffee(), hero: looks.brick(), low: looks.panel(), H: 4, beams: 5 })
    k.window(3, 1.6, 1, 3.4, 2.2); k.window(3, -2.6, 1, 3.4, 2.2); k.window(1, 1.8, 1, 3.4, 2.2)
    k.frame(0, -3.1, 1.9, 1.9, 1.5, board(640, 512, [['DRIP $3', 90, 64], ['LATTE $7', 175, 64, '#ffcf5a'], ['OAT LATTE: a loan', 260, 56], ['ICED, IN JANUARY', 345, 56, '#9fd8c8'], ['of course', 410, 44, '#ff8fb4']]))
    k.frame(0, 3.1, 1.9, 1.9, 1.5, board(640, 512, [['WIFI PASSWORD', 90, 60, '#ffcf5a'], ['buy-a-muffin', 180, 62], ['One outlet.', 290, 62], ['Forty laptops.', 365, 62], ['Good luck.', 440, 60, '#ff8fb4']]))
    k.neon(0, 0, 2.4, 2.9, 1.2, (c, ink, W, H) => { ink('#ffb03a'); c.font = 'italic 700 250px "Brush Script MT","Snell Roundhand",cursive'; c.strokeText('awake-ish', W / 2, H * 0.5, W * 0.9) })
    display(k, 0, 1.15, 3, 2, [0x8a4a2a, 0xe9dcc0, 0x3b2a26, 0xc98a45], r, 0.24)
    const m = turned(k.gloss, -1.5, -4.35, 0, 1.09) // espresso machine
    block(m, 0, 0.1, 0, 1, 0.42, 0.5, 0xb8323f, 0.06); block(m, 0, 0.5, 0, 1.06, 0.06, 0.56, steel, 0.05); block(m, 0, 0, 0.05, 1, 0.06, 0.55, steel, 0.04)
    for (const s of [-0.28, 0.28]) { cyl(m, s, 0.2, 0.28, 0.06, 0.06, 0.06, steel); rod(m, [s, 0.2, 0.28], [s, 0.17, 0.5], 0.016, dark); cup(m, s, 0.06, 0.28, cream) }
    const p = turned(k.matte, 1.6, -4.3, 0, 1.09) // pastry case
    for (let j = 0; j < 2; j++) { block(p, 0, 0.02 + j * 0.26, 0, 1.7, 0.025, 0.5, wood, 0.02); for (let q = 0; q < 6; q++) j ? mesh(p, new T.TorusGeometry(0.075, 0.038, 8, 16).rotateX(Math.PI / 2), [0xc2456f, 0x7a4326, 0xf1dfc0][q % 3], -0.65 + q * 0.26, 0.35, 0.05) : ball(p, -0.65 + q * 0.26, 0.1, 0.05, 0.1, 0.06, 0.075, [0xd8963f, 0xc47a35][q % 2]) }
    for (const s of [-1, 1]) block(p, s * 0.86, 0, 0, 0.03, 0.56, 0.52, steel, 0.01)
    block(p, 0, 0.56, 0, 1.76, 0.03, 0.54, steel, 0.02)
    for (const x of [-1.75, 1.75]) k.lamp(x, -4.2, 2.75, 0x1f7f7a, 0.8)
    for (const [x, z] of [[-5.6, -2.2], [-6, 2.2], [5.8, -1.7]]) k.lamp(x, z, 2.3, 0xd1782f, 1.1)
    k.rug(6.4, 2.6, 2.6, 3.4); k.pot(-9.4, -6.9, 1.6); k.pot(9.3, -6.8, 1.5, 'agave', 0x2b7f7b); k.pot(9.3, 6.4, 1.6); k.pot(-9.3, 6.6, 1.3, 'grass', 0xe0c5a0)
    return { key: 3.1, lamp: [0xffc486, 19, 0, 2.6, -2.4], sky: 0xffe9d2, ground: 0xa87a58, ambient: 1.05, fill: 0.7 }
  },
  dining(k, r) {
    k.shell({ floor: looks.slate(), wall: looks.white(), hero: looks.teal(), low: looks.panel(), H: 5, lowH: 0.9 })
    for (const z of [-5, 0, 5]) { k.window(3, z, 1.1, 3.6, 2.9); k.window(1, z, 1.1, 3.6, 2.9) }
    const signs = [['NOODLES, MAYBE', '#c2456f'], ['CEREAL FOR DINNER', '#d9822b'], ['SALAD (WHY)', '#4f8a3f'], ['MYSTERY LINE', '#5b3b8c']]
    signs.forEach(([t, bg], i) => { const x = -6.9 + i * 4.6; k.frame(0, x, 2.9, 3.6, 0.72, poster(1024, 205, bg, [[t, 135, 96]]), cream, 0.4); for (const s of [-1.3, 0, 1.3]) k.lamp(x + s * 0.7, -5.5, 2.35, [0xc2456f, 0xd9822b, 0x4f8a3f, 0x5b3b8c][i], 0.6) })
    for (const x of [-4.2, 4.2]) for (let j = 0; j < 7; j++) { const q = x - 2.7 + j * 0.9; block(k.gloss, q, 1.09, -5.35, 0.78, 0.05, 0.5, steel, 0.05); for (let n = 0; n < 9; n++) ball(k.matte, q - 0.25 + (n % 3) * 0.25, 1.15, -5.5 + Math.floor(n / 3) * 0.15, 0.12, 0.05, 0.08, [0xe0a63c, 0x6c9a3c, 0xc1561a, 0xf1dfc0, 0xb8323f, 0x8a5a35, 0xe5c04a][j]) }
    display(k, -4.4, 1.25, 7.4, 2, [cream, 0x1f7f7a, 0xe5963a], r, 0.18); display(k, 4.4, 1.25, 7.4, 2, [cream, 0xc2456f, 0xe5963a], r, 0.18)
    for (const z of [-1.6, 1.7, 5]) for (const x of [-5.2, 5.2]) k.lamp(x, z, 2.7, 0xe5963a, 1.3)
    for (const z of [-3, 1.5, 5.5]) k.flags([-k.W, 4.4, z], [k.W, 4.4, z], [maroon, gold, cream], 0.5, 40)
    for (const x of [-12, 12]) { k.pot(x, -7.9, 1.7); k.pot(x, 7.8, 1.6, 'agave', 0x2b7f7b) }
    return { key: 3.3, lamp: [0xffc078, 34, 0, 3.4, -1], sky: 0xfff0dc, ground: 0xa58a72, ambient: 1.15, fill: 0.75 }
  },
  pizza(k, r) {
    k.shell({ floor: looks.checker(), wall: looks.blush(), hero: looks.brick(), low: looks.panel(), H: 3.9, trim: 0x6d2a24, beams: 4 })
    k.window(1, -1.2, 1.15, 3.2, 1.9, 0x6d2a24); k.window(3, 1.2, 1.15, 3.2, 1.9, 0x6d2a24)
    const o = turned(k.matte, 4.9, -k.D + 1.1) // the oven
    lathe(o, [[0, 2.35], [0.6, 2.2], [1.15, 1.75], [1.35, 1.1], [1.4, 0]], 0xb9603c, 0, 0, 0, 30); block(o, 0, 0.75, 1.1, 1.7, 0.12, 0.7, 0xe0c5a0, 0.04)
    const mouth = mesh(k.glow, new T.CircleGeometry(0.5, 30, 0, Math.PI), new T.MeshBasicMaterial({ color: 0xff7a22 }), 4.9, 0.9, -k.D + 2.5); mouth.castShadow = false
    mesh(o, new T.TorusGeometry(0.55, 0.11, 10, 26, Math.PI), 0x8f4a30, 0, 0.88, 1.36); cyl(o, 0, 3.1, -0.2, 0.22, 0.26, 1.7, 0x8f4a30, 18)
    k.ticks.push((t) => mouth.material.color.setRGB(2.4 + Math.sin(t * 9) * 0.35, 0.85 + Math.sin(t * 13) * 0.14, 0.16))
    k.neon(0, -1.7, 2.35, 3.6, 1.05, (c, ink, W, H) => { ink('#ff4a3a'); c.font = `900 210px ${round}`; c.strokeText('SLICE O’CLOCK', W * 0.5, H * 0.52, W * 0.92) })
    k.frame(0, -4.9, 1.5, 1.7, 1.7, board(512, 512, [['ONE SLICE', 100, 64], ['= breakfast', 170, 54, '#ffcf5a'], ['TWO SLICES', 270, 64], ['= a study plan', 340, 54, '#ffcf5a'], ['Pineapple: don’t start.', 440, 44, '#ff8fb4']]))
    display(k, -1.7, 1.2, 4, 2, [0xb8323f, 0xe5963a, 0x6c9a3c, cream], r)
    for (let j = 0; j < 3; j++) { cyl(k.gloss, -3.4 + j * 1.2, 1.11, -4, 0.36, 0.34, 0.03, steel, 28); cyl(k.matte, -3.4 + j * 1.2, 1.135, -4, 0.32, 0.32, 0.03, 0xf0b13e, 28); for (let n = 0; n < 9; n++) cyl(k.matte, -3.4 + j * 1.2 + Math.cos(n * 2.4) * 0.07 * Math.sqrt(n), 1.155, -4 + Math.sin(n * 2.4) * 0.07 * Math.sqrt(n), 0.045, 0.045, 0.014, j === 1 ? 0x6c9a3c : 0xb8323f, 10) }
    for (let j = 0; j < 7; j++) block(k.matte, 0.9, 1.09 + j * 0.06, -4, 0.52, 0.055, 0.52, 0xe9d3ae, 0.02).rotation.y = (j % 3) * 0.08
    for (const x of [-6.9, 6.9]) for (const z of [-1.6, 1.2, 4]) k.lamp(x, z, 2.05, 0xb8323f, 0.95)
    for (const x of [-3, -1.6, -0.2]) k.lamp(x, -3.9, 2.4, 0x2f6f4c, 0.75)
    k.pot(-8.6, -6.8, 1.4); k.pot(8.5, -4.4, 1.2, 'agave')
    return { key: 2.7, lamp: [0xffa24e, 30, 1, 2.4, -2], sky: 0xffe0bd, ground: 0xa86a4c, ambient: 0.95, fill: 0.7 }
  },
  taco(k, r) {
    k.shell({ floor: looks.clay(), wall: looks.sand(), hero: looks.teal(), low: looks.talavera(), lowH: 1.2, H: 4, trim: 0xc2456f })
    k.window(3, 0.4, 1.4, 3.6, 1.9, 0x1f7f9a); k.window(1, -1, 1.4, 3.6, 1.9, 0x1f7f9a)
    k.frame(0, -4.4, 1.6, 2.1, 1.7, board(640, 512, [['SALSA LEVELS', 90, 66, '#ffcf5a'], ['1. Mild', 180, 58], ['2. Medium', 255, 58], ['3. Hot', 330, 58, '#ffb03a'], ['4. Call your mom', 425, 60, '#ff6a5a']]))
    k.neon(0, 1.4, 2.35, 3.8, 1.1, (c, ink, W, H) => { ink('#ff3f8e'); c.font = `900 200px ${round}`; c.strokeText('TACO', W * 0.25, H * 0.5, W * 0.4); ink('#3ff0dc'); c.strokeText('MATH', W * 0.75, H * 0.5, W * 0.4) })
    display(k, 1.2, 1.3, 5, 2, [0xe5463a, 0x6c9a3c, 0xe5963a, 0xc2456f, 0x1f7f9a], r)
    for (let j = 0; j < 5; j++) { const x = -1.4 + j * 0.62; block(k.gloss, x, 1.09, -3.95, 0.5, 0.02, 0.3, cream, 0.04); for (let n = 0; n < 3; n++) { const c = cyl(k.matte, x - 0.13 + n * 0.13, 1.17, -3.95, 0.1, 0.1, 0.05, 0xe8b04c, 18); c.rotation.set(0, 0, Math.PI / 2); ball(k.matte, x - 0.13 + n * 0.13, 1.25, -3.95, 0.03, 0.03, 0.08, [0x6c9a3c, 0xb8323f, 0xf1dfc0][n]) } }
    const cols = [0xff5d8f, 0x1fa6a0, 0xffb629, 0x6c9a3c, 0xf07a2a, 0x7a4fc0]
    for (const z of [-5, -2.5, 0, 2.5, 5]) k.flags([-k.W, 3.7, z], [k.W, 3.7, z], cols, 0.45, 34)
    for (const [x, z] of [[-5, -1.6], [5.4, -0.9], [-5.2, 2.2], [5.2, 2.8]]) k.lamp(x, z, 2.35, 0xc2456f, 1)
    k.festoon([-k.W, 3.3, -1], [k.W, 3.3, -1], 0.5, 20, [0xff5d8f, 0xffc24a, 0x45d8c8])
    k.pot(-8.6, 5.9, 1.6, 'agave', 0x1f7f9a); k.pot(8.6, -6.8, 1.6, 'agave', 0xc2456f); k.pot(8.6, 6, 1.4, 'fern', 0xffb629)
    return { key: 3.2, lamp: [0xffbd70, 24, 0.8, 2.6, -2], sky: 0xfff0d6, ground: 0xb4794f, ambient: 1.1, fill: 0.7 }
  },
  gym(k, r) {
    k.shell({ floor: looks.rubber(), wall: looks.white(), hero: looks.pale(), low: looks.brick(), H: 5, trim: 0x3a3f4c, ceiling: 0x4d525e })
    for (const z of [-4, 1, 6]) k.window(3, z, 1.5, 3.8, 2.6, 0x3a3f4c)
    k.window(1, 0, 1.5, 7, 2.6, 0x3a3f4c)
    // A mirror needs a second drawing of the room; brushed steel sells the idea without it.
    k.frame(0, 0, 3, 5.4, 1.3, poster(1024, 246, '#8c1d40', [['RE-RACK YOUR WEIGHTS', 112, 86, '#ffcf5a'], ['we both know it was you', 196, 58]]), 0x3a3f4c, 0.3)
    k.frame(0, -8.7, 1.4, 1.9, 2.5, poster(512, 672, '#1f7f9a', [['LEG DAY', 130, 104], ['was yesterday.', 210, 56], ['And the day', 300, 56], ['before.', 364, 56], ['WE KNOW.', 560, 92, '#ffcf5a']]), iron)
    k.frame(0, 8.7, 1.4, 1.9, 2.5, poster(512, 672, '#d9822b', [['HYDRATE', 130, 96], ['Iced coffee', 260, 62], ['is not water.', 330, 62], ['Neither is', 430, 56], ['soup.', 560, 92, '#fff0a8']]), iron)
    for (const x of [-5.3, 5.3]) { block(k.gloss, x, 1.35, -k.D + 0.06, 3.6, 1.5, 0.05, 0xb9d3dc, 0.02) }
    for (const [x, z] of [[-3.8, -2.6], [3.8, -2.6], [-4.4, 4.6]]) block(k.matte, x, 0, z, 3, 0.03, 2.8, 0x8c1d40, 0.05)
    for (let j = 0; j < 3; j++) ball(k.gloss, 1.4 + j * 0.85, 0.36, 7.4, 0.36, 0.36, 0.36, [0xc2456f, 0x1f7f9a, gold][j])
    for (const x of [-8, -2.7, 2.7, 8]) { block(k.glow, x, 4.75, 0, 0.3, 0.06, 11, tube, 0.02); }
    return { key: 3, lamp: [0xffe2b8, 30, 0, 4.2, -2], sky: 0xf2f4f6, ground: 0x7f7672, ambient: 1.15, fill: 0.85 }
  },
  locker(k, r) {
    k.shell({ floor: looks.slate(), wall: looks.pale(), hero: looks.white(), low: looks.brick(), H: 4, trim: maroon, ceiling: 0x6a5a58 })
    k.frame(0, 0, 1.2, 2.5, 2.2, poster(640, 560, '#8c1d40', [['PLAY LIKE', 150, 96], ['IT’S NOT', 260, 96], ['A TUESDAY', 370, 96, '#ffcf5a'], ['(it is a Tuesday)', 480, 46]]), gold, 0.35)
    k.frame(3, 0, 1.3, 3.4, 1.9, board(800, 448, [['THE PLAY', 80, 64, '#ffcf5a'], ['X  X  O  X  X', 180, 70], ['O   ?   O', 265, 70], ['1. Run.   2. Don’t fall.', 370, 54, '#ff8fb4']]))
    k.window(1, 0, 1.2, 5.5, 2.1, maroon)
    for (const x of [-4.6, 4.6]) for (const z of [-2, 2.6]) k.lamp(x, z, 2.9, maroon, 1.3)
    for (let j = 0; j < 5; j++) ball(k.gloss, 7.4 + (j % 3) * 0.42, 1.08, 4.3 + (j % 2) * 0.24, 0.15, 0.1, 0.1, 0x9a5a34)
    return { key: 2.4, lamp: [0xffd39a, 30, 0, 3, -1], sky: 0xf4ebe0, ground: 0x94736a, ambient: 1.05, fill: 0.8 }
  },
  tavern(k, r) {
    k.shell({ floor: oakFloor(), wall: looks.night(), hero: looks.brick(), H: 4.2, trim: 0x3a1f22, ceiling: 0x2b1d2c, beams: 5 })
    display(k, 0, 1.25, 7, 3, [0x35d0b0, 0xe5963a, 0xff5d8f, 0x6c9a3c, 0x5a7ff0, 0xf1dfc0], r, 0.3)
    for (let j = 0; j < 3; j++) block(k.glow, 0, 1.29 + j * 0.5, -k.D + 0.05, 6.9, 0.05, 0.03, tint([0xff5d8f, 0xffb03a, 0x35d0d8][j], 1.6), 0.01)
    k.neon(0, 0, 2.95, 4.2, 0.95, (c, ink, W, H) => { ink('#ffb03a'); c.font = 'italic 700 220px "Brush Script MT","Snell Roundhand",cursive'; c.strokeText('Soda. Seriously.', W / 2, H * 0.5, W * 0.92) })
    k.neon(3, -1, 2, 2.4, 1, (c, ink, W, H) => { ink('#35d0ff'); c.font = `900 260px ${round}`; c.strokeText('ID? CUTE.', W / 2, H * 0.52, W * 0.9) }); k.neon(1, 1.4, 2.2, 3, 1.1, (c, ink, W, H) => { ink('#ff3f8e'); c.font = `900 260px ${round}`; c.strokeText('DANCE', W / 2, H * 0.52, W * 0.9) })
    dance(k, 3.9, 0.9, 7, 6)
    for (const x of [-2.6, 0, 2.6]) k.lamp(x, -4.6, 2.35, 0xd6a040, 0.75)
    for (const z of [-2, 1, 4]) k.lamp(-8.8, z, 2.05, 0x8c1d40, 0.9)
    k.festoon([-k.W, 3.6, 5], [k.W, 3.6, 2], 0.5, 18); k.festoon([-k.W, 3.6, -1], [k.W, 3.6, -3], 0.5, 18)
    disco(k, 3.9, 3.1, 0.9)
    return { key: 0.9, lamp: [0xff9a5a, 26, 0, 2.7, -3.4], sky: 0x9a7ac8, ground: 0x7a4030, ambient: 0.85, fill: 0.55, party: true }
  },
  party(k, r) {
    k.shell({ floor: oakFloor(), wall: looks.dusk(), hero: looks.brick(), H: 3.7, trim: 0x2d2038, ceiling: 0x3a2a4a })
    k.window(3, 1.2, 0.9, 3.2, 2, 0x2d2038); k.window(1, 1.6, 0.9, 3.2, 2, 0x2d2038)
    k.neon(0, -0.1, 1.9, 4.4, 1.25, (c, ink, W, H) => { ink('#ff3f8e'); c.font = `900 190px ${round}`; c.strokeText('NO THOUGHTS', W / 2, H * 0.3, W * 0.92); ink('#35d0ff'); c.strokeText('JUST VIBES', W / 2, H * 0.74, W * 0.86) })
    block(k.gloss, 7.6, 0, -k.D + 0.5, 0.95, 2.1, 0.8, 0xdfe5e8, 0.08); block(k.gloss, 7.28, 1.1, -k.D + 0.93, 0.04, 0.7, 0.05, steel, 0.01); for (let j = 0; j < 6; j++) block(k.matte, 7.35 + (j % 3) * 0.24, 1 + Math.floor(j / 3) * 0.3, -k.D + 0.91, 0.12, 0.12, 0.02, [gold, 0xc2456f, 0x1f7f7a][j % 3], 0.01)
    block(k.matte, -0.1, 0, -5.4, 1.7, 0.95, 0.7, 0x1d1a26, 0.05); for (const s of [-0.45, 0.45]) cyl(k.gloss, -0.1 + s, 0.97, -5.4, 0.27, 0.27, 0.03, 0x55506a, 30)
    k.rug(-5, -1.6, 3.4, 4.2); dance(k, 1.4, 1, 5, 4)
    k.festoon([-k.W, 3.2, -5], [k.W, 3.2, -5], 0.4, 22, [0xff5d8f, 0xffc24a, 0x45d8c8, 0x8a7aff]); k.festoon([-k.W, 3.2, 2], [k.W, 3.2, 0], 0.5, 20)
    for (let j = 0; j < 14; j++) { const x = (j % 2 ? 1 : -1) * (6.6 + r() * 1.9), z = -6 + r() * 11; ball(k.gloss, x, 3.2 + r() * 0.2, z, 0.17, 0.21, 0.17, [0xff5d8f, 0xffb629, 0x35b0c0, 0x8a5ae0][j % 4]); rod(k.matte, [x, 3, z], [x + 0.06, 2.1, z], 0.004, cream, 0.004, 4) }
    k.lamp(4.4, -4.4, 2.1, gold, 0.9); disco(k, 1.4, 2.9, 1)
    k.pot(-8.5, 5.8, 1.5); k.pot(8.5, 5.9, 1.4, 'grass', 0x2b7f7b)
    return { key: 0.8, lamp: [0xff7ac0, 24, 0.5, 2.7, -2.4], sky: 0xa08ae0, ground: 0x7a4a50, ambient: 0.9, fill: 0.55, party: true }
  },
  lecture(k, r) {
    k.shell({ floor: looks.carpet(), wall: looks.coffee(), hero: looks.panel(), low: looks.panel(), H: 5 })
    k.window(3, 3, 1.3, 3.6, 2.8); k.window(3, -2, 1.3, 3.6, 2.8); k.window(1, 2, 1.3, 3.6, 2.8); k.window(1, -3, 1.3, 3.6, 2.8)
    k.frame(0, 0, 1.5, 6.6, 3, poster(1408, 640, '#173b4a', [['THINGS THAT WILL NOT', 170, 104, '#ffcf5a'], ['BE ON THE EXAM', 290, 104, '#ffcf5a'], ['(they will)', 400, 66], ['Slide 1 of 214', 570, 46, '#9fd8c8']], (c, w, h) => { c.fillStyle = '#ffffff10'; c.beginPath(); c.arc(w * 0.88, h * 0.2, 220, 0, 7); c.fill() }), iron, 0.75)
    for (const x of [-6.6, 6.6]) k.frame(0, x, 1.5, 3.6, 1.7, board(1024, 480, x < 0 ? [['OFFICE HOURS', 110, 80, '#ffcf5a'], ['Tuesday 2:00 to 2:04', 230, 70], ['bring snacks', 340, 62, '#ff8fb4']] : [['LATE POLICY', 110, 80, '#ffcf5a'], ['No.', 260, 110], ['(ask nicely)', 370, 60, '#9fd8c8']]))
    for (const x of [-4.3, 4.3]) for (const z of [-1.4, 2, 5.4]) k.lamp(x, z, 3.2, 0xd1a040, 1.3)
    lathe(k.gloss, [[0, 0], [0.2, 0], [0.22, 0.02], [0.05, 0.06], [0.04, 1.2], [0, 1.2]], 0xd6a040, 9.6, 0, -6.6, 20); mesh(k.matte, new T.PlaneGeometry(1.1, 0.75), maroon, 10.1, 1.9, -6.6); k.pot(-11.8, -7.6, 1.6); k.pot(11.8, -7.6, 1.6)
    return { key: 3.1, lamp: [0xffc684, 32, 0, 3.6, -3], sky: 0xffecd4, ground: 0x96664e, ambient: 1.05, fill: 0.75 }
  },
  hall(k, r) { // Old Main: wood, maroon carpet and people nobody has heard of
    k.shell({ floor: looks.carpet(), wall: looks.sage(), hero: looks.sage(), low: looks.panel(), lowH: 1.5, H: 4.8, trim: 0xf6ecd8 })
    for (const z of [-3.4, 3]) { k.window(3, z, 1.55, 2.6, 2.7); k.window(1, z, 1.55, 2.6, 2.7) }
    k.window(0, -4.4, 1.55, 2.2, 2.7); k.window(0, 4.4, 1.55, 2.2, 2.7)
    const face = (bg, skin, hair, name, why) => poster(512, 640, bg, [[name, 545, 50, '#ffdf9a'], [why, 604, 42]], (c) => { c.fillStyle = '#2b2436'; c.beginPath(); c.ellipse(256, 480, 170, 150, 0, Math.PI, 0); c.fill(); c.fillStyle = '#f3e6cf'; c.beginPath(); c.moveTo(216, 336); c.lineTo(256, 440); c.lineTo(296, 336); c.fill(); c.fillStyle = skin; c.beginPath(); c.ellipse(256, 236, 84, 104, 0, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.ellipse(256, 168, 96, 62, 0, Math.PI, 0); c.fill(); c.beginPath(); c.ellipse(256, 292, 58, 28, 0, 0, Math.PI); c.fill(); c.fillStyle = '#2a1a16'; for (const x of [224, 288]) { c.beginPath(); c.arc(x, 226, 9, 0, 7); c.fill(); c.fillRect(x - 20, 198, 40, 8) } c.fillStyle = '#1e1c2e'; c.fillRect(0, 482, 512, 158) })
    k.frame(0, 0, 1.75, 1.9, 2.4, face('#5b3a35', '#d9a47c', '#e9e2d6', 'ELMER P. THISTLE', 'invented the reply-all'), gold, 0.2)
    k.frame(3, -0.2, 1.75, 1.5, 1.9, face('#2f4f4c', '#a8704a', '#3a2620', 'DORIS VANCE', 'found parking, 1931'), gold, 0.2); k.frame(1, -0.2, 1.75, 1.5, 1.9, face('#4a3560', '#e2b48e', '#8a4a2a', 'HAL QUIMBY', 'never found parking'), gold, 0.2)
    for (const [x, z] of [[-5, -1.4], [5, -1.4], [-5, 2.4], [5, 2.4]]) k.lamp(x, z, 2.5, 0x2f6f4c, 1.2)
    k.rug(0, 0.6, 3.4, 8); k.pot(-10.3, -7.3, 1.7, 'fern', 0xd6a040); k.pot(10.3, -7.3, 1.7, 'fern', 0xd6a040)
    return { key: 3.2, lamp: [0xffc27a, 28, 0, 3.2, -2.6], sky: 0xfff0d8, ground: 0x96604a, ambient: 1, fill: 0.7 }
  },
  lab(k, r) { // Noble Science Library
    k.shell({ floor: looks.grey(), wall: looks.white(), hero: looks.teal(), H: 4.2, low: looks.pale(), lowH: 0.9 })
    k.window(3, 2.4, 1, 3.6, 2.5); k.window(3, -2.4, 1, 3.6, 2.5); k.window(1, 0, 1, 7, 2.5)
    k.frame(0, 0, 2.2, 5.2, 1.1, poster(1024, 216, '#173b4a', [['QUIET ZONE', 110, 104, '#ffcf5a'], ['silent crying permitted', 184, 52]]), cream, 0.35)
    k.frame(0, 0, 0.95, 1, 1.05, poster(400, 420, '#c2456f', [['Ah', 200, 180], ['the element', 285, 44], ['of surprise', 335, 44]]), cream)
    for (const x of [-5, 5]) for (const z of [-1.8, 1, 3.8]) k.lamp(x, z, 2.5, 0xf1dfc0, 1.1)
    const atom = group(k.gloss, 9.6, 1.2, -5.6) // a model atom taller than most freshmen
    ball(atom, 0, 0.6, 0, 0.2, 0.2, 0.2, maroon); for (let j = 0; j < 3; j++) { const t = mesh(atom, new T.TorusGeometry(0.75, 0.018, 8, 48), gold, 0, 0.6, 0); t.rotation.set(1.2, 0, (j * Math.PI) / 3); ball(atom, Math.cos(j * 2.1) * 0.74, 0.6 + Math.sin(j * 2.1) * 0.5, 0.2, 0.06, 0.06, 0.06, 0x35b0c0) } cyl(k.matte, 9.6, 0.6, -5.6, 0.4, 0.5, 1.2, cream, 24)
    k.pot(-10.3, 6.9, 1.7); k.pot(10.2, 6.9, 1.6, 'grass', 0x2b7f7b)
    return { key: 3, lamp: [0xffe0b4, 26, 0, 3, -2.4], sky: 0xf4f2ea, ground: 0x7f8488, ambient: 1.12, fill: 0.8 }
  },
  workshop(k, r) {
    k.shell({ floor: looks.slate(), wall: looks.pale(), hero: looks.brick(), H: 4.8, trim: 0x3f6f8c, ceiling: 0x8a8580, beams: 4 })
    for (const z of [-3.4, 2.4]) k.window(3, z, 1.4, 4, 2.6, 0x3f6f8c)
    k.window(1, 0, 1.4, 6.4, 2.6, 0x3f6f8c)
    k.frame(0, 0, 2.7, 4.6, 1.3, poster(1024, 290, '#ffb629', [['DAYS SINCE LAST', 100, 78, '#3b2a26'], ['SMALL FIRE: 0', 220, 112, '#8c1d40']]), iron, 0.3)
    for (const x of [-5.4, 5.4]) { block(k.matte, x, 1.4, -k.D + 0.06, 3.8, 1.7, 0.06, 0xd2a26a, 0.02); for (let j = 0; j < 12; j++) { const q = x - 1.6 + (j % 6) * 0.62, y = 2.75 - Math.floor(j / 6) * 0.8; rod(k.gloss, [q, y, -k.D + 0.13], [q + 0.02, y - 0.42, -k.D + 0.13], 0.024, [steel, 0xe5963a, 0xb8323f, 0x1f7f9a][j % 4]); block(k.gloss, q, y - 0.06, -k.D + 0.13, 0.2, 0.09, 0.06, [0x3a3f4c, steel][j % 2], 0.02) } }
    for (const [x, z] of [[-4.4, -4.2], [4.4, -4.2], [-5.4, 0.2], [5.4, 0.2], [-5.4, 4]]) k.lamp(x, z, 2.7, 0xe5963a, 1.15)
    rod(k.gloss, [-k.W, 4.2, -5], [k.W, 4.2, -5], 0.13, 0xc9764f); rod(k.gloss, [-k.W, 4.3, 3], [k.W, 4.3, 3], 0.1, 0x3f8f9a)
    for (let j = 0; j < 4; j++) cyl(k.gloss, 10.6, 0.45, -5.6 + j * 0.8, 0.3, 0.3, 0.9, [0xe5963a, 0x3a6fa0, 0xb8323f, 0x4f8a3f][j], 22)
    return { key: 3, lamp: [0xffcf94, 30, 0, 3.4, -2.6], sky: 0xf8efe2, ground: 0x8f7a6c, ambient: 1.05, fill: 0.8 }
  },
  dorm(k, r) {
    k.shell({ floor: oakFloor(), wall: looks.sage(), hero: looks.pale(), H: 3.3 })
    k.window(0, 0, 0.95, 2.4, 1.7)
    k.frame(3, 2.2, 1.3, 1.1, 1.5, poster(384, 520, '#d9822b', [['LAUNDRY', 110, 66], ['DAY', 180, 66], ['is a state', 300, 46], ['of mind', 350, 46]])); k.frame(1, -2.2, 1.3, 1.1, 1.5, poster(384, 520, '#5b3b8c', [['ROOMMATE', 100, 56], ['AGREEMENT', 160, 56], ['1. No.', 280, 54, '#ffcf5a'], ['2. Kyle, no.', 350, 50, '#ffcf5a']]))
    k.frame(0, -4.6, 1.35, 1.3, 1.3, poster(400, 400, '#1f7f9a', [['SLEEP', 190, 96], ['coming soon', 260, 46, '#ffcf5a']])); k.frame(0, 4.6, 1.35, 1.3, 1.3, poster(400, 400, '#c2456f', [['C’s GET', 170, 80], ['DEGREES', 260, 80, '#ffdf9a']]))
    k.festoon([-k.W, 3, -4.4], [k.W, 3, -4.4], 0.35, 20); k.festoon([-k.W, 3, -4.4], [-k.W + 0.3, 3, 4.4], 0.3, 14)
    k.rug(0, 0.4, 3, 4); block(k.gloss, 6.6, 0, 4.2, 0.62, 0.9, 0.6, 0x35424c, 0.05); block(k.gloss, 6.6, 0.9, 4.2, 0.52, 0.32, 0.4, 0xdfe5e8, 0.04)
    for (let j = 0; j < 16; j++) block(k.matte, -6.4 + r() * 0.9, 0.02 + j * 0.03, 5 + r() * 0.7, 0.42, 0.09, 0.32, [0xc2456f, 0x3a4f8c, cream, gold, 0x1f7f7a][j % 5], 0.06).rotation.set(r() * 0.5, r() * 3, r() * 0.5)
    k.pot(0, -5.7, 0.8, 'agave', 0x2b7f7b)
    return { key: 2.6, lamp: [0xffba70, 16, 0, 2.5, -1], sky: 0xfff0da, ground: 0x9a7452, ambient: 1.05, fill: 0.7 }
  },
}
const tube = new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.75, 1.5) })
function dance(k, x, z, nx, nz, s = 0.84) {
  const inst = new T.InstancedMesh(new T.BoxGeometry(s * 0.95, 0.03, s * 0.95), new T.MeshBasicMaterial({ color: 0xffffff }), nx * nz), m = new T.Matrix4(), c = new T.Color()
  for (let i = 0; i < nx * nz; i++) { inst.setMatrixAt(i, m.setPosition(x + ((i % nx) - (nx - 1) / 2) * s, 0.012, z + (Math.floor(i / nx) - (nz - 1) / 2) * s)); inst.setColorAt(i, c.set(0x222222)) }
  k.root.add(inst)
  block(k.matte, x, 0, z, nx * s + 0.16, 0.02, nz * s + 0.16, iron, 0.03)
  let was = -1
  k.ticks.push((t) => {
    const beat = Math.floor(t * 2.1)
    if (beat === was) return
    was = beat
    for (let i = 0; i < nx * nz; i++) inst.setColorAt(i, c.setHSL(((beat * 0.13 + ((i * 7 + beat * 3) % 11) / 11) % 1), 0.85, ((i + beat) % 2 ? 0.42 : 0.14)))
    inst.instanceColor.needsUpdate = true
  })
}
function disco(k, x, y, z) {
  const b = mesh(k.root, new T.IcosahedronGeometry(0.34, 3), new T.MeshStandardMaterial({ color: 0xf4f0ff, metalness: 0.95, roughness: 0.16, flatShading: true, emissive: 0x55408a }), x, y, z)
  rod(k.matte, [x, y + 0.3, z], [x, k.H, z], 0.01, iron)
  k.ticks.push((t) => (b.rotation.y = t * 0.7))
}
// The sun reaches a room through tall panes above the camera. These plates are never seen; they only cast shadows.
export function sunWindow(scale = 1) {
  const o = new T.Group(), hidden = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), plate = (x, z, w, d) => mesh(o, new T.BoxGeometry(w, 0.1, d), hidden, x, 0, z)
  const w = 7.6, d = 5.4
  plate(-20 - w / 2, 0, 40, 80); plate(20 + w / 2, 0, 40, 80); plate(0, -20 - d / 2, w, 40); plate(0, 20 + d / 2, w, 40)
  for (const x of [-1.27, 1.27]) plate(x, 0, 0.55, d)
  for (const x of [-2.6, 0, 2.6]) plate(x, 0, 0.12, d)
  for (const z of [-0.9, 0.9]) plate(0, z, w, 0.14)
  for (const m of o.children) m.receiveShadow = false
  o.position.copy(SUN).multiplyScalar(7 / SUN.y).add(V(-0.6, 0, -0.4)).multiplyScalar(scale)
  o.scale.setScalar(scale)
  return o
}
export const SUN = new T.Vector3(-22, 30, 13)
// Hayden's reading room is built elsewhere and borrows the light.
export const hush = { key: 2.7, lamp: [0xffd6a0, 22, 0, 2.6, -1], sky: 0xf8efe0, ground: 0xa0887a, ambient: 1.05, fill: 0.75 }
const notices = [
  [['#1f7f9a', ['LOST:', 76, '#ffcf5a'], ['one AirPod', 60], ['and all hope', 60]], ['#c2456f', ['FOUND:', 76, '#ffcf5a'], ['a second', 60], ['AirPod. Not yours.', 50]]],
  [['#d9822b', ['STUDY GROUP', 70], ['0 studied', 60], ['11 snacked', 60]], ['#5b3b8c', ['FREE COUCH', 70, '#ffcf5a'], ['you carry it', 60], ['(all of it)', 50]]],
  [['#4f8a3f', ['SCOOTER', 76], ['for sale. Brakes', 54], ['“mostly”', 60, '#ffcf5a']], ['#8c1d40', ['8 AM CLASS?', 70, '#ffcf5a'], ['Bold of you.', 56], ['Truly bold.', 56]]],
  [['#173b4a', ['PARKING', 80, '#ffcf5a'], ['is a feeling,', 56], ['not a place.', 56]], ['#c1561a', ['IT IS 112°', 76], ['Tuition covers', 54], ['the oven.', 60]]],
]
function build(plan) {
  const root = group(null), k = set(root, plan), mood = sets[plan](k, rng(plan.length * 31))
  // The way out, on the wall behind you, between two posters.
  const way = k.on(2, 0, 0, 0.02), doors = group(k.matte), shine = group(k.gloss)
  for (const g of [doors, shine]) { g.position.copy(way.position); g.rotation.copy(way.rotation) }
  block(doors, 0, 0, 0.03, 2.5, 2.55, 0.1, cream, 0.03)
  for (const s of [-1, 1]) { block(doors, s * 0.55, 0.04, 0.09, 1.04, 2.36, 0.07, maroon, 0.03); block(shine, s * 0.55, 1.2, 0.13, 0.5, 0.86, 0.02, 0xbfe0ea, 0.05); rod(shine, [s * 0.16, 0.85, 0.19], [s * 0.16, 1.35, 0.19], 0.022, gold) }
  block(doors, 0, 2.68, 0.08, 1, 0.34, 0.12, dark, 0.03)
  screen(k.glow, 0, 2.85, k.D - 0.17, 0.92, 0.27, poster(256, 76, '#1c3b2c', [['EXIT', 58, 58, '#8dffc4']]), 1.5).rotation.y = Math.PI
  const pair = notices[Object.keys(plans).indexOf(plan) % notices.length]
  pair.forEach(([bg, ...lines], i) => k.frame(2, (i ? 1 : -1) * k.W * 0.52, 1.35, 2.1, 1.5, poster(560, 400, bg, lines.map(([t, s, c], j) => [t, 110 + j * 92, s, c])), i % 2 ? iron : wood))
  const style = { cafe: { seat: [0xb8323f, 0x1f7f7a, 0xe5963a], cloth: 0xc9683a }, dining: { top: 0xd9a869, seat: maroon, face: 0x2f6f73, stripe: gold }, pizza: { face: 0x8f2f2a, stripe: 0xf3e6cf, seat: 0xb8323f }, taco: { face: 0xe5963a, stripe: 0xc2456f, seat: [0xff5d8f, 0x1fa6a0, 0xffb629] }, tavern: { seat: 0x7a2440, top: 0x7a4326 }, hall: { top: 0x8f5530, seat: 0x7a4326 }, dorm: { cloth: 0x3a6fa0 }, party: { cloth: 0x7a4fc0, seat: [0xff5d8f, 0x35b0c0, gold] } }[plan] || {}
  plans[plan].items.forEach(([kind, x, z, turn = 0], i) => {
    const at = () => turned(null, x, z, (-turn * Math.PI) / 2), g = at()
    k.matte.add(g)
    // Every piece may add shiny parts and lit parts beside its plain ones.
    g.gloss = at(); g.lit = at()
    k.gloss.add(g.gloss); k.glow.add(g.lit)
    makers[kind](g, k, i, style)
  })
  k.finish()
  root.add(sunWindow())
  return { root, mood, frame(t, day) { k.daylight(day); for (const f of k.ticks) f(t) } }
}
export function roomStage(scene) {
  const made = new Map()
  let shown = null
  return {
    // Shows the room for a zone, or hides the last one when there is none.
    show(zone) {
      const plan = zone ? planOf(zone) : null
      if (plan && !made.has(plan)) { made.set(plan, build(plan)); scene.add(made.get(plan).root) }
      const next = plan ? made.get(plan) : null
      if (shown && shown !== next) shown.root.visible = false
      shown = next
      if (shown) shown.root.visible = true
      return shown
    },
  }
}
