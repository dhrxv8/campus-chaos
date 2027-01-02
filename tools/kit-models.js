// Shared by tools/look.js and tools/check-roofs.js: builds campus models in Node, with no browser, and writes PNG files.
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
// A canvas that swallows every call is enough to load the texture code.
const pen = new Proxy({}, {
  get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : /^create.*(Gradient|Pattern)$/.test(k) ? () => ({ addColorStop() {} })
    : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : () => {},
  set: (t, k, v) => { t[k] = v; return true },
})
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => pen, addEventListener() {} })
globalThis.document = { createElement: canvas, createElementNS: canvas, addEventListener() {} }
globalThis.self = globalThis
globalThis.window ??= globalThis
const T = await import('three'), { Campus } = await import('../client/three/places/campus/kit.js'), { buildings } = await import('../client/three/places/campus/index.js'), { find } = await import('../client/three/places/halls-kit.js')
const flat = { glass: 0x6d8794, lit: 0xffe0a0, concrete: 0xc9c0b2, brick: 0xb8694a, clay: 0xb8694a, rock: 0xa58a70 }
// Campus copies its input materials. Populate the shared palette before that copy.
const palette = Object.fromEntries(Object.entries(flat).map(([name, color]) => [name, Object.assign(new T.MeshStandardMaterial({ color }), { name })]))
export const materials = new Proxy(palette, { get: (t, k) => (t[k] ??= Object.assign(new T.MeshStandardMaterial({ color: flat[k] ?? 0xcccccc }), { name: String(k) })) })
// Every campus building with its map rows and outline points; build(root) draws it.
export const models = buildings.map((b) => {
  const rows = Object.fromEntries(b.ids.map((id) => [id, find(id)])), rings = Object.values(rows).flat().map((r) => r[1][0])
  return { ...b, rows, rings, points: rings.flat(), build(root) { const k = new Campus(b.name, materials); b.build(k, rows); return k.build(root) } }
})
export function png(file, w, h, rgb) {
  const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1)
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 }), crc = (b) => { let c = ~0 >>> 0; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }
  const chunk = (name, data) => { const b = Buffer.concat([Buffer.from(name), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o }, head = Buffer.alloc(13)
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8)
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]))
}
