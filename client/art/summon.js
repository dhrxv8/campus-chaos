import { clamp, rng } from '../core/config.js'
import { delivery } from '../core/scooter.js'
import { painter } from './pixels.js'

export function flatScooter(c, angle) {
  c.save()
  c.rotate(-angle)
  const { box, oval } = painter(c)
  oval(0, 1, 6, 14, '#15182474')
  box(-3, -14, 6, 28, '#1a2029')
  box(-3, -7, 6, 14, '#246b76')
  box(-2, -6, 4, 11, '#404f55')
  box(-3, -6, 1, 11, '#a3fbff')
  box(2, -6, 1, 11, '#a3fbff')
  box(-7, 6, 14, 3, '#1a2029')
  box(-1, 9, 2, 4, '#f5fff2')
  c.restore()
}

function courier(c, t) {
  const wave = t > 1.18 && t < 1.83
  const { box, poly } = painter(c)
  poly([[-5, -20], [5, -20], [10 + Math.sin(t * 19) * 2, -1], [1, -4], [-10, -2]], '#ede0b9')
  box(-5, -11, 4, 11, '#19303a')
  box(1, -11, 4, 11, '#19303a')
  box(-6, -3, 5, 3, '#e7d7b5')
  box(1, -3, 5, 3, '#e7d7b5')
  box(-6, -23, 12, 15, '#256b70')
  box(-6, -13, 12, 3, '#c98952')
  box(-2, -20, 4, 4, '#84ffff')
  box(-9, -21, 4, 10, '#c98952')
  box(5, -22 - (wave ? Math.floor(3 * Math.sin(t * 26)) : 0), 4, wave ? -8 : 10, '#c98952')
  box(-5, -32, 10, 10, '#eee1be')
  box(-6, -29, 12, 4, '#16313e')
  box(-5, -28, 10, 1, '#9dffff')
}

export function flatSummons(c, state, tile) {
  for (const v of state.parked || []) if (v.summoned) {
    c.save()
    c.translate(v.x * tile, v.y * tile)
    flatScooter(c, v.angle)
    c.restore()
  }
  for (const event of state.summons || []) {
    const t = state.time - event.start
    if (t < 0 || t >= delivery.end) continue
    const hit = Math.max(0, 1 - Math.abs(t - delivery.strike - .08) * 10)
    const shock = Math.max(0, 1 - Math.abs(t - delivery.land) * 3.8)
    const launch = clamp((t - delivery.fly) / (delivery.end - delivery.fly), 0, 1)
    const descent = clamp((delivery.land - t) / (delivery.land - delivery.strike), 0, 1)
    const hx = (event.hx - event.x) * tile, hy = (event.hy - event.y) * tile
    c.save()
    c.translate(event.x * tile, event.y * tile)
    for (let i = 0; i < 3; i++) {
      const r = 6 + Math.min(t, .79) * 37 + i * 5
      c.strokeStyle = i % 2 ? '#ffb776' : '#87f6ff'
      c.globalAlpha = Math.max(shock * .52, Math.sin(launch * Math.PI) * .5) * (1 - i * .19)
      c.lineWidth = 2
      c.beginPath()
      c.ellipse(hx, hy, r, r * .6, 0, 0, Math.PI * 2)
      c.stroke()
    }
    const rand = rng(event.n * 193)
    if (hit || shock > .4 || launch > .1) {
      c.globalAlpha = Math.max(hit * .9, shock * .45, Math.max(0, 1 - Math.abs(launch - .43) * 3) * .7)
      c.strokeStyle = '#9cfaff'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(hx, hy)
      for (let i = 1; i < 10; i++) c.lineTo(hx + (rand() - .5) * 35, hy - i * 12)
      c.stroke()
      c.strokeStyle = '#fffef4'
      c.lineWidth = 1
      c.stroke()
    }
    if (t > delivery.strike) {
      const age = launch ? t - delivery.fly : t - delivery.land
      const spark = rng(event.n * 4177)
      c.globalAlpha = clamp(1 - age * 1.55, 0, .79)
      for (let i = 0; i < 26; i++) {
        const a = spark() * 6.283, speed = spark() * 77
        c.fillStyle = i % 3 ? '#a1ffff' : '#ffa958'
        c.fillRect(hx + Math.cos(a) * age * speed, hy + Math.sin(a) * age * speed * .65 - launch * 86, 2, 2)
      }
      c.save()
      c.globalAlpha = 1 - launch
      c.translate(hx, hy - 109 * descent ** 1.55 - 115 * launch ** 1.7)
      courier(c, t)
      c.restore()
    }
    if (t > delivery.strike && t < delivery.ready) {
      const shift = clamp((delivery.ready - t) / .46, 0, 1)
      c.globalAlpha = Math.min(1, (t - delivery.strike) * 9)
      c.translate(hx * .58 * shift, hy * .58 * shift - shift * (15 + descent * 94))
      flatScooter(c, event.angle + shift * .52)
    }
    c.restore()
  }
}
