// Order is the existing wire-format look index. Keep it stable across guest saves.
export const cast = [
  {
    name: 'Moonwalk Guy', role: 'Street dancer', signature: 'Lunar slide',
    perk: '+4 Vibes on a dance, once every 12 seconds.',
    style: { hat: 1, hair: 3, pack: 4, shoes: 0, extra: 2 }, pitch: 1.06, rate: 1.08,
    lines: ['Walked backwards into an A. Still counts.', 'A vape is a terrible fog machine. Take it off my stage.'],
  },
  {
    name: 'The Frat Legend', role: 'Social chair', signature: 'Hype conductor',
    perk: '+2 extra party Vibes when you hype the floor.',
    style: { hat: 0, hair: 1, pack: 1, shoes: 1, extra: 1 }, pitch: .83, rate: 1.02,
    lines: ['I put the rizz in risk management.', 'My plus-one brought a marching band.'],
  },
  {
    name: 'Gym Mogger', role: 'Rec regular', signature: 'Double flex',
    perk: 'Sprinting costs 25% less energy.',
    style: { hat: 2, hair: 0, pack: 4, shoes: 3, extra: 0 }, pitch: .72, rate: .95,
    lines: ['Mogging the mirror. Mirror’s winning.', 'Peptides? Bro, you took the elevator to leg day.'],
  },
  {
    name: 'Study Gremlin', role: 'Library resident', signature: 'Brain reboot',
    perk: '+0.10 GPA per right study answer instead of +0.075.',
    style: { hat: 3, hair: 2, pack: 2, shoes: 2, features: 1, extra: 0 }, pitch: 1.32, rate: 1.18,
    lines: ['Locked in. Literally. The library closed.', 'I made flash cards for my flash cards.'],
  },
  {
    name: 'Club President', role: 'Campus organizer', signature: 'Motion carried',
    perk: '+$3 flex on every campus job shift.',
    style: { hat: 0, hair: 4, pack: 3, shoes: 0, features: 3, extra: 2 }, pitch: 1.19, rate: 1.03,
    lines: ['Your aura has been approved by committee.', 'Free pizza. Please ignore the bylaws under each slice.'],
  },
  {
    name: 'Scooter Menace', role: 'Commuter', signature: 'Handlebar lean',
    perk: '18% quicker scooter acceleration outside missions.',
    style: { hat: 0, hair: 5, pack: 0, shoes: 4, extra: 1 }, pitch: .95, rate: 1.23,
    lines: ['The sidewalk has a speed limit? I’m cooked.', 'My scooter graduated before I did.'],
  },
]
export const ranks = ['Lost Freshman', 'Roll Call Rookie', 'Campus Insider', 'Crowd Favorite', 'Campus Legend']
export const chapters = [
  { mission: 0, title: 'The 8 AM incident',
    brief: 'Sterling’s runaway scooter enrolled you in an 8 AM. Beat roll call at Murdock Lecture Hall.',
    ending: 'Made it. The professor hands you a crumpled speech card. On the back, a handwritten plea from Sterling. “Please tell everyone the 8 AM was a mistake.”' },
  { mission: 3, title: 'Public service announcement',
    brief: 'Hang three correction banners at Old Main. Dodge the patrol or bring a distraction.',
    ending: 'The banners worked. Unfortunately the QR code on them leads to your apartment. A hundred students just RSVP’d.' },
  { mission: 1, title: 'Accidental headliner',
    brief: 'Feed the crowd, get to Union Tempe and keep the party alive. The scooter is bringing a DJ.',
    ending: 'The room goes wild. Sterling steps up to the mic. “You’ve all earned extra credit!” The scooter hears “extra final.”' },
  { mission: 5, title: 'The extra final',
    brief: 'Beat the scooter’s three exam phases on Palm Walk. Dodge the Fs. Answer with Z or X. Revive teammates with Space.',
    ending: 'Sterling finally finds the off switch. The class votes to retire your student ID in the rafters. You still owe the library eleven cents.' },
]
export const chapterIndex = value => Number.isInteger(value) && value >= 0 && value <= chapters.length ? value : 0
export const speech = [
  [0, 'Welcome to Tempe! I’m President Max Sterling. Together, we will make history.'],
  [4.9, 'Meet your classmates, throw a party, and try to remember where you parked your GPA.'],
  [10.5, 'Behold! Our first self-driving orientation scooter. It handles registration.'],
  [15.5, 'Wait. That’s my podium. That’s the entire freshman schedule!'],
  [20, 'It enrolled everyone in an eight AM? At Murdock?!'],
  [23.8, 'Roll call in ninety seconds. Run, scholars!'],
]
export const duration = 27.5
