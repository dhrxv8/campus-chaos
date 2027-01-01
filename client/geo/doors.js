// Entrances that OpenStreetMap records on a building outline (ODbL 1.0), read from openstreetmap.org on
// 2027-01-01: [building, x, y, 1 for a main entrance, 1 to draw a door from
// this row]. The last is 0 where the building already has a door there or is an open garage. Most buildings have
// no entrance recorded and get none here.
import { contains } from './navigation.js'

export const doors = [
  [28769223,826.8,828.3,0,0], // Stadium Parking Structure
  [28769223,902.9,828,0,0], // Stadium Parking Structure
  [28821988,784.3,1299.4,0,0], // Business Administration
  [28822195,612.9,1168,0,0], // Ira D . Payne Educational Hall
  [28822538,348.2,1577.1,0,1], // unnamed
  [28822655,751.3,1149.2,0,1], // Hayden Library
  [28822655,768.5,1180.1,0,0], // Hayden Library
  [30406767,938,1012.2,0,1], // Physical Science F Wing
  [30406767,938.7,1017.2,0,0], // Physical Science F Wing
  [30406793,936.7,986.4,0,0], // Physical Science G Wing
  [30407018,890.9,976,0,0], // Physical Science D Wing
  [30407018,903.6,992.1,0,0], // Physical Science D Wing
  [30407018,926.8,991.9,0,1], // Physical Science D Wing
  [30407018,931.2,986.4,0,1], // Physical Science D Wing
  [30407023,887.1,1007.7,0,1], // Physical Science C Wing
  [30407023,903.7,1010.3,0,0], // Physical Science C Wing
  [30407023,928.8,1010.1,0,1], // Physical Science C Wing
  [30407023,931.7,1005.8,0,1], // Physical Science C Wing
  [30407045,889.5,1025.5,0,1], // Physical Science B Wing
  [30407045,931.6,1024.3,0,1], // Physical Science B Wing
  [30407086,885.1,1044,0,1], // Wexler Hall
  [30407086,908.9,1045.1,0,0], // Wexler Hall
  [30407135,996.6,1001.2,0,1], // Goldwater Center
  [30407135,1007,1051.4,1,0], // Goldwater Center
  [30407351,802.9,879.8,0,0], // Fulton Center Parking Structure
  [182798022,540.8,753.7,0,0], // Tempe City Hall
  [182798022,546.9,753.7,0,0], // Tempe City Hall
  [230623044,432.9,712,0,1], // United States Post Office
  [230623044,439.8,723.2,1,1], // United States Post Office
  [256984986,1017.7,910.1,1,0], // Manzanita Hall
  [256984986,1043.8,922.9,0,1], // Manzanita Hall
  [256986557,1095.1,1561,1,0], // Vista del Sol Community Center
  [257051833,428.8,712.2,0,1], // unnamed
  [300613097,1271.1,82.6,0,1], // Starbucks
  [339043001,866.2,1284.7,1,1], // McCord Hall
  [344754648,1767.3,884.1,1,1], // unnamed
  [344754648,1767.3,895.5,0,1], // unnamed
  [544163364,1029.7,54.3,0,1], // unnamed
  [553311270,805.3,1765.9,0,0], // unnamed
  [553311271,814.3,1735.8,0,0], // unnamed
  [958942391,1729,1604.1,0,1], // Ascent on Spence
  [958942391,1730.6,1594.4,0,1], // Ascent on Spence
  [958942391,1733.7,1591.5,0,1], // Ascent on Spence
  [958942391,1740.5,1589.8,0,1], // Ascent on Spence
  [975882809,1191.6,152.4,1,1], // The Watermark Tempe
  [975882810,1099.8,163,0,1], // Aura Watermark
  [975882810,1155.1,125.1,1,1], // Aura Watermark
  [1109036487,1122.7,21.1,1,1], // Hundred Mile Brewing Company
  [1305625367,1000.8,77.2,0,1], // unnamed
  [1305625367,1028.8,77.5,0,1], // unnamed
  [1324920183,428.2,1226.2,0,1], // Chipotle
  [1324920183,433.4,1219.8,1,0], // Chipotle
]

// The wall a door belongs to: the nearest edge of the outline, with the door pulled onto it, the direction the
// edge runs and the direction out of the building.
export function doorOn(x, y, rings) {
  let best
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy)
    if (!length) continue
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (length * length)))
    const at = [a[0] + dx * t, a[1] + dy * t], far = Math.hypot(x - at[0], y - at[1])
    if (!best || far < best.far) best = { at, far, along: [dx / length, dy / length], length, a }
  }
  const { along, length, a } = best
  // Keep the whole width on the wall, then find which side of it is outdoors.
  const s = (best.at[0] - a[0]) * along[0] + (best.at[1] - a[1]) * along[1], half = Math.min(0.9, length / 2)
  const slid = Math.max(half, Math.min(length - half, s))
  const at = [a[0] + along[0] * slid, a[1] + along[1] * slid]
  let out = [along[1], -along[0]]
  if (contains(at[0] + out[0] * 0.1, at[1] + out[1] * 0.1, rings)) out = [-out[0], -out[1]]
  return { at, along, out, length, far: best.far }
}
