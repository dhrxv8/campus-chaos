import * as T from 'three'
import { texture } from './geometry.js'
import { glazed, imagePart, weathered } from './surfaces.js'
import { settle } from './slim.js'
import { fine } from './detail.js'
import { rng } from '../core/config.js'
// One sheet is four bays by four storeys, about 11.5 by 14.7 metres. Wall areas keep
// full alpha and take the building's own colour. Openings are half alpha and do not.
// Curtain walls keep a partial tint so that coloured glass reads as such.
const N = 1024, C = N / 4
const smooth = ['blank', 'balcony', 'house', 'lattice', 'garage', 'stucco', 'splay', 'trellis', 'gallery']
function openings(style, rand) {
  const out = []
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const x = i * C, y = j * C
      if (style === 'punched') out.push([x + 58, y + 62, 140, 136])
      if (style === 'ribbon') out.push([x, y + 70, C, 122])
      if (style === 'curtain') out.push([x + 5, y + 6, C - 10, C - 12])
      if (style === 'slots') for (const k of [28, 156]) out.push([x + k, y + 22, 58, 206])
      if (style === 'fins') for (const k of [14, 78, 142, 206]) out.push([x + k, y + 20, 36, 214])
      if (style === 'balcony') out.push(i % 2 ? [x + 66, y + 74, 124, 118] : [x + 22, y + 44, 212, 176])
      if (style === 'garage') out.push([x + 7, y + 84, C - 14, 124])
      if (style === 'lattice') out.push([x + 66, y + 66, 124, 128])
      if (style === 'house' && i % 2 === 0) out.push([x + 62, y + 92, 132, 104])
      if (style === 'shop') out.push([x + 14, y + 62, C - 28, 186])
      // Residence halls: full-height window strips, paired panes in patchwork masonry, deep
      // splayed recesses, triangles behind a concrete trellis, open galleries, plain stucco.
      if (style === 'strips') out.push([x + 88, y, 80, C])
      if (style === 'patchwork') out.push(j % 2 ? [x + 34, y + 70, 112, 124] : [x + 110, y + 70, 112, 124])
      if (style === 'splay') out.push([x + 44, y + 44, 168, 172])
      if (style === 'trellis') out.push([x, y, C, C])
      if (style === 'gallery') out.push([x + 5, y + 26, C - 10, 184])
      if (style === 'stucco') out.push(i % 4 === 3 ? [x + 84, y + 60, 88, 104] : [x + 48, y + 60, 160, 128])
    }
  return out.map((r) => [...r, rand()])
}
function glazing(c, style, [x, y, w, h, lot]) {
  if (style === 'garage') {
    const g = c.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, '#0e0d0f'); g.addColorStop(1, '#3a3634')
    c.fillStyle = g; c.fillRect(x, y, w, h)
    return
  }
  c.fillStyle = '#2a2a2c'; c.fillRect(x, y, w, h)
  const pad = style === 'curtain' ? 3 : 6, g = c.createLinearGradient(x, y, x + w * 0.4, y + h)
  const cool = lot > 0.5
  if (style === 'curtain') { g.addColorStop(0, '#e4f0f6'); g.addColorStop(0.5, cool ? '#a9c4d2' : '#8fb0c2'); g.addColorStop(1, '#6d8c9e') }
  else { g.addColorStop(0, cool ? '#9fc0cf' : '#6f8b9a'); g.addColorStop(0.42, cool ? '#5d7f90' : '#3f5967')
  g.addColorStop(0.46, '#2f4653'); g.addColorStop(1, '#1d2c36') }
  c.fillStyle = g; c.fillRect(x + pad, y + pad, w - 2 * pad, h - 2 * pad)
  if (lot > 0.62 && style !== 'shop') { c.fillStyle = '#d9d2c255'; c.fillRect(x + pad, y + pad, w - 2 * pad, h * (lot - 0.35)) }
  c.fillStyle = '#26282b'
  const n = Math.max(1, Math.round(w / 70))
  for (let k = 1; k < n; k++) c.fillRect(x + (k * w) / n - 2, y, 4, h)
  if (h > 120) c.fillRect(x, y + h * 0.3, w, 3)
}
const shape = (c, fill, ...p) => { c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); c.fill() }
function hall(c, style, x, y, i, j) {
  if (style === 'strips') {
    c.fillStyle = '#cfd4d6'; c.fillRect(x + 88, y + 206, 80, 50); c.fillRect(x + 88, y, 80, 14)
    c.fillStyle = '#5d6266'; c.fillRect(x + 88, y + 202, 80, 5); c.fillRect(x + 88, y + 12, 80, 4); c.fillRect(x + 126, y + 14, 4, 190)
    c.fillStyle = '#0000001f'; c.fillRect(x + 212, y, 3, C)
  }
  if (style === 'patchwork') {
    // Panels of paler, browner and mauve block, laid over each other like the real walls.
    const k = (i * 7 + j * 5 + ((i * j) % 3)) % 6
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = ['#5c30324a', '#ffffff52', '#6d432638', '#ffffff00', '#4c405048', '#ffffff30'][k]
    const left = j % 2 ? x + 146 : x - 18
    c.fillRect(left, y, 128, C); if (k % 2) c.fillRect(x, y + 194, C, 62)
    c.globalCompositeOperation = 'source-over'
    const u = j % 2 ? x + 34 : x + 110
    c.fillStyle = '#d8cfc0'; c.fillRect(u - 4, y + 194, 120, 8)
    c.fillStyle = '#2b2c2e'; c.fillRect(u + 66, y + 70, 6, 124)
  }
  if (style === 'splay') {
    for (const t of [64, 128, 192]) { c.fillStyle = '#00000014'; c.fillRect(x, y + t, 44, 3); c.fillRect(x + 212, y + t, 44, 3); c.fillRect(x + 22, y, 3, C) }
    // Sloping copper reveal on one side, shaded head, bright blade on the other.
    shape(c, '#8c4a34', x + 212, y + 44, x + 212, y + 216, x + 142, y + 196, x + 142, y + 72)
    shape(c, '#33221d', x + 44, y + 44, x + 212, y + 44, x + 142, y + 72, x + 70, y + 72)
    shape(c, '#b9865f', x + 44, y + 216, x + 212, y + 216, x + 142, y + 196, x + 70, y + 196)
  }
  if (style === 'trellis') {
    c.fillStyle = '#54403a'
    for (const s of [-1, 0, 1]) {
      const [a, b, d] = [[0, 0], [C, 0], [C / 2, C]].map(([u, v]) => [x + u + s * C + (j % 2 ? C / 2 : 0), y + v])
      c.save(); c.beginPath(); c.rect(x, y, C, C); c.clip()
      shape(c, '#54403a', ...a, ...b, ...d)
      c.strokeStyle = '#e6dccb'; c.lineWidth = 22; c.beginPath(); c.moveTo(...a); c.lineTo(...d); c.lineTo(...b); c.stroke()
      c.restore()
    }
    c.fillStyle = '#e6dccb'; c.fillRect(x, y, C, 12); c.fillRect(x, y + C - 12, C, 12)
  }
  if (style === 'gallery') {
    c.fillStyle = '#efe8da'; c.fillRect(x + 122, y + 26, 12, 184); c.fillRect(x, y + 210, C, 14)
    c.fillStyle = '#4a4540'; c.fillRect(x, y + 150, C, 5); for (let k = 0; k < 16; k++) c.fillRect(x + k * 16, y + 150, 3, 60)
  }
  if (style === 'stucco') { c.fillStyle = '#00000012'; c.fillRect(x, y, 2, C) }
}
function relief(c, style) {
  for (let j = 0; j < 4; j++) {
    const y = j * C
    if (style !== 'curtain' && style !== 'fins') {
      c.fillStyle = '#00000022'; c.fillRect(0, y + C - 5, N, 5)
      c.fillStyle = '#ffffff2e'; c.fillRect(0, y, N, 3)
    }
    for (let i = 0; i < 4; i++) {
      const x = i * C
      if (style === 'fins') for (const k of [0, 64, 128, 192]) { c.fillStyle = '#ffffff40'; c.fillRect(x + k, y, 5, C); c.fillStyle = '#00000050'; c.fillRect(x + k + 52, y, 10, C) }
      if (style === 'slots') { c.fillStyle = '#00000030'; c.fillRect(x + 124, y, 4, C) }
      if (style === 'lattice') {
        c.strokeStyle = '#f0eae0'; c.lineWidth = 15; c.beginPath()
        c.moveTo(x + C / 2, y); c.lineTo(x + C, y + C / 2); c.lineTo(x + C / 2, y + C); c.lineTo(x, y + C / 2); c.closePath(); c.stroke()
      }
      if (style === 'blank') { c.fillStyle = '#0000001c'; c.fillRect(x, y, 3, C) }
      if (style === 'balcony' && !(i % 2)) {
        c.fillStyle = '#4b4742'; c.fillRect(x + 16, y + 150, 224, 6)
        for (let k = 0; k < 19; k++) c.fillRect(x + 20 + k * 12, y + 150, 3, 72)
        c.fillStyle = '#efe7da'; c.fillRect(x + 12, y + 220, 232, 12)
      }
      hall(c, style, x, y, i, j)
      if (style === 'punched' || style === 'house') { c.fillStyle = '#efe6d6'; c.fillRect(x + 54, y + (style === 'house' ? 196 : 198), i % 2 && style === 'house' ? 0 : 148, 9) }
    }
  }
}
// The city and the halls ask for the same sheets. Paint each once.
const painted = new Map()
function sheet(style) {
  if (painted.has(style)) return painted.get(style)
  const rand = rng(style.length * 91 + style.charCodeAt(1)), holes = openings(style, rand)
  function paint(c, img) {
    c.globalCompositeOperation = 'source-over'
    c.clearRect(0, 0, N, N)
    c.fillStyle = '#f1eeea'; c.fillRect(0, 0, N, N)
    if (img) {
      const w = img.width / 2, h = img.height / 2, stone = smooth.includes(style) || style === 'curtain'
      c.filter = stone ? 'grayscale(1) brightness(1.3) contrast(.5)' : 'grayscale(1) brightness(2.5) contrast(.55)'
      const n = stone ? 4 : 11, d = N / n
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++)
        c.drawImage(img, 6, (stone ? h : 0) + 6, w - 12, h - 12, i * d, j * d, d, d)
      c.filter = 'none'
      c.fillStyle = stone ? '#ffffff66' : '#ffffff22'; c.fillRect(0, 0, N, N)
    }
    // Recess shadow first, then the opening cut out of the tint mask.
    for (const [x, y, w, h] of holes) { c.fillStyle = '#00000059'; c.fillRect(x - 4, y - 5, w + 8, h + 8) }
    for (const r of holes) glazing(c, style, r)
    relief(c, style)
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = style === 'curtain' ? 'rgba(0,0,0,.22)' : 'rgba(0,0,0,.5)'
    for (const [x, y, w, h] of holes) c.fillRect(x, y, w, h)
    c.globalCompositeOperation = 'source-over'
  }
  const map = texture(N, N, (c) => paint(c), fine())
  imagePart('surfaces', (img) => { paint(map.image.getContext('2d'), img); settle(map).needsUpdate = true })
  const night = texture(256, 256, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256)
    if (style === 'garage') { c.fillStyle = '#5d5545'; for (const [x, y, w, h] of holes) c.fillRect(x / 4, y / 4, w / 4, h / 4); return }
    if (style === 'trellis') {
      // Only the upright glass triangles light up.
      for (const [x, y, w, h, lot] of holes) if (lot > 0.5) for (const s of [0, 1]) {
        const cx = (x + (y / C) % 2 * 128 + s * C) / 4, top = y / 4
        shape(c, lot > 0.76 ? '#f7cb86' : '#a8936c', cx, top + 9, cx + 24, top + 60, cx - 24, top + 60)
      }
      return
    }
    for (const [x, y, w, h, lot] of holes) if (style === 'shop' || lot > 0.54) {
      c.fillStyle = lot > 0.76 ? '#f7cb86' : '#a8936c'; c.fillRect(x / 4 + 1, y / 4 + 1, w / 4 - 2, h / 4 - 2)
    }
  })
  for (const t of [map, night]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8 }
  night.userData.final = true
  painted.set(style, { map, night })
  return painted.get(style)
}
export function facade(style) {
  const { map, night } = sheet(style)
  const m = new T.MeshStandardMaterial({
    map, emissiveMap: night, emissive: 0xffe0ab, emissiveIntensity: 0, vertexColors: true, side: T.DoubleSide,
    roughness: style === 'curtain' ? 0.32 : 0.82, metalness: style === 'curtain' ? 0.12 : 0,
  })
  m.name = 'facade ' + style
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
      'diffuseColor.rgb*=mix(vec3(1.),vColor,clamp(diffuseColor.a*2.-1.,0.,1.));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.16,max(.4,roughnessFactor),clamp(diffuseColor.a*2.-1.,0.,1.));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(.38,metalnessFactor,clamp(diffuseColor.a*2.-1.,0.,1.));')
  }
  return glazed(weathered(m, 0.65), '(1.-clamp(diffuseColor.a*2.-1.,0.,1.))')
}
