// The server loads this file, so it holds data only.
// `i` is the wire value and `id` is what other systems refer to. Never renumber or rename them.
// `seconds` is how long the server holds the pose. `loop` marks moves meant to be held or repeated.
export const emotes = [
  { i: 1, id: 'wave', name: 'Wave', seconds: 2.6, loop: true },
  { i: 2, id: 'dance', name: 'Dance', seconds: 2.6, loop: true },
  { i: 3, id: 'forks', name: 'Forks up', seconds: 2.6, loop: true },
  { i: 4, id: 'shrug', name: 'Shrug', seconds: 2.6, loop: true },
  { i: 5, id: 'facepalm', name: 'Facepalm', seconds: 2.6, loop: true },
  { i: 6, id: 'heart', name: 'Heart', seconds: 2.6, loop: true },
  { i: 7, id: 'signature', name: 'Signature', seconds: 2.6, loop: true },
  { i: 8, id: 'aura-farm', name: 'Aura Farm', seconds: 5, loop: true },
  { i: 9, id: 'frame-check', name: 'Frame Check', seconds: 4, loop: false },
  { i: 10, id: 'locked-in', name: 'Locked In', seconds: 4, loop: true },
  { i: 11, id: 'cooked', name: 'Cooked', seconds: 5.2, loop: false },
  { i: 12, id: 'nonchalant', name: 'Nonchalant', seconds: 4.6, loop: false },
  { i: 13, id: 'grindset-jog', name: 'Grindset Jog', seconds: 4, loop: true },
  { i: 14, id: 'main-character', name: 'Main Character', seconds: 4.4, loop: false },
  { i: 15, id: 'buffering', name: 'Buffering', seconds: 4.2, loop: false },
  { i: 16, id: 'group-project', name: 'Group Project', seconds: 4.2, loop: false },
  { i: 17, id: 'parking-rage', name: 'Parking Rage', seconds: 5.2, loop: false },
  { i: 18, id: 'npc-mode', name: 'NPC Mode', seconds: 4.8, loop: true },
  { i: 19, id: 'key-shake', name: 'Key Shake', seconds: 3.6, loop: true },
]
