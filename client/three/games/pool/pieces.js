import * as T from 'three'
import { group, mesh, rod, bake, texture } from '../../geometry.js'
import { pockets, R } from '../../../core/games/pool/table.js'
import { DROP, sample } from '../../../core/games/pool/sim.js'
import { TOP, own } from './lounge.js'

export const colors = ['#fff7de', '#ffbf09', '#1548d5', '#ed2536', '#8b36c9', '#ff6914', '#048754', '#9f1d3c', '#10122a']
export const tint = (i) => colors[i > 8 ? i - 8 : i]
function skin(id) {
  return texture(256, 128, (c, w, h) => {
    c.fillStyle = '#fff9e7'; c.fillRect(0, 0, w, h)
    if (!id) return
    c.fillStyle = tint(id)
    const band = id > 8 ? 38 : 0
    c.fillRect(0, band, w, h - 2 * band)
    for (const x of [64, 192]) {
      c.fillStyle = '#fffaed'; c.beginPath(); c.arc(x, 64, 19.5, 0, 2 * Math.PI); c.fill()
      c.fillStyle = '#0c1023'; c.textAlign = 'center'
      c.font = '900 ' + (id >= 10 ? 25 : 32) + 'px Arial,sans-serif'
      c.fillText(id, x, id >= 10 ? 72 : 75)
      if (id === 6 || id === 9) c.fillRect(x - 6, 76, 12, 2)
    }
  })
}
export function pieces(root, camera) {
  const cue = group(root)
  for (const [a, b, r1, r2, color] of [
    [0, 0.013, 0.007, 0.007, 0x38b8d2], [0.013, 0.05, 0.0072, 0.0075, 0xfff3d0],
    [0.05, 0.84, 0.0076, 0.015, 0xffbb64], [0.84, 0.92, 0.015, 0.016, 0x6f2433],
    [0.92, 0.945, 0.016, 0.016, 0xffc458], [0.945, 1.39, 0.0161, 0.022, 0x20172d],
    [1.39, 1.42, 0.022, 0.022, 0xffbe54], [1.42, 1.47, 0.022, 0.022, 0x57223c],
  ]) rod(cue, [-a, 0, 0], [-b, 0, 0], r1, color, r2, 14)
  bake(cue).geometry.userData.own = true
  const shadow = new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: texture(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 3, 32, 32, 32)
      g.addColorStop(0, '#041324bf'); g.addColorStop(0.37, '#02141b75'); g.addColorStop(1, '#03172200')
      c.fillStyle = g; c.fillRect(0, 0, 64, 64)
    }),
  })
  const sphere = own(new T.SphereGeometry(R, 32, 20)), disk = own(new T.PlaneGeometry(3.9 * R, 3.9 * R))
  const balls = Array.from({ length: 16 }, (_, i) => {
    const mat = new T.MeshStandardMaterial({ map: skin(i), roughness: 0.24, envMapIntensity: 0.45 })
    const ball = mesh(root, sphere, mat, 0, 0, 0), shade = mesh(root, disk, shadow, 0, 0, 0)
    ball.castShadow = ball.receiveShadow = shade.castShadow = shade.receiveShadow = false
    shade.rotation.x = -Math.PI / 2
    return { ball, shade }
  })
  const axis = new T.Vector3()
  return {
    frame(layout, shot, tau, aim, t) {
      for (let id = 0; id < 16; id++) {
        const { ball, shade } = balls[id], path = shot?.paths[id]
        const pot = path && shot.hits.find((h) => h[1] === 'pot' && h[2] === id)
        const fall = pot ? T.MathUtils.clamp((tau - pot[0] / 1000) / DROP, 0, 1) : 0
        ball.visible = shade.visible = !!layout[id] && fall < 1
        if (!ball.visible) continue
        const [x, z] = path ? sample(path, tau) : layout[id]
        ball.position.set(x, TOP + R, z)
        if (fall) {
          const [px, pz] = pockets[pot[3]]
          ball.position.x += (px - x) * fall
          ball.position.z += (pz - z) * fall
          ball.position.y -= fall ** 2 * R * 2.2
        }
        shade.position.set(x + 0.006, TOP + 0.001, z + 0.009)
        ball.quaternion.copy(camera.quaternion)
        // Roll about each segment's horizontal axle. At rest, present the number.
        if (path && tau > 0) {
          let turn = 0
          for (let k = 3; k < path.length && path[k - 3] < tau * 1000; k += 3) {
            axis.set(path[k + 2] - path[k - 1], 0, path[k - 2] - path[k + 1])
            turn += axis.length() / (R * 10000) * Math.min(1, (tau * 1000 - path[k - 3]) / (path[k] - path[k - 3]))
          }
          const ease = T.MathUtils.smoothstep(tau - path.at(-3) / 1000, 0, 0.26)
          if (axis.lengthSq() && ease < 1) ball.rotateOnWorldAxis(axis.normalize(), turn - Math.round(turn / (2 * Math.PI)) * 2 * Math.PI * ease)
        }
      }
      cue.visible = !!aim && !!layout[0]
      if (cue.visible) {
        const { angle, power, side, follow } = aim, dx = Math.cos(angle), dz = Math.sin(angle)
        const back = shot ? R + (0.03 + power * 0.16) * T.MathUtils.clamp(-tau / 0.15, 0, 1) : R + 0.039 + power * (0.091 + 0.013 * Math.sin(t * 3.6))
        cue.position.set(layout[0][0] - dx * back - dz * side * R * 0.59, TOP + R + follow * R * 0.62, layout[0][1] - dz * back + dx * side * R * 0.59)
        cue.rotation.set(0, -angle, -0.115, 'YXZ')
      }
    },
    dispose() {
      for (const { ball } of balls) { ball.material.map.dispose(); ball.material.dispose() }
      shadow.map.dispose(); shadow.dispose()
    },
  }
}
