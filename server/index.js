import { createServer as http } from 'node:http'
import { createServer as https } from 'node:https'
import { readFileSync } from 'node:fs'
import { serve } from './socket.js'
import { respond } from './static.js'
import { warm } from './files.js'
const { TLS_KEY, TLS_CERT, HOST = '127.0.0.1', PORT = '3210' } = process.env
if (Boolean(TLS_KEY) !== Boolean(TLS_CERT))
  throw Error('Provide both TLS_KEY and TLS_CERT, or use TLS at your proxy.')
const server = TLS_KEY
  ? https({ key: readFileSync(TLS_KEY), cert: readFileSync(TLS_CERT) }, respond)
  : http(respond)
serve(server)
// A slow or silent caller doesn't get to hold a connection open.
server.headersTimeout = 15000
server.requestTimeout = 30000
server.listen(Number(PORT), HOST, () => {
  console.log(
    'Campus Chaos • ' + (TLS_KEY ? 'https' : 'http') + '://localhost:' + server.address().port,
  )
  warm().catch((e) => console.warn('Files are packed on request instead', e.code || e.message))
})
