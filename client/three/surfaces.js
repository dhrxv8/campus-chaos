import * as T from 'three'
import { surfaces, windows } from './atlas.js'
import { texture } from './geometry.js'

// Decode both sheets once. Texture placeholders remain usable during first paint
// and in the headless scene tests. Each crop has a small inset against bleeding.
const sheets = new Map()
export function imagePart(url, callback) {
  if (typeof Image === 'undefined') return
  if (!sheets.has(url)) {
    const img = new Image()
    img.src = url
    sheets.set(
      url,
      img.decode().then(() => img),
    )
  }
  sheets
    .get(url)
    .then(callback)
    .catch(() => {})
}
function tile(i, fill) {
  const tex = texture(512, 512, (c) => {
    c.fillStyle = fill
    c.fillRect(0, 0, 512, 512)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  imagePart(surfaces, (img) => {
    const w = img.width / 2,
      h = img.height / 2,
      c = tex.image.getContext('2d')
    c.drawImage(img, (i % 2) * w + 6, Math.floor(i / 2) * h + 6, w - 12, h - 12, 0, 0, 512, 512)
    tex.needsUpdate = true
  })
  return tex
}
let items
function textures() {
  return (items ??= [tile(0, '#aa5838'), tile(1, '#976847'), tile(2, '#bda893'), tile(3, '#699345')])
}
export function masonry(m) {
  const [brick, , stone] = textures()
  for (const surf of [m.brick, m.clay]) {
    surf.map = brick
    surf.bumpMap = brick
    surf.bumpScale = 0.025
    surf.roughness = 0.82
    surf.color.setHex(surf === m.clay ? 0xcebbb4 : 0xf5ede2)
  }
  m.concrete.bumpMap = stone
  m.concrete.bumpScale = 0.012
  m.glass.metalness = 0.48
  m.glass.roughness = 0.16
  m.glass.envMapIntensity = 1.25
  imagePart(windows, (img) => {
    const tex = m.glass.map
    tex.image
      .getContext('2d')
      .drawImage(
        img,
        img.width * 0.51,
        img.height * 0.07,
        img.width * 0.23,
        img.height * 0.168,
        0,
        0,
        512,
        512,
      )
    tex.needsUpdate = true
  })
}
export function fiber(mat) {
  const [, bark] = textures()
  mat.map = bark
  bark.repeat.set(1.35, 6.6)
  mat.bumpMap = bark
  mat.bumpScale = 0.045
  mat.color.set(0xc9bba6)
}
export function bays(tex, style) {
  if (style === 3) return
  imagePart(windows, (img) => {
    const ctx = tex.image.getContext('2d'),
      n = tex.image.width
    ctx.drawImage(img, 0, 0, n, n)
    if (style === 0) {
      const brick = textures()[0]
      for (let i = 0; i < 4; i++) ctx.drawImage(brick.image, 0, (i * n) / 4, n, n * 0.061)
    }
    if (style === 2) {
      ctx.fillStyle = '#23527355'
      ctx.fillRect(0, 0, n, n)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = '#203342'
        ctx.fillRect(0, (j * n) / 4, n, n * 0.056)
        ctx.fillStyle = '#75909f'
        ctx.fillRect(0, (j * n) / 4 + n * 0.029, n, n * 0.004)
      }
    }
    tex.needsUpdate = true
  })
}
// The low-resolution district mask defines OSM roads and paths. Sample fine
// albedo independently, anchored in metres across tile borders.
export function paving(canvas) {
  const m = new T.MeshStandardMaterial({ map: canvas, roughness: 0.88 })
  const [, , aggregate, grass] = textures()
  m.onBeforeCompile = (shader) => {
    shader.uniforms.aggregateMap = { value: aggregate }
    shader.uniforms.grassMap = { value: grass }
    shader.fragmentShader =
      'uniform sampler2D aggregateMap; uniform sampler2D grassMap;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     vec2 tile=vMapUv*42.;
     vec3 stone=texture2D(aggregateMap,tile).rgb;
     float lawn=smoothstep(.003,.066,diffuseColor.g-diffuseColor.r);
     vec3 blades=texture2D(grassMap,vMapUv*33.).rgb;
     float rough=smoothstep(.04,.18,diffuseColor.r-diffuseColor.g);
     vec2 joint=abs(fract(vMapUv*64.)-.5);
     vec2 edge=smoothstep(vec2(.47),vec2(.495),joint);
     float seam=max(edge.x,edge.y)*.18*(1.-smoothstep(.003,.034,fwidth(vMapUv.x)*64.));
     vec3 dust=clamp((stone-vec3(.52,.38,.27))*.7+1.,vec3(.58),vec3(1.32));
     vec3 base=diffuseColor.rgb*dust*(1.-seam*rough);
     vec3 turf=mix(vec3(.062,.109,.026),blades*vec3(1.3,.86,.89),.68);
     diffuseColor.rgb=mix(base,turf,lawn);
   `,
      )
  }
  return m
}
