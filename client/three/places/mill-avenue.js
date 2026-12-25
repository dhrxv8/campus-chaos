import { geo } from '../../geo/tempe.js'
import { massing } from '../../geo/massing.js'
import { blocked, path, contains } from '../../geo/navigation.js'
import { nameOf } from '../../geo/names.js'
import { rng } from '../../core/config.js'
import { Kit, Atlas, area, centre, at, frame, shift, spin, turned, edges, windowAt, doorAt, railing, nearOnly } from './town-kit.js'
import * as prop from './town-props.js'
// Mill Avenue from University Drive to Rio Salado Parkway. Footprints and heights are measured.
// Materials and building types follow what is publicly known of each block. Shop names, signs
// and murals are invented, except places that the game already names.
const bronze = 0x332d2b, cream = 0xeee2cc, teal = 0x3f8385, sage = 0x9fb39c
// up: window type of the upper floors. top: crown. h: height override in units above ground.
const styles = {
  157628480: { brick: 1, wall: 0xf0d5c8, trim: 0xd9c3a0, up: 'pair', top: 'band' },
  544822346: { brick: 1, wall: 0xffe9df, trim: cream, up: 'arch', top: 'cornice', stamp: '1888' },
  297781687: { brick: 0, wall: 0xdcc39c, trim: 0x8a4a34, up: 'pair', top: 'band' },
  257051832: { brick: 0, wall: 0xe0c49b, trim: 0xf3e7d0, up: 'arch', top: 'cornice', stamp: '1893' },
  257051831: { brick: 1, wall: 0xe7c9ba, trim: cream, up: 'sash', top: 'cornice' },
  257051830: { brick: 1, wall: 0xc9aea3, trim: 0xd9c3a0, up: 'sash', top: 'step' },
  230623044: { brick: 0, wall: 0xe5d5b6, trim: 0xa9573c, up: 'sash', top: 'tile' },
  257051833: { brick: 1, wall: 0xffddd0, trim: cream, up: 'arch', top: 'cornice', stamp: '1898' },
  14415844: { brick: 1, wall: 0xeed7c0, trim: 0xe9dcc2, up: 'arch', top: 'step' },
  938426893: { brick: 0, wall: 0xf0e7d6, trim: 0x6f7f74, up: 'sash', top: 'cornice', stamp: '1899', h: 7.9 },
  938426894: { brick: 1, wall: 0xf3d2c0, trim: 0xe4d6b8, up: 'pair', top: 'hip', roof: sage },
  938426895: { brick: 1, wall: 0xf3d2c0, trim: 0xe4d6b8, up: 'pair', top: 'hip', roof: sage },
  543997791: { brick: 0, wall: 0xdcc6a6, trim: 0xb5735a, up: 'pair', top: 'hip', roof: teal },
  543997790: { brick: 0, wall: 0xe0cbab, trim: 0xb5735a, up: 'pair', top: 'hip', roof: teal },
  543997789: { brick: 0, wall: 0xdcc6a6, trim: 0xb5735a, up: 'pair', top: 'hip', roof: teal },
  543997793: { brick: 0, wall: 0xe3cfb0, trim: 0xb5735a, up: 'pair', top: 'band', roof: 0xe9e5da },
  483744071: { brick: 1, wall: 0xe9d3c0, trim: 0xe4d6b8, up: 'pair', top: 'step' },
  1318590845: { brick: 0, wall: 0xc98f67, trim: 0x59352c, up: 'pair', top: 'step' },
  1318590846: { brick: 0, wall: 0xd9b98c, trim: 0x2f6262, up: 'pair', top: 'band' },
  256984971: { brick: 0, wall: 0xe6dac5, trim: 0x8c2f2a, up: 'pair', top: 'band' },
  490800918: { brick: 0, wall: 0xe9e6df, trim: 0xb9b6ae, up: 'glass', top: 'band' },
  // The scan caught a construction crane here and read it as an 85 metre roof.
  1019787158: { brick: 0, wall: 0xd7c3a2, trim: 0x7a5a48, up: 'pair', top: 'band', h: 4.7 },
}
export const mill = 544822355, silos = 544822358
export const ids = [...Object.keys(styles).map(Number), mill, silos]
const shops = ['MONSOON RECORDS', 'DRY HEAT BARBERS', 'PRICKLY PAIR SHOES', 'HABOOB JUICE BAR', 'SYLLABUS WEEK SALOON', 'THE LATE PASS', 'RATTLESNAKE RAMEN', 'SUNBURN OPTICAL', 'GILA COMICS', 'FOURTH DOWN WINGS', 'JAVELINA JAVA', 'SWAMP COOLER LOUNGE', 'ROADRUNNER CYCLES', 'EXTRA CREDIT ARCADE', 'PALO VERDE THREADS', 'THESIS & TONIC', 'BUTTE VIEW GELATO', 'OFFICE HOURS BAR', 'TUMBLEWEED TEA', 'LOW DESERT DENIM', 'SNOOZE BUTTON BRUNCH', 'LIGHT RAIL NOODLES', 'NO PARKING PUB', 'SHADE MERCHANT HATS', '110° HOT SAUCE', 'THE DUSTY PAGE', 'SECOND SEMESTER BOOKS', 'SCORPION TATTOO', 'ALL-NIGHTER DINER', 'CURVE CAFÉ', 'CACTUS WREN GIFTS', 'POOL FLOAT DEPOT', 'MESQUITE GRILL HOUSE', 'WAFFLE THEORY', 'DUST DEVIL SKATE', 'GROUP PROJECT PIZZA', 'SIESTA MATTRESS', 'BRUNCH & RECREATION', 'NEON SAGUARO', 'HALF PRICE HALF TIME']
const tones = ['#8a2432', '#1f4e5f', '#2c5a41', '#c7842b', '#352a4d', '#a8492a', '#23292f', '#6b2f52']
const neons = ['#ff5a6e', '#4fe0ff', '#ffc84a', '#8dff7a', '#ff8ad8', '#ff8a3c']
const hexes = tones.map((t) => parseInt(t.slice(1), 16)), tubes = neons.map((t) => parseInt(t.slice(1), 16))
// Real and game places keep their names. Each takes the storefront nearest to its map point.
const known = geo.sites.filter(([id, , , , , x, y]) => (/^n\d/.test(id) || ['taco', 'pizza', 'bar'].includes(id)) && x > 425 && x < 482 && y > 570 && y < 946 && !/ave$|st$/i.test(nameOf(id, '')))
  .filter((s) => !/ \/ |\/ ?mill|mill ave/i.test(s[1])).map(([id, name, , , , x, y]) => ({ id, name: nameOf(id, name).toUpperCase(), x, y }))
