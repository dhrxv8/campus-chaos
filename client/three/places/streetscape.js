// Sidewalk furniture, signals, kerbs and street signs. Rendering only.
// OSM building ids whose walls and roof this file draws itself. blocks() skips them.
export const owns = []
// [name pattern, facade style, wall colour, roof colour?, shop?] tried before finishes.js.
export const looks = []
// root is in game units (1 unit = 1.6 m), y up. Returns an optional per-frame update.
export function build(root, { geo, elevation, m }) {
  return null // or (t, day, x, z) => {}
}
