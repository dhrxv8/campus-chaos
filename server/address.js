// Who is on the other end. Behind a proxy the socket only shows the proxy, which adds the real address
// to the end of X-Forwarded-For. That is believed from a private network, or for TRUST_PROXY hops.
const INSIDE = /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^(::1$|f[cd])/
export function address(req, hops = process.env.TRUST_PROXY) {
  const peer = req.socket?.remoteAddress || ''
  const chain = String(req.headers?.['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean)
  const back = hops === undefined || hops === '' ? (INSIDE.test(peer) ? 1 : 0) : Number(hops) || 0
  return (back && chain.at(-Math.min(back, chain.length))) || peer
}
