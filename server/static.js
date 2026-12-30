import { issue } from './identity.js'
import { weather } from './weather.js'
import { locate, load, packed, build, page } from './files.js'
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
    // Scripts and styles are asked for by build, and a browser may keep those for good.
    const [, name, rest] = /^\/v\/([0-9a-f]{12})(\/.+)$/.exec(path) || [], home = path === '/' || path === '/index.html'
    const at = locate(home ? '/index.html' : rest || path)
    if (!at) throw Error()
    let entry = await load(at.file)
    res.setHeader('Content-Type', at.type + '; charset=utf-8')
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=()')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Vary', 'Accept-Encoding')
    if (home) {
      entry = { data: Buffer.from(await page(entry.data.toString())), packed: {} }
      res.setHeader('Cache-Control', 'no-cache')
      issue(req, res)
    } else {
      const current = rest && name === (await build()).name
      res.setHeader('Cache-Control', current ? 'public, max-age=31536000, immutable' : 'no-cache')
      res.setHeader('ETag', '"' + entry.tag + '"')
      if ((req.headers?.['if-none-match'] || '').includes('"' + entry.tag + '"')) {
        res.writeHead(304)
        return res.end()
      }
    }
    const { how, body } = await packed(entry, req.headers?.['accept-encoding'])
    if (how) res.setHeader('Content-Encoding', how)
    res.setHeader('Content-Length', body.length)
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end()
  }
}
