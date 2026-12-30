// Solid block letters, drawn as bars on a 4 by 6 grid so they stand free against the glass.
const GLYPH = { A: '0010,1012,1202,1000.0:0006,4046,0646,0343', C: '0006,0040,0646', D: '0006,0030,0636,3141,3545,4145', E: '0006,0040,0646,0333', F: '0006,0646,0333', G: '0006,0040,0646,4043,2343', H: '0006,4046,0343', I: '2026', L: '0006,0040', M: '0006,4046,0623,4623', N: '0006,4046,0640', O: '0006,4046,0040,0646', R: '0006,0646,4643,0343,2340', S: '0040,4043,0343,0306,0646', T: '2026,0646', U: '0006,4046,0040', Y: '2023,0623,4623' }
export function letters(k, e, u, y, w, wide, high, text, hex, fat = 1.05) {
  const n = text.length, step = wide / n, sx = step * 0.62 / 4, sy = high / 6
  ;[...text].forEach((c, i) => {
    if (!GLYPH[c]) return
    const x = u - wide / 2 + (i + 0.19) * step
    for (const s of GLYPH[c].split(':').at(-1).split(',')) { const [a, b, p, q] = [...s].map(Number), t = sx * fat; if (a === p) k.on(e, x + a * sx, y + (b + q) / 2 * sy, w, t, (q - b) * sy + t, 0.1, hex); else if (b === q) k.on(e, x + (a + p) / 2 * sx, y + b * sy, w, (p - a) * sx + t, t, 0.1, hex); else k.bar(e, x + a * sx, y + b * sy, x + p * sx, y + q * sy, w, t, 0.1, hex, 'ftubrl') }
  })
}
