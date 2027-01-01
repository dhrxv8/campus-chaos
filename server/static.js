import { issue } from './identity.js'
import { weather } from './weather.js'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../client/', import.meta.url))

// Safari probes a video with a two-byte range before requesting the movie.
async function video(file, req, res) {
  const { size } = await stat(file)
  let start = 0, end = size - 1
  res.setHeader('Content-Type', 'video/mp4')
  res.setHeader('Accept-Ranges', 'bytes')
  const range = req.headers?.range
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

// Extra pages, added once the game server is running.
export const extra = []
export async function respond(req, res) {
  try {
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
    const vendor = /^\/vendor\/three\.(core|module)\.min\.js$/.test(path)
    const file = vendor
      ? resolve(root, '../node_modules/three/build/', path.split('/').at(-1))
      : resolve(root, '.' + (path === '/' ? '/index.html' : path))
    const mime = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.svg': 'image/svg+xml',
      '.mp4': 'video/mp4',
    }[extname(file)]
    if ((!vendor && !file.startsWith(root)) || !mime) throw Error()
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=()')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (mime === 'video/mp4') return await video(file, req, res)
    const data = await readFile(file)
    if(path==='/'||path==='/index.html') issue(req,res)
    res.setHeader('Content-Type', mime + '; charset=utf-8')
    res.end(data)
  } catch {
    if (res.destroyed || res.headersSent) return
    res.writeHead(404)
    res.end()
  }
}
