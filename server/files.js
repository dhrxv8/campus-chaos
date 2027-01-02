// The game's own files, compressed once and kept in memory. The page asks for its scripts under
// /v/BUILD/, where BUILD changes whenever a file changes, so a browser keeps them for good and a
// second visit downloads nothing but the page itself.
import { createHash } from 'node:crypto'
import { readFile, stat, readdir } from 'node:fs/promises'
import { brotliCompress, gzip, constants } from 'node:zlib'
import { promisify } from 'node:util'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../client/', import.meta.url))
const three = fileURLToPath(new URL('../node_modules/three/build/', import.meta.url))
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' }
// Served straight from disk, outside the packing and the build name.
const streamed = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg' }
const br = promisify(brotliCompress), gz = promisify(gzip)
const pack = {
  br: (b) => br(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 6, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }),
  gzip: (b) => gz(b, { level: 7 }),
}
const digest = (b) => createHash('sha256').update(b).digest('base64url').slice(0, 16)
const VENDOR = /^\/vendor\/(three\.(?:core|module)\.min\.js)$/
// Where a web path lives on disk, or null for anything that is not one of the game's files.
export function locate(path) {
  const lib = VENDOR.exec(path)
  if (lib) return { file: resolve(three, lib[1]), type: types['.js'] }
  const file = resolve(root, '.' + path), ext = extname(file), type = types[ext] || streamed[ext]
  return type && file.startsWith(root) ? { file, type, stream: ext in streamed } : null
}
const kept = new Map()
// One file: its bytes, a tag that changes with them, and the packed copies made so far.
export async function load(file) {
  const s = await stat(file), old = kept.get(file)
  if (old && old.at === s.mtimeMs && old.size === s.size) return old
  const data = await readFile(file), entry = { data, at: s.mtimeMs, size: s.size, tag: digest(data), packed: {} }
  kept.set(file, entry)
  return entry
}
// Small files are not worth packing. The promise is kept, so ten people joining at once pack a file once.
export async function packed(entry, accept = '') {
  const how = entry.data.length < 700 ? null : /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null
  return how ? { how, body: await (entry.packed[how] ??= pack[how](entry.data)) } : { how, body: entry.data }
}

async function listing(dir = root, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue
    if (e.isDirectory()) await listing(resolve(dir, e.name), out)
    else if (types[extname(e.name)]) out.push(resolve(dir, e.name))
  }
  return out
}
let plan = null, checked = 0
// The build name and every script the page needs at once, so the browser can fetch them side by side
// instead of discovering them one import at a time. Files are looked at again at most every two seconds.
export async function build(now = Date.now()) {
  if (plan && now - checked < 2000) return plan
  checked = now
  const files = (await listing()).sort(), sum = createHash('sha256')
  for (const file of [...files, resolve(three, 'three.module.min.js'), resolve(three, 'three.core.min.js')]) {
    const s = await stat(file)
    sum.update(file.slice(-60) + s.size + ':' + s.mtimeMs + '\n')
  }
  const name = sum.digest('hex').slice(0, 12)
  if (plan?.name === name) return plan
  const seen = new Set(['/main.js']), queue = ['/main.js']
  while (queue.length) {
    const path = queue.shift(), at = locate(path)
    const text = (await load(at.file)).data.toString()
    // Static imports only: files behind import() are fetched when they are needed.
    for (const [, to] of text.matchAll(/(?:\bfrom|\bimport)\s*['"](\.[^'"\n]+)['"]/g)) {
      const next = new URL(to, 'http://x' + path).pathname
      if (!seen.has(next) && locate(next)) (seen.add(next), queue.push(next))
    }
  }
  return (plan = { name, scripts: ['/vendor/three.module.min.js', '/vendor/three.core.min.js', ...seen] })
}
// The page, pointing at this build.
export async function page(html) {
  const { name, scripts } = await build(), at = '/v/' + name
  return html
    .replace(/(href|src)="\.\/([\w/-]+\.(?:css|js|svg))"/g, (_, a, f) => `${a}="${at}/${f}"`)
    // Link previews need the picture's full address, which only the host knows.
    .replace('content="/assets/', 'content="' + (process.env.PUBLIC_URL || '').replace(/\/$/, '') + '/assets/')
    .replace('"/vendor/three.module.min.js"', `"${at}/vendor/three.module.min.js"`)
    .replace('</head>', scripts.map((s) => `<link rel="modulepreload" href="${at}${s}">`).join('') + '</head>')
}
// Pack everything the first visitor will ask for, off the main thread, one file at a time.
export async function warm() {
  const { scripts } = await build()
  const files = [...new Set([...scripts.map((s) => locate(s).file), ...(await listing())])]
  for (const file of files) await packed(await load(file), 'br').catch(() => {})
  return files.length
}
