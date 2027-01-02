// Gammage after sunset: the glass lobby and the open gallery glow warm behind the columns, light
// washes up the columns, and the round lamps on both bridges shine. Round it: the two pools, raised
// beds and string lights over the forecourt.
import * as T from 'three'
import { group, box, cyl, bake, texture } from '../geometry.js'
import { rng } from '../../core/config.js'
import { gammage, around } from '../../geo/plazas.js'
import { Cloth, cloth } from './plaza-dress.js'

const X = 565.1, Z = 1343.9, FRONT = -Math.PI / 4
// The two round pools beside the drives, with a ring of low jets and a taller one in the middle.
function pools(o, elevation, time) {
  const still = group(o), drops = [], water = new T.MeshStandardMaterial({ color: 0x3a9bb8, roughness: 0.12, metalness: 0.1 }), r = rng(88)
  water.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = 'varying vec2 spot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nspot=position.xz;')
    s.fragmentShader = 'uniform float time;varying vec2 spot;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float far=length(spot),ring=sin(far*9.-time*3.)*.5+.5,net=sin(spot.x*3.1+time)+sin(spot.y*3.7-time*.8)+sin((spot.x+spot.y)*2.3+time*.6);
      diffuseColor.rgb+=vec3(.16,.2,.18)*(pow(ring,6.)*.35*smoothstep(3.6,.4,far)+smoothstep(1.4,2.6,net)*.5);`)
  }
  for (const [x, z, R] of gammage.pools) {
    const hs = Array.from({ length: 12 }, (_, i) => elevation(x + Math.cos(i * 0.5236) * R, z + Math.sin(i * 0.5236) * R)), top = Math.max(...hs) + 0.34, low = Math.min(...hs) - 0.2
    const wall = [[R - 0.36, low], [R, low], [R, top - 0.1], [R + 0.05, top - 0.08], [R + 0.05, top], [R - 0.42, top], [R - 0.42, top - 0.5]].map(([a, b]) => new T.Vector2(a, b))
    const rim = new T.Mesh(new T.LatheGeometry(wall, 72), new T.MeshStandardMaterial({ color: 0xd9a284, roughness: 0.85, side: T.DoubleSide }))
    rim.position.set(x, 0, z); rim.castShadow = rim.receiveShadow = true; o.add(rim)
    const top2 = top - 0.13, disk = new T.Mesh(new T.CircleGeometry(R - 0.38, 60).rotateX(-Math.PI / 2), water)
    disk.position.set(x, top2, z); disk.receiveShadow = true; o.add(disk)
    cyl(still, x, top2 + 0.06, z, 0.32, 0.4, 0.2, 0xc98d6f, 20)
    for (let i = 0; i < 700; i++) {
      const mid = i < 260, a = mid ? r() * 6.283 : (Math.floor(r() * 12) / 12) * 6.283 + (r() - 0.5) * 0.05
      drops.push({ x, y: top2, z, a, t: r(), h: mid ? 1.5 + r() * 0.4 : 0.75, r0: mid ? 0 : 2.9, r1: mid ? 0.25 + r() * 0.45 : 1.1 + r() * 0.15 })
    }
  }
  bake(still)
  const at = new Float32Array(drops.length * 3), g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  const spray = new T.Points(g, new T.PointsMaterial({ color: 0xeafcff, transparent: true, opacity: 0.75, size: 0.05, depthWrite: false }))
  spray.frustumCulled = false; o.add(spray)
  return (t) => {
    drops.forEach((d, i) => { const v = (d.t + t * 0.62) % 1, k = d.r0 + (d.r1 - d.r0) * v; at[i * 3] = d.x + Math.cos(d.a) * k; at[i * 3 + 1] = d.y + 4 * d.h * v * (1 - v); at[i * 3 + 2] = d.z + Math.sin(d.a) * k })
    g.attributes.position.needsUpdate = true
  }
}
// Raised beds with a stone cap, benches against them, and bulbs strung from poles to the columns.
function forecourt(o, elevation, time) {
  const s = group(o), flags = new Cloth(), bulbs = [], wire = []
  for (const [a, b] of gammage.beds) {
    const n = 22, face = (r, i) => { const k = a + ((b - a) * i) / n, [x, z] = around(k, r); return [x, elevation(x, z), z, k] }
    for (let i = 0; i < n; i++) for (const r of [gammage.inner, gammage.outer]) {
      const p = face(r, i), q = face(r, i + 1), len = Math.hypot(p[0] - q[0], p[2] - q[2]), y = (p[1] + q[1]) / 2, w = group(s, (p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2)
      w.rotation.y = -Math.atan2(q[2] - p[2], q[0] - p[0])
      box(w, 0, y + 0.1, 0, len + 0.03, 0.76, 0.2, 0xc4775a); box(w, 0, y + 0.51, 0, len + 0.05, 0.08, 0.3, 0xe9cdb2)
    }
    for (const i of [0, n]) { const p = face(gammage.inner, i), q = face(gammage.outer, i), w = group(s, (p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2), y = (p[1] + q[1]) / 2, len = Math.hypot(p[0] - q[0], p[2] - q[2]); w.rotation.y = -Math.atan2(q[2] - p[2], q[0] - p[0]); box(w, 0, y + 0.1, 0, len + 0.2, 0.86, 0.2, 0xc4775a); box(w, 0, y + 0.55, 0, len + 0.3, 0.08, 0.3, 0xe9cdb2) }
    const soil = new T.BufferGeometry(), v = []
    for (let i = 0; i < n; i++) { const [p, q, u, w] = [face(gammage.inner, i), face(gammage.outer, i), face(gammage.inner, i + 1), face(gammage.outer, i + 1)].map(([x, y, z]) => [x, y + gammage.lift, z]); v.push(...p, ...q, ...u, ...q, ...w, ...u) }
    soil.setAttribute('position', new T.Float32BufferAttribute(v, 3)); soil.computeVertexNormals()
    const m = new T.Mesh(soil, new T.MeshStandardMaterial({ color: 0x6f4f3a, roughness: 1, side: T.DoubleSide })); m.receiveShadow = true; o.add(m)
  }
  const strand = (p, q, sag) => { let last; for (let i = 0; i <= 16; i++) { const t = i / 16, c = [0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * t); c[1] -= sag * 4 * t * (1 - t); if (last) wire.push(...last, ...c); if (i && i < 16) bulbs.push([c[0], c[1] - 0.07, c[2]]); last = c } }
  const tops = gammage.poles.map((k, i) => {
    const [x, z] = around(k, 26.9), y = elevation(x, z)
    cyl(s, x, y + 0.12, z, 0.1, 0.16, 0.3, 0x33302f, 10); cyl(s, x, y + 1.9, z, 0.045, 0.06, 3.8, 0x33302f, 8); cyl(s, x, y + 3.85, z, 0.02, 0.08, 0.12, 0xb98a4a, 8)
    for (const h of [2, 3.5]) box(s, x + 0.31, y + h, z, 0.62, 0.025, 0.025, 0x33302f)
    flags.banner(x, y + 3.49, z, 1, 0.55, 1.45, i % 2 ? 0xffc232 : 0x8c1d3f, i % 2 ? 0x8c1d3f : 0xffc232)
    return [x, y + 3.75, z, k]
  })
  const y0 = elevation(gammage.x, gammage.z) - 0.1
  tops.forEach((p, i) => {
    if (tops[i + 1]) strand(p, tops[i + 1], 0.55)
    for (const d of [-0.14, 0.14]) { const [x, z] = around(p[3] + d, 22.15); strand(p, [x, y0 + 5.9, z], 0.4) }
  })
  bake(s)
  o.add(flags.mesh(cloth(time)))
  const line = new T.BufferGeometry(); line.setAttribute('position', new T.Float32BufferAttribute(wire, 3)); o.add(new T.LineSegments(line, new T.LineBasicMaterial({ color: 0x3a3331 })))
  const glass = new T.MeshStandardMaterial({ color: 0xffeccb, emissive: 0xffc06a, emissiveIntensity: 0.1 }), m = new T.InstancedMesh(new T.SphereGeometry(0.055, 7, 5), glass, bulbs.length), M = new T.Matrix4()
  bulbs.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(...p))); m.frustumCulled = false; o.add(m)
  return { glass, bulbs }
}
export function build(root, { elevation }) {
  const y0 = elevation(X, Z) - 0.1, o = group(root, X, y0, Z)
  o.name = 'Gammage evening'
  const ramp = (stops) => texture(8, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); stops.forEach(([a, h]) => g.addColorStop(a, h)); c.clearRect(0, 0, 8, 128); c.fillStyle = g; c.fillRect(0, 0, 8, 128) })
  const lit = (map, color) => new T.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })
  const parts = []
  // Part of a cylinder centred on the south-west front.
  const wrap = (r, a, b, half, mat, k) => {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, b - a, 40, 1, true, FRONT - half, half * 2), mat)
    m.position.y = (a + b) / 2; m.renderOrder = 2; o.add(m); parts.push([mat, k])
  }
  wrap(18.625, 0.45, 4, 1.13, lit(ramp([[0, '#ffd493'], [0.6, '#ffb765'], [1, '#c9803c']]), 0xffc98a), 0.75)
  wrap(15.75, 4.5, 9.7, 1.13, lit(ramp([[0, '#ffc27c'], [0.5, '#a8602c'], [1, '#4a2a16']]), 0xffb870), 0.6)
  // Wash of light rising from the foot of the columns, fading before the arches.
  wrap(22.35, 0.4, 8.6, 1.36, lit(ramp([[0, '#00000000'], [0.45, '#ffb46a26'], [1, '#ffc98ab0']]), 0xffb27a), 0.3)
  const halo = new T.SpriteMaterial({ map: texture(64, 64, (c) => { c.clearRect(0, 0, 64, 64); const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffe9c2'); g.addColorStop(0.3, '#ffcf8f70'); g.addColorStop(1, '#ffcf8f00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) }), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false, toneMapped: false })
  for (const path of [
    [[552, 1324, 6.1], [550.6, 1321.4, 6], [548.3, 1316, 5.4], [546.2, 1311.4, 4.7], [543.3, 1305, 4], [541.6, 1299, 3.2], [540.5, 1293, 2.6], [540.4, 1289.2, 2.3]],
    [[585.8, 1358, 6.3], [588.4, 1359.4, 6.2], [594, 1361.7, 5.4], [598.6, 1363.4, 4.9], [602.6, 1365, 4.4], [607, 1366.3, 3.8], [611, 1367.3, 3.3], [619.6, 1367.8, 2.4]],
  ]) {
    // Same curve and spacing as the bridge lamps in landmarks/gammage.js.
    const curve = new T.CatmullRomCurve3(path.map(([x, z, y]) => new T.Vector3(x - X, y - y0 - 0.62, z - Z))), n = 34
    for (let i = 2; i < n; i += 2) { const p = curve.getPointAt(i / n).lerp(curve.getPointAt((i + 1) / n), 0.5), s = new T.Sprite(halo); s.position.set(p.x, p.y + 1.72, p.z); s.scale.setScalar(2.1); o.add(s) }
  }
  // The glow round each bulb of the string lights.
  const time = { value: 0 }, court = group(root), flow = pools(court, elevation, time), { glass, bulbs } = forecourt(court, elevation, time)
  court.name = 'Gammage forecourt'
  const spots = new T.BufferGeometry(); spots.setAttribute('position', new T.Float32BufferAttribute(bulbs.flat(), 3))
  const shine = new T.PointsMaterial({ map: halo.map, color: 0xffc27a, size: 0.6, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false }), dots = new T.Points(spots, shine)
  dots.frustumCulled = false; court.add(dots)
  return (t, day, px, pz) => {
    const near = Math.hypot(px - X, pz - Z) < 200
    court.visible = near
    if (near) { time.value = t; flow(t) }
    const on = Math.min(1, Math.max(0, (1 - day) * 1.8))
    o.visible = on > 0.01 && Math.hypot(px - X, pz - Z) < 240
    for (const [m, k] of parts) m.opacity = on * k
    halo.opacity = on * 0.85; shine.opacity = on * 0.8; dots.visible = on > 0.01; glass.emissiveIntensity = 0.1 + on * 2.4
  }
}
