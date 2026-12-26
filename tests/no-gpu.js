// A machine without a graphics card needs about a second for one picture of the campus, so real-time
// checks time out there. This leaves the page itself as it is (scene, movement, menus, network) and
// only skips painting, except while `paint` takes a picture. Machines with a graphics card are not touched.
export const slowPaint = process.platform !== 'darwin' && process.env.PAINT !== '1'
export async function skipPainting(target) {
  if (!slowPaint) return
  await target.addInitScript(() => {
    window.painting = false
    const gl = WebGL2RenderingContext.prototype
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      const real = gl[k]
      gl[k] = function (...a) { if (window.painting) return real.apply(this, a) }
    }
  })
}
export async function paint(page, path) {
  if (slowPaint) await page.evaluate(() => new Promise((done) => {
    window.painting = true
    let n = 0
    const next = () => (++n > 3 ? done() : requestAnimationFrame(next))
    next()
  }))
  await page.screenshot({ path, timeout: 120000 })
  if (slowPaint) await page.evaluate(() => { window.painting = false })
}
