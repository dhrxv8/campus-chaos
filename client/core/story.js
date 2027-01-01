// Order is the existing wire-format look index. Keep it stable across guest saves.
// `mods` holds the only numbers that differ between characters. Read them through mod(),
// so later modes such as the mini games can add a key here without touching other systems.
// `voices` lists stock system voices to prefer. Nothing is recorded or sent anywhere.
export const cast = [
  {
    name: 'Moonwalk Guy', role: 'Street dancer', signature: 'Lunar slide',
    perk: '+4 Vibes on a dance, once every 12 seconds.', mods: { danceVibes: 4 },
    style: { hat: 0, hair: 3, pack: 4, shoes: 0, extra: 2 },
    voices: ['Eddy', 'Daniel'], pitch: 1.06, rate: 1.08,
    lines: [
      'Walked backwards into an A. Still counts.',
      'A vape is a terrible fog machine. Get it off my stage.',
      'I don’t have exes. I have an audience that slid away.',
      'My aura is ninety percent sock friction.',
      'The floor is lava, and I’m literally that smooth.',
    ],
  },
  {
    name: 'The Frat Legend', role: 'Social chair', signature: 'Hype conductor',
    perk: '+2 extra party Vibes when you hype the floor.', mods: { partyHype: 8 },
    style: { hat: 0, hair: 1, pack: 4, shoes: 1, extra: 1 },
    voices: ['Rocko', 'Reed'], pitch: .83, rate: 1.02,
    lines: [
      'I put the rizz in risk management.',
      'My plus-one brought a marching band.',
      'Bro. Bro? Bro! That’s the whole toast.',
      'I’ve been a sophomore for three presidents.',
      'We’re not loud. We’re community engagement.',
    ],
  },
  {
    name: 'Gym Mogger', role: 'Rec regular', signature: 'Double flex',
    perk: 'Sprinting costs 25% less energy.', mods: { sprintDrain: 1.2 },
    style: { hat: 0, hair: 0, pack: 4, shoes: 3, extra: 0 },
    voices: ['Reed', 'Rocko'], pitch: .72, rate: .95,
    lines: [
      'Mogging the mirror. The mirror’s winning.',
      'Peptides? Bro, you took the elevator to leg day.',
      'I got mogged by a water fountain. It had better posture.',
      'Rest day? I’m locked in on resting.',
      'My backpack is just a smaller backpack. For reps.',
    ],
  },
  {
    name: 'Study Gremlin', role: 'Library resident', signature: 'Brain reboot',
    perk: '+0.10 GPA per right study answer instead of +0.075.', mods: { studyGain: .1 },
    style: { hat: 0, hair: 4, pack: 0, shoes: 2, features: 1, extra: 0 },
    voices: ['Flo', 'Karen', 'Samantha'], pitch: 1.32, rate: 1.18,
    lines: [
      'Locked in. Literally. The library closed.',
      'I made flash cards for my flash cards.',
      'Sunlight? In this economy?',
      'It’s not a breakdown. It’s a study break with sound.',
      'I cited myself. The professor said, “Who?”',
    ],
  },
  {
    name: 'Club President', role: 'Campus organizer', signature: 'Motion carried',
    perk: '+$3 flex on every campus job shift.', mods: { gigWage: 25 },
    style: { hat: 0, hair: 7, outfit: 4, pack: 1, shoes: 1, features: 3, extra: 2 },
    voices: ['Shelley', 'Samantha'], pitch: 1.19, rate: 1.03,
    lines: [
      'Your aura has been approved by committee.',
      'Free pizza. Please ignore the bylaws under each slice.',
      'I run nine clubs. One of them is about running clubs.',
      'All in favor of a nap? Motion denied. By me.',
      'This could have been a group chat. It’s now a gala.',
    ],
  },
  {
    name: 'Scooter Menace', role: 'Commuter', signature: 'Handlebar lean',
    perk: '18% quicker scooter acceleration outside missions.', mods: { scooterPull: 1.18 },
    style: { hat: 0, hair: 5, pack: 0, shoes: 4, extra: 0 },
    voices: ['Sandy', 'Moira', 'Samantha'], pitch: .95, rate: 1.23,
    lines: [
      'The sidewalk has a speed limit? I’m cooked.',
      'My scooter graduated before I did.',
      'I brake for nobody. Mostly because the brakes fell off.',
      'Dismount zone? Never met her.',
      'Eleven percent battery, one hundred percent confidence.',
    ],
  },
]
export const mod = (p, key, base) => (!p.npc && cast[p.look]?.mods[key]) || base

