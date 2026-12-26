import * as T from 'three'
import { box, group, rod, cyl, mesh, ball, unit, bake } from './geometry.js'
import { surface, lettering, finish } from './materials.js'
import { readingTables } from '../core/world.js'
import { rng } from '../core/config.js'
import { leafSpray, groveInstances } from './groves.js'

const ivory = 0xe8e2d9,
  walnut = 0x54382d,
  rail = 0x262729,
  steel = 0x66615e

function spines() {
  return surface('library shelves', '#41372d', null, (c, r) => {
    const binding = [
      '#813a36',
      '#875a39',
      '#d8c69e',
      '#e9e1cc',
      '#4c503b',
      '#2c4653',
      '#945b43',
      '#1c2621',
      '#464268',
      '#b19968',
    ]
    for (let row = 0; row < 6; row++) {
      const y = ((row + 1) * 512) / 6 - 4
      for (let x = 0; x < 506;) {
        const w = 6 + Math.floor(r() * 11),
          h = 47 + Math.floor(r() * 29)
        c.fillStyle = binding[Math.floor(r() * binding.length)]
        c.fillRect(x, y - h, w - 1, h)
        c.fillStyle = '#f9eddb'
        c.fillRect(x, y - 18, w - 1, 12)
        c.fillStyle = '#15171999'
        for (let j = 0; j < 3; j++) c.fillRect(x + 2, y - 15 + j * 2, w - 5, 0.95)
        c.fillStyle = '#fff1ca80'
        c.fillRect(x, y - h + 2, 1, h - 4)
        for (let j = 0; j < 4; j++) c.fillRect(x + 1, y - h + 6 + j * 2.5, w - 3, 1)
        x += w + r() * 2 + (r() > 0.956 ? 20 : 0)
      }
    }
  })
}
function flooring() {
  const tile = surface(
    'terrazzo',
    '#b7ada1',
    2.44,
    (c, r) => {
      for (let i = 0; i < 15000; i++) {
        c.fillStyle = i % 2 ? '#3c322b49' : '#faf7e978'
        c.fillRect(r() * 512, r() * 512, r() * 3, r() * 2)
      }
      c.fillStyle = '#51464388'
      c.fillRect(0, 0, 1.4, 512)
      c.fillRect(0, 0, 512, 1.4)
    },
    { roughness: 0.32 },
  )
  const carpet = surface('reading carpet', '#292835', 3.86, (c, r) => {
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(r() * 9) * 64,
        y = Math.floor(r() * 9) * 64
      c.fillStyle = ['#353138', '#693b39', '#302d37', '#43353d', '#452c38', '#372429'][i % 6]
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() > 0.5 ? 1 : -1) * 64, y + 64)
      c.lineTo(x - 64, y + (r() > 0.5 ? 64 : 0))
      c.fill()
    }
    for (let i = 0; i < 512; i++) {
      c.fillStyle = i % 2 ? '#faf4de12' : '#1819201d'
      c.fillRect(0, i, 512, 1)
    }
  })
  return { tile, carpet }
}
function lounge(o, x, z, angle, fabric) {
  const chair = group(o, x, 0, z)
  chair.rotation.y = angle
  for (const k of [-1, 1]) {
    for (const j of [-1, 1])
      rod(chair, [k * 0.29, 0.027, j * 0.267], [k * 0.171, 0.301, j * 0.152], 0.017, rail)
    ball(chair, k * 0.346, 0.42, -0.043, 0.065, 0.128, 0.31, fabric).rotation.x = 0.35
  }
  ball(chair, 0, 0.283, 0, 0.38, 0.077, 0.344, rail)
  ball(chair, 0, 0.335, 0, 0.354, 0.061, 0.338, fabric)
  ball(chair, 0, 0.561, -0.291, 0.393, 0.337, 0.079, fabric).rotation.x = -0.292
}
function courtyard(o) {
  const r = rng(126)
  const g = group(o)
  // A small modeled garden beyond the reading room's clear window wall.
  box(g, 0, -0.08, -9.124, 42, 0.12, 7.76, 0xe2d9c6)
  box(g, 0, 1.46, -12, 40, 4, 1, 0xd6c9b6)
  box(g, 0, 0.37, -8.94, 30, 0.735, 2.6, 0xa79882)
  const leaves = []
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.476
    rod(g, [x, 0.5, -9], [x + 0.32, 3.406, -9.154], 0.148, walnut, 0.07)
    // The same leafy sprays as the trees outside: a crown on every trunk and a hedge below.
    for (let j = 0; j < 40; j++) {
      const a = j * 2.4, high = j < 26
      leaves.push([
        x + Math.sin(a) * r() * 1.35,
        high ? 2.85 + 1.25 * r() : 0.8 + r() * 0.4,
        -9.46 + Math.cos(a),
        (r() - 0.5) * 1.6,
        (high ? 1.25 : 0.95) + r() * 0.5,
        (high ? 1.2 : 0.85) + r() * 0.4,
        1,
        (r() - 0.5) * 0.9,
        r() * 6.28,
      ])
    }
  }
  bake(g)
  groveInstances(o, new T.PlaneGeometry(1, 1), leafSpray(), leaves, false)
}
export function readingRoom(scene) {
  const o = group(scene),
    stack = spines(),
    { tile, carpet } = flooring()
  o.name = 'Hayden reading room'
  o.scale.setScalar(unit)
  courtyard(o)
  box(o, 0, -0.077, 0, 16.2, 0.136, 11.33, tile)
  box(o, 0, -0.006, -3.079, 16, 0.018, 4.876, carpet)
  for (const k of [-1, 1]) {
    box(o, 7.986 * k, 1.665, 0, 0.105, 3.41, 11, ivory)
    box(o, 7.884 * k, 0.083, 0, 0.146, 0.167, 11, steel)
    const end = group(o, k * 7.851, 0, 0.241)
    end.rotation.y = (-k * Math.PI) / 2
    box(end, 0, 1.28, 0, 3.726, 2.56, 0.069, walnut)
    for (let j = -9; j <= 9; j++) box(end, j * 0.196, 1.28, 0.066, 0.13, 2.53, 0.05, 0x8b6145)
    box(end, 0, 1.643, 0.117, 3.19, 0.448, 0.047, rail)
    lettering(end, 'HAYDEN LIBRARY', 0, 1.662, 0.152, 2.736, 0.327)
    lettering(end, 'READING ROOM', 0, 1.164, 0.104, 1.875, 0.195, '#fff4d8')
  }
  box(o, 0, 1.583, 5.451, 16, 3.265, 0.14, ivory)
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 1.573
    box(o, x, 1.247, 5.05, 1.522, 2.256, 0.076, stack)
    box(o, x - 0.768, 1.242, 5.104, 0.061, 2.408, 0.586, ivory)
    box(o, x, 0.052, 5.078, 1.574, 0.093, 0.594, walnut)
    for (let h = 0; h <= 6; h++) box(o, x, 0.119 + h * 0.376, 4.994, 1.566, 0.036, 0.418, ivory)
    box(o, x, 2.572, 5.026, 1.573, 0.307, 0.178, walnut)
    for (let h = 0; h < 16; h++)
      box(o, x - 0.735 + 0.098 * h, 2.577, 4.936, 0.058, 0.226, 0.021, h % 3 === 1 ? 0xbb9259 : 0x844529)
  }
  box(o, 0, 3.161, 0, 16, 0.155, 11.23, 0xaba59b)
  for (let j = -6; j <= 6; j++) box(o, j * 1.27, 3.068, 0.003, 1.257, 0.05, 11.139, ivory)
  const white = new T.MeshBasicMaterial({ color: 0xfff6db })
  for (const z of [1.183, 3.767]) {
    box(o, 0, 3.031, z, 15.981, 0.031, 0.164, steel)
    box(o, 0, 3.003, z, 15.981, 0.05, 0.128, white)
  }
  box(o, 0, 2.882, -5.428, 16, 0.486, 0.331, ivory)
  for (let j = 0; j <= 12; j++) {
    const x = (j - 6) * 1.326
    box(o, x, 1.39, -5.448, 0.055, 2.779, 0.09, steel)
    if (j % 3 === 0) box(o, x, 1.378, -5.397, 0.276, 2.777, 0.373, ivory)
  }
  box(o, 0, 0.049, -5.437, 16, 0.1, 0.079, rail)
  for (const [j, { x, z }] of readingTables.entries()) {
    cyl(o, x, 2.668, z, 0.011, 0.011, 0.747, rail)
    cyl(o, x, 2.106, z, 0.342, 0.474, 0.398, rail, 32)
    cyl(o, x, 1.909, z, 0.45, 0.447, 0.019, white, 32)
    cyl(o, x, 0.031, z, 0.3, 0.341, 0.057, steel, 24)
    cyl(o, x, 0.216, z, 0.054, 0.126, 0.352, ivory, 20)
    cyl(o, x, 0.422, z, 0.552, 0.541, 0.054, ivory, 28)
    lounge(o, x - 0.983, z - 0.115, 1.16, j % 2 ? 0x565255 : 0x717072)
    lounge(o, x + 0.939, z - 0.199, -1.125, j % 2 ? 0x777679 : 0x454044)
    if (j % 2 === 0) {
      box(o, x, 0.471, z + 0.029, 0.347, 0.044, 0.231, 0x723137).rotation.y = 0.26
      box(o, x, 0.512, z + 0.029, 0.338, 0.044, 0.226, 0xe9e0c5).rotation.y = 0.29
    }
  }
  finish(o)
  o.traverse((m) => {
    if (m.isMesh) m.castShadow = false
  })
  return o
}
