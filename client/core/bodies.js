// Every body by number: [file, sex]. The first seven are the wire format's looks (the six
// characters and President Sterling), so their order never changes. Security is last.
export const bodies = [
  ['m04', 'm'], ['m01', 'm'], ['sm04', 'm'], ['f12', 'f'], ['bf01', 'f'], ['m17', 'm'], ['m03', 'm'],
  ['m06', 'm'], ['m09', 'm'], ['m10', 'm'], ['m12', 'm'], ['m16', 'm'], ['m18', 'm'], ['m20', 'm'],
  ['f01', 'f'], ['f03', 'f'], ['f06', 'f'], ['f08', 'f'], ['f05', 'f'], ['md01', 'f'], ['fp02', 'f'], ['sf02', 'f'],
  ['sec', 'm'],
]
export const female = (actor) => bodies[actor.body ?? actor.look ?? 0]?.[1] === 'f'
const passing = (sex) => bodies.flatMap(([, s], i) => (i > 6 && i < bodies.length - 1 && s === sex ? [i] : []))
const women = passing('f'), men = passing('m')
// A body for a passer-by. Voice slot 0 is the higher of the two student voices, so the voice fits who is shown.
export const passerBy = (slot, n) => { const list = slot ? men : women; return list[n % list.length] }
// The other bodies somebody could have instead, without their voice going wrong.
export const standIns = (body) => (women.includes(body) ? women : men.includes(body) ? men : []).filter((b) => b !== body)