function signs() {
  const out = []
  const text = (c, t, x, y, w, font, fill) => { c.font = font; c.fillStyle = fill; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, w) }
  const mural = (id, paint) => out.push({ id, w: 1024, h: 384, glow: 0, paint })
  // Sunset over the butte with saguaros, in flat bands.
  mural('mural0', (c, w, h) => {
    ['#2a2350', '#4d2a66', '#8a3069', '#c9435c', '#ec6f46', '#f7a445', '#fbd06a'].forEach((q, i) => { c.fillStyle = q; c.fillRect(0, (i * h) / 9, w, h / 9 + 2) })
    for (let i = 5; i > 0; i--) { c.fillStyle = ['#fff3c4', '#ffe08a', '#fdbf5a', '#f79a4a', '#ee7a48'][i - 1]; c.beginPath(); c.arc(690, 250, 28 + i * 26, 0, 7); c.fill() }
    for (const [y, q, a] of [[236, '#7b2f5c', 1], [272, '#54264f', 2.3], [312, '#2f1c3d', 4]]) { c.fillStyle = q; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, y - 36 * Math.sin(x * 0.0061 * a + a) - 16 * Math.sin(x * 0.023 + a) - (Math.abs(x - 330) < 190 && a === 1 ? 110 - Math.abs(x - 330) * 0.58 : 0)); c.lineTo(w, h); c.fill() }
    c.strokeStyle = '#160f24'; c.lineCap = 'round'; c.lineJoin = 'round'
    for (const [x, s] of [[110, 1.15], [505, 0.72], [905, 1.3]]) { c.lineWidth = 30 * s; c.beginPath(); c.moveTo(x, h); c.lineTo(x, h - 230 * s); c.stroke(); c.lineWidth = 21 * s; c.beginPath(); c.moveTo(x, h - 95 * s); c.lineTo(x - 48 * s, h - 95 * s); c.lineTo(x - 48 * s, h - 165 * s); c.moveTo(x, h - 120 * s); c.lineTo(x + 46 * s, h - 120 * s); c.lineTo(x + 46 * s, h - 195 * s); c.stroke() }
  })
  // Big friendly letters, each with its own pattern.
  mural('mural1', (c, w, h) => {
    c.fillStyle = '#17616b'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 22; i++) { c.fillStyle = i % 2 ? '#1d727b' : '#125460'; c.beginPath(); c.moveTo(w / 2, h + 60); c.arc(w / 2, h + 60, 900, Math.PI + (i * Math.PI) / 22, Math.PI + ((i + 1) * Math.PI) / 22); c.fill() }
    const f = ['#f2b33d', '#ef6a4c', '#f4e3bd', '#ef8fae', '#9fd08a']
    ;['T', 'E', 'M', 'P', 'E'].forEach((t, i) => { const x = 128 + i * 192; text(c, t, x + 9, 176, 180, '900 250px Arial,sans-serif', '#0b2e38'); text(c, t, x, 166, 180, '900 250px Arial,sans-serif', f[i]) })
    text(c, 'WISH YOU WERE SHADE', w / 2, 335, 800, '700 46px Georgia,serif', '#f4e3bd')
  })
  // Hummingbird and agave blooms.
  mural('mural2', (c, w, h) => {
    c.fillStyle = '#f0dfbd'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 13; i++) { const x = i * 84; c.fillStyle = ['#e2694b', '#efae4a', '#2f7f7a'][i % 3]; c.beginPath(); c.arc(x, h, 78, Math.PI, 0); c.fill(); c.fillStyle = '#f0dfbd'; c.beginPath(); c.arc(x, h, 50, Math.PI, 0); c.fill(); c.fillStyle = ['#2f7f7a', '#e2694b', '#efae4a'][i % 3]; c.beginPath(); c.arc(x, h, 27, Math.PI, 0); c.fill() }
    const wing = (q, a, l) => { c.save(); c.translate(470, 178); c.rotate(a); c.fillStyle = q; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.4, -80, l, -30); c.quadraticCurveTo(l * 0.5, 30, 0, 26); c.fill(); c.restore() }
    wing('#1d5d64', -2.3, 250); wing('#2f8f8a', -1.9, 280); wing('#56b39f', -1.5, 230)
    c.fillStyle = '#7a2a5c'; c.beginPath(); c.moveTo(560, 148); c.quadraticCurveTo(500, 250, 330, 276); c.quadraticCurveTo(410, 200, 470, 130); c.fill()
    c.fillStyle = '#c23f62'; c.beginPath(); c.arc(566, 132, 40, 0, 7); c.fill(); c.strokeStyle = '#2a1c2e'; c.lineWidth = 7; c.beginPath(); c.moveTo(600, 126); c.lineTo(735, 104); c.stroke(); c.fillStyle = '#1a1220'; c.beginPath(); c.arc(576, 124, 7, 0, 7); c.fill()
    for (const [x, y] of [[790, 100], [845, 150], [820, 60], [130, 120], [190, 80], [90, 190]]) for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#e2694b' : '#efae4a'; c.beginPath(); c.ellipse(x + Math.cos(i * 1.047) * 24, y + Math.sin(i * 1.047) * 24, 20, 11, i * 1.047, 0, 7); c.fill() }
  })
  out.push({ id: 'flour', w: 1024, h: 150, glow: 0.5, paint(c, w, h) { c.fillStyle = '#d9d2c2'; c.fillRect(0, 0, w, h); text(c, nameOf('w' + mill, 'Hayden Flour Mill').toUpperCase(), w / 2, h / 2 + 4, w - 40, '900 98px Arial,sans-serif', '#4a3c36') } })
  ;[...known.map((s) => s.name), ...shops].forEach((name, i) => {
    const neon = i % 3 === 1, tone = tones[(i * 5) % 8], tube = neons[(i * 5) % 6]
    out.push({ id: 's' + name, w: 512, h: 72, glow: 1, paint(c, w, h) {
      c.fillStyle = neon ? '#17141a' : i % 3 ? '#f1e6cf' : tone; c.fillRect(0, 0, w, h)
      const font = ['bold 44px Georgia,serif', 'italic 700 46px "Trebuchet MS",Arial,sans-serif', '900 42px Arial,sans-serif', '700 44px "Courier New",monospace'][neon ? 1 : (i >> 1) % 4]
      if (neon) { c.shadowColor = tube; c.shadowBlur = 14; text(c, name, w / 2, h / 2 + 2, w - 44, font, tube); c.shadowBlur = 0; text(c, name, w / 2, h / 2 + 2, w - 44, font, '#fff6ea'); c.globalAlpha *= 0.55; text(c, name, w / 2, h / 2 + 2, w - 44, font, tube) }
      else { text(c, name, w / 2, h / 2 + 2, w - 44, font, i % 3 ? tone : '#ffe9b8'); c.fillStyle = i % 3 ? tone : '#ffe9b8'; c.fillRect(12, 6, w - 24, 2.5); c.fillRect(12, h - 9, w - 24, 2.5) }
    } })
  })
  ;['OPEN', 'TACOS', 'LIVE\nMUSIC', 'ESPRESSO', 'TATTOO', 'HAPPY\nHOUR', '2 FOR 1', 'POOL'].forEach((t, i) => out.push({ id: 'window' + i, w: 128, h: 72, glow: 1, paint(c, w, h) {
    c.fillStyle = '#141519'; c.fillRect(0, 0, w, h); c.strokeStyle = neons[(i + 2) % 6]; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12)
    const l = t.split('\n'); l.forEach((q, j) => text(c, q, w / 2, h / 2 + 2 + (j - (l.length - 1) / 2) * 28, w - 24, '800 ' + (l.length > 1 ? 24 : 30) + 'px Arial,sans-serif', neons[i % 6]))
  } }))
  ;['TODAY:\nTACOS', 'COLD\nBREW', 'YES, WE\nHAVE SHADE', 'SOUP OF\nTHE DAY:\nICE'].forEach((t, i) => out.push({ id: 'board' + i, w: 128, h: 144, glow: 0.1, paint(c, w, h) { c.fillStyle = '#23302c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a87446'; c.lineWidth = 9; c.strokeRect(4, 4, w - 8, h - 8); const l = t.split('\n'); l.forEach((q, j) => text(c, q, w / 2, h / 2 + (j - (l.length - 1) / 2) * 32, w - 28, '700 25px Georgia,serif', '#f3ead4')) } }))
  return out
}
export function avenue(root, { elevation, m }) {
  const atlas = new Atlas(2048, signs()), k = new Kit(root, m, 'Mill Avenue', atlas), fine = new Kit(root, m, 'Mill Avenue street', atlas)
  const streets = []
  for (const [type, w, name, pts] of geo.lines) if (type === 'road' && w > 4 && name) for (let i = 1; i < pts.length; i++) if (pts[i].some ? Math.abs(pts[i][0] - 452) < 75 && pts[i][1] > 400 && pts[i][1] < 1000 : 0) streets.push([pts[i - 1], pts[i]])
  const toStreet = (x, z) => streets.reduce((b, [a, d]) => { const u = d[0] - a[0], v = d[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); return Math.min(b, Math.hypot(x - a[0] - t * u, z - a[1] - t * v)) }, 99)
  const used = new Set(), r = rng(31)
  let next = 0
  const tight = (x, z, d) => known.some((s) => Math.hypot(s.x - x, s.y - z) < d)
  for (const [key, st] of Object.entries(styles)) {
    const id = +key, index = geo.buildings.findIndex((b) => b[0] === id)
    if (index < 0) continue
    const [, rings] = geo.buildings[index], outline = [rings[0]], size = area(rings[0]), ys = rings[0].map((p) => elevation(...p)), ground = Math.max(...ys), low = Math.min(...ys)
    let [main, tiers] = massing[index] || [ground + 3.2, []]
    // Join roof planes that cover most of the plan, so that a parapet is not a tiny terrace.
    for (const [y, shape] of tiers) if (area(shape[0]) > size * 0.72) main = Math.max(main, y)
    tiers = tiers.filter(([y]) => y > main + 0.7)
    if (st.h) { main = ground + st.h; tiers = [] }
    const h = Math.max(2.9, main - ground), front = Math.min(2.55, h - 0.35), floors = Math.max(0, Math.round((h - front - 0.4) / 2.25)), H = floors ? (h - front - 0.35) / floors : 0
    const mat = st.brick ? 'brick' : 'solid', roof = st.roof || 0xe6e1d6
    if (st.top !== 'hip') k.cap('roof', rings, ground + h - 0.25, roof)
    edges(rings, (f0, l) => {
      const f = { ...f0, oy: ground }, ahead = [f.ox + f.nx * 3, f.oz + f.nz * 3]
      const main = f.nx * Math.sign(452 - f.ox) > 0.75 && Math.abs(f.ox - 452) < 19
      const street = (main || (toStreet(...ahead) < 10.5 && toStreet(...ahead) < toStreet(f.ox, f.oz) - 1.5)) && !blocked({ x: ahead[0], y: ahead[1] })
      k.panel(mat, f, 0, low - ground - 0.4, 0, l, h - low + ground + 0.4, st.wall)
      crown(f, l, h, st, street)
      if (st.up === 'glass') { office(f, l, h); if (street && l > 4) row(f, l, st, front, main); return }
      if (street && l > 2.4) { row(f, l, st, front, main); upper(f, l, st, front, floors, H) }
      else if (l > 4) { const n = Math.floor(l / 4.2); for (let j = 0; j < floors + 1; j++) for (let i = 0; i < n; i++) windowAt(k, f, (i - (n - 1) / 2) * (l / n), j ? front + (j - 1) * H + 0.6 : 0.95, 0.85, 1, { trim: bronze, sill: st.trim, lit: (i + j + id) % 4 === 0 }) }
      if (l > 9) paintWall(f, l, id, h)
    })
    if (st.top === 'hip') hip(rings[0], ground + h, roof, st)
    for (const [y, shape] of tiers) {
      const plant = area(shape[0]) < size * 0.16 || y - main < 1.7
      edges(shape, (f0, l) => { const f = { ...f0, oy: main - 0.25 }; k.panel(plant ? 'solid' : mat, f, 0, 0, 0, l, y - main + 0.25, plant ? 0xc4beb3 : st.wall); if (!plant) { const n = Math.floor(l / 2.6), q = Math.max(1, Math.round((y - main) / 2.3)); for (let j = 0; j < q; j++) for (let i = 0; i < n; i++) windowAt(k, f, (i - (n - 1) / 2) * (l / n), 0.75 + (j * (y - main)) / q, 1.1, 1.15, { trim: bronze, sill: st.trim, lit: (i + j) % 3 === 0 }) } })
      k.cap('roof', shape, y, plant ? 0xbdb8ae : roof)
    }
    const c = centre(rings[0]), extra = Math.min(4, Math.round(size / 160))
    if (!tiers.length && st.top !== 'hip') for (let i = 0; i < extra; i++) { const x = c[0] + (r() - 0.5) * 12, z = c[1] + (r() - 0.5) * 14; if (contains(x, z, rings)) prop.unit(k, turned(x, ground + h - 0.25, z, 0), 1.5, 1, 0.8) }
  }
  function crown(f, l, h, st, street) {
    const trim = st.trim
    if (st.top === 'cornice' && street) {
      k.box('solid', f, 0, h - 0.18, 0.08, l + 0.1, 0.26, 0.5, trim, { back: true }); k.box('solid', f, 0, h - 0.42, 0.04, l, 0.24, 0.22, trim)
      const n = Math.floor(l / 0.55); for (let i = 0; i < n; i++) k.box('solid', f, (i - (n - 1) / 2) * (l / n), h - 0.38, 0.17, 0.14, 0.2, 0.2, trim)
      if (st.stamp && l > 6) { k.box(st.brick ? 'brick' : 'solid', f, 0, h + 0.05, 0, 2.6, 0.6, 0.3, st.wall, { back: true }); k.box('solid', f, 0, h + 0.62, 0, 2.9, 0.13, 0.42, trim, { back: true }) }
    } else if (st.top === 'step' && street) {
      const n = Math.max(1, Math.round(l / 9)); k.box('solid', f, 0, h - 0.12, 0, l + 0.08, 0.16, 0.36, trim, { back: true })
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (l / n); k.box(st.brick ? 'brick' : 'solid', f, x, h, -0.02, (l / n) * 0.42, 0.5, 0.26, st.wall, { back: true }); k.box('solid', f, x, h + 0.5, -0.02, (l / n) * 0.42 + 0.14, 0.1, 0.38, trim, { back: true }) }
    } else if (st.top === 'tile') { for (const [y, z] of [[h - 0.1, 0.36], [h + 0.12, 0.16]]) k.box('solid', f, 0, y, z / 2, l + z, 0.22, z + 0.12, 0xb0583a, { back: true }) }
    else if (st.top !== 'hip') k.box('solid', f, 0, h - 0.16, 0, l + 0.1, 0.24, 0.34, trim, { back: true })
  }
  // Metal roof with a sloping skirt and a flat well for the plant, as on the Centerpoint blocks.
  function hip(ring, y, hex, st) {
    const [cx, cz] = centre(ring), at2 = (p, s, Y) => [cx + (p[0] - cx) * s, Y, cz + (p[1] - cz) * s]
    let turn = 0
    ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length]; turn += (d[0] - a[0]) * (d[1] + a[1]) })
    const list = turn > 0 ? ring : [...ring].reverse()
    list.forEach((a, i) => {
      const d = list[(i + 1) % list.length]
      k.quad('roof', at2(a, 1.06, y - 0.16), at2(d, 1.06, y - 0.16), at2(d, 0.62, y + 1.15), at2(a, 0.62, y + 1.15), hex)
      k.quad('roof', at2(a, 1.06, y - 0.34), at2(d, 1.06, y - 0.34), at2(d, 1.06, y - 0.16), at2(a, 1.06, y - 0.16), st.trim)
      k.quad('roof', at2(d, 1.06, y - 0.34), at2(a, 1.06, y - 0.34), at2(a, 0.98, y - 0.34), at2(d, 0.98, y - 0.34), 0xd9ccb4)
    })
    k.cap('roof', [ring.map((p) => { const q = at2(p, 0.62, 0); return [q[0], q[2]] })], y + 1.15, 0x8f9a96)
    for (let i = -1; i < 2; i++) prop.unit(k, turned(cx + i * 1.9, y + 1.15, cz, 0), 1.4, 1, 0.5)
  }
  function office(f, l, h) {
    const n = Math.max(1, Math.round(l / 1.5)), F = Math.round((h - 2.6) / 2.45), H = (h - 2.6) / F
    for (let j = 0; j < F; j++) {
      const y = 2.6 + j * H
      k.panel('pane', f, 0, y + 0.42, 0.03, l - 0.3, H - 0.62, j % 2 ? 0x6f95a8 : 0x5f8699)
      k.box('solid', f, 0, y - 0.02, 0.09, l, 0.44, 0.2, 0xeceae4)
      if (l > 5) for (let i = 0; i < n; i++) if ((i * 7 + j * 5) % 6 === 0) k.panel('lit', f, (i - (n - 1) / 2) * (l / n), y + 0.44, 0.05, l / n - 0.12, H - 0.66, 0x6f95a8, [0.01, 0.01, 0.49, 0.49])
    }
    for (let i = 0; i <= n; i++) k.panel('solid', f, -l / 2 + (i * l) / n, 2.6, 0.07, 0.07, h - 2.6, 0x4a5358)
  }
  function upper(f, l, st, front, floors, H) {
    const n = Math.max(1, Math.round(l / (st.up === 'pair' ? 2.9 : 2)))
    for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (l / n), y = front + 0.2 + j * H, lit = (i * 3 + j * 5 + Math.floor(f.oz)) % 5 < 2, w = Math.min(st.up === 'pair' ? 1.7 : 0.92, l / n - 0.35), t = Math.min(1.42, H - 0.75)
      if (w < 0.4) continue
      windowAt(k, f, x, y + 0.42, w, t, { trim: st.up === 'pair' ? bronze : 0xf0e8d8, sill: st.trim, lit, cols: st.up === 'pair' ? 3 : 2, rows: st.up === 'pair' ? 1 : 2 })
      if (st.up === 'arch') { // Segmental brick arch with a keystone
        for (let q = -2; q < 3; q++) k.box('solid', { ...shift(f, x + (q * w) / 4.6, y + 0.44 + t + 0.13 - Math.abs(q) ** 1.8 * 0.035, 0.03) }, 0, 0, 0, w / 4.4, q ? 0.18 : 0.27, 0.12, st.trim)
      } else if (st.up === 'sash') k.box('solid', f, x, y + 0.5 + t, 0.05, w + 0.32, 0.13, 0.16, st.trim)
      else if (j === 0 && i % 3 === 1) { k.box('solid', f, x, y + 0.24, 0.24, w + 0.3, 0.08, 0.5, st.trim); railing(k, shift(f, x, y + 0.3, 0.46), 0, 0, 0, w + 0.3, 0.52, bronze) }
    }
  }
  function paintWall(f, l, id, h) {
    const f1 = f.nz, pick = id === 544822346 && f1 < -0.8 ? 0 : id === 1318590845 && f1 < -0.8 ? 1 : id === 938426895 && f1 > 0.8 ? 2 : -1
    if (pick < 0) return
    const H = Math.min(h - 0.6, 4.2), w = Math.min(l - 0.6, H * 2.66), [u0, v0, u1, v1] = atlas.at('mural' + pick)
    k.box('solid', f, 0, 0.16, 0.05, w + 0.2, H + 0.2, 0.14, cream); k.panel('sign', f, 0, 0.26, 0.14, w, H, 0xffffff, [u0, v0, u1, v1])
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * (w / 4); k.bar('solid', at(f, x, H + 0.55, 0.05), at(f, x, H + 0.68, 0.55), 0.02, bronze); k.box('glow', f, x, H + 0.6, 0.55, 0.22, 0.05, 0.1, 0xffe2b0) }
  }
  // One frontage: piers, then a shop between each pair.
  function row(f, l, st, front, main) {
    const n = Math.max(1, Math.round(l / (l > 40 ? 6.6 : 5.6))), w = l / n
    k.box('solid', f, 0, front - 0.1, 0.05, l, 0.16, 0.22, st.trim)
    for (let i = 0; i <= n; i++) {
      const x = Math.max(-l / 2 + 0.17, Math.min(l / 2 - 0.17, -l / 2 + i * w))
      k.box('brick', f, x, -0.4, 0.06, 0.34, front + 0.3, 0.2, st.brick ? 0xb89c92 : 0xe3c0b0); k.box('solid', f, x, front - 0.26, 0.08, 0.44, 0.14, 0.3, st.trim); k.box('solid', f, x, -0.4, 0.09, 0.44, 0.62, 0.28, 0xb9ad9b)
    }
    for (let i = 0; i < n; i++) shop(shift(f, -l / 2 + (i + 0.5) * w, 0, 0), w - 0.42, st, front, main)
  }
  function shop(f, w, st, front, main) {
    const s = next++, y = elevation(f.ox + f.nx * 0.5, f.oz + f.nz * 0.5), g = { ...f, oy: Math.min(f.oy + 0.1, y) }
    const own = known.find((q) => { if (used.has(q.id)) return false; const x = (q.x - f.ox) * f.ux + (q.y - f.oz) * f.uz, z = (q.x - f.ox) * f.nx + (q.y - f.oz) * f.nz; return Math.abs(x) < w / 2 + 0.3 && z > -1 && z < 5 })
    if (own) used.add(own.id)
    const name = own ? own.name : shops[(s * 7) % shops.length], tone = hexes[(s * 3) % 8], tube = tubes[s % 6], drop = f.oy - g.oy
    if (w < 2.2) { windowAt(k, g, 0, 0.5, w * 0.7, 1.4 + drop, { trim: bronze, lit: true }); return }
    // Door sits on the mapped entrance when there is one.
    let dx = own ? (own.x - f.ox) * f.ux + (own.y - f.oz) * f.uz : [0, -w * 0.28, w * 0.28][s % 3]
    dx = Math.max(-w / 2 + 0.75, Math.min(w / 2 - 0.75, dx))
    const base = 0.32, top = front - 0.78 + drop, leaf = [bronze, tone, 0x20303a][s % 3]
    k.box('solid', g, 0, -0.3, 0.04, w, base + 0.3, 0.12, s % 2 ? tone : 0x5b4a41)
    doorAt(k, shift(g, dx, 0, 0.08), 0, s % 4 ? 0.72 : 1.2, 1.42, { leaf, trim: bronze })
    for (const [a, b] of [[-w / 2 + 0.06, dx - 0.72], [dx + 0.72, w / 2 - 0.06]]) if (b - a > 0.45) {
      windowAt(k, g, (a + b) / 2, base + 0.06, b - a - 0.14, top - base - 0.1, { trim: leaf, lit: true, cols: Math.max(1, Math.round((b - a) / 1.15)), z: 0.02 })
      if (b - a > 1.2 && s % 3 !== 2) { const q = 'window' + ((s * 5 + (a > 0 ? 3 : 0)) % 8); k.sign(g, q, a + (b - a) * 0.28, base + 0.75, 0.12, 0.52, 0.29) }
    }
    windowAt(k, g, dx, 1.62, 1.2, Math.max(0.12, top - 1.66), { trim: leaf, lit: true, cols: 1, z: 0.02 })
    // Fascia and lettering. Every third sign is a neon tube sign.
    const sw = Math.min(w * 0.82, 4.3), neon = [...known.map((q) => q.name), ...shops].indexOf(name) % 3 === 1
    k.box('solid', f, 0, front - 0.76, 0.06, w, 0.64, 0.14, neon ? 0x1d1a20 : s % 2 ? tone : 0xe9dcc2)
    k.sign(f, 's' + name, 0, front - 0.74, 0.15, sw, sw * 0.1406)
    if (neon) for (const [a, b, c, d] of [[0, front - 0.8, sw + 0.16, 0.03], [0, front - 0.72 + sw * 0.1406, sw + 0.16, 0.03]]) k.box('glow', f, a, b, 0.17, c, d, 0.03, tube)
    const kind = s % 5, Y = front - 0.84
    if (kind === 0 || kind === 3) { // Cloth awning, striped on every second shop
      const d = 0.95, n = kind ? Math.round(w / 0.42) : 1
      for (let i = 0; i < n; i++) {
        const a = -w / 2 + (i * w) / n, b = a + w / n, hex = i % 2 ? cream : tone
        k.quad('roof', at(f, a, Y - 0.38, d), at(f, b, Y - 0.38, d), at(f, b, Y, 0.1), at(f, a, Y, 0.1), hex)
        k.quad('roof', at(f, a, Y - 0.54, d), at(f, b, Y - 0.54, d), at(f, b, Y - 0.38, d), at(f, a, Y - 0.38, d), hex, null, 0.92)
      }
      for (const e of [-1, 1]) k.quad('roof', at(f, (e * w) / 2, Y - 0.38, d), at(f, (e * w) / 2, Y - 0.38, 0.1), at(f, (e * w) / 2, Y, 0.1), at(f, (e * w) / 2, Y, 0.1), tone)
    } else if (kind === 1) { // Steel canopy on tension rods
      k.box('solid', f, 0, Y - 0.12, 0.62, w, 0.11, 1.15, bronze, { back: true }); for (const e of [-0.38, 0.38]) k.bar('solid', at(f, e * w, Y, 1.05), at(f, e * w, front + 0.35, 0.08), 0.018, bronze)
      for (let i = 0; i < 4; i++) k.box('glow', f, (i - 1.5) * (w / 4.4), Y - 0.15, 0.6, 0.12, 0.03, 0.12, 0xffe0a6)
    } else if (kind === 2) { for (const e of [-0.32, 0, 0.32]) { k.bar('solid', at(f, e * w, front - 0.02, 0.1), at(f, e * w, front + 0.05, 0.42), 0.015, bronze); k.box('solid', f, e * w, front - 0.06, 0.44, 0.2, 0.12, 0.16, bronze); k.box('glow', f, e * w, front - 0.08, 0.44, 0.13, 0.03, 0.1, 0xffe0a6) } }
    // Projecting sign, at right angles to the wall.
    if (s % 2 === 0) { const b = spin(shift(f, w / 2 - 0.35, front + 0.12, 0.62), Math.PI / 2); k.box('solid', b, 0, 0, 0, 0.96, 0.5, 0.07, neon ? 0x1d1a20 : tone, { back: true }); for (const q of [b, spin(b, Math.PI)]) k.sign(q, 's' + name, 0, 0.18, 0.04, 0.92, 0.13); k.bar('solid', at(f, w / 2 - 0.35, front + 0.66, 0), at(f, w / 2 - 0.35, front + 0.66, 1.1), 0.02, bronze) }
    street(f, g, w, s, dx, tone, main)
  }
  // Tables, planters and boards, only where the mapped walkways and entrances stay free.
  function street(f, g, w, s, dx, tone, main) {
    const free = (x, z) => { const [X, , Z] = at(f, x, 0, z); return !path(X, Z) && !blocked({ x: X, y: Z }) && !tight(X, Z, 1.6) }
    const on = (x, z) => { const q = shift(f, x, 0, z); return { ...q, oy: elevation(q.ox, q.oz) } }
    const side = dx > 0 ? -1 : 1, a = dx + side * 1, b = (side * w) / 2, mid = (a + b) / 2, len = Math.abs(b - a) - 0.2
    if (main && s % 2 === 0 && len > 1.8 && [a, mid, b].every((x) => free(x, 1.15) && free(x, 0.5))) {
      const q = on(mid, 1.12), e = on(a, 0.6)
      railing(fine, q, 0, 0, 0, len, 0.58, bronze); railing(fine, spin(e, Math.PI / 2), 0, 0, 0, 1, 0.58, bronze)
      const n = Math.floor(len / 1.3); for (let i = 0; i < n; i++) prop.cafe(fine, on(mid + (i - (n - 1) / 2) * 1.3, 0.56), tone, s % 4 === 0)
      prop.strings(fine, at(f, mid - len / 2, 1.72, 1.1), at(f, mid + len / 2, 1.72, 1.1), { sag: 0.12, gap: 0.4 })
      for (const x of [mid - len / 2, mid + len / 2]) { const p = on(x, 1.1); fine.bar('solid', [p.ox, p.oy, p.oz], at(f, x, 1.74, 1.1), 0.025, bronze) }
    } else {
      if (len > 1 && free(mid, 0.32)) prop.planter(fine, on(mid, 0.3), Math.min(1.5, len), 0.3, 0.3, s % 2 ? 0x8c6a52 : 0x4a4b4d, 0x5d7a3c, s)
      const x = dx - side * 0.95; if (Math.abs(x) < w / 2 && free(x, 0.5) && s % 3 === 0) { const q = spin(on(x, 0.5), 0.5); fine.box('solid', q, 0, 0, 0, 0.42, 0.62, 0.09, 0xa87446, { back: true }); fine.sign(q, 'board' + (s % 4), 0, 0.03, 0.055, 0.4, 0.56) }
    }
  }
  landmark()
  // Hayden Flour Mill (1918, cast concrete) and the 1951 silos behind it.
  function landmark() {
    const find = (id) => geo.buildings.findIndex((b) => b[0] === id), a = find(mill), b = find(silos), white = 0xe4ddcd, shade = 0xcfc6b4
    const ring = geo.buildings[a][1][0], ground = Math.max(...ring.map((p) => elevation(...p))), low = Math.min(...ring.map((p) => elevation(...p)))
    const [first, tiers] = massing[a], levels = [[first, [ring]], ...tiers].filter(([, s], i) => i || area(s[0]) > 0)
    // The scan's lowest plane is a narrow lean-to. The body starts at the next one.
    let base = low - 0.4
    levels.slice(1).forEach(([y, shape], i) => {
      edges(i ? shape : [ring], (f0, l) => {
        const f = { ...f0, oy: base }, h = y - base, n = Math.floor(l / 1.75), q = Math.max(1, Math.round(h / 2.2))
        k.panel('solid', f, 0, 0, 0, l, h, i % 2 ? shade : white)
        k.box('solid', f, 0, h - 0.14, 0, l + 0.08, 0.2, 0.22, white, { back: true })
        if (l < 2.5) return
        for (let e = 0; e <= n; e++) k.box('solid', f, -l / 2 + (e * l) / n, 0, 0.03, 0.2, h - 0.1, 0.12, shade)
        for (let j = 0; j < q; j++) { k.box('solid', f, 0, (j * h) / q - 0.05, 0.03, l, 0.16, 0.1, shade); for (let e = 0; e < n; e++) if ((e * 3 + j * 5) % 7) windowAt(k, f, (e - (n - 1) / 2) * (l / n), (j * h) / q + 0.6, Math.min(1.1, l / n - 0.5), 1.05, { trim: 0x5a5148, glass: 0x39454b, cols: 3, rows: 3, lit: (e + j) % 5 === 0 }) }
      })
      k.cap('roof', i ? shape : [ring], y, 0xb9b0a0); base = y
    })
    const top = levels.at(-1)
    edges(top[1], (f0, l) => { if (f0.nx < -0.8 && l > 6) { const f = { ...f0, oy: levels[1][0] }; const w = Math.min(l - 0.5, 9.5); k.box('solid', f, 0, 0.35, 0.1, w + 0.2, w * 0.1465 + 0.2, 0.14, 0xd9d2c2); k.sign(f, 'flour', 0, 0.45, 0.18, w, w * 0.1465) } })
    // Silos: two rows of drums under a long gallery and a head house.
    const s = geo.buildings[b][1][0], [body, over] = massing[b], sg = Math.max(...s.map((p) => elevation(...p))) - 0.6
    let L = 0, tx = 0, tz = 1; s.forEach((p, i) => { const d = s[(i + 1) % s.length], l = Math.hypot(d[0] - p[0], d[1] - p[1]); if (l > L) { L = l; tx = (d[0] - p[0]) / l; tz = (d[1] - p[1]) / l } })
    const us = s.map((p) => p[0] * tx + p[1] * tz), vs = s.map((p) => p[1] * tx - p[0] * tz), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), R = (v1 - v0) / 4, n = Math.round((u1 - u0) / (2 * R)), step = (u1 - u0) / n
    const plan = (u, v) => [u * tx - v * tz, u * tz + v * tx]
    for (let i = 0; i < n; i++) for (const v of [v0 + R, v1 - R]) {
      const [x, z] = plan(u0 + (i + 0.5) * step, v); k.drum('solid', x, sg, z, Math.max(R, step / 2) * 1.02, body - sg, i % 2 ? 0xe2dac9 : 0xdad1bf, 20)
      for (let j = 1; j < 9; j++) k.drum('solid', x, sg + ((body - sg) * j) / 9, z, Math.max(R, step / 2) * 1.026, 0.05, 0xc4bba9, 20)
    }
    k.cap('roof', [s], body - 0.03, 0xc9c0b0)
    let from = body - 0.05
    for (const [y, shape] of over) { edges(shape, (f0, l) => { const f = { ...f0, oy: from }; k.panel('solid', f, 0, 0, 0, l, y - from, 0xe0d8c8); k.box('solid', f, 0, y - from - 0.1, 0, l, 0.16, 0.2, white, { back: true }); const q = Math.floor(l / 2); if (y - from > 1.1) for (let i = 0; i < q; i++) windowAt(k, f, (i - (q - 1) / 2) * (l / q), 0.5, 0.7, Math.min(1.2, y - from - 0.7), { trim: 0x5a5148, glass: 0x39454b, rows: 2, lit: i % 3 === 0 }) }); k.cap('roof', shape, y, 0xb9b0a0); from = y }
    // Grain conveyor between the two, on a steel trestle.
    const c1 = centre(top[1][0]), mid = centre(s), y1 = top[0] - 1, y2 = body - 1.6, p = [c1[0] + 3.6, y1, c1[1]], q = [mid[0] - R * 1.6, y2, mid[1] - 2]
    k.bar('solid', p, q, 0.72, 0xa9a294, 4); for (let i = 0; i <= 8; i++) { const t = i / 8, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t; if (i % 4 === 2) for (const e of [-0.5, 0.5]) k.bar('solid', [x + e, elevation(x, z) - 0.2, z], [x, y - 0.4, z], 0.07, 0x6e665b) }
    // Uplights at the foot of the drums.
    for (let i = 0; i < n; i++) { const [x, z] = plan(u0 + (i + 0.5) * step, v0 - 0.7), [X, Z] = plan(u0 + (i + 0.5) * step, v1 + 0.7); for (const [e, g] of [[x, z], [X, Z]]) k.box('glow', turned(e, elevation(e, g), g, 0), 0, 0, 0, 0.24, 0.1, 0.24, i % 2 ? 0xffb45e : 0xff7e4a) }
  }
  k.flush()
  const small = nearOnly(fine.flush(['solid', 'roof']), 90)
  return (t, day, x, z) => { atlas.night(day); small(x, z) }
}
