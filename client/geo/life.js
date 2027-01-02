// Street life the map adds for the game: tables of invented clubs beside Palm Walk and on Hayden Lawn,
// a boat rental at the spot on Town Lake where boats are rented, and boats on the water.
// Client and server both read this file, so that walkers stop at the same tables.

// [x, z, facing x, facing z, banner, small print, canopy colour]
export const booths = [
  [881.6, 1181, -1, 0, 'SYLLABUS NON-READERS', 'Meetings are in the syllabus', 0x8c1d3f],
  [872.8, 1165, 1, 0, 'COMPETITIVE NAPPING', 'Tryouts are lying down', 0x2f5f7c],
  [872.8, 1133, 1, 0, 'FREE PIZZA', 'We ran out at 9:02', 0xc7842b],
  [872.8, 1107, 1, 0, 'UNDECLARED STUDENTS', 'We will think about it', 0x4d7a4a],
  [881.6, 1073, -1, 0, 'CLUB FOR STARTING CLUBS', 'Now hiring a president', 0xffc232],
  [881.6, 1042, -1, 0, 'LOST WATER BOTTLES', 'Support group. Bring the new one', 0x2c6673],
  [881.6, 1015, -1, 0, 'SIGN THE PETITION', 'To move 7:30 classes to never', 0x8c1d3f],
  [726.8, 1129, 1, 0, 'SHADE APPRECIATION', 'We have one tent. Join us', 0xa8492a],
  [708.8, 1139, 1, 0, 'PROFESSIONAL WAITING', 'The line for the line starts here', 0x352a4d],
  [708.8, 1155, 1, 0, 'SCOOTER SURVIVORS', 'Walk-ins only', 0x2c5a41],
]
// Where the parts of a table stand, in game units from its middle: along the front and out toward the walk.
export const tent = { leg: 0.9, legRadius: 0.17, out: 0.25, halfWidth: 0.72, halfDepth: 0.5 }
export const rental = { x: 390.4, z: 241.5, length: 9, sign: 'PADDLE & REGRET', small: 'Boat rentals. Bring sunscreen' }
// [x, z, heading, kind, colour] out on the lake.
export const adrift = [
  [402, 214, 0.5, 'pedal', 0xe4572e], [431, 196, 2.1, 'kayak', 0xf2c14e], [457, 221, -0.9, 'kayak', 0x2e86ab], [489, 183, 1.4, 'pedal', 0x8c1d3f],
  [527, 206, 2.8, 'kayak', 0xe4572e], [556, 172, 0.2, 'pedal', 0xf2c14e],
]
// A dragon boat tied up on the north shore, where the paddling clubs launch.
export const dragon = { x: 939.4, z: 152.5, heading: Math.PI / 2 }
