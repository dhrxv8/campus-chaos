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
    // Batched meshes draw through an extension, which has its own calls.
    const extension = gl.getExtension
    gl.getExtension = function (name) {
      const found = extension.call(this, name)
      if (name !== 'WEBGL_multi_draw' || !found || found.quiet) return found
      for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) {
        const real = found[k].bind(found)
        found[k] = (...a) => { if (window.painting) return real(...a) }
      }
      found.quiet = true
      return found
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
