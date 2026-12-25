// The start screen's lettering: thick round strokes, drawn here so it looks the same everywhere.
const strokes = {
  C: [72, 'M64 27A34 38 0 1 0 64 73'], A: [80, 'M9 88L40 12L71 88M23 62H57'], M: [90, 'M9 88V12L45 58L81 12V88'],
  P: [72, 'M10 88V12H38A24 22 0 0 1 38 57H10'], U: [74, 'M9 12V54A28 34 0 0 0 65 54V12'],
  S: [68, 'M57 23C44 5 11 9 12 31C13 53 58 45 58 69C58 92 20 95 9 75'], H: [76, 'M10 12V88M66 12V88M10 50H66'], O: [84, 'M42 12A33 38 0 1 0 42 88A33 38 0 1 0 42 12Z'],
}
function word(text, y, scale, face, tilt) {
  let x = 0
  const letters = [...text].map((l, i) => {
    const [w, d] = strokes[l], at = x + w * scale / 2
    x += (w + 25) * scale
    return `<g transform="translate(${at} ${y + (i % 2 ? 5 : -4)}) rotate(${tilt[i]}) scale(${scale}) translate(${-w / 2} -50)">`.concat('|', d, '|</g>')
  })
  const layer = (dy, width, color) => `<g transform="translate(0 ${dy})" stroke="${color}" stroke-width="${width}">` + letters.map((l) => { const [a, d, z] = l.split('|'); return a + `<path d="${d}"/>` + z }).join('') + '</g>'
  return layer(11, 38, '#3d0a1c') + layer(4, 38, '#7d1532') + layer(0, 21, face) + layer(-3, 7, '#ffffff66')
}
export function wordmark(el) {
  if (!el) return
  el.innerHTML = '<svg viewBox="-26 -26 610 336" role="img" aria-label="Campus Chaos" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    word('CAMPUS', 54, 1, '#fff6e2', [-4, 2, -2, 3, -2, 4]) + word('CHAOS', 210, 1.26, '#ffc02e', [-6, 5, -3, 6, -8]) + '</svg>'
}
