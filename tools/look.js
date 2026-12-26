// Draws campus buildings to a PNG without a browser, in a few seconds, to compare them with photographs.
//   node tools/look.js OUT.png NAMES EYE AIM [key=value ...]
// NAMES  regular expression for building names in client/three/places/campus, or a module file with build()
// EYE    x,z,h   camera in map units, h in metres above the ground
// AIM    x,z,h   the point it looks at
// fov=40 vertical degrees, size=1200x800, hour=14, near=60 (also draw every campus building this close, 0 for none)
// lens=yaw,pitch,roll,f,sx,sy replaces AIM's direction with a fitted camera (radians; f and shift in picture heights)
//   node tools/look.js VIEWS.json   draws many: [{ "out", "names", "eye", "aim", "fov", "size", ... }], values as above
// Colours are averages of the painted textures, with sun, shadow and a plain sky. Trees and people are left out.
import { deflateSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const [first, names, eye, aim, ...rest] = process.argv.slice(2), nums = (s) => s.split(',').map(Number)
if (!aim && !/\.json$/.test(first ?? '')) { console.log('node tools/look.js OUT.png NAMES x,z,h x,z,h [fov=40 size=1200x800 hour=14 near=60 lens=...]'); process.exit(1) }
const views = aim ? [{ out: first, names, eye, aim, ...Object.fromEntries(rest.map((s) => s.split('='))) }] : JSON.parse(readFileSync(first, 'utf8'))

// A canvas that swallows every call is enough to load the texture code.
const pen = new Proxy({}, {
  get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : /^create.*(Gradient|Pattern)$/.test(k) ? () => ({ addColorStop() {} })
    : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : () => {},
  set: (t, k, v) => { t[k] = v; return true },
})
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => pen, addEventListener() {} })
globalThis.document = { createElement: canvas, createElementNS: canvas, addEventListener() {} }
globalThis.self = globalThis
globalThis.window ??= globalThis

const T = await import('three'), { Campus } = await import('../client/three/places/campus/kit.js'), { buildings } = await import('../client/three/places/campus/index.js')
const { find } = await import('../client/three/places/halls-kit.js'), { elevation } = await import('../client/geo/navigation.js'), { coverAt, onPath } = await import('../client/geo/cartography.js')
const flat = { glass: 0x6d8794, lit: 0xffe0a0, concrete: 0xc9c0b2, brick: 0xb8694a, clay: 0xb8694a, rock: 0xa58a70 }, stock = {}
const m = new Proxy(stock, { get: (t, k) => (t[k] ??= Object.assign(new T.MeshStandardMaterial({ color: flat[k] ?? 0xcccccc }), { name: String(k) })) })
const lin = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b] }, soil = [0xc0a184, 0x6f8a4a, 0x9a7c5c, 0xb8a078, 0xb58a78, 0xcfc6b6].map(lin), walk = lin(0xcbbfae), levels = new Map(), covers = new Map()
const level = (x, z) => { const k = x * 1e4 + z; if (!levels.has(k)) levels.set(k, elevation(x, z)); return levels.get(k) }
const covering = (x, z) => { const k = x * 1e4 + z; if (!covers.has(k)) { const c = coverAt(x, z); covers.set(k, c < 1 && onPath(x, z) ? walk : soil[c] ?? soil[0]) } return covers.get(k) }
for (const v of views) await draw(v)

