import * as T from 'three'
import { texture } from './geometry.js'
import { imagePart } from './surfaces.js'
import { surfaces } from './atlas.js'
import { rng } from '../core/config.js'
// One sheet is four bays by four storeys, about 11.5 by 14.7 metres. Wall areas keep
// full alpha and take the building's own colour. Openings are half alpha and do not.
// Curtain walls keep a partial tint so that coloured glass reads as such.
const N = 1024, C = N / 4
const smooth = ['blank', 'balcony', 'house', 'lattice', 'garage']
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
      if (style === 'punched' || style === 'house') { c.fillStyle = '#efe6d6'; c.fillRect(x + 54, y + (style === 'house' ? 196 : 198), i % 2 && style === 'house' ? 0 : 148, 9) }
    }
  }
}
export function facade(style) {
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
  const map = texture(N, N, (c) => paint(c))
  imagePart(surfaces, (img) => { paint(map.image.getContext('2d'), img); map.needsUpdate = true })
  const night = texture(256, 256, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256)
    if (style === 'garage') { c.fillStyle = '#5d5545'; for (const [x, y, w, h] of holes) c.fillRect(x / 4, y / 4, w / 4, h / 4); return }
    for (const [x, y, w, h, lot] of holes) if (style === 'shop' || lot > 0.54) {
      c.fillStyle = lot > 0.76 ? '#f7cb86' : '#a8936c'; c.fillRect(x / 4 + 1, y / 4 + 1, w / 4 - 2, h / 4 - 2)
    }
  })
  for (const t of [map, night]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8 }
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
  return m
}
