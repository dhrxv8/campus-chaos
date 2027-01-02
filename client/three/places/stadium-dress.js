// Stadium on game night: glowing lamp heads, light on the field, moving ribbon boards, flags on the
// rim, and a simple crowd that fills the seats as the lights come on. Plain words, no team marks.
import * as T from 'three'
import { frame, turf } from '../landmarks/stadium.js'
import { group, cyl, bake, texture } from '../geometry.js'
import { rng } from '../../core/config.js'
import { Cloth, cloth } from './plaza-dress.js'

const maroon = 0x8c1d3f, gold = 0xffc232, RIM = 10.62
const mix = (a, b, t) => a + (b - a) * t
// Seating blocks: front and back edge as [x, z] pairs, heights, rows, and how full they are.
const side = (x0, x1, y0, y1, z0, z1, rows, fill) => ({ a: [[x0, z0], [x0, z1]], b: [[x1, z0], [x1, z1]], y0, y1, rows, fill })
const blocks = [
  side(-23.9, -44, 4.2, RIM, -31, 32, 38, 0.8), side(22.7, 43, 4.2, RIM, -31, 32, 38, 0.8),
  side(-41.4, -46.1, 15.4, 17.6, -33.6, 33.8, 9, 0.8), side(-47.8, -58, 19, 25, -33.6, 33.8, 22, 0.7),
  // Ends, clear of the team tunnels, and the four curved corners.
  ...[[-20, -5.4, -42, -61.1, 0.55], [5, 19, -42, -61.1, 0.55], [-16, -9.4, 41, 61.3, 0.02], [1, 14, 41, 61.3, 0.02]].map(([x0, x1, z0, z1, from]) => { const s = z0 < 0 ? 1 : 0.71, f = (t) => mix(z0, z1, t), h = (t) => mix(4.2, RIM, t); return { a: [[x0, f(from)], [x1, f(from)]], b: [[x0, f(s)], [x1, f(s)]], y0: h(from), y1: h(s), rows: Math.round(38 * (s - from)), step: 2, fill: 0.75 } }),
  ...[
    [[-23.3, -30, -44.4, -34], [-25.8, -33.5, -44, -42.4], [-25.3, -38, -39.8, -50.8], [-23.3, -41, -32.6, -58.4], [-21, -42, -22.4, -61]],
    [[22.1, -30, 43.4, -34], [24.6, -33.5, 43, -42.2], [24.2, -38, 39.2, -49.6], [22.4, -41, 31.4, -58.6], [20, -42, 22.2, -61.2]],
    [[-23.3, 31, -44.4, 35], [-26, 34, -44, 43.6], [-25.4, 38.4, -40, 51.8], [-23.4, 41, -32.2, 58.8], [-20.6, 41.4, -21.8, 61.4]],
    [[22.1, 31, 43.4, 35], [24.6, 34, 42.8, 44.2], [24.2, 38.4, 35.6, 55], [22.2, 41, 28, 60.6], [18.6, 41.4, 19.6, 61.4]],
  ].flatMap((l) => l.slice(1).map((q, i) => ({ a: [l[i].slice(0, 2), q.slice(0, 2)], b: [l[i].slice(2), q.slice(2)], y0: 4.2, y1: RIM, rows: 38, step: 2, fill: 0.75 }))),
  side(41, 45.5, 16.7, 18.7, -33.2, 34.6, 9, 0.8), side(47.2, 59.4, 20.7, 28.6, -33.2, 34.6, 22, 0.7),
]
function people(count) {
  const g = [], add = (geo, part) => { const n = geo.index ? geo.toNonIndexed() : geo; g.push([n, part]) }
  add(new T.CylinderGeometry(0.13, 0.17, 0.46, 6, 1).translate(0, 0.42, 0), 0)
  for (const s of [-1, 1]) add(new T.CylinderGeometry(0.04, 0.05, 0.4, 4, 1, true).rotateZ(-s * 0.45).translate(s * 0.24, 0.78, 0), 1)
  add(new T.SphereGeometry(0.135, 7, 5).translate(0, 0.8, 0), 2)
  add(new T.SphereGeometry(0.15, 6, 3, 0, 6.2832, 0, 1.4).translate(0, 0.83, -0.02), 3)
  const pos = [], nor = [], part = []
  for (const [n, k] of g) { pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count; i++) part.push(k) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('part', new T.Float32BufferAttribute(part, 1))
  geo.setAttribute('fan', new T.InstancedBufferAttribute(new Float32Array(count * 4), 4))
  return geo
}
function crowd(root, live) {
  const r = rng(1996), spots = []
  for (const b of blocks) for (let j = 0; j < b.rows; j += b.step || (b.rows > 30 ? 2 : 1)) {
    const t = (j + 0.5) / b.rows, p = [0, 1].map((k) => [mix(b.a[k][0], b.b[k][0], t), mix(b.a[k][1], b.b[k][1], t)]), y = mix(b.y0, b.y1, t), n = Math.floor(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 0.62)
    for (let i = 0; i < n; i++) if (r() < b.fill * 0.62) { const u = (i + 0.2 + r() * 0.6) / n, x = mix(p[0][0], p[1][0], u), z = mix(p[0][1], p[1][1], u); spots.push([x, y, z, Math.atan2(-x, -z * 0.45)]) }
  }
  const shirt = [maroon, maroon, 0x7a1b36, gold, gold, 0xf0e8da, 0x3b3b44], skins = [0xf1c7a3, 0xd9a077, 0xb77b50, 0x8a5636, 0x5f3a26]
  const geo = people(spots.length), fan = geo.attributes.fan, mat = new T.MeshStandardMaterial({ roughness: 0.85 })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, live)
    s.vertexShader = 'attribute float part;attribute vec4 fan;uniform float time,lights;varying vec3 tone;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      // A slow wave rolls round the stands; everyone else bobs a little.
      float along=atan(instanceMatrix[3].z,instanceMatrix[3].x*1.4),roll=pow(max(0.,sin(along*2.-time*.9)),18.);
      float bob=max(0.,sin(time*(3.+fan.w*3.)+fan.w*40.))*.07*step(.45,fan.w);
      if(part>.5&&part<1.5)transformed.y+=roll*.16-(1.-roll)*step(fan.w,.72)*.36;
      transformed.y+=bob+roll*.24;
      transformed*=smoothstep(fan.w*.8,fan.w*.8+.16,lights);
      tone=part<.5?vec3(1.):part<2.5?fan.xyz:vec3(.09,.06,.045)*(.5+fan.w);`).replace('#include <color_vertex>', '#include <color_vertex>\nif(part>.5)vColor.rgb=vec3(1.);')
    s.fragmentShader = 'varying vec3 tone;uniform float lights;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=tone;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lights*.16;')
  }
  const mesh = new T.InstancedMesh(geo, mat, spots.length), o = new T.Object3D(), c = new T.Color()
  spots.forEach(([x, y, z, dir], i) => {
    o.position.set(x, y, z); o.rotation.set(0, dir + (r() - 0.5) * 0.6, 0); o.scale.setScalar(0.88 + r() * 0.24); o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setHex(shirt[Math.floor(r() * shirt.length)]))
    c.setHex(skins[Math.floor(r() * skins.length)]); fan.setXYZW(i, c.r, c.g, c.b, r())
  })
  mesh.name = 'Stadium crowd'; mesh.frustumCulled = false; root.add(mesh)
  return mesh
}
function halo() {
  return texture(128, 128, (c) => { c.clearRect(0, 0, 128, 128); const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, '#fff3d6aa'); g.addColorStop(0.5, '#ffe2b030'); g.addColorStop(1, '#ffe2b000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
}
export function build(root, { elevation }) {
  const o = group(root, frame.x, 0, frame.z), live = { time: { value: 0 }, lights: { value: 0 } }
  o.rotation.y = frame.turn; o.name = 'Stadium game night'
  const people = crowd(o, live)
  // Lamp heads: racks on both stands and the four masts.
  const glow = new T.SpriteMaterial({ map: halo(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false, toneMapped: false }), lamps = group(o)
  const heads = [[-60.4, 39.6, -17.2, 9.6], [-60.4, 39.6, 17.9, 9.6], [59.2, 35.8, -17.1, 10.6], [59.2, 35.8, 19.3, 10.6]]
  for (const [x, y, z, l] of heads) for (const k of [-0.36, -0.12, 0.12, 0.36]) { const s = new T.Sprite(glow); s.position.set(x, y, z + k * l); s.scale.setScalar(6.4); lamps.add(s) }
  for (const [x, z, y] of [[-52.8, -54.9, 33.6], [60.8, -56.4, 33.6], [-44.2, 54.3, 30.4], [41.9, 57.5, 29.6]]) for (const k of [-0.8, 0.8]) { const s = new T.Sprite(glow); s.position.set(x - Math.sign(x) * 0.6, y - 1.5 + k, z); s.scale.setScalar(6); lamps.add(s) }
  // Ribbon boards along the front of both upper decks.
  const words = texture(2048, 64, (c) => {
    c.fillStyle = '#5d1229'; c.fillRect(0, 0, 2048, 64); c.fillStyle = '#ffc93c'; c.font = 'bold 44px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;['MAKE SOME NOISE', 'TEMPE', 'CAMPUS CHAOS', 'GAME NIGHT'].forEach((t, i) => c.fillText(t, 256 + i * 512, 34)); c.fillStyle = '#fff1c9'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(i * 512 + 2, 32, 9, 0, 7); c.fill() }
  })
  words.wrapS = T.RepeatWrapping; words.repeat.x = 2.4
  const ribbon = new T.MeshBasicMaterial({ map: words, toneMapped: true })
  for (const [x, y, z, l, s] of [[-40.92, 14.68, 0.15, 68, 1], [40.52, 15.98, 0.7, 68, -1]]) { const m = new T.Mesh(new T.PlaneGeometry(l, 0.86), ribbon); m.position.set(x, y, z); m.rotation.y = s * Math.PI / 2; o.add(m) }
  // Flags round both ends of the rim.
  const poles = group(o), flags = new Cloth()
  const rim = [[-43.8, -44], [-39.8, -50.8], [-32.6, -58.4], [-22.4, -61], [22.2, -61.2], [31.4, -58.6], [39.2, -49.6], [43, -42.2], [-44, 43.6], [-40, 51.8], [-32.2, 58.8], [42.8, 44.2], [35.6, 55], [28.6, 60.2]]
  rim.forEach(([x, z], i) => { cyl(poles, x, RIM + 2.4, z, 0.05, 0.07, 5, 0xd9d5cc, 6); flags.banner(x, RIM + 4.8, z, 1, 1.3, 2.4, i % 2 ? gold : maroon, i % 2 ? maroon : gold) })
  bake(poles); o.add(flags.mesh(cloth(live.time)))
  return (t, day, px, pz) => {
    const d = Math.hypot(px - frame.x, pz - frame.z), on = Math.min(1, Math.max(0, (1 - day) * 1.6))
    o.visible = d < 260; people.visible = on > 0.01 && d < 130
    live.time.value = t; live.lights.value = on
    glow.opacity = on * 0.9; lamps.visible = on > 0.01; if (turf.material) turf.material.emissiveIntensity = on * 0.42
    words.offset.x = t * 0.012; ribbon.color.setScalar(0.62 + on * 0.5)
  }
}
