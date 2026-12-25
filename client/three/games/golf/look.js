// Materials, turf, rails and small parts for the golf course. Soft edges everywhere: nothing on
// this course has a sharp corner. All geometry made here is flagged so leaving frees it.
import * as T from 'three'
import { box, ball, cyl, rod, mesh, group, bake, texture } from '../../geometry.js'
import { finish } from '../../materials.js'
import { rng } from '../../../core/config.js'
import { BALL, CUP } from '../../../core/games/golf/holes.js'
export { box, ball, cyl, rod, mesh, group, texture }
export const own = (g) => ((g.userData.own = true), g)
export const mix = (a, b, k) => a + (b - a) * k
export const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }

// One material per finish. bake() puts each part's own colour in the vertices.
const paint = (o) => new T.MeshStandardMaterial({ vertexColors: true, ...o })
export const finishes = {
  matte: paint({ roughness: 0.82 }),
  gloss: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.22 }),
  metal: paint({ roughness: 0.28, metalness: 0.85 }),
  glow: new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.9, 1.75, 1.5) }),
}
// A group per finish. Add parts to p.gloss, p.metal and so on, then done() makes one draw call each.
export function parts(parent, x = 0, y = 0, z = 0) {
  const root = group(parent, x, y, z), p = { root }
  for (const k of [...Object.keys(finishes), 'tex']) p[k] = group(root)
  p.done = () => {
    for (const k of Object.keys(finishes)) {
      const m = bake(p[k], finishes[k])
      if (m) { own(m.geometry); if (k === 'glow') m.castShadow = false }
    }
    if (p.tex.children.length) { finish(p.tex); p.tex.traverse((o) => { if (o.isMesh) own(o.geometry) }) }
    return root
  }
  return p
}
const boxes = new Map()
// A box with truly round edges: push a gridded cube's skin onto a smaller cube plus a radius.
export function soft(o, x, y, z, w, h, d, col, r = 0.06) {
  r = Math.min(r, w / 2, h / 2, d / 2)
  const key = [w, h, d, r].map((v) => v.toFixed(3)).join()
  if (!boxes.has(key)) {
    const n = 5, g = new T.BoxGeometry(2, 2, 2, n, n, n), a = g.attributes.position, b = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3()
    const at = (u, s) => { const k = Math.round(((u + 1) / 2) * n), q = [-1, -0.62, 0, 0, 0.62, 1][k]; return [k < 3 ? -s : s, q] }
    for (let i = 0; i < a.count; i++) {
      const [px, qx] = at(a.getX(i), w / 2 - r), [py, qy] = at(a.getY(i), h / 2 - r), [pz, qz] = at(a.getZ(i), d / 2 - r)
      c.set(px, py, pz)
      v.set(qx, qy, qz).normalize()
      b.setXYZ(i, v.x, v.y, v.z)
      a.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r)
    }
    boxes.set(key, g)
  }
  return mesh(o, boxes.get(key), col, x, y, z)
}
export function lathe(o, pts, col, x = 0, y = 0, z = 0, n = 28) {
  return mesh(o, own(new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), n)), col, x, y, z)
}
export function tube(o, pts, r, col, n = 24, closed = false) {
  return mesh(o, own(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), n, r, 9, closed)), col, 0, 0, 0)
}
const dummy = new T.Object3D(), tint = new T.Color()
export function scatter(parent, geo, mat, n, place, shadow = true) {
  const m = new T.InstancedMesh(own(geo), mat, n)
  for (let i = 0; i < n; i++) {
    dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1)
    const c = place(i, dummy)
    dummy.updateMatrix()
    m.setMatrixAt(i, dummy.matrix)
    if (c !== undefined) m.setColorAt(i, tint.set(c))
  }
  m.castShadow = shadow
  m.receiveShadow = true
  m.frustumCulled = false
  parent.add(m)
  return m
}
export function words(parent, lines, w, h, { bg = '#f7edd2', fg = '#7a2130', edge = fg, size = 1, font = '900' } = {}) {
  const map = texture(512, Math.round((512 * h) / w), (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H)
    c.strokeStyle = edge; c.lineWidth = 12; c.beginPath(); c.roundRect(16, 16, W - 32, H - 32, 26); c.stroke()
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'
    const row = (H - 60) / lines.length
    lines.forEach((s, i) => { c.font = `${font} ${Math.round(row * 0.78 * size)}px "Arial Rounded MT Bold", ui-rounded, Arial, sans-serif`; c.fillText(s, W / 2, 34 + row * (i + 0.5), W - 70) })
  })
  const m = new T.Mesh(own(new T.PlaneGeometry(w, h)), new T.MeshStandardMaterial({ map, roughness: 0.7 }))
  m.userData.temporary = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

