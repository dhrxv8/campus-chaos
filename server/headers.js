// What every answer says about itself, and which requests are turned away at once.
import { createHash } from 'node:crypto'

export function security(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()')
}
// Scripts come from this server, plus the few written into the page, named by their digest. Styles
// may be inline because the panels are built as HTML text. Photos and models pass through blob: and
// data: addresses. Google's map tiles are allowed only when a key for them is set.
export function policy(html, maps = !!process.env.GOOGLE_MAPS_API_KEY) {
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map(([, code]) => " 'sha256-" + createHash('sha256').update(code).digest('base64') + "'")
  const tiles = maps ? ' https://tile.googleapis.com' : ''
  return [
    "default-src 'self'",
    "script-src 'self'" + inline.join(''),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:" + tiles,
    "media-src 'self' data: blob:",
    "connect-src 'self' data: blob:" + tiles,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}
// The game only ever reads, and the operator's routes post to the address alone, so no request
// needs a body or a long one. True when the request has been answered.
export function refuse(req, res) {
  const admin = req.url.startsWith('/admin/')
  const { method = 'GET' } = req
  const status = !(method === 'GET' || method === 'HEAD' || (admin && method === 'POST')) ? 405
    : req.url.length > 2048 ? 414
      : Number(req.headers?.['content-length']) > 0 || req.headers?.['transfer-encoding'] ? 413 : 0
  if (!status) return false
  if (status === 405) res.setHeader('Allow', admin ? 'GET, HEAD, POST' : 'GET, HEAD')
  // Whatever was being sent is not read.
  res.setHeader('Connection', 'close')
  res.writeHead(status)
  res.end()
  return true
}
