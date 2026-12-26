// What stands inside each building. The simulation keeps people out of the furniture and
// client/three/rooms.js draws the same list, so the two always agree.
// Positions and footprints are in metres from the middle of the room, north is -z. A turn is in quarter circles.
const M = 1.6 // metres in a tile
// Half width and half depth of each piece, chairs included.
export const kinds = {
  counter: [3.3, 0.5], bar: [3.7, 0.55], round: [0.95, 0.95], long: [1.9, 1], booth: [0.95, 1.2], sofa: [1.15, 0.5], low: [0.6, 0.4],
  row: [2.5, 0.62], podium: [0.42, 0.34], teacher: [1.1, 0.45], carrel: [1.5, 0.5], shelf: [1.5, 0.3], workbench: [1.5, 0.6], robot: [0.7, 0.7],
  rack: [1.7, 0.4], treadmill: [0.48, 1], press: [0.85, 1.05], bag: [0.32, 0.32], bed: [0.62, 1.12], desk: [0.75, 0.75], lockers: [2.3, 0.3], seat: [1.2, 0.25],
  booths: [1.3, 0.5], island: [1.5, 0.55], speaker: [0.36, 0.34], cart: [1.1, 0.45],
}
// size: how far a walker gets from the middle, in tiles.
export const plans = {
  cafe: { size: [5.4, 3.8], items: [['counter', 0, -4.3], ['round', -5.6, -2.2], ['round', -6, 2.2], ['round', 5.8, -1.7], ['sofa', 7.4, 2.6, 3], ['low', 5.9, 2.6, 1], ['round', -3.2, 4.4], ['round', 3.4, 4.6]] },
  dining: { size: [7, 4.5], items: [['counter', -4.2, -5.3], ['counter', 4.2, -5.3], ['long', -5.2, -1.6], ['long', 5.2, -1.6], ['long', -5.2, 1.7], ['long', 5.2, 1.7], ['long', -5.2, 5], ['long', 5.2, 5], ['cart', 10, -4.6, 1]] },
  pizza: { size: [5, 3.8], items: [['counter', -1.6, -4], ['booth', -6.9, -1.6], ['booth', -6.9, 1.2], ['booth', -6.9, 4], ['booth', 6.9, -1.6], ['booth', 6.9, 1.2], ['booth', 6.9, 4], ['round', 2.6, 4.4]] },
  taco: { size: [5, 3.8], items: [['counter', 0.8, -4], ['round', -5, -1.6], ['round', 5.4, -0.9], ['round', -5.2, 2.2], ['round', 5.2, 2.8], ['cart', -6.9, -4.2], ['round', -2.4, 4.7]] },
  gym: { size: [7, 4.5], items: [['rack', -6.2, -6.4], ['rack', 6.2, -6.4], ['press', -3.8, -2.6], ['press', 3.8, -2.6], ['treadmill', 9.8, -1.6, 3], ['treadmill', 9.8, 0.2, 3], ['treadmill', 9.8, 2, 3], ['treadmill', 9.8, 3.8, 3], ['bag', -8.6, 0.6], ['bag', -8.6, 3.4], ['press', -4.4, 4.6, 2]] },
  locker: { size: [6, 3.8], items: [['lockers', -5.4, -5.4], ['lockers', 5.4, -5.4], ['seat', -4.6, -2], ['seat', 4.6, -2], ['seat', -4.6, 2.6], ['seat', 4.6, 2.6], ['cart', 8, 4.4]] },
  tavern: { size: [6.4, 4.2], items: [['bar', 0, -5], ['booth', -8.8, -2], ['booth', -8.8, 1], ['booth', -8.8, 4], ['booths', 7.8, -1.6, 3], ['speaker', 8.8, -3.8], ['speaker', 8.8, 0.8], ['round', 6.4, 4.4]] },
  lecture: { size: [7, 4.5], items: [['podium', -3.4, -5.4], ['teacher', 3.4, -5.6], ['row', -4.3, -1.9], ['row', 4.3, -1.9], ['row', -4.3, 0.6], ['row', 4.3, 0.6], ['row', -4.3, 3.1], ['row', 4.3, 3.1], ['row', -4.3, 5.6], ['row', 4.3, 5.6]] },
  hall: { size: [6, 4.2], items: [['teacher', 0, -5], ['long', -5, -1.4], ['long', 5, -1.4], ['long', -5, 2.4], ['long', 5, 2.4], ['shelf', -8, -5.4], ['shelf', 8, -5.4]] },
  lab: { size: [6, 4.2], items: [['shelf', -6.4, -5.4], ['shelf', 6.4, -5.4], ['carrel', -5, -1.8], ['carrel', 5, -1.8], ['carrel', -5, 1], ['carrel', 5, 1], ['carrel', -5, 3.8], ['carrel', 5, 3.8], ['desk', 0, -4.6]] },
  workshop: { size: [6.4, 4.2], items: [['workbench', -4.4, -4.4], ['workbench', 4.4, -4.4], ['robot', 0, -4], ['workbench', -5.4, 0.2], ['workbench', 5.4, 0.2], ['workbench', -5.4, 4], ['shelf', 7, 5.2]] },
  dorm: { size: [3.7, 3.1], items: [['bed', -4.8, -2.6], ['bed', 4.8, -2.6], ['desk', -2.2, -3.6], ['desk', 2.2, -3.6], ['low', 4.9, 1.2, 1], ['sofa', -5, 2.6, 1]] },
  party: { size: [5, 3.8], items: [['island', 4.4, -4.4], ['sofa', -5.6, -4.8], ['sofa', -7.2, -1.4, 1], ['low', -5.2, -2.2], ['speaker', -1.6, -5.4], ['speaker', 1.4, -5.4], ['round', 6.4, 2.8]] },
}
const byPlace = { hall: 'lecture', main: 'hall', cafe: 'cafe', mu: 'dining', pizza: 'pizza', taco: 'taco', gym: 'gym', stadium: 'locker', bar: 'tavern', lab: 'lab', eng: 'workshop', dorm: 'dorm', loft: 'party' }
export const planOf = (zone) => byPlace[zone] || (zone?.startsWith('party:') ? 'party' : 'lecture')
// Hayden's reading room has the lecture hall's size.
export const reach = (zone) => plans[planOf(zone)].size
const solid = Object.fromEntries(Object.entries(plans).map(([k, { items }]) => [k, items.map(([kind, x, z, turn = 0]) => {
  const [a, b] = kinds[kind], [w, d] = turn % 2 ? [b, a] : [a, b]
  return [x / M, z / M, w / M + 0.17, d / M + 0.17]
})]))
// x and z are tiles from the middle of the room.
export const inFurniture = (zone, x, z) => {
  const plan = planOf(zone), [w, d] = plans[plan].size
  return Math.abs(x) > w || Math.abs(z) > d || solid[plan].some(([a, b, c, e]) => Math.abs(x - a) < c && Math.abs(z - b) < e)
}
