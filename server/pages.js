// Yap posts and rankings as plain web pages. A yap gets a page only when somebody shares it, and
// only from the open campus. Pages carry no author, no script and no cookie.
// Until launch they answer only on this computer. PUBLIC_PAGES=1 opens them to everyone.
import { createHash, randomBytes } from 'node:crypto'
import { store } from './store.js'
import { houseName, blurbs, monthName } from '../client/core/houses.js'

const KEEP = 30 * 86400000, MOST = 500
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const owner = (slug, key) => createHash('sha256').update(slug + '|' + key).digest('hex').slice(0, 32)
export function sharedYaps(dir, clock = Date.now) {
  const file = store(dir, 'shared.json', {}), all = file.data
  const drop = (slug) => delete all[slug] && file.touch()
  const sweep = () => {
    for (const [slug, s] of Object.entries(all)) if (clock() - s.shared > KEEP) drop(slug)
  }
  return {
    // Called when a yap is shared and again whenever it changes. `post` null takes the page down.
    save(slug, post, key) {
      if (!post) return drop(slug)
      if (slug && !Object.hasOwn(all, slug)) return null // taken down or expired: it stays down
      if (!slug) {
        sweep()
        const slugs = Object.keys(all)
        if (slugs.length >= MOST) drop(slugs[0])
        slug = randomBytes(6).toString('base64url').replace(/[-_]/g, 'x')
      }
      all[slug] = { ...post, shared: all[slug]?.shared ?? clock(), by: key ? owner(slug, key) : null }
      file.touch()
      return slug
    },
    // Everything this person wrote comes off the web, including pages from campuses that have closed.
    removeAll(key) {
      const mine = Object.entries(all).filter(([slug, s]) => s.by && s.by === owner(slug, key))
      for (const [slug] of mine) drop(slug)
      return mine.length
    },
    get: (slug) => (sweep(), Object.hasOwn(all, slug) ? all[slug] : null),
    top: () => (sweep(), Object.entries(all).map(([slug, s]) => ({ slug, ...s })).sort((a, b) => b.score - a.score || b.at - a.at).slice(0, 50)),
    flush: file.flush,
    persist: file.save,
  }
}
const css = `*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#3a2461 linear-gradient(#3a2461,#a63a5e 55%,#e07b45) fixed;color:#221a24;font:17px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
main{max-width:640px;margin:auto;padding:22px 16px 50px}header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 18px;color:#fff;margin-bottom:22px}header b{font:italic 900 25px Arial,sans-serif;margin-right:auto}header a{color:#fff;font-weight:600}
h1{color:#fff;font-size:31px;line-height:1.15;margin:0 0 14px}h1+p,.note{color:#fff}article,ol{background:#fff8ee;border-radius:22px 22px 22px 6px;padding:18px 20px;margin:0 0 14px}article p{font-size:22px;margin:4px 0 10px;overflow-wrap:anywhere}article a{color:inherit;text-decoration:none}article.r{margin-left:22px;padding:12px 18px}article.r p{font-size:17px;margin:2px 0}small{color:#6d5c69}
ol{list-style:none}li{display:grid;grid-template-columns:34px 1fr auto;gap:2px 8px;padding:9px 0;border-bottom:1px solid #2a1c2a1f}li:last-child{border:0}li small{grid-column:2}li i{font-style:normal;font-weight:800;color:#b3431f}.go{display:inline-block;background:#fff8ee;color:#221a24;font-weight:700;padding:13px 20px;border-radius:15px 15px 15px 5px;text-decoration:none}.note{font-size:14px;margin-top:24px}`
const html = (title, about, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="format-detection" content="telephone=no"><title>${esc(title)}</title><meta name="description" content="${esc(about)}"><meta property="og:site_name" content="Campus Chaos"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><style>${css}</style></head><body><main><header><b>CAMPUS CHAOS</b><a href="/yap">Yap</a><a href="/rankings">Rankings</a></header>${body}<a class="go" href="/">Play Campus Chaos</a><p class="note">Unofficial fan project, not affiliated with Arizona State University. Every house is made up, and posts are written by players.</p></main></body></html>`
const count = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const day = (at) => new Date(at - 7 * 3600000).toUTCString().slice(5, 11)
const card = (s, link) => `<article>${link ? `<a href="/yap/${s.slug}">` : ''}<small>${s.campus ? 'Campus rumor' : 'Anonymous'} · ${day(s.at)}</small><p>${esc(s.text)}</p><small>${count(s.score, 'point')} · ${count(s.replies.length, 'reply', 'replies')}</small>${link ? '</a>' : ''}</article>`

const loopback = (req) => /^(::1|127\.|::ffff:127\.)/.test(req.socket?.remoteAddress || '') && !req.headers['x-forwarded-for'] && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '')
export function pages({ shared, ballot, db }, open = process.env.PUBLIC_PAGES === '1') {
  function render(path) {
    if (path === '/yap') {
      const list = shared.top()
      return html('Yap · Campus Chaos', 'What Tempe is yelling about, anonymously.', '<h1>Overheard on campus</h1>' + (list.map((s) => card(s, true)).join('') || '<article><p>Nobody has shared a yap yet.</p><small>Open Yap on your in-game phone and share one.</small></article>'))
    }
    const slug = /^\/yap\/([A-Za-z0-9]{8})$/.exec(path)?.[1], s = slug && shared.get(slug)
    if (s) return html('“' + s.text + '”', count(s.score, 'point') + ' on Yap, Campus Chaos', '<h1>Somebody yapped</h1>' + card(s) + s.replies.map((r) => `<article class="r"><small>${esc(r.who)}</small><p>${esc(r.text)}</p></article>`).join(''))
    if (path === '/rankings') {
      const v = ballot.standing(), top = db.top()
      const reign = v.last ? `<article><small>House of the month · ${monthName(v.last.month)}</small><p>${esc(houseName(v.last.id))}</p><small>${esc(blurbs[v.last.id])}</small></article>` : ''
      return html('Rankings · Campus Chaos', 'Top students and the race for house of the month.', '<h1>Campus rankings</h1>' + reign +
        `<h1>House vote, ${monthName(v.month)}</h1><p>${count(v.total, 'vote')} so far</p><ol>${v.list.slice(0, 10).map((r, i) => `<li><i>${i + 1}</i><b>${esc(houseName(r.id))}</b><b>${r.votes}</b><small>${esc(blurbs[r.id])}</small></li>`).join('')}</ol>` +
        '<h1>Top students</h1><ol>' + (top.map((r, i) => `<li><i>${i + 1}</i><b>${esc(r.name)}</b><b>${Number(r.score).toLocaleString('en-US')}</b></li>`).join('') || '<li><i>0</i><b>No scores yet</b></li>') + '</ol>')
    }
  }
  // True when the request was for one of these pages.
  return (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname.replace(/(.)\/$/, '$1')
    if (!/^\/(yap|rankings)(\/|$)/.test(path)) return false
    const body = (open || loopback(req)) && (req.method === 'GET' || req.method === 'HEAD') && render(path)
    res.writeHead(body ? 200 : 404, {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    })
    res.end(body || html('Gone · Campus Chaos', 'This page is gone.', '<h1>That page is gone</h1><article><p>Deleted, expired, or it never happened.</p></article>'))
    return true
  }
}
