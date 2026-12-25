// The rooftop at dusk. Everything sits on its own deck and never touches campus geometry.
// The far wall (-z) is the view a thrower looks at, so the best things live there.
import * as T from 'three'
import { texture, mesh, group, rod, ball, cyl, bake } from '../../geometry.js'
import { materials, finish } from '../../materials.js'
import { rng } from '../../../core/config.js'
import { slab } from './cups.js'
const own = (g) => ((g.userData.own = true), g)
export const DECK = { w: 9.6, d: 10.4, wall: 0.86 }
const V = (...a) => new T.Vector3(...a)
const lathe = (o, pts, col, x, y, z, n = 28) => mesh(o, own(new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), n)), col, x, y, z)
const block = (o, x, y, z, w, h, d, col, r = 0.03, e = 0.012) => mesh(o, slab(w, h, d, r, e), col, x, y + h / 2, z)

function planks() {
  const map = texture(1024, 1024, (c, W, H) => {
    const r = rng(12), n = 9, w = W / n
    for (let i = 0; i < n; i++) {
      let y = -r() * 500
      while (y < H) {
        const len = 420 + r() * 420, k = r()
        c.fillStyle = `hsl(${20 + k * 9},${27 + r() * 11}%,${27 + k * 11}%)`
        c.fillRect(i * w, y, w, len)
        for (let j = 0; j < 46; j++) {
          c.strokeStyle = r() > 0.5 ? '#1d0f0b2e' : '#ffd9a81a'
          c.lineWidth = 0.6 + r() * 1.6
          const x = i * w + r() * w
          c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + r() * 8 - 4, y + len * 0.3, x + r() * 8 - 4, y + len * 0.7, x, y + len); c.stroke()
        }
        if (r() > 0.4) { c.fillStyle = '#1a0c0866'; c.beginPath(); c.ellipse(i * w + w * (0.25 + r() * 0.5), y + r() * len, 5, 11, 0, 0, 7); c.fill() }
        c.fillStyle = '#0d0607'
        c.fillRect(i * w, y, w, 4)
        c.fillStyle = '#b9a58f'
        for (const x of [0.16, 0.84]) for (const d of [14, len - 12]) { c.beginPath(); c.arc(i * w + w * x, y + d, 3, 0, 7); c.fill() }
        y += len
      }
      c.fillStyle = '#0b0507'
      c.fillRect(i * w, 0, 6, H)
      c.fillStyle = '#ffd9a822'
      c.fillRect(i * w + 6, 0, 3, H)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return map
}
const rugMap = () => texture(768, 1024, (c, W, H) => {
  const cols = ['#f1dfc0', '#b8323f', '#e5963a', '#1f7f7a', '#33234f'], tri = (x, y, s, k, up) => { c.fillStyle = k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y); c.lineTo(x + s / 2, y + (up ? -s : s) * 0.8); c.fill() }
  c.fillStyle = cols[4]; c.fillRect(0, 0, W, H)
  c.fillStyle = cols[1]; c.fillRect(26, 26, W - 52, H - 52)
  c.fillStyle = cols[4]; c.fillRect(96, 96, W - 192, H - 192)
  for (let x = 32; x < W - 60; x += 64) for (const y of [90, H - 34]) tri(x, y, 60, cols[0], true)
  for (let y = 100; y < H - 120; y += 64) for (const x of [30, W - 92]) { c.save(); c.translate(x + 30, y + 30); c.rotate(Math.PI / 2); tri(-30, 24, 60, cols[0], true); c.restore() }
  for (let y = 190; y < H - 100; y += 160) for (let x = 192; x < W - 100; x += 128) {
    for (const [s, k] of [[78, cols[2]], [56, cols[1]], [36, cols[3]], [16, cols[0]]]) { c.fillStyle = k; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.8, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.8, y); c.fill() }
  }
  const r = rng(4)
  for (let i = 0; i < 26000; i++) { c.fillStyle = r() > 0.5 ? '#ffffff12' : '#00000022'; c.fillRect(r() * W, r() * H, 1.5, 4) }
})
const board = (w, h, lines, tint = '#f6ead2') => texture(w, h, (c) => {
  c.fillStyle = '#20302c'; c.fillRect(0, 0, w, h)
  const r = rng(lines.length * 9)
  for (let i = 0; i < 70; i++) { c.strokeStyle = '#ffffff0b'; c.lineWidth = 14; c.beginPath(); c.moveTo(r() * w, r() * h); c.lineTo(r() * w, r() * h); c.stroke() }
  c.textAlign = 'center'
  lines.forEach(([text, y, size, col]) => { c.fillStyle = col || tint; c.font = `italic 700 ${size}px "Chalkboard SE","Comic Sans MS","Segoe Print",cursive`; c.fillText(text, w / 2, y, w - 50) })
})
// Neon is drawn twice: a wide soft halo, then a hot thin tube.
function neon(o, x, y, z, w, h, power, draw) {
  const W = 1280, H = Math.round((W * h) / w)
  const map = texture(W, H, (c) => {
    c.lineCap = c.lineJoin = 'round'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [wide, blur, a, hot] of [[16, 60, 0.7, 0], [13, 26, 0.9, 0], [11, 6, 1, 0], [4.5, 2, 1, 1]]) {
      c.globalAlpha = a
      c.lineWidth = wide
      draw(c, (col) => { c.shadowBlur = blur; c.shadowColor = col; c.strokeStyle = hot ? '#fff8f2' : col }, W, H)
    }
  })
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })
  mat.color.setScalar(power)
  const m = mesh(o, own(new T.PlaneGeometry(w, h)), mat, x, y, z)
  m.castShadow = m.receiveShadow = false
  m.renderOrder = 4
  return mat
}
function leaf(len, wide, bend, fold = 0.35) {
  const n = 7, v = [], ix = []
  for (let i = 0; i <= n; i++) {
    const k = i / n, w = wide * Math.sin(Math.PI * Math.min(1, 0.18 + k * 0.82)) * (1 - k * 0.35), y = len * k * (1 - bend * k * 0.35), z = len * bend * k * k
    v.push(-w, y, z + w * fold, 0, y, z, w, y, z + w * fold)
    if (i) { const a = i * 3; ix.push(a - 3, a, a - 2, a - 2, a, a + 1, a - 2, a + 1, a - 1, a - 1, a + 1, a + 2) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return own(g)
}
function greenery(root, spots) {
  const r = rng(31), kinds = { agave: [leaf(0.62, 0.055, 0.55), 34], grass: [leaf(0.95, 0.009, 0.9, 0.1), 60], fern: [leaf(0.5, 0.05, 1.1), 26] }, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color()
  for (const [name, [geo, n]] of Object.entries(kinds)) {
    const here = spots.filter((s) => s[3] === name)
    if (!here.length) continue
    const mat = new T.MeshStandardMaterial({ roughness: 0.55, side: T.DoubleSide }), inst = new T.InstancedMesh(geo, mat, here.length * n)
    let i = 0
    for (const [x, y, z, , size] of here) for (let k = 0; k < n; k++) {
      const ring = k / n, tilt = name === 'agave' ? 0.12 + (1 - ring) * 1.05 : 0.08 + r() * 0.62, a = k * 2.399 + r() * 0.3, s = size * (name === 'agave' ? 0.62 + (1 - ring) * 0.45 : 0.6 + r() * 0.6)
      m.compose(V(x + Math.sin(a) * 0.03, y, z + Math.cos(a) * 0.03), q.setFromEuler(e.set(tilt, a, 0, 'YXZ')), V(s, s, s))
      inst.setMatrixAt(i, m)
      name === 'agave' ? c.setHSL(0.42 + r() * 0.03, 0.27, 0.3 + r() * 0.14) : name === 'grass' ? c.setHSL(0.1 + r() * 0.05, 0.5, 0.4 + r() * 0.18) : c.setHSL(0.3 + r() * 0.05, 0.42, 0.2 + r() * 0.13)
      inst.setColorAt(i++, c)
    }
    inst.castShadow = inst.receiveShadow = true
    inst.frustumCulled = false
    root.add(inst)
  }
}
export function patio(root) {
  const { w, d, wall } = DECK, X = w / 2, Z = d / 2, m = materials()
  // Floor, walls and the building they stand on.
  const shell = group(root)
  for (const k of [-1, 1]) {
    mesh(shell, own(new T.BoxGeometry(w + 0.5, wall, 0.25)), m.clay, 0, wall / 2, k * (Z + 0.125))
    mesh(shell, own(new T.BoxGeometry(0.25, wall, d)), m.clay, k * (X + 0.125), wall / 2, 0)
    mesh(shell, own(new T.BoxGeometry(w + 0.5, 16, 0.3)), m.clay, 0, -8.1, k * (Z + 0.1))
    mesh(shell, own(new T.BoxGeometry(0.3, 16, d + 0.4)), m.clay, k * (X + 0.1), -8.1, 0)
  }
  finish(shell)
  const map = planks()
  map.repeat.set(w / 1.7, d / 1.7)
  const floor = mesh(root, own(new T.PlaneGeometry(w, d)), new T.MeshStandardMaterial({ map, roughness: 0.62, envMapIntensity: 1.3 }), 0, 0, 0)
  floor.rotation.x = -Math.PI / 2
  floor.castShadow = false
  const rug = mesh(root, own(new T.PlaneGeometry(3.5, 4.9)), new T.MeshStandardMaterial({ map: rugMap(), roughness: 0.97 }), 0, 0.007, 0)
  rug.rotation.x = -Math.PI / 2
  rug.castShadow = false

  const matte = group(root), gloss = group(root)
  // Stone cap, corner posts and the festoon wires between them.
  const cap = 0xcdb79a, iron = 0x24232d
  for (const k of [-1, 1]) {
    mesh(matte, slab(w + 0.7, 0.075, 0.4, 0.03, 0.018), cap, 0, wall + 0.075, k * (Z + 0.125))
    mesh(matte, slab(0.4, 0.075, d + 0.3, 0.03, 0.018), cap, k * (X + 0.125), wall + 0.076, 0)
  }
  const tall = 3.35, posts = [[-X + 0.12, -Z + 0.12], [X - 0.12, -Z + 0.12], [-X + 0.12, Z - 0.12], [X - 0.12, Z - 0.12], [0, -Z + 0.12], [-X + 0.12, 0], [X - 0.12, 0]]
  for (const [x, z] of posts) {
    cyl(matte, x, tall / 2, z, 0.032, 0.045, tall, iron, 14)
    cyl(matte, x, 0.05, z, 0.075, 0.1, 0.1, iron, 14)
    ball(matte, x, tall + 0.02, z, 0.055, 0.055, 0.055, 0xc08a3e)
  }
  const bulbs = []
  for (const [a, b, sag] of [[0, 4, 0.42], [4, 1, 0.42], [0, 5, 0.42], [5, 2, 0.42], [1, 6, 0.42], [6, 3, 0.42], [5, 4, 0.55], [4, 6, 0.55], [5, 6, 0.75], [2, 6, 0.9]]) {
    const [ax, az] = posts[a], [bx, bz] = posts[b], at = (k) => V(ax + (bx - ax) * k, tall - 0.06 - sag * 4 * k * (1 - k), az + (bz - az) * k)
    const pts = Array.from({ length: 13 }, (_, i) => at(i / 12)), long = Math.hypot(ax - bx, az - bz), n = Math.round(long / 0.62)
    mesh(matte, own(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.007, 5)), 0x15131c, 0, 0, 0)
    for (let i = 1; i < n; i++) bulbs.push(at(i / n))
  }
  for (const p of bulbs) cyl(matte, p.x, p.y - 0.035, p.z, 0.017, 0.02, 0.06, 0x15131c, 8)
  const glass = new T.InstancedMesh(own(new T.SphereGeometry(0.043, 12, 9)), new T.MeshBasicMaterial({ color: 0xffffff }), bulbs.length), M = new T.Matrix4(), C = new T.Color()
  bulbs.forEach((p, i) => { glass.setMatrixAt(i, M.makeScale(1, 1.22, 1).setPosition(p.x, p.y - 0.105, p.z)); glass.setColorAt(i, C.setRGB(3.6, 2.1, 0.86)) })
  glass.frustumCulled = false
  root.add(glass)
  const halo = texture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, '#ffffff77'); g.addColorStop(0.5, '#ffffff18'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
  const shine = new T.Points(own(new T.BufferGeometry().setFromPoints(bulbs.map((p) => V(p.x, p.y - 0.105, p.z)))), new T.PointsMaterial({ map: halo, size: 0.62, color: new T.Color(0.95, 0.52, 0.2), transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  shine.renderOrder = 5
  root.add(shine)

  // Neon on a steel frame, and it answers the only question anyone asks here.
  const sx = -2.35, sz = -Z + 0.3
  for (const k of [-1, 1]) {
    rod(matte, [sx + k * 1.12, 0, sz - 0.05], [sx + k * 1.12, 2.92, sz - 0.05], 0.026, iron)
    rod(matte, [sx + k * 1.12, 0, sz + 0.42], [sx + k * 1.12, 1.5, sz - 0.05], 0.016, iron)
  }
  mesh(matte, slab(2.5, 0.05, 1.3, 0.09, 0.012), 0x191522, sx, 2.27, sz - 0.075).rotation.x = Math.PI / 2
  for (const y of [1.68, 2.86]) rod(matte, [sx - 1.14, y, sz - 0.06], [sx + 1.14, y, sz - 0.06], 0.02, iron)
  const pink = neon(root, sx, 2.27, sz - 0.028, 2.44, 1.24, 1.9, (c, ink, W, H) => {
    ink('#ff3f8e')
    c.font = 'italic 700 172px "Brush Script MT","Snell Roundhand","Segoe Script",cursive'
    c.strokeText('Soup of the day:', W * 0.52, H * 0.23, W * 0.9)
    ink('#3ff0dc')
    c.font = '900 300px "Arial Rounded MT Bold","Trebuchet MS",Arial,sans-serif'
    c.strokeText('YES', W * 0.63, H * 0.68)
    ink('#ffb03a')
    const x = W * 0.21, y = H * 0.66
    c.beginPath(); c.moveTo(x - 135, y); c.lineTo(x + 135, y); c.bezierCurveTo(x + 120, y + 135, x + 60, y + 160, x, y + 160); c.bezierCurveTo(x - 60, y + 160, x - 120, y + 135, x - 135, y); c.stroke()
    ink('#ff3f8e')
    for (const k of [-62, 0, 62]) { c.beginPath(); c.moveTo(x + k, y - 34); c.bezierCurveTo(x + k - 34, y - 68, x + k + 34, y - 100, x + k, y - 138); c.stroke() }
  })

  // The kitchen corner: folding table, stock pot, ladle, stacked spare cups.
  const kx = 2.5, kz = -Z + 0.85
  mesh(gloss, slab(1.7, 0.045, 0.7, 0.05, 0.012), 0xd8cdb8, kx, 0.8, kz)
  for (const a of [-1, 1]) for (const b of [-1, 1]) rod(matte, [kx + a * 0.72, 0.76, kz + b * 0.27], [kx + a * 0.76, 0, kz + b * 0.29], 0.02, iron)
  lathe(gloss, [[0, 0], [0.225, 0], [0.24, 0.02], [0.24, 0.33], [0.255, 0.345], [0.25, 0.36], [0.232, 0.352], [0.228, 0.25], [0, 0.25]], 0xb9bec8, kx - 0.32, 0.8, kz)
  for (const k of [-1, 1]) mesh(gloss, own(new T.TorusGeometry(0.05, 0.012, 8, 16)), 0x8d929d, kx - 0.32 + k * 0.265, 1.06, kz)
  rod(gloss, [kx - 0.4, 1.02, kz + 0.02], [kx - 0.16, 1.44, kz - 0.06], 0.011, 0xa9aeb9)
  const soup = mesh(root, own(new T.CircleGeometry(0.229, 28).rotateX(-Math.PI / 2)), new T.MeshStandardMaterial({ color: 0xc1561a, roughness: 0.22, emissive: 0x662206 }), kx - 0.32, 1.1, kz)
  soup.castShadow = false
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7 - i * 2; j++) lathe(gloss, [[0.036, 0], [0.052, 0.12], [0.056, 0.124], [0.052, 0.128]], [0x14a596, 0xf08a1f, 0xf5e2bd][i], kx + 0.26 + i * 0.17, 0.8 + j * 0.022, kz + 0.1, 16)
  // Chalkboard on the wall behind it.
  const sign = (tex, x, y, z, W, H, ry = 0, rx = 0) => {
    const g = group(root, x, y, z)
    g.rotation.set(rx, ry, 0, 'YXZ')
    const face = mesh(g, own(new T.PlaneGeometry(W, H)), new T.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.24 }), 0, 0, 0.012)
    face.castShadow = false
    const f = group(g)
    for (const k of [-1, 1]) {
      rod(f, [k * W / 2, -H / 2 - 0.02, 0], [k * W / 2, H / 2 + 0.02, 0], 0.022, 0x8a5630)
      rod(f, [-W / 2, k * H / 2, 0], [W / 2, k * H / 2, 0], 0.022, 0x8a5630)
    }
    mesh(f, slab(W, 0.02, H, 0.01, 0.005), 0x4a2d1c, 0, 0, -0.012).rotation.x = Math.PI / 2
    own(bake(f).geometry)
    return g
  }
  sign(board(512, 640, [['TODAY', 92, 62, '#ffcf5a'], ['Tomato (allegedly)', 190, 50], ['Green', 264, 50], ['Chef’s special', 356, 54, '#ff8fb4'], ['do not ask', 414, 38, '#9fd8c8'], ['Refills: consequences', 540, 40]]), kx + 0.1, 1.86, -Z + 0.12, 0.92, 1.14)
  sign(board(640, 768, [['HOUSE RULES', 104, 76, '#ffcf5a'], ['1. No leaning', 220, 52], ['2. No blowing on the soup', 300, 52], ['3. Bounces can be swatted', 380, 52], ['4. The Chef is always right', 460, 52], ['5. Gravity is not a refund', 540, 52], ['Days since eruption: 0', 676, 50, '#ff8fb4']]), 3.75, 0.72, 1.9, 0.9, 1.1, -1.1, -0.16)

  // Cooler with the lid up, ice and cans.
  const cx = -3.55, cz = -1.5, cool = group(gloss, cx, 0, cz)
  cool.rotation.y = 0.9
  mesh(cool, slab(0.92, 0.44, 0.52, 0.07, 0.025), 0x1b8f8a, 0, 0.5, 0)
  mesh(cool, slab(0.95, 0.05, 0.55, 0.07, 0.015), 0xf5e6c8, 0, 0.535, 0)
  mesh(cool, slab(0.8, 0.012, 0.4, 0.05, 0.004), 0xbfd6de, 0, 0.541, 0)
  const lid = mesh(cool, slab(0.95, 0.07, 0.55, 0.07, 0.02), 0xf5e6c8, 0, 0.83, -0.31)
  lid.rotation.x = -1.35
  for (const k of [-1, 1]) { rod(cool, [k * 0.5, 0.36, -0.12], [k * 0.5, 0.36, 0.12], 0.014, 0xf5e6c8); for (const j of [-1, 1]) cyl(cool, k * 0.34, 0.03, j * 0.17, 0.035, 0.035, 0.06, 0x24232d) }
  mesh(cool, slab(0.4, 0.012, 0.15, 0.03, 0.004), 0xffb629, 0, 0.33, 0.268).rotation.x = Math.PI / 2
  const r = rng(8), ice = new T.InstancedMesh(own(new T.IcosahedronGeometry(0.035, 0)), new T.MeshPhysicalMaterial({ color: 0xdff2f7, roughness: 0.08, clearcoat: 1, envMapIntensity: 2.4, emissive: 0x24404a, flatShading: true }), 64), Q = new T.Quaternion(), E = new T.Euler()
  const local = V(), put = (x, y, z) => cool.localToWorld(local.set(x, y, z))
  root.updateMatrixWorld(true)
  for (let i = 0; i < 64; i++) { put((r() - 0.5) * 0.76, 0.545 + r() * 0.035, (r() - 0.5) * 0.36); root.worldToLocal(local); ice.setMatrixAt(i, M.compose(local, Q.setFromEuler(E.set(r() * 6, r() * 6, 0)), V(1, 0.8, 1).multiplyScalar(0.7 + r() * 0.6))) }
  root.add(ice)
  for (let i = 0; i < 6; i++) { const a = [0x14a596, 0xff5d8f, 0xffb629][i % 3], g = group(cool, (i - 2.5) * 0.125, 0.555, 0.05 * (i % 2 ? 1 : -1)); g.rotation.set(0.25 * (i % 2 ? 1 : -1), 0, (r() - 0.5) * 0.5); lathe(g, [[0, 0], [0.024, 0], [0.031, 0.012], [0.031, 0.1], [0.025, 0.114], [0.024, 0.11], [0, 0.11]], a, 0, 0, 0, 18) }

  // Benches with cushions along the right, stools, a speaker, lanterns.
  for (const [bx, bz, turn] of [[X - 0.52, -1.6, 0], [-X + 0.52, 2.1, 0]]) {
    const g = group(matte, bx, 0, bz)
    g.rotation.y = turn
    for (let i = 0; i < 4; i++) mesh(g, slab(0.105, 0.035, 2, 0.012, 0.008), 0x7d4c2b, -0.18 + i * 0.12, 0.44, 0)
    for (const z of [-0.8, 0.8]) { block(g, 0, 0.36, z, 0.44, 0.05, 0.08, iron); for (const x of [-0.18, 0.18]) rod(g, [x, 0.36, z], [x * 1.15, 0, z], 0.018, iron) }
    for (const [z, col] of [[-0.62, 0xc2456f], [0.05, 0xe5963a], [0.68, 0x1f7f7a]]) mesh(g, slab(0.44, 0.09, 0.56, 0.08, 0.035), col, 0, 0.53, z)
  }
  const box = group(matte, X - 0.55, 0, 0.55)
  box.rotation.y = -1.1
  block(box, 0, 0.42, 0, 0.42, 0.84, 0.36, 0x1d1a26, 0.05, 0.02)
  for (const [y, s] of [[0.3, 0.15], [0.62, 0.09]]) { mesh(box, own(new T.TorusGeometry(s, 0.018, 8, 26)), 0x6a6478, 0, y, 0.185); const c = ball(box, 0, y, 0.17, s * 0.9, s * 0.9, 0.03, 0x37323f); c.scale.z = 0.03 }
  // Pots and what grows in them.
  const plants = [], pots = [[-X + 0.55, -Z + 0.6, 0.9, 'agave', 0xb9603c], [-0.55, -Z + 0.5, 0.75, 'agave', 0x2b7f7b], [0.45, -Z + 0.5, 0.62, 'grass', 0xb9603c], [1.2, -Z + 0.48, 0.55, 'fern', 0xe0c59a], [X - 0.5, -Z + 0.55, 0.85, 'grass', 0x2b7f7b], [X - 0.6, -3.0, 0.7, 'agave', 0xb9603c], [-X + 0.5, 0.2, 0.75, 'fern', 0xb9603c], [-X + 0.5, -2.9, 0.62, 'grass', 0xe0c59a], [X - 0.55, 3.6, 0.95, 'agave', 0xe0c59a], [-X + 0.6, 4.2, 0.9, 'grass', 0x2b7f7b], [2.2, Z - 0.5, 0.8, 'fern', 0xb9603c], [-1.8, Z - 0.5, 0.85, 'agave', 0xe0c59a]]
  for (const [x, z, s, kind, col] of pots) {
    lathe(matte, [[0, 0], [0.17, 0], [0.19, 0.02], [0.25, 0.28], [0.262, 0.33], [0.285, 0.345], [0.29, 0.39], [0.275, 0.405], [0.25, 0.395], [0.245, 0.35], [0, 0.35]].map(([a, b]) => [a * s, b * s]), col, x, 0, z)
    cyl(matte, x, 0.353 * s, z, 0.24 * s, 0.24 * s, 0.01, 0x3a251b, 20)
    plants.push([x, 0.35 * s, z, kind, s])
  }
  greenery(root, plants)
  // Paper lanterns glowing along the wall.
  const lamps = [-3.6, -1.35, 0.95, 3.7].map((x) => [x, -Z - 0.1]).concat([-3.4, -1.1, 1.3, 3.4].flatMap((z) => [[-X - 0.1, z], [X + 0.1, z]]))
  for (const [x, z] of lamps) { mesh(matte, slab(0.17, 0.02, 0.17, 0.02, 0.006), iron, x, wall + 0.1, z); mesh(matte, slab(0.17, 0.025, 0.17, 0.02, 0.006), iron, x, wall + 0.34, z); for (const a of [-1, 1]) for (const b of [-1, 1]) rod(matte, [x + a * 0.07, wall + 0.09, z + b * 0.07], [x + a * 0.07, wall + 0.33, z + b * 0.07], 0.006, iron, 0.006, 5) }
  const flame = new T.InstancedMesh(own(new T.CylinderGeometry(0.045, 0.045, 0.13, 12)), new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.15, 0.38) }), lamps.length)
  lamps.forEach(([x, z], i) => flame.setMatrixAt(i, M.identity().setPosition(x, wall + 0.17, z)))
  root.add(flame)
  const near = new T.Points(own(new T.BufferGeometry().setFromPoints(lamps.map(([x, z]) => V(x, wall + 0.2, z)))), new T.PointsMaterial({ map: halo, size: 0.75, color: new T.Color(0.6, 0.27, 0.08), transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  root.add(near)

  own(bake(matte, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide })).geometry)
  own(bake(gloss, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.08, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.8, side: T.DoubleSide })).geometry)
  // Two real lights: warm bulbs over the table, and the sign.
  const warm = new T.PointLight(0xffb469, 15, 9, 1.7), rose = new T.PointLight(0xff4d92, 7, 7, 1.8)
  warm.position.set(0.25, 2.75, 0.2)
  rose.position.set(sx + 0.3, 2.2, sz + 0.7)
  root.add(warm, rose)
  let wait = 0
  return {
    pot: [kx - 0.32, 1.12, kz],
    frame(t, dt, fx) {
      const buzz = Math.sin(t * 47) * Math.sin(t * 3.1) > 0.93 || (t % 11 < 0.5 && Math.sin(t * 60) > 0.2) ? 0.55 : 1
      pink.color.setScalar(1.9 * buzz)
      rose.intensity = 7 * buzz
      wait -= dt
      if (wait < 0) { wait = 0.11; fx.steam(kx - 0.32, 1.12, kz, 2) }
    },
    lights: { warm, rose },
  }
}