async function draw({ out, names, eye: eyeText, aim: aimText, ...opt }) {
const [W0, H0] = (opt.size ?? '1200x800').split('x').map(Number), fov = +(opt.fov ?? 40), hour = +(opt.hour ?? 14), near = +(opt.near ?? 60)
const root = new T.Group(), eye = nums(eyeText), aim = nums(aimText), report = []
if (/\.js$/.test(names)) { const M = await import(pathToFileURL(process.cwd() + '/' + names).href); M.build(root, { elevation, m }) } else {
  const want = new RegExp(names, 'i')
  for (const b of buildings) {
    const rows = Object.fromEntries(b.ids.map((id) => [id, find(id)])), pts = Object.values(rows).flatMap((r) => r?.[1]?.[0] ?? [])
    const mine = want.test(b.name)
    if (!mine && !(near && pts.some(([x, z]) => Math.hypot(x - aim[0], z - aim[1]) < near))) continue
    const k = new Campus(b.name, m); b.build(k, rows); const info = k.build(root)
    if (mine) report.push(info)
  }
}
if (report.length) console.log(report.map((r) => `${r.name}: ${r.calls} draws, ${r.tris} triangles`).join('\n'))
root.updateMatrixWorld(true)

// Flatten everything to triangles.
const pos = [], tint = [], kind = [], tex = [], keys = [], mean = { 'wall perf': 0.62, 'wall ribbed': 0.8 }, v = new T.Vector3(), white = new T.Color(1, 1, 1)
const add = (p, c, k, uv) => { for (const x of p) pos.push(x); tint.push(...c); kind.push(k); tex.push(...uv) }
root.traverse((o) => {
  if (!o.isMesh || !o.visible) return
  const { position: P, color: C, uv: Q } = o.geometry.attributes, ix = o.geometry.index, n = ix ? ix.count : P.count
  const key = /(wall \w+|skin \w+|win|paint|glass|lobby|lit|sign)$/.exec(o.name)?.[1] ?? 'plain', base = o.material.color ?? white, f = mean[key] ?? (key.startsWith('wall') ? 0.86 : 1)
  let id = keys.findIndex((k) => k[0] === key && k[1] === o.material); if (id < 0) id = keys.push([key, o.material]) - 1
  for (let copy = 0; copy < (o.isInstancedMesh ? o.count : 1); copy++) {
    const M = o.matrixWorld.clone(), ic = new T.Color(1, 1, 1)
    if (o.isInstancedMesh) { const l = new T.Matrix4(); o.getMatrixAt(copy, l); M.multiply(l); if (o.instanceColor) ic.fromBufferAttribute(o.instanceColor, copy) }
    for (let i = 0; i < n; i += 3) {
      const p = [], uv = [], c = C ? [0, 0, 0] : [1, 1, 1]
      for (let j = 0; j < 3; j++) { const s = ix ? ix.getX(i + j) : i + j; v.fromBufferAttribute(P, s).applyMatrix4(M); p.push(v.x, v.y, v.z); uv.push(Q ? Q.getX(s) : 0, Q ? Q.getY(s) : 0); if (C) { c[0] += C.getX(s) / 3; c[1] += C.getY(s) / 3; c[2] += C.getZ(s) / 3 } }
      add(p, [c[0] * base.r * ic.r * f, c[1] * base.g * ic.g * f, c[2] * base.b * ic.b * f], id, uv)
    }
  }
})
const own = kind.length
{
  // Ground in half-unit squares, coloured by the game's own cover map.
  const id = keys.push(['ground', { side: 2 }]) - 1, S = 0.5, R = 70, x0 = Math.floor(aim[0] - R), z0 = Math.floor(aim[1] - R)
  for (let i = 0; i < (2 * R) / S; i++) for (let j = 0; j < (2 * R) / S; j++) {
    const x = x0 + i * S, z = z0 + j * S, c = covering(x + S / 2, z + S / 2), a = [x, level(x, z), z], b = [x + S, level(x + S, z), z], d = [x + S, level(x + S, z + S), z + S], e = [x, level(x, z + S), z + S]
    add([...a, ...e, ...d], c, id, [0, 0, 0, 0, 0, 0]); add([...a, ...d, ...b], c, id, [0, 0, 0, 0, 0, 0])
  }
}
const N = kind.length, P = new Float32Array(pos), bad = P.findIndex((x) => !Number.isFinite(x))
if (bad >= 0) console.log('NOT A NUMBER in', keys[kind[Math.floor(bad / 9)]][0])

// Camera, and a sun that follows the clock.
const SS = 2, W = W0 * SS, H = H0 * SS, E = new T.Vector3(eye[0], elevation(eye[0], eye[1]) + eye[2] / 1.6, eye[1]), A = new T.Vector3(aim[0], elevation(aim[0], aim[1]) + aim[2] / 1.6, aim[1])
const cam = new T.PerspectiveCamera(fov, W / H, 0.2, 400); cam.position.copy(E); cam.lookAt(A); cam.updateMatrixWorld(true)
if (opt.lens) {
  const [yaw, pitch, roll, f, sx = 0, sy = 0] = nums(opt.lens), fw = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
  const r = new T.Vector3().crossVectors(fw, new T.Vector3(0, 1, 0)).normalize(), u = new T.Vector3().crossVectors(r, fw), c = Math.cos(roll), s = Math.sin(roll)
  cam.matrixWorld.makeBasis(r.clone().multiplyScalar(c).addScaledVector(u, s), u.clone().multiplyScalar(c).addScaledVector(r, -s), fw.negate()).setPosition(E); cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
  const p = cam.projectionMatrix.elements; p[0] = (2 * f * H) / W; p[5] = 2 * f; p[8] = (-2 * sx * H) / W; p[9] = 2 * sy
}
const view = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
const up = Math.max(0.2, Math.sin(((hour - 6.2) / 12.4) * Math.PI)) * 0.95, turn = ((hour - 12.4) / 6.2) * 1.45, sun = new T.Vector3(-Math.sin(turn), Math.tan(Math.asin(Math.min(0.96, up))), Math.cos(turn)).normalize()
const lamp = new T.OrthographicCamera(-52, 52, 52, -52, 1, 280); lamp.position.copy(A).addScaledVector(sun, 140); lamp.lookAt(A); lamp.updateMatrixWorld(true)
const light = new T.Matrix4().multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse).elements
const apply = (M, x, y, z) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14], M[3] * x + M[7] * y + M[11] * z + M[15]]
function raster(M, w, h, cull, plot) {
  const tri = (i, a, b, c) => {
    const s = [a, b, c].map(({ c: q }) => [(q[0] / q[3] * 0.5 + 0.5) * w, (0.5 - q[1] / q[3] * 0.5) * h, 1 / q[3], q[2] / q[3]])
    const area = (s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (s[1][1] - s[0][1])
    if (!area || (cull && area > 0 && (keys[kind[i]][1].side ?? 0) === 0)) return
    const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]), x0 = Math.max(0, Math.ceil(Math.min(...xs) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(...xs) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(...ys) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(...ys) - 0.5))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5, k1 = ((X - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (Y - s[0][1])) / area, k2 = ((s[1][0] - s[0][0]) * (Y - s[0][1]) - (X - s[0][0]) * (s[1][1] - s[0][1])) / area, k0 = 1 - k1 - k2
      if (k0 < 0 || k1 < 0 || k2 < 0) continue
      const iw = k0 * s[0][2] + k1 * s[1][2] + k2 * s[2][2]
      plot(i, y * w + x, k0 * s[0][3] + k1 * s[1][3] + k2 * s[2][3], () => [0, 1, 2].map((j) => (a.b[j] * k0 * s[0][2] + b.b[j] * k1 * s[1][2] + c.b[j] * k2 * s[2][2]) / iw))
    }
  }
  for (let i = 0; i < N; i++) {
    let q = [0, 3, 6].map((o) => ({ c: apply(M, P[i * 9 + o], P[i * 9 + o + 1], P[i * 9 + o + 2]), b: [+(o === 0), +(o === 3), +(o === 6)] }))
    const behind = q.filter((p) => p.c[3] < 0.2).length
    if (behind === 3) continue
    if (behind) q = q.flatMap((p, k) => { const n = q[(k + 1) % 3], a = p.c[3] >= 0.2, t = (0.2 - p.c[3]) / (n.c[3] - p.c[3]), cut = { c: p.c.map((x, j) => x + (n.c[j] - x) * t), b: p.b.map((x, j) => x + (n.b[j] - x) * t) }; return [...(a ? [p] : []), ...(a !== n.c[3] >= 0.2 ? [cut] : [])] })
    for (let k = 2; k < q.length; k++) tri(i, q[0], q[k - 1], q[k])
  }
}
const SM = 2048, shade = new Float32Array(SM * SM).fill(9), depth = new Float32Array(W * H).fill(9), img = new Float32Array(W * H * 3)
raster(light, SM, SM, false, (i, z, d) => { if (d < shade[z]) shade[z] = d })
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) img.set([0.42 + 0.35 * (y / H), 0.6 + 0.25 * (y / H), 0.86 + 0.08 * (y / H)], (y * W + x) * 3)
// Rough stand-ins for the painted sheets: enough to see courses, scale and direction.
const fr = (x) => x - Math.floor(x), noise = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5), course = (u, t, nx, ny, j) => { const r = Math.floor(t * ny), x = u * nx + (r % 2) * 0.5; return fr(t * ny) < j || fr(x) < j * 0.6 ? 0.8 : 0.9 + 0.16 * noise(Math.floor(x), r) }
const sheets = {
  'wall brick': (u, t) => course(u, t, 8, 24, 0.12), 'wall block': (u, t) => course(u, t, 4, 8, 0.05), 'wall rock': (u, t) => course(u, t, 5, 8, 0.09), 'wall stone': (u, t) => course(u, t, 5, 9, 0.06), 'wall ribbed': (u) => 0.8 + 0.3 * fr(u * 16),
  'wall tile': (u, t) => (fr(u * 4) < 0.03 || fr(t * 4) < 0.03 ? 0.8 : 1), 'wall shingle': (u, t) => (fr(t * 8) < 0.14 ? 0.72 : 0.9 + 0.2 * Math.abs(fr(u * 8 + (Math.floor(t * 8) % 2) * 0.5) - 0.5)), 'wall lattice': (u, t) => (fr(u * 5 + t * 5) > 0.45 && fr(u * 5 - t * 5) > 0.45 ? 0.35 : 1.05),
  win: (u, t) => (fr(u * 4) < 0.05 || fr(t * 2) < 0.04 ? 0.7 : 0.45),
}
raster(view, W, H, true, (i, z, d, weights) => {
  if (d >= depth[z]) return
  depth[z] = d
  const b = weights(), o = i * 9, at = (j) => P[o + j] * b[0] + P[o + 3 + j] * b[1] + P[o + 6 + j] * b[2], p = [at(0), at(1), at(2)]
  const u = [0, 1, 2].map((j) => P[o + 3 + j] - P[o + j]), w = [0, 1, 2].map((j) => P[o + 6 + j] - P[o + j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
  const l = (Math.hypot(...n) || 1) * (n[0] * (E.x - p[0]) + n[1] * (E.y - p[1]) + n[2] * (E.z - p[2]) < 0 ? -1 : 1); for (let j = 0; j < 3; j++) n[j] /= l
  let lit = Math.max(0, n[0] * sun.x + n[1] * sun.y + n[2] * sun.z)
  if (lit) { const c = apply(light, p[0] + n[0] * 0.06, p[1] + n[1] * 0.06, p[2] + n[2] * 0.06), x = Math.floor((c[0] * 0.5 + 0.5) * SM), y = Math.floor((0.5 - c[1] * 0.5) * SM); if (x >= 0 && y >= 0 && x < SM && y < SM && shade[y * SM + x] < c[2] - 0.0012) lit = 0 }
  const f = sheets[keys[kind[i]][0]], q = i * 6, t = f ? f(tex[q] * b[0] + tex[q + 2] * b[1] + tex[q + 4] * b[2], tex[q + 1] * b[0] + tex[q + 3] * b[1] + tex[q + 5] * b[2]) : 1, sky = 0.42 + 0.2 * n[1]
  for (let j = 0; j < 3; j++) img[z * 3 + j] = tint[i * 3 + j] * t * (lit * [1.65, 1.5, 1.25][j] + sky * [0.9, 0.98, 1.12][j])
})

// Tone, shrink and write the PNG.
const raw = Buffer.alloc(H0 * (W0 * 3 + 1)), tone = (x) => { x = (x * (1 + x * 0.12)) / (1 + x * 0.55); return Math.min(255, Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255)) }
for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) for (let j = 0; j < 3; j++) { let s = 0; for (let b = 0; b < SS; b++) for (let c = 0; c < SS; c++) s += img[((y * SS + b) * W + x * SS + c) * 3 + j]; raw[y * (W0 * 3 + 1) + 1 + x * 3 + j] = tone(Math.max(0, s / SS / SS)) }
const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 }), crc = (b) => { let c = ~0 >>> 0; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }
const chunk = (name, data) => { const b = Buffer.concat([Buffer.from(name), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o }, head = Buffer.alloc(13)
head.writeUInt32BE(W0); head.writeUInt32BE(H0, 4); head.set([8, 2, 0, 0, 0], 8)
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]))
console.log(`${out} ${W0}x${H0}, ${own} model triangles`)
}
