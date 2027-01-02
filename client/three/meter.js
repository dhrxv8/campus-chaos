// What a frame costs and what the scene holds, for the ?stats overlay and the budget checks.
const MB = 1048576
const MAPS = ['map', 'emissiveMap', 'bumpMap', 'normalMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'aoMap']

// Geometry is counted on the graphics card (gpu) and for the copy still held in memory (cpu).
// Textures are counted with their mipmaps, and canvases for the copy the page keeps.
export function weigh(scene) {
  const out = { geometryGpu: 0, geometryCpu: 0, textures: 0, canvases: 0 }
  const seen = new Set()
  const add = (a) => {
    const data = a.data || a
    if (seen.has(data)) return
    seen.add(data)
    const held = data.array?.byteLength || 0
    out.geometryCpu += held
    out.geometryGpu += held || data.bytes || 0
  }
  const texture = (t) => {
    if (seen.has(t)) return
    seen.add(t)
    const image = t.image, w = image?.width || 0, h = image?.height || 0
    const size = t.userData.size || [w, h]
    out.textures += size[0] * size[1] * 4 * (t.generateMipmaps ? 4 / 3 : 1)
    if (image?.getContext) out.canvases += w * h * 4
  }
  scene.traverse((o) => {
    if (o.geometry) {
      for (const a of Object.values(o.geometry.attributes)) add(a)
      if (o.geometry.index) add(o.geometry.index)
    }
    if (o.isInstancedMesh) {
      add(o.instanceMatrix)
      if (o.instanceColor) add(o.instanceColor)
    }
    for (const m of [o.material].flat()) {
      if (!m) continue
      for (const key of MAPS) if (m[key]) texture(m[key])
    }
  })
  for (const key of Object.keys(out)) out[key] = out[key] / MB
  return out
}

// How long the graphics card itself takes over a frame, where the browser will say. Only under ?stats.
function stopwatch(renderer) {
  const gl = globalThis.location?.search.includes('stats') && renderer.getContext?.()
  const clock = gl && gl.getExtension('EXT_disjoint_timer_query_webgl2')
  if (!clock) return null
  let running = null, ms = null
  const waiting = []
  return {
    begin() {
      if (running || waiting.length > 3) return
      running = gl.createQuery()
      gl.beginQuery(clock.TIME_ELAPSED_EXT, running)
    },
    end() {
      if (running) { gl.endQuery(clock.TIME_ELAPSED_EXT); waiting.push(running); running = null }
      // The answer comes a few frames later.
      while (waiting.length && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) {
        const query = waiting.shift()
        if (!gl.getParameter(clock.GPU_DISJOINT_EXT)) {
          const took = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
          ms = ms === null ? took : ms + (took - ms) * 0.1
        }
        gl.deleteQuery(query)
      }
    },
    read: () => (ms === null ? null : +ms.toFixed(1)),
  }
}

export function meter(renderer, scene) {
  const card = stopwatch(renderer)
  // A frame is several passes. Count them together, from the start of one frame to the next.
  if (renderer.info) renderer.info.autoReset = false
  const gaps = []
  let last = 0, began = 0, script = 0, calls = 0, triangles = 0, frames = 0
  return {
    begin(t) {
      if (last && t > last && t - last < 1) {
        gaps.push((t - last) * 1000)
        if (gaps.length > 120) gaps.shift()
      }
      last = t
      began = performance.now()
      renderer.info?.reset()
      card?.begin()
    },
    end() {
      card?.end()
      frames++
      script += (performance.now() - began - script) * 0.1
      calls = renderer.info?.render.calls || 0
      triangles = renderer.info?.render.triangles || 0
    },
    read({ held = true } = {}) {
      const sorted = [...gaps].sort((a, b) => a - b), mean = gaps.reduce((s, g) => s + g, 0) / (gaps.length || 1)
      return {
        fps: mean ? Math.round(1000 / mean) : 0,
        frame: +mean.toFixed(1),
        slowest: +(sorted[Math.floor(sorted.length * 0.95)] || 0).toFixed(1),
        script: +script.toFixed(1),
        graphics: card?.read() ?? null,
        frames,
        calls,
        triangles,
        heap: performance.memory ? performance.memory.usedJSHeapSize / MB : null,
        ...(held && weigh(scene)),
      }
    },
  }
}