// ---- Turf -------------------------------------------------------------------------------------
let blades
const bladeMap = () => (blades ||= (() => {
  const m = texture(512, 512, (c, w, h) => {
    const r = rng(77)
    c.fillStyle = '#c9c9c9'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 26000; i++) {
      const x = r() * w, y = r() * h, v = 150 + r() * 105
      c.strokeStyle = `rgba(${v},${v},${v * 0.93},.5)`; c.lineWidth = 1 + r()
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 5 - 2.5, y - 3 - r() * 7); c.stroke()
    }
  })
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 8
  return m
})())
function turfMaterial(hole, dark, light) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, map: bladeMap(), roughness: 0.95 })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { cup: { value: new T.Vector4(hole.cup.x, hole.cup.y, hole.cup.z, CUP) }, darkGrass: { value: new T.Color(dark) }, lightGrass: { value: new T.Color(light) } })
    s.vertexShader = 'varying vec3 spot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nspot=position;')
    s.fragmentShader = 'varying vec3 spot;uniform vec4 cup;uniform vec3 darkGrass,lightGrass;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `
        float hole=distance(spot.xz,cup.xz);
        if(hole<cup.w&&abs(spot.y-cup.y)<.4)discard;
        float w=fwidth(spot.z)*1.5+.02,band=sin(spot.z*4.4);
        float stripe=smoothstep(-w*4.4,w*4.4,band);
        diffuseColor.rgb*=mix(darkGrass,lightGrass,stripe)*vColor;
        diffuseColor.rgb*=.8+.2*smoothstep(cup.w,cup.w+.05,hole);`)
      // Backlit fuzz: grass catches the low sun along its tips.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fuzz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
        totalEmissiveRadiance+=lightGrass*vec3(1.1,.95,.5)*fuzz*.32;`)
  }
  return mat
}
const inside = (poly, cell) => { // convex polygon clipped to a square cell
  let out = poly
  for (const [axis, side, at] of cell) {
    const src = out
    out = []
    for (let i = 0; i < src.length; i++) {
      const a = src[i], b = src[(i + 1) % src.length], da = (a[axis] - at) * side, db = (b[axis] - at) * side
      if (da >= 0) out.push(a)
      if (da * db < 0) { const k = da / (da - db); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]) }
    }
    if (out.length < 3) return null
  }
  return out
}
// The skin of a floor patch, sampled from the same height function the ball rolls on.
export function skin(hole, patches, step = 0.2, lift = 0) {
  const pos = [], nor = [], col = [], uv = [], ix = [], seen = new Map()
  const vertex = (p, x, z) => {
    const key = hole.floors.indexOf(p) + ':' + x.toFixed(3) + ':' + z.toFixed(3)
    if (seen.has(key)) return seen.get(key)
    const d = 0.01, gx = p.flat ? 0 : (p.h(x + d, z) - p.h(x - d, z)) / (2 * d), gz = p.flat ? 0 : (p.h(x, z + d) - p.h(x, z - d)) / (2 * d), l = Math.hypot(gx, 1, gz)
    let near = 9
    for (const w of hole.walls) {
      const k = Math.min(1, Math.max(0, ((x - w.ax) * w.dx + (z - w.az) * w.dz) / w.len))
      near = Math.min(near, Math.hypot(x - w.ax - k * w.dx, z - w.az - k * w.dz) - w.w)
    }
    const shade = 1 - 0.42 * Math.exp(-Math.max(0, near) / 0.13)
    pos.push(x, p.h(x, z) + lift, z); nor.push(-gx / l, 1 / l, -gz / l); col.push(shade, shade, shade); uv.push(x / 1.1, z / 1.1)
    seen.set(key, pos.length / 3 - 1)
    return pos.length / 3 - 1
  }
  for (const p of patches) {
    if (p.spiral) {
      const n = 220, m = 9
      const id = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => {
        const a = (hole.span * i) / n, r = hole.track(a) + (j / m - 0.5) * 2 * hole.wide
        // Nudge off the seam where the angle wraps back to zero.
        return vertex(p, r * Math.cos(a + 1e-5), r * Math.sin(a + 1e-5))
      }))
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) ix.push(id[i][j], id[i + 1][j], id[i][j + 1], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1])
      continue
    }
    const [x0, x1, z0, z1] = p.box, s = p.flat ? step * 1.5 : step
    for (let x = x0; x < x1; x += s) for (let z = z0; z < z1; z += s) {
      const c = inside(p.poly, [[0, 1, x], [0, -1, x + s], [1, 1, z], [1, -1, z + s]])
      if (!c) continue
      const v = c.map(([u, w]) => vertex(p, u, w))
      for (let i = 2; i < v.length; i++) ix.push(v[0], v[i], v[i - 1])
    }
  }
  const g = own(new T.BufferGeometry())
  for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n))
  g.setIndex(ix)
  // Winding depends on how each patch was listed, so make every face look up.
  const q = g.index.array
  for (let i = 0; i < q.length; i += 3) {
    const [a, b, c] = [q[i] * 3, q[i + 1] * 3, q[i + 2] * 3]
    if ((pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) < 0) { const t = q[i + 1]; q[i + 1] = q[i + 2]; q[i + 2] = t }
  }
  return g
}
export function turf(parent, hole, patches, dark = '#3f8f3c', light = '#6fbf4a') {
  const m = new T.Mesh(skin(hole, patches), turfMaterial(hole, dark, light))
  m.receiveShadow = true
  m.userData.temporary = true
  parent.add(m)
  return m
}
// Vertical sides under a patch, from its edge down to "to". Textured in world scale by finish().
export function skirt(p, patch, to, color, inset = 0) {
  const pts = patch.poly, c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]), pos = [], nor = [], ix = [], uv = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4), len = Math.hypot(b[0] - a[0], b[1] - a[1])
    let nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len
    if (nx * (a[0] - c[0]) + nz * (a[1] - c[1]) < 0) { nx = -nx; nz = -nz }
    for (let k = 0; k <= n; k++) {
      const x = mix(a[0], b[0], k / n), z = mix(a[1], b[1], k / n), y = patch.h(x, z) - 0.012, s = pos.length / 3
      pos.push(x - nx * inset, y, z - nz * inset, x - nx * inset, to, z - nz * inset); nor.push(nx, 0, nz, nx, 0, nz); uv.push(0, 0, 0, 0)
      if (k < n) ix.push(s, s + 1, s + 2, s + 1, s + 3, s + 2, s, s + 2, s + 1, s + 1, s + 2, s + 3)
    }
  }
  const g = own(new T.BufferGeometry())
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix)
  return mesh(p, g, color, 0, 0, 0)
}
// A rounded timber pulled along a rail's collision line. "hue" may depend on distance, for stripes.
export function rail(parent, r, hue = () => 0xf6ead0, { down = 0.32, top = 0 } = {}) {
  const w = r.w ?? 0.08, h = (r.high ?? 0.2) + top, e = Math.min(w * 0.75, 0.06), prof = [[-w, -down, -1, 0]], c = new T.Color()
  for (let i = 0; i <= 4; i++) { const a = Math.PI - (i / 4) * (Math.PI / 2); prof.push([-w + e + e * Math.cos(a), h - e + e * Math.sin(a), Math.cos(a), Math.sin(a)]) }
  for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 - (i / 4) * (Math.PI / 2); prof.push([w - e + e * Math.cos(a), h - e + e * Math.sin(a), Math.cos(a), Math.sin(a)]) }
  prof.push([w, -down, 1, 0])
  const L = r.line, pos = [], nor = [], col = [], ix = [], side = L.map((p, i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]
    const [ax, az] = r.shut && i === 0 ? [L.at(-2)[0], L.at(-2)[2]] : [a[0], a[2]], [bx, bz] = r.shut && i === L.length - 1 ? [L[1][0], L[1][2]] : [b[0], b[2]]
    const u = [p[0] - ax, p[2] - az], v = [bx - p[0], bz - p[2]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1
    let n = [-(u[1] / lu) - v[1] / lv, u[0] / lu + v[0] / lv]
    const l = Math.hypot(...n) || 1
    n = n.map((q) => q / l)
    const miter = lu > 1e-6 && lv > 1e-6 && Math.hypot(...u) && Math.hypot(...v) ? 1 / Math.max(0.5, n[0] * -(v[1] / lv) + n[1] * (v[0] / lv)) : 1
    return [n[0], n[1], miter]
  })
  let far = 0
  for (let i = 1; i < L.length; i++) {
    const s = pos.length / 3
    c.set(hue(far, i))
    far += Math.hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2])
    for (const k of [i - 1, i]) for (const [o, y, nx, ny] of prof) {
      const [sx, sz, m] = side[k]
      pos.push(L[k][0] + sx * o * m, L[k][1] + y, L[k][2] + sz * o * m); nor.push(sx * nx, ny, sz * nx)
      const shade = y < 0.02 ? 0.72 : 1
      col.push(c.r * shade, c.g * shade, c.b * shade)
    }
    for (let j = 0; j < prof.length - 1; j++) { const a = s + j, b = a + prof.length; ix.push(a, a + 1, b, b, a + 1, b + 1) }
  }
  const g = own(new T.BufferGeometry())
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix)
  const m = new T.Mesh(g, railPaint)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const railPaint = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, clearcoat: 0.45, clearcoatRoughness: 0.3, side: T.DoubleSide })

