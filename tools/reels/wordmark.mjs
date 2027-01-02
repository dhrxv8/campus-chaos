// The game's own title lettering as a transparent PNG, for end cards.
//   node tools/reels/wordmark.mjs /tmp/reels/wordmark.png
import { createServer } from 'node:http'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { respond } from '../../server/static.js'

const out = process.argv[2] || '/tmp/reels/wordmark.png'
const http = createServer((req, res) => (req.url === '/blank' ? res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><style>body{margin:0;background:transparent}#m{width:880px;padding:30px 50px}svg{width:880px;display:block;overflow:visible}</style><div id="m"></div>') : respond(req, res)))
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--mute-audio'] })
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } })
await page.goto(`http://localhost:${http.address().port}/blank`)
await page.evaluate(async () => (await import('/start.js')).wordmark(document.getElementById('m')))
await page.locator('#m').screenshot({ path: out, omitBackground: true })
await browser.close()
http.close()
