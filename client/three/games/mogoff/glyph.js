// Flat pose cards, drawn from the same joints the characters use, so a card can never
// disagree with the pose it asks for.
import * as T from 'three'
import { calls, finishers, chill } from './poses.js'
const all = [...calls, chill, ...finishers]
const at = (v, i) => new T.Euler(v[i], v[i + 1], v[i + 2])
function skeleton(v) {
  const m = new T.Matrix4(), p = (x, y, z) => new T.Vector3(x, y, z)
  const body = new T.Matrix4().makeRotationFromEuler(new T.Euler(v[30], v[31], v[32], 'YXZ'))
  const joint = (parent, e, x, y, z) => parent.clone().multiply(m.makeRotationFromEuler(e).clone().setPosition(x, y, z))
  const waist = p(0, 0.915, 0), spine = joint(body, at(v, 0), 0, 0, 0)
  const back = waist.clone().sub(waist.clone().applyEuler(at(v, 0))).applyMatrix4(body)
  spine.setPosition(back)
  const neck = joint(spine, at(v, 3), 0, 1.57, 0), limbs = []
  const chest = p(0, 1.42, 0).applyMatrix4(spine), hips = waist.clone().applyMatrix4(body)
  for (const [k, s, e, h, n] of [[1, 6, 9, 12, 15], [-1, 18, 21, 24, 27]]) {
    const shoulder = joint(spine, at(v, s), k * 0.215, 1.411, 0), elbow = joint(shoulder, at(v, e), 0, -0.307, 0)
    const hip = joint(body, at(v, h), k * 0.092, 0.925, 0), knee = joint(hip, at(v, n), 0, -0.416, 0.008)
    const o = p(0, 0, 0)
    limbs.push([chest, o.clone().applyMatrix4(shoulder), o.clone().applyMatrix4(elbow), p(0, -0.39, 0).applyMatrix4(elbow)])
    limbs.push([hips, o.clone().applyMatrix4(hip), o.clone().applyMatrix4(knee), p(0, -0.45, 0).applyMatrix4(knee), p(0, -0.47, 0.14).applyMatrix4(knee)])
  }
  return { head: p(0, 0.17, 0.02).applyMatrix4(neck), chest, hips, limbs }
}
const cache = []
export function drawPose(c, index, x, y, size, color) {
  const s = (cache[index] ??= (() => {
    const k = skeleton(all[index]), pts = [k.head, k.chest, k.hips, ...k.limbs.flat()]
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y)
    return { ...k, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, span: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 0.34 }
  })())
  const u = size / s.span, X = (p) => x + (p.x - s.cx) * u, Y = (p) => y - (p.y - s.cy) * u
  c.strokeStyle = c.fillStyle = color
  c.lineCap = c.lineJoin = 'round'
  for (const limb of s.limbs) {
    c.lineWidth = (limb.length > 4 ? 0.17 : 0.13) * u
    c.beginPath()
    limb.forEach((p, i) => (i ? c.lineTo(X(p), Y(p)) : c.moveTo(X(p), Y(p))))
    c.stroke()
  }
  c.lineWidth = 0.3 * u
  c.beginPath(); c.moveTo(X(s.hips), Y(s.hips)); c.lineTo(X(s.chest), Y(s.chest)); c.stroke()
  c.beginPath(); c.arc(X(s.head), Y(s.head), 0.155 * u, 0, 7); c.fill()
}