// ---- Cup and flag ------------------------------------------------------------------------------
export function pin(parent, hole, number) {
  const { x, y, z } = hole.cup, root = group(parent, x, y, z)
  const liner = new T.Mesh(own(new T.CylinderGeometry(CUP, CUP, 0.24, 40, 1, true)), new T.MeshStandardMaterial({ color: 0xe9e2cf, side: T.BackSide, roughness: 0.6 }))
  liner.position.y = -0.125
  const floor = new T.Mesh(own(new T.CircleGeometry(CUP, 32)), new T.MeshStandardMaterial({ color: 0x2a2320 }))
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.2
  const ring = new T.Mesh(own(new T.TorusGeometry(CUP + 0.006, 0.011, 10, 48)), new T.MeshStandardMaterial({ color: 0xe8b04a, metalness: 0.95, roughness: 0.22, emissive: 0x5a3a08 }))
  ring.rotation.x = Math.PI / 2
  for (const m of [liner, floor, ring]) { m.userData.temporary = true; m.receiveShadow = true; root.add(m) }
  const stick = group(root), p = parts(stick)
  cyl(p.gloss, 0, 0.72, 0, 0.013, 0.016, 1.84, 0xfff6e2, 12)
  for (let i = 0; i < 3; i++) cyl(p.gloss, 0, 0.2 + i * 0.34, 0, 0.0175, 0.0175, 0.12, 0xef5b3c, 12)
  ball(p.metal, 0, 1.67, 0, 0.034, 0.034, 0.034, 0xf2bd52)
  p.done()
  const geo = own(new T.PlaneGeometry(0.62, 0.4, 14, 6)), base = geo.attributes.position.array.slice()
  const map = texture(256, 168, (c, w, h) => {
    c.fillStyle = '#ef5b3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd257'; c.fillRect(0, h - 22, w, 22)
    c.fillStyle = '#fff6e2'; c.font = '900 112px "Arial Rounded MT Bold", ui-rounded, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(number), w * 0.45, h * 0.46)
  })
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.75 }))
  cloth.position.set(0.32, 1.42, 0)
  cloth.castShadow = true
  cloth.userData.temporary = true
  stick.add(cloth)
  let up = 0, hop = 0
  return {
    root, stick,
    frame(t, dt, lifted, yaw) {
      up += ((lifted ? 1 : 0) - up) * (1 - Math.exp(-dt * 7))
      hop = Math.max(0, hop - dt)
      stick.position.y = up * 0.95
      stick.rotation.z = up * 0.1 + Math.sin(t * 34) * hop * 0.12
      stick.rotation.y = yaw
      const a = geo.attributes.position
      for (let i = 0; i < a.count; i++) {
        const u = base[i * 3] / 0.62 + 0.5, taper = 1 - u * 0.42
        a.setXYZ(i, base[i * 3] - u * u * 0.05, base[i * 3 + 1] * taper - u * u * 0.06, Math.sin(u * 7 - t * 7.5) * 0.062 * u + Math.sin(t * 2.3) * 0.05 * u)
      }
      a.needsUpdate = true
      geo.computeVertexNormals()
    },
    ring() { hop = 0.5 },
  }
}
// A pair of eyes that follow the ball. Everything with a grudge on this course has them.
export function eyes(parent, x, y, z, size = 0.1, gap = 0.95, lid = 0) {
  const root = group(parent, x, y, z), whites = group(root), darks = group(root), brow = group(root), at = new T.Vector3()
  for (const k of [-1, 1]) {
    ball(whites, k * size * gap, 0, 0, size, size * 1.12, size * 0.72, 0xfffdf6)
    ball(darks, k * size * gap, 0, size * 0.5, size * 0.5, size * 0.56, size * 0.3, 0x1d1420)
    ball(darks, k * size * gap + size * 0.17, size * 0.2, size * 0.76, size * 0.14, size * 0.14, size * 0.07, 0xffffff)
    if (lid) soft(brow, k * size * gap, size * 1.02, size * 0.35, size * 1.7, size * 0.36, size * 0.6, lid, size * 0.16).rotation.z = k * 0.24
  }
  for (const g of [whites, darks, brow]) { const m = bake(g, finishes.gloss); if (m) { own(m.geometry); m.castShadow = false } }
  const phase = (x * 7.3 + z * 3.1) % 5
  return {
    root, brow,
    look(target, t) {
      root.worldToLocal(at.copy(target))
      const l = at.length() || 1
      darks.position.x += (Math.max(-1, Math.min(1, (at.x / l) * 1.4)) * size * 0.36 - darks.position.x) * 0.25
      darks.position.y += (Math.max(-1, Math.min(1, (at.y / l) * 1.6)) * size * 0.4 - darks.position.y) * 0.25
      const b = (t + phase + 10) % 3.7
      whites.scale.y = darks.scale.y = b < 0.13 ? 0.12 : 1
    },
  }
}
export const puff = () => { // one soft leafy clump, dark underneath and sunny on top
  const g = new T.SphereGeometry(1, 16, 11), a = g.attributes.position, col = new Float32Array(a.count * 3), v = new T.Vector3()
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i)
    const n = Math.sin(v.x * 9 + v.y * 4) * Math.sin(v.y * 8 + 1) * Math.sin(v.z * 9 - v.x * 3)
    v.multiplyScalar(1 + n * 0.1)
    if (v.y < 0) v.y *= 0.72
    a.setXYZ(i, v.x, v.y, v.z)
    const s = 0.5 + 0.5 * ease((v.y + 0.75) / 1.5) + n * 0.16
    col.set([s, s, s * 0.9], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}
export const leafy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
export const tuft = () => {
  const pos = [], col = [], r = rng(5)
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, d = r() * 0.05, h = 0.1 + r() * 0.13, x = Math.cos(a) * d, z = Math.sin(a) * d, lean = 0.05 + r() * 0.05, c = Math.cos(a), s = Math.sin(a)
    pos.push(x - s * 0.011, 0, z + c * 0.011, x + s * 0.011, 0, z - c * 0.011, x + c * lean, h, z + s * lean)
    col.push(0.4, 0.45, 0.35, 0.4, 0.45, 0.35, 1, 1, 0.8)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  return g
}
export const grassy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide })
export { BALL }