export const ranks = ['Lost Freshman', 'Roll Call Rookie', 'Campus Insider', 'Crowd Favorite', 'Campus Legend']
export const chapters = [
  { mission: 0, title: 'The 8 AM incident',
    brief: 'Sterling’s scooter enrolled everyone in an 8 AM. Get to the doors of Murdock Lecture Hall before roll call.',
    ending: 'Made it. The professor hands you a crumpled speech card. On the back, a handwritten plea from Sterling: “Please tell everyone the 8 AM was a mistake. Also, has anyone seen my podium?”' },
  { mission: 3, title: 'Public service announcement',
    brief: 'Hang three correction banners on the stands outside Old Main. Wait for the hall monitor to pass or distract him with a dance.',
    ending: 'The banners worked, and your aura is climbing. Unfortunately, the QR code on them leads to your apartment. A hundred students just RSVP’d.' },
  { mission: 1, title: 'Accidental headliner',
    brief: 'Summon a scooter, because it is over a kilometre. Pick up snacks at the Memorial Union and tacos at Nacho Professor. Meet outside Union Tempe and keep the DJ’s 30-second set going.',
    ending: 'The room goes wild. Sterling steps up to the mic. “You’ve all earned extra credit!” The scooter hears “extra final.” Everyone is cooked.' },
  { mission: 5, title: 'The extra final',
    brief: 'Answer six true-or-false questions on Palm Walk. Dodge flying Fs between questions, grab coffee to heal, and help fallen teammates back up.',
    ending: 'Sterling finally finds the off switch. It was labeled “off.” The class votes to hang your student ID from the rafters. You still owe the library eleven cents.' },
]
export const chapterIndex = value => Number.isInteger(value) && value >= 0 && value <= chapters.length ? value : 0

// Seconds into the welcome speech, spaced to fit the spoken lines. The camera cuts in three/opening.js follow the same marks.
export const beats = { brag: 5, campus: 12, scooter: 17.6, crash: 23.4, roll: 30.6, end: 34.4 }
export const speech = [
  [0, 'Scholars! Legends! People who only came for the free pizza! Welcome!'],
  [beats.brag, 'I am President Max Sterling. I have nine degrees, four podiums, and more aura than the parking garage.'],
  [beats.campus, 'Here you will make friends, throw parties, and lock in eleven minutes before the deadline.'],
  [beats.scooter, 'And now, the future! Our self-driving orientation scooter. It cannot possibly go wrong.'],
  [beats.crash, 'Hey! That’s my podium! That’s the master schedule!'],
  [beats.crash + 3.4, 'It enrolled every freshman in an eight AM? Oh, we are so cooked.'],
  [beats.roll, 'Roll call at Murdock! Ninety seconds! Run, scholars!'],
]
export const duration = beats.end

// Each step finishes when the player really does it. `test` reads the live progress record.
export const lessons = [
  { key: 'move', title: 'Walk around', keys: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', touch: 'Push the stick', pad: 'Push the left stick', test: s => s.moved > 1 },
  { key: 'look', title: 'Look around', keys: 'Drag the scene, or use the arrow keys', touch: 'Drag the scene', pad: 'Move the right stick', test: s => s.turned > .5 },
  { key: 'run', title: 'Try a sprint', keys: 'Hold <kbd>Shift</kbd> while walking', touch: 'Push the stick to its edge', pad: 'Hold RB while walking', test: s => s.sprinted > .6 },
]
