import { issue } from './identity.js'
import { security, refuse, policy } from './headers.js'
import { weather } from './weather.js'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { locate, load, packed, build, page } from './files.js'

// Safari probes a video with a two-byte range before requesting the movie. Video is already
// compressed, so it is streamed from disk as it is, never packed or held in memory.
async function video({ file, type }, req, res) {
  const { size, mtimeMs } = await stat(file), tag = '"' + size + '-' + Math.floor(mtimeMs) + '"'
  res.setHeader('Content-Type', type)
  res.setHeader('Accept-Ranges', 'bytes')
  // The film is not part of the build name, so the browser checks its copy each time.
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('ETag', tag)
  if ((req.headers?.['if-none-match'] || '').includes(tag)) {
    res.writeHead(304)
    return res.end()
  }
  let start = 0, end = size - 1
  // A range asked of an older copy gets the whole new one.
  const held = req.headers?.['if-range']
  const range = !held || held === tag ? req.headers?.range : undefined
  if (range) {
    const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(range) || []
    if (from) {
      start = Number(from)
      if (to) end = Math.min(end, Number(to))
    } else start = to ? Math.max(0, size - Number(to)) : size
    if (start > end) {
      res.setHeader('Content-Range', 'bytes */' + size)
      res.writeHead(416)
      return res.end()
    }
    res.statusCode = 206
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size)
  }
  res.setHeader('Content-Length', end - start + 1)
  if (req.method === 'HEAD' || !size) return res.end()
  // Removing the video on skip also closes an unfinished request.
  await pipeline(createReadStream(file, { start, end }), res)
}

// Where saved guests are looked up, once the game server is running.
let book
export const setBook = (b) => (book = b)
// Extra pages, added once the game server is running.
export const extra = []
export async function respond(req, res) {
  try {
    security(req, res)
    if (refuse(req, res)) return
    const path = new URL(req.url, 'http://localhost').pathname
    if (path === '/health') return res.end('ok')
    if (extra.some((page) => page(req, res))) return
    if(path==='/map-config'){
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Content-Type','application/json')
      return res.end(JSON.stringify({key:process.env.GOOGLE_MAPS_API_KEY||'',offset:Number(process.env.TILES_HEIGHT_OFFSET)||0}))
    }
    if (path === '/weather') {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('Content-Type', 'application/json')
      return res.end(JSON.stringify(weather.now()))
    }
    // Scripts and styles are asked for by build, and a browser may keep those for good.
    const [, name, rest] = /^\/v\/([0-9a-f]{12})(\/.+)$/.exec(path) || [], home = path === '/' || path === '/index.html'
    const at = locate(home ? '/index.html' : rest || path)
    if (!at) throw Error()
    if (at.stream) return await video(at, req, res)
    let entry = await load(at.file)
    // An SVG opened on its own is a document, so it gets no script.
    if (at.type === 'image/svg+xml') res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")
    res.setHeader('Content-Type', at.type + '; charset=utf-8')
    res.setHeader('Vary', 'Accept-Encoding')
    if (home) {
      entry = { data: Buffer.from(await page(entry.data.toString())), packed: {} }
      res.setHeader('Cache-Control', 'no-cache')
      issue(req, res, book)
    } else {
      const current = rest && name === (await build()).name
      res.setHeader('Cache-Control', current ? 'public, max-age=31536000, immutable' : 'no-cache')
      res.setHeader('ETag', '"' + entry.tag + '"')
      if ((req.headers?.['if-none-match'] || '').includes('"' + entry.tag + '"')) {
        res.writeHead(304)
        return res.end()
      }
    }
    if (at.type === 'text/html') res.setHeader('Content-Security-Policy', policy(entry.data.toString()))
    const { how, body } = await packed(entry, req.headers?.['accept-encoding'])
    if (how) res.setHeader('Content-Encoding', how)
    res.setHeader('Content-Length', body.length)
    res.end(body)
  } catch {
    // A half-sent answer can't be turned into an error, so the line is cut instead of left hanging.
    if (res.headersSent && !res.writableEnded) return res.destroy()
    if (res.destroyed || res.headersSent) return
    res.writeHead(404)
    res.end()
  }
}
