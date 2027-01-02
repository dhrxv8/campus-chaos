// Where a dye lands. Each body's colour mask says which pixels are hair and which are clothing; this
// looks them up across the body's surface. It needs a browser only to unpack the pictures.
//   node tests/dye-browser.js
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { chromium } from 'playwright-core'
import { respond } from '../server/static.js'
import { bodies } from '../client/core/bodies.js'

const http = createServer(respond)
await new Promise((done) => http.listen(0, '127.0.0.1', done))
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(`http://127.0.0.1:${http.address().port}/health`)
  const found = await page.evaluate(async (bodies) => {
    const pixels = async (url) => {
      const bitmap = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
      const g = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')
      g.drawImage(bitmap, 0, 0)
      return { ...g.getImageData(0, 0, bitmap.width, bitmap.height), w: bitmap.width, h: bitmap.height }
    }
    const out = []
    for (const [name, sex] of bodies) {
      const { default: file } = await import(`/three/people/b_${name}.js`)
      const raw = Uint8Array.from(atob(file.bin), (c) => c.charCodeAt(0)).buffer, p = file.meta.parts.body, [, ey, ez] = file.meta.eye
      const pos = new Int16Array(raw, ...p.pos), uv = new Uint16Array(raw, ...p.uv), tint = new Uint8Array(raw, ...p.tint), ix = new Uint16Array(raw, ...p.ix)
      const mask = await pixels(file.mask), colour = await pixels(file.color)
      const texel = (img, u, v) => {
        const i = (Math.min(img.h - 1, Math.floor(v * img.h)) * img.w + Math.min(img.w - 1, Math.floor(u * img.w))) * 4
        return img.data.slice(i, i + 3)
      }
      const count = { name, sex, face: 0, dyed: 0, shirt: 0, white: 0, magenta: 0 }
      for (let t = 0; t < ix.length; t += 3) {
        const corners = [ix[t], ix[t + 1], ix[t + 2]]
        if (corners.some((i) => tint[i] !== 1)) continue
        // A grid of points inside the triangle, because an eyebrow is smaller than most of them.
        for (let a = 1; a < 8; a++) for (let b = 1; a + b < 9; b++) {
          const k = [a / 9, b / 9, (9 - a - b) / 9]
          const mix = (array, size, n) => corners.reduce((s, i, j) => s + array[i * size + n] * k[j], 0)
          const x = (mix(pos, 3, 0) / 32767) * 2, y = (mix(pos, 3, 1) / 32767) * 2, z = (mix(pos, 3, 2) / 32767) * 2
          const u = mix(uv, 2, 0) / 65535, v = mix(uv, 2, 1) / 65535
          const [r, g, bl] = texel(mask, u, v)
          const brow = Math.abs(x) < 0.06 && y > ey + 0.01 && y < ey + 0.03 && z > ez - 0.03
          const beard = Math.abs(x) < 0.05 && y < ey - 0.06 && y > ey - 0.14 && z > ez - 0.06
          if (brow || beard) {
            count.face++
            if (r > 127 && g < 128 && bl > 127) count.dyed++
          }
          if (r > 127 && g < 128 && bl < 128) {
            count.shirt++
            const [cr, cg, cb] = texel(colour, u, v)
            if (Math.min(cr, cg, cb) > 200) count.white++
            if (cr > 150 && cb > 150 && cg < 110) count.magenta++
          }
        }
      }
      out.push(count)
    }
    return out
  }, bodies)

  if (process.env.SHOW) console.table(found)
  for (const b of found) {
    if (b.sex === 'm') {
      assert.ok(b.face > 100, `${b.name}: the check found no brows or chin to look at`)
      assert.ok(b.dyed <= b.face * 0.005, `${b.name}: a hair dye would colour the eyebrows or beard (${b.dyed} of ${b.face} points)`)
    }
  }
  const of = (name) => found.find((b) => b.name === name)
  assert.ok(of('bf01').shirt > 100)
  assert.equal(of('bf01').white, 0, 'a jacket dye would colour the white blouse under bf01\'s blazer')
  assert.equal(of('f12').magenta, 0, 'the print is back on f12\'s hoodie')
  console.log(`Dye masks: ${found.filter((b) => b.sex === 'm').length} faces keep their brows and beards, bf01's blouse and f12's hoodie are clean.`)
} finally {
  await browser.close()
  http.close()
}
