import { issue } from './identity.js'
import { weather } from './weather.js'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../client/', import.meta.url))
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
    }[extname(file)]
    if ((!vendor && !file.startsWith(root)) || !mime) throw Error()
    const data = await readFile(file)
    if(path==='/'||path==='/index.html') issue(req,res)
    res.setHeader('Content-Type', mime + '; charset=utf-8')
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=()')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end()
  }
}
