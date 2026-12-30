// Compares the roofs of the campus models with the laser survey, seen from straight above.
//   node tools/check-roofs.js SURVEY_DIR [NAMES] [OUT.png]
// SURVEY_DIR holds top.npy, made from the USGS laser survey with tools/survey_points.py: the highest laser point (2020-21) on a grid of
// 4 pixels per map unit, in metres above the map's zero level. NAMES is a regular expression, all buildings by default.
// Prints, for each building: how much of its outline is drawn, the middle height difference, the share of roof more
// than 1 m off, and the main roof levels of both in metres above the ground (share of the roof in brackets).
// The picture shows three panels per building: laser, game, and the difference (red: game too high, blue: too low).
// Buildings finished after the survey (Mill Avenue halls, University Gateway) cannot be judged this way.
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { models, png } from './kit-models.js'
const [dir, names = '.', out] = process.argv.slice(2), P = 4, X0 = 440, Z0 = 640
const file = readFileSync(dir + '/top.npy'), start = 10 + file.readUInt16LE(8), [TH, TW] = /\((\d+), (\d+)\)/.exec(file.toString('latin1', 10, start)).slice(1).map(Number)
const top = new Float32Array(file.buffer.slice(file.byteOffset + start, file.byteOffset + start + TH * TW * 4)), sheet = [], rows = [], want = new RegExp(names, 'i')
const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
for (const b of models) {
  if (!want.test(b.name) || !b.points.length) continue
  const xs = b.points.map((p) => p[0]), zs = b.points.map((p) => p[1]), x0 = Math.floor(Math.min(...xs)) - 6, z0 = Math.floor(Math.min(...zs)) - 6, w = (Math.ceil(Math.max(...xs)) + 6 - x0) * P, h = (Math.ceil(Math.max(...zs)) + 6 - z0) * P, game = new Float32Array(w * h).fill(-99)
  if (x0 < X0 || z0 < Z0 || (x0 - X0) * P + w > TW || (z0 - Z0) * P + h > TH) { console.log('outside the survey picture:', b.name); continue }
  const root = new T.Group(), v = new T.Vector3(); b.build(root); root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isMesh) return
    const A = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : A.count
    for (let i = 0; i < n; i += 3) {
      const q = [0, 1, 2].map((j) => { v.fromBufferAttribute(A, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld); return [(v.x - x0) * P, (v.z - z0) * P, v.y * 1.6] }), a = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])
      if (Math.abs(a) < 1e-6) continue
      const X = q.map((p) => p[0]), Y = q.map((p) => p[1])
      for (let y = Math.max(0, Math.ceil(Math.min(...Y) - 0.5)); y <= Math.min(h - 1, Math.floor(Math.max(...Y) - 0.5)); y++) for (let x = Math.max(0, Math.ceil(Math.min(...X) - 0.5)); x <= Math.min(w - 1, Math.floor(Math.max(...X) - 0.5)); x++) {
        const s = ((x + 0.5 - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (y + 0.5 - q[0][1])) / a, t = ((q[1][0] - q[0][0]) * (y + 0.5 - q[0][1]) - (x + 0.5 - q[0][0]) * (q[1][1] - q[0][1])) / a
        if (s >= 0 && t >= 0 && s + t <= 1) game[y * w + x] = Math.max(game[y * w + x], q[0][2] * (1 - s - t) + q[1][2] * s + q[2][2] * t)
      }
    }
  })
  // Laser: fill cells without a point from their neighbours, then take the middle of 3 by 3 cells.
  const raw = (x, y) => top[Math.max(0, Math.min(TH - 1, (z0 - Z0) * P + y)) * TW + Math.max(0, Math.min(TW - 1, (x0 - X0) * P + x))], laser = new Float32Array(w * h), near = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { near.length = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = raw(x + i, y + j); if (q > -50) near.push(q) } laser[y * w + x] = near.length ? near.sort((a, c) => a - c)[near.length >> 1] : NaN }
  const inside = new Uint8Array(w * h), edge = (x, y) => [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].every(([a, c]) => b.rings.some((r) => inRing(r, x0 + (x + 0.5) / P + a, z0 + (y + 0.5) / P + c))), low = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = y * w + x; inside[c] = edge(x, y) ? 1 : 0; if (!inside[c] && laser[c] === laser[c]) low.push(laser[c]) }
  low.sort((a, c) => a - c)
  const ground = low[Math.floor(low.length * 0.2)] ?? 0, diff = []; let cells = 0, drawn = 0
  for (let c = 0; c < w * h; c++) if (inside[c]) { cells++; if (game[c] > -50) { drawn++; if (laser[c] === laser[c]) diff.push(game[c] - laser[c]) } }
  const levels = (g) => { const n = new Map(); let all = 0; for (let c = 0; c < w * h; c++) if (inside[c] && g[c] > ground + 1.5) { const k = Math.floor((g[c] - ground) * 2) / 2 + 0.25; n.set(k, (n.get(k) ?? 0) + 1); all++ } return [...n].sort((a, c) => c[1] - a[1]).slice(0, 6).filter(([, q]) => q > all * 0.03).sort((a, c) => a[0] - c[0]).map(([k, q]) => `${k.toFixed(1)}(${Math.round((100 * q) / all)}%)`).join(' ') }
  const off = diff.filter((d) => Math.abs(d) > 1).length / (diff.length || 1); diff.sort((a, c) => a - c)
  rows.push([off, `${b.name.slice(0, 34).padEnd(34)} drawn ${Math.round((100 * drawn) / cells)}%  middle ${(diff[diff.length >> 1] ?? NaN).toFixed(2)} m  off by >1 m: ${Math.round(off * 100)}%  | laser ${levels(laser)} | game ${levels(game)}`])
  if (out) {
    const W = w * 3 + 8, img = new Uint8Array(W * h * 3).fill(255), high = Math.max(ground + 4, [...laser].filter((z) => z === z).sort((a, c) => a - c)[Math.floor(w * h * 0.99)] ?? 0), grey = (z) => Math.max(0, Math.min(255, 10 + ((z - ground + 1) / (high - ground + 1)) * 235)), set = (x, y, c) => img.set(c, (y * W + x) * 3)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = y * w + x, on = game[c] > -50, d = Math.max(-1, Math.min(1, (game[c] - laser[c]) / 3)), g = grey(laser[c]) || 0, m = on ? grey(game[c]) : 0
      set(x, y, [g, g, g]); set(w + 4 + x, y, [m, m, m]); set(2 * w + 8 + x, y, !on || d !== d ? [30, 30, 30] : d > 0 ? [200 + 55 * d, 200 - 200 * d, 200 - 200 * d] : [200 + 200 * d, 200 + 200 * d, 200 - 55 * d])
      const next = (i, j) => b.rings.some((r) => inRing(r, x0 + (x + i + 0.5) / P, z0 + (y + j + 0.5) / P)); if (next(0, 0) !== next(1, 0) || next(0, 0) !== next(0, 1)) { set(x, y, [255, 220, 0]); set(w + 4 + x, y, [255, 220, 0]); set(2 * w + 8 + x, y, [0, 0, 0]) }
    }
    sheet.push([W, h, img, b.name, x0, z0])
  }
}
for (const [, line] of rows.sort((a, c) => c[0] - a[0])) console.log(line)
if (out && sheet.length) {
  const C = Math.min(3, sheet.length), wide = Math.max(...sheet.map((s) => s[0])), at = Array(C).fill(0), place = sheet.map((s) => { const k = at.indexOf(Math.min(...at)), y = at[k]; at[k] += s[1] + 8; return [k * (wide + 8), y] }), W = C * (wide + 8), H = Math.max(...at), all = new Uint8Array(W * H * 3).fill(60)
  sheet.forEach(([w, h, img, name, x, z], i) => { for (let y = 0; y < h; y++) all.set(img.subarray(y * w * 3, (y + 1) * w * 3), ((place[i][1] + y) * W + place[i][0]) * 3); console.log(`${name}: at ${place[i]} in the picture, its top left corner is x ${x}, z ${z}`) })
  png(out, W, H, all)
}
