// The packed street objects in streets-data.js: seven characters for each, x and z in 1/32 unit,
// rotation in 1/1024 turn.
const code = new Map([...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'].map((c, i) => [c, i]))
export function unpack(text) {
  const out = []
  for (let i = 0; i < text.length; i += 7) {
    const v = [...text.slice(i, i + 7)].map((c) => code.get(c))
    const x = v[0] * 1024 + v[1] * 16 + (v[2] >> 2), z = (v[2] & 3) * 16384 + v[3] * 256 + v[4] * 4 + (v[5] >> 4)
    out.push([x / 32, z / 32, (((v[5] & 15) * 64 + v[6]) / 1024) * Math.PI * 2])
  }
  return out
}
