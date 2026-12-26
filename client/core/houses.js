// The house of the month vote. All 27 chapters are invented; their names live in geo/names.js.
import { names } from '../geo/names.js'
export const blurbs = {
  GLV01: 'Shorts year round. Sued by a chair.',
  GLV02: 'Pumpkin spice is a blood type here.',
  GLV03: 'Rush week was moved to after the nap.',
  GLV04: 'Smells incredible. Nobody knows why.',
  GLV05: 'Undefeated at falling off the roof (one foot high).',
  GLV06: 'Cold brew. It’s just cold brew. Relax.',
  GLV07: 'Every day is Tuesday.',
  GLV08: 'Forty members, one outlet.',
  GLV09: 'Says “bro” as punctuation.',
  GLV10: 'Bake sale every weekend. Also the bakery every weekend.',
  GLV11: 'Quiet hours are all of them.',
  GLV12: 'Mildly disappointed since 1974.',
  GLV13: 'Foam art of the dean. The dean knows.',
  GLV14: 'Tajín on the ceiling fan.',
  GLV15: 'Adopted a cactus. The cactus is president.',
  GLV16: 'She’s fine. She just wants to know if you ate.',
  GLV17: 'Built a coaster. Passed no inspections.',
  GLV18: 'Known issues: all of them.',
  GLV19: 'The llama has a better GPA than you.',
  GLV20: 'Heard three blocks away. Flap flap flap.',
  GLV21: 'Lost their charter in a trade window.',
  GLV22: 'One song. Every night. You know the one.',
  GLV23: 'The vending machine is a founding member.',
  GLV24: 'Philanthropy: finishing your crusts.',
  GLV25: 'The neighbors have filed a petition.',
  GLV26: 'It’s 11:58.',
  GLV27: 'Someone is always monologuing on the stairs.',
}
export const houses = Object.keys(blurbs)
export const houseName = (id) => names[id]
// Months follow Arizona, which never changes its clocks.
const AZ = 7 * 3600000
export const monthOf = (now) => new Date(now - AZ).toISOString().slice(0, 7)
export const monthEnds = (now) => {
  const d = new Date(now - AZ)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) + AZ
}
export const monthName = (key) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][key.slice(5) - 1]
// Most votes first. A tie goes to whoever got there first.
export function tally(votes) {
  const rows = new Map(houses.map((id) => [id, { id, votes: 0, at: Infinity }]))
  for (const { house, at } of Object.values(votes)) {
    const r = rows.get(house)
    if (r) Object.assign(r, { votes: r.votes + 1, at: r.votes ? Math.max(r.at, at) : at })
  }
  return [...rows.values()].sort((a, b) => b.votes - a.votes || (a.at === b.at ? 0 : a.at - b.at)).map(({ id, votes }) => ({ id, votes }))
}
