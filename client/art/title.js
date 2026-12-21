import { painter, star, cactus, buffer, palm, ink, cream, gold } from './pixels.js'
import { avatar } from './avatars.js'
import { rng } from '../core/config.js'
// Hand-lettered varsity blocks. Each bit is a three-pixel cell.
const glyphs = {
  C: ['0111110', '1111111', '1100011', '1100000', '1100000', '1100011', '1111111', '0111110'],
  A: ['0011100', '0111110', '1110111', '1100011', '1111111', '1111111', '1100011', '1100011'],
  M: [
    '110000011',
    '111000111',
    '111101111',
    '111111111',
    '110111011',
    '110010011',
    '110000011',
    '110000011',
  ],
  P: ['1111110', '1111111', '1100011', '1100011', '1111111', '1111110', '1100000', '1100000'],
  U: ['1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '1111111', '0111110'],
  S: ['0111111', '1111111', '1100000', '1111110', '0111111', '0000011', '1111111', '1111110'],
  H: ['1100011', '1100011', '1100011', '1111111', '1111111', '1100011', '1100011', '1100011'],
  O: ['0111110', '1111111', '1100011', '1100011', '1100011', '1100011', '1111111', '0111110'],
}
function logo(c) {
  const { box } = painter(c)
  function word(s, y, k, colors) {
    const points = []
    let x = (252 - ([...s].reduce((a, l) => a + glyphs[l][0].length + 1, 0) - 1) * k) / 2
    for (const l of s) {
      glyphs[l].forEach((row, j) =>
        [...row].forEach((n, i) => {
          if (n === '1')
            points.push([
              x + i * k,
              y + j * k,
              j,
              glyphs[l][j - 1]?.[i] !== '1',
              glyphs[l][j + 1]?.[i] !== '1',
            ])
        }),
      )
      x += (glyphs[l][0].length + 1) * k
    }
    for (const [weight, off, color] of [
      [5, 5, ink],
      [5, 0, ink],
      [3, 5, '#721934'],
      [3, 2, '#a22639'],
      [2, 0, ink],
    ]) {
      for (const [x, y] of points)
        box(x - weight, y - weight + off, k + weight * 2, k + weight * 2, color)
    }
    for (const [x, y, j, top, bottom] of points) {
      box(x, y, k, k, j >= 5 ? colors[1] : colors[0])
      if (top) box(x, y, k, 1, colors[2])
      if (bottom) box(x, y + k - 1, k, 1, colors[3])
    }
  }
  word('CAMPUS', 8, 4, ['#fffae7', '#ffe1ae', '#fff', '#ed986c'])
  word('CHAOS', 46, 5, ['#ffd83b', '#ffab20', '#fff294', '#ea5518'])
  star(c, 13, 64, '#fff996', 5)
  star(c, 240, 60, '#fff6ad', 4)
  star(c, 210, 4, '#fff', 3)
}
function panorama(c) {
  const { box: b, line, oval, sky, poly } = painter(c),
    r = rng(86)
  sky(0, 0, 640, 223, ['#51498c', '#ac63a0', '#ed788b', '#ffa078', '#ffcd79', '#ffdc89'])
  const glow = c.createRadialGradient(306, 181, 18, 306, 181, 128)
  glow.addColorStop(0, '#ffeb82da')
  glow.addColorStop(1, '#ffb75500')
  b(0, 0, 640, 233, glow)
  oval(305, 181, 36, 36, '#ffde75')
  oval(305, 181, 32, 32, '#fff5b5')
  for (let j = 0; j < 60; j++) {
    const x = r() * 640,
      y = 10 + r() * 180,
      w = 8 + r() * 55
    const hue = y < 95 ? '#fe9a9e' : '#ffd192'
    b(x, y, w, 1, hue)
    b(x + 2, y - 2, w * 0.7, 2, hue)
    for (let i = 0; i < 4; i++) {
      let u = x + r() * w * 0.72,
        h = 1 + (r() * w) / 9
      b(u, y - h, w * 0.3, h, hue)
      b(u + 3, y - h - 1, w * 0.16, 2, hue)
    }
    b(x - 8, y + 3, w * 0.5, 1, hue)
  }
  for (let i = 0; i < 95; i++) b(r() * 640, r() * 95, 1, 1, '#fff1bc90')
  // Sonoran ridges
  for (let j = 0; j < 3; j++) {
    let drift = 0
    for (let x = 0; x < 640; x++) {
      drift = drift * 0.97 + r() * 2 - 1
      let y =
        202 +
        j * 12 +
        drift +
        Math.sin(x * 0.04 + j) * 8 +
        Math.cos(x * 0.14) * 2 -
        Math.max(0, 44 - Math.abs(x - 391) * 0.7)
      b(x, y, 1, 260 - y, ['#da726b', '#b14e60', '#803c59'][j])
    }
  }
  for (let i = 0; i < 75; i++) {
    let x = Math.floor(r() * 640),
      y = 199 + r() * 35,
      w = Math.floor(6 + r() * 17)
    b(x, y, w, 55, '#703757')
    b(x + 2, y - 3, w / 2, 4, '#703757')
    b(x, y, w, 2, '#ed8962')
    for (let k = 2; k < w - 2; k += 4)
      for (let z = 4; z < 24; z += 4) b(x + k, y + z, 2, 2, r() < 0.25 ? gold : '#9a515e')
  }
  for (let i = 0; i < 25; i++) palm(c, r() * 640, 252, 21 + r() * 43, true, r() * 6 - 3)
  // Old Main with a copper cupola, belted brick courses, recessed windows and stairs.
  function oldMain(x, y) {
    c.save()
    c.translate(x, y)
    function tower(x, y, w, h, roof) {
      b(x - 2, y, w + 4, h, ink)
      b(x, y, w, h, '#ab4544')
      b(x + w - 6, y, 6, h, '#ea7350')
      poly(
        [
          [x - 4, y],
          [x + w * 0.2, y - roof],
          [x + w * 0.8, y - roof],
          [x + w + 4, y],
        ],
        '#382439',
      )
      poly(
        [
          [x + w * 0.15, y - 2],
          [x + w * 0.5, y - roof + 1],
          [x + w * 0.8, y - roof + 1],
          [x + w + 2, y - 2],
        ],
        '#873546',
      )
      for (let j = 0; j < h - 8; j += 18) {
        b(x - 2, y + j, w + 4, 4, '#481f39')
        b(x - 2, y + j, w + 4, 2, '#ffaf68')
        for (let a = 4; a < w - 4; a += 9) {
          let u = x + a,
            v = y + j + 6
          b(u - 1, v, 7, 10, '#ed7750')
          b(u, v - 1, 5, 11, '#4b2440')
          b(u + 1, v, 3, 9, '#ffcb63')
          b(u + 2, v, 1, 9, '#963643')
          b(u, v + 3, 5, 1, '#622437')
          b(u - 1, v + 9, 7, 1, '#ffb65f')
        }
      }
    }
    tower(-81, -47, 162, 47, 18)
    for (const a of [-67, 42]) tower(a, -54, 25, 54, 14)
    tower(-21, -64, 42, 64, 18)
    tower(-11, -89, 22, 29, 16)
    b(0, -116, 1, 15, ink)
    b(1, -115, 11, 6, '#b41943')
    b(1, -110, 11, 1, gold)
    oval(0, -78, 9, 9, ink)
    oval(0, -78, 7, 7, '#ffd779')
    line(0, -78, 0, -83, ink)
    line(0, -78, 4, -76, ink)
    b(-22, -26, 44, 27, '#49223e')
    b(-10, -18, 20, 19, '#e97848')
    b(-8, -16, 16, 17, '#733643')
    for (const a of [-19, -13, 9, 15]) {
      b(a, -25, 4, 24, '#f38957')
      b(a + 2, -25, 2, 24, '#ffd081')
    }
    poly(
      [
        [-26, -25],
        [0, -39],
        [26, -25],
      ],
      '#ffc071',
    )
    poly(
      [
        [-19, -27],
        [0, -36],
        [19, -27],
      ],
      '#963b3c',
    )
    b(-25, -1, 50, 3, '#ffce8a')
    for (let k = 0; k < 7; k++) {
      b(-24 - k * 2, k * 2, 48 + k * 4, 2, '#8a4050')
      b(-24 - k * 2, k * 2, 48 + k * 4, 1, '#ffc178')
    }
    c.restore()
  }
  sky(0, 244, 640, 116, ['#ba595c', '#783a55', '#3a2344'])
  oldMain(155, 256)
  function bush(x, y, w, h, col, lit) {
    oval(x, y, w, h, col)
    for (let j = 0; j < 22; j++) {
      let a = x + (r() - 0.5) * w * 1.8,
        d = y - r() * h
      oval(a, d, w * 0.26 + 1, h * 0.4 + 1, col)
      b(a - 1, d - h * 0.4, 3, 1, lit)
    }
  }
  for (let i = 0; i < 76; i++) {
    let x = r() * 640
    if (Math.abs(x - 155) > 29)
      bush(x, 255 + r() * 12, 10 + r() * 14, 5 + r() * 10, '#3d2b48', '#ea6a50')
  }
  poly(
    [
      [116, 270],
      [195, 270],
      [430, 365],
      [-72, 365],
    ],
    '#e27d65',
  )
  for (let i = 0; i < 125; i++) {
    const x = r() * 640,
      y = 270 + r() * 90
    b(x, y, 1 + r() * 25, r() * 2, r() < 0.5 ? '#ffac732f' : '#421d432e')
  }
  for (let j = 0; j < 5; j++) {
    line(116 + j * 20, 270, -69 + j * 124, 360, '#84374766')
  }
  for (let y = 274; y < 360; y += 3 + (y - 270) * 0.38) b(0, y, 640, 1, '#63294388')
  for (const [x, h, l] of [
    [74, 102, 4],
    [235, 82, 5],
    [269, 123, -4],
    [331, 92, 7],
    [48, 134, 8],
    [16, 217, 12],
    [366, 125, -10],
    [572, 150, -5],
    [624, 225, -16],
  ])
    palm(c, x, 273 + Math.round(h * 0.08), h, false, l)
  for (let i = 0; i < 68; i++) {
    const a = r() * 640
    if (a < 90 || a > 241) bush(a, 284 + r() * 24, 5 + r() * 15, 4 + r() * 8, '#20213b', '#96434c')
  }
  function lantern(x, y, h) {
    b(x - 1, y - h, 3, h, ink)
    b(x - 4, y - 6, 9, 6, ink)
    b(x - 6, y - h - 13, 13, 15, ink)
    b(x - 4, y - h - 11, 9, 10, '#ffb044')
    b(x - 2, y - h - 11, 5, 9, '#fff29e')
    poly(
      [
        [x - 9, y - h - 13],
        [x, y - h - 22],
        [x + 9, y - h - 13],
      ],
      ink,
    )
    b(x - 1, y - h - 24, 3, 6, ink)
  }
  lantern(78, 294, 45)
  lantern(239, 294, 45)
  // Festival pennants and light strings
  for (const [x0, y0, x1, y1, d] of [
    [0, 151, 78, 227, 22],
    [239, 225, 395, 161, 29],
    [500, 164, 640, 120, 28],
  ]) {
    for (let i = 0; i < x1 - x0; i++) {
      let f = i / (x1 - x0),
        y = y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * d
      b(x0 + i, y, 1, 2, ink)
      if (i % 12 === 3) {
        b(x0 + i, y + 1, 1, 4, ink)
        oval(x0 + i, y + 5, 2, 2, gold)
        b(x0 + i, y + 4, 1, 2, cream)
      }
    }
  }
  for (const [x, y, i, k] of [
    [131, 281, 3, 0.55],
    [183, 284, 2, 0.63],
    [195, 285, 0, 0.67],
    [99, 311, 1, 1.08],
    [117, 316, 2, 1.12],
    [234, 316, 4, 1.16],
    [262, 327, 0, 1.38],
  ]) {
    c.save()
    c.translate(x, y)
    oval(0, 0, 10 * k, 2 * k, '#51254499')
    avatar(c, { look: i, face: x > 190 ? -1 : 1 }, i, k)
    c.restore()
  }
  for (let i = 0; i < 42; i++) {
    const x = r() * 640
    if (x < 73 || x > 299) bush(x, 350 + r() * 24, 12 + r() * 25, 9 + r() * 15, '#19172c', '#533453')
  }
  cactus(c, 31, 349, 4, ink, '#42263e')
  cactus(c, 361, 357, 3, ink, '#452844')
  const grad = c.createLinearGradient(0, 305, 0, 360)
  grad.addColorStop(0, '#1f162900')
  grad.addColorStop(1, '#180f29e0')
  b(0, 305, 640, 55, grad)
}
export function title() {
  const art = buffer(640, 360, panorama)
  const scene = document.querySelector('#scene'),
    logoCanvas = document.querySelector('#logo')
  logo(logoCanvas.getContext('2d'))
  const c = scene.getContext('2d'),
    { box: b, line } = painter(c)
  return (t) => {
    c.drawImage(art, 0, 0)
    for (let i = 0; i < 26; i++) {
      let x = (65 + i * 41) % 640,
        y = 12 + ((i * 73) % 140)
      if (Math.sin(t * 1.8 + i * 4) > 0.65) star(c, x, y, cream, 1 + (i % 2))
    }
    for (let i = 0; i < 5; i++) {
      let x = 345 - ((t * 2 + i * 12) % 400),
        y = 141 + Math.cos(i * 4) * 9 + Math.sin(t + i)
      const h = Math.round(Math.cos(t * 4 + i) * 1.3) - 1
      line(x - 2, y + h, x, y, ink)
      line(x, y, x + 2, y + h, ink)
    }
    for (let i = 0; i < 80; i++)
      b((i * 97 + t * 1.4) % 640, 300 - ((i * 31 + t * 5) % 68), 1, 1, '#ffe765af')
  }
}
export function portrait(c, i, t) {
  const { box: b, oval, sky } = painter(c)
  sky(0, 0, 160, 64, ['#513773', '#94528e', '#ef7974', '#ffa552'])
  oval(80, 41, 28, 28, '#ffb460')
  oval(80, 41, 25, 25, '#ffdd83')
  for (let x = 0; x < 160; x++) {
    const y = 36 + Math.cos(x * 0.13) * 3 + Math.sin(x * 0.38) * 1.3
    b(x, y, 1, 64 - y, '#a94c64')
    b(x, y + 6 + 6 * Math.sin(0.106 * x), 1, 64 - y, '#582c53')
  }
  for (let j = 0; j < 8; j++)
    star(c, (7 + j * 43) % 160, 4 + ((j * 19) % 24), cream, Math.sin(t + j) > 0.3 ? 1 : 0)
  cactus(c, 37, 52, 1.5, '#392348', '#683863')
  cactus(c, 121, 53, 1.1, '#392348', '#683863')
  b(0, 50, 160, 14, '#352043')
  b(0, 50, 160, 2, '#633658')
  oval(80, 58, 27, 5, ink)
  oval(80, 55, 26, 5, '#ed7557')
  oval(80, 54, 25, 4, '#ffc467')
  oval(80, 54, 19, 3, '#b75251')
  c.save()
  c.translate(80, 55)
  avatar(c, { look: i }, t, 1.5)
  c.restore()
}
