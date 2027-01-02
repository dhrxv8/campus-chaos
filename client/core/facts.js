import { places, sites } from './world.js'
import { cityHall, safePoint } from '../geo/navigation.js'
// Arrival cards: a place, how close counts as arriving, and what the card says.
// Lines that start with ! are true, and docs/FACTS.md lists where each one comes from.
// Everything else is a joke and is labelled as campus rumor on the card, so an invented
// line can never be mistaken for a fact about a real place, business or person.
// Several map entries can be one place, such as the wings of a hall.
const wings = (test) => places.filter((s) => test.test(s.id)).map((s) => s.id)
const list = [
  ['main', 9, ['!This was the first building in Tempe wired for electric light. Someone has left it on ever since.', '!It opened in 1898, fourteen years before Arizona was a state. It has outlasted every group project.', 'The steps have been in more graduation photos than most graduates.']],
  ['palm', 7, ['!These are date palms, and ASU really does harvest the dates every year. For some of us they are the only dates on campus.', '!The most photographed spot on the Tempe campus. You are in the background of somebody’s senior photos right now.', 'The palms have perfect attendance. Nobody likes them.']],
  ['plaza', 4, ['Seven clubs want your email. One of them is a cult about spreadsheets.', 'Flyers are printed daily and read never.']],
  ['hayden', 7, ['!For decades you got in through a courtyard sunk 15 feet below the mall. Finals week still feels that way.', '!It is named after Charles Trumbull Hayden, who founded Tempe. He never had to book a study room.', 'Four silent floors and one extremely loud bag of chips.']],
  ['gammage', 12, ['!Frank Lloyd Wright first drew it as an opera house for Baghdad. Tempe got it instead, so the desert was included.', '!It was one of Wright’s last designs, finished in 1964, five years after he died. He still handed it in before you will.']],
  ['stadium', 11, ['!It sits between two buttes. Everyone has already made that joke.', '!Fans shake their car keys at every kickoff. Thousands of keys, and nobody remembers where they parked.', '!The mascot does one push-up for every point on the board. A close game is a rest day.']],
  ['DFA', 9, ['!Students open a “Curtain of Distraction” behind the basket during free throws. Legally, it is just theatre.', 'The loudest building on campus that is not your upstairs neighbor.']],
  ['MA', 8, ['An ice rink in the desert. Someone wrote that on a napkin and nobody stopped them.', 'The only place in Tempe where a hoodie is a reasonable decision in June.']],
  ['hill', 8, ['!New students have painted the A white since the 1930s. It is the largest group project that ever got finished.', '!The letter is 60 feet tall. It is still the only A some of us will see this semester.', 'You climbed all this way to check your phone.']],
  ['lake', 14, ['!In 2010 a rubber dam burst and about a billion gallons left overnight. Nobody has bailed on Tempe faster.', 'The ducks have a rowing team. They are undefeated and unbearable.']],
  ['city', 15, ['!City Hall is an upside-down pyramid, finished in 1971. The paperwork inside is the right way up.', 'If you flip it over, all the parking tickets fall out.']],
  ['CHAPL', 5, ['!Built in 1947 for quiet rest and meditation. Attendance triples right before organic chemistry.', 'The only building on campus that has heard more promises than the gym.']],
  ['X62', 6, ['!A James Turrell artwork whose lights change with sunrise and sunset. Finally, staring into space counts as culture.', 'Sit down, look up, and pretend you planned this.']],
  ['L20', 9, ['!Plants from three deserts share these 2.5 acres. They get along better than your roommates.', '!Water runs down the butte through four ponds. It is the most relaxed anything on campus has ever been.']],
  ['w418165470', 5, ['It is marked on the map, so the secret is not going great.', 'You found it. Tell nobody. Everybody already told you.']],
  ['mu', 8, ['The lunch line is a three-credit seminar with a lab.', 'Every friendship here began with “is someone sitting there?”', 'You came for one coffee and will leave in four hours.']],
  ['hall', 5, ['!There are exits at every third row, so the room empties in about ten minutes. Say “optional” and it takes four seconds.', 'The back row is full. The front row is a legend.']],
  ['GHALL', 5, ['!It was a dorm once, and many offices still have the sinks and mirrors. Every meeting is technically a sleepover.']],
  ['PSF', 5, ['!The lobby has one of the world’s largest Foucault pendulums. It proves the Earth keeps turning, even during lab.'], wings(/^PS[BCDEFGH]$/), 'Bateman Physical Sciences Center'],
  ['NEEB', 5, ['!It seats 438 people. Spiritually, 430 of them are in the back row.']],
  ['MCENT', 5, ['!This was the campus’s first library building, from 1930. Somewhere inside, a book is still overdue.']],
  ['COOR', 6, ['!The letters etched in the glass are one of the biggest art projects on campus. No, they do not spell the answers.']],
  ['UCLUB', 5, ['!It opened in 1908 as Science Hall and is now a dining club. The experiments are called lunch specials.']],
  ['STPV', 5, ['!It was designed to make as much energy as it uses in a year. Try that with your sleep schedule.']],
  ['MANZH', 6, ['Somebody on every floor owns a guitar. Nobody on any floor asked.', 'The elevator remembers the freshman fifteen.']],
  ['dorm', 8, ['Quiet hours begin approximately never.', 'Every door here has been propped open with an engineering textbook. It is their best use.'], ['TKRHA', 'TKRHC', 'TKRHD'], 'Tooker House'],
  ['w28740161', 7, ['One bridge, two directions, and forty people walking exactly in the middle.', 'Best view in Tempe of cars that will also be late.']],
  ['mill', 9, ['The neon runs entirely on group chat drama.', 'You will meet someone from your 8 AM here. You will both pretend you did not.']],
  ['gym', 8, ['The squat rack has a waitlist until graduation.', 'January is standing room only. February echoes.']],
  ['eng', 6, ['The vending machine accepts pull requests.', 'It works on my machine. The building does too, mostly.'], wings(/^EC(ANX|[BCDEFG])$/), 'Engineering Center'],
  ['lab', 6, ['Room B is booked for a nap until 2031.', 'Science whispers here. Science also microwaves fish.']],
  ['stage', 7, ['A suspicious number of DJs major in accounting.', 'The grass is comfortable. The sprinklers know that.']],
  ['loft', 6, ['The upstairs neighbor is training a bowling team.', 'The rooftop view costs extra. So does the word “rooftop”.']],
  ['ISTB4', 6, ['There may be a spaceship part inside. There is definitely a printer that needs one.']],
  ['GWC', 5, ['The robots passed their finals. They will not shut up about it.']],
  ['CRTVC', 5, ['Have you tried turning your degree off and on again?']],
  ['w1123074274', 6, ['Four hundred people, one longboard, zero brakes.']],
  ['CDN', 6, ['The architecture students have not left since Tuesday. They made a model of outside.'], ['CDS'], 'Design buildings'],
  ['MUSIC', 6, ['Eleven people are practicing the same four bars. None of them know about each other.']],
  ['FAC', 6, ['If you look at it for more than a minute, it is your fault what it means.']],
  ['w544822355', 7, ['Gluten’s final boss.', 'It has been old for so long that it became cool again.'], ['w544822358'], 'Hayden Flour Mill'],
  ['HONHAL', 9, ['Everyone here has read the book. Everyone here will tell you.'], wings(/^(AGV|CER|CW|JN|RW|SG|WILO)HAL$/), 'Barrett, The Honors College'],
  ['ARHAL', 8, ['Eight halls named after desert plants, and somebody still killed a cactus.'], wings(/^(ACACI|ACHAL|CHUPA|JOBA|MSHAL(127)?|MVHAL|VBHAL)$/), 'Hassayampa Academic Village'],
  ['ADEV', 8, ['The courtyard grill has one rule, and nobody has read it.'], wings(/^ADE/), 'Adelphi Commons'],
  ['VDSCC', 9, ['Your package was delivered. To which building is a personal journey.'], wings(/^VDS/), 'Vista del Sol'],
  ['MCRD', 6, ['Everybody here has a startup. Two of them have a product.'], ['BA', 'BAC'], 'W. P. Carey School of Business'],
  ['SCD', 7, ['The laundry room is a lost and found with electricity.'], ['SONX'], 'Sonora Center'],
  ['TRACK', 9, ['Built for speed. Used mainly for sitting near speed.']],
  ['PBS', 9, ['Nine innings, one hot dog, no regrets.'], ['BTPS']],
  ['GLVCC', 6, ['Neutral ground. Every chapter owes it a mop.']],
  ['GLVA', 5, ['Every chapter here shares one parking space.'], ['GLVB', 'GLVC', 'GLVD'], 'Greek Village'],
  ['taco', 5, ['You said you were just looking. Your stomach has other information.']],
  ['pizza', 5, ['It is always the right time. It is never the right number of napkins.']],
  ['cafe', 5, ['Order something with six words in it. Be honest about how you feel.']],
  ['bar', 5, ['Open mic tonight. Closed ears tomorrow.']],
  // Every chapter below is invented, so the whole house is a rumor.
  ['GLV01', 3, ['Leg day is every day. They cannot use the stairs.']],
  ['GLV02', 3, ['Dues are paid in oat milk.']],
  ['GLV03', 3, ['Rush week was moved to 2 PM, then to never.']],
  ['GLV04', 3, ['Motto: “Do you want to go halves?”']],
  ['GLV05', 3, ['Undefeated at sitting down.']],
  ['GLV06', 3, ['It is cold brew. It has always been cold brew.']],
  ['GLV07', 3, ['Founded on a Tuesday, for obvious reasons.']],
  ['GLV08', 3, ['Every meeting is 12 minutes at 400 degrees.']],
  ['GLV09', 3, ['The secret handshake is just saying “bro” quietly.']],
  ['GLV10', 3, ['They stop at 3.14 members per room.']],
  ['GLV11', 3, ['Shh.']],
  ['GLV12', 3, ['Everyone here is fine. Everything is fine.']],
  ['GLV13', 3, ['The formal has a foam course.']],
  ['GLV14', 3, ['Nobody knows why mango. It is too late to ask.']],
  ['GLV15', 3, ['Hugs are discouraged by the mascot.']],
  ['GLV16', 3, ['The bylaws say to text her back.']],
  ['GLV17', 3, ['You must be this tall to pledge.']],
  ['GLV18', 3, ['Version 0.9. The roof is a known issue.']],
  ['GLV19', 3, ['They spit, but only at rival banners.']],
  ['GLV20', 3, ['Black tie, open toe.']],
  ['GLV21', 3, ['The house has not seen the sun since the update.']],
  ['GLV22', 3, ['One song. Every night. You know which one.']],
  ['GLV23', 3, ['Philanthropy event: whoever finishes the chips buys more.']],
  ['GLV24', 3, ['Conflicts are settled by the last slice.']],
  ['GLV25', 3, ['The neighbors signed a petition. It was hummed back to them.']],
  ['GLV26', 3, ['Doors close at 11:59. Everyone arrives at 11:58.']],
]
// Named on the map but not worth a personal line.
const kinds = [
  [/parking/i, 5, ['Level 1 is full. Level 2 is full. Hope is on level 7.', 'You did not park here. You left a car here and prayed.', 'Somebody has been circling since orientation.']],
  [/(hall|village|house|towers?|mirabella|brix|villas)\b/i, 5, ['The fire alarm goes off weekly, for character.', 'Someone in here is microwaving something with a name.', 'Whoever holds the door here decides your whole day.']],
  [/(center|bldg|building|commons|college|science|research|tower|theatre|gateway)/i, 5, ['The room number you need does not exist on this floor.', 'The quiet study area has a very loud reputation.', 'The elevator is slower than your degree.', 'Class is in the other wing. It is always the other wing.']],
]
const skip = /\/|storage|shed|toilets|yard|locker|chiller|plant|tunnel|trash|restroom|maintenance|zero waste|material services|university services|support|police|health|studio lab|hitting|brunch o’clock|brain freeze|burger extension|crust issues|thin crust|off key|scratch & sink/i
export const spots = [], cards = new Map()
function add(id, r, lines, ids = [], name) {
  const at = id === 'city' ? [{ x: cityHall.x, y: cityHall.y }] : [id, ...ids].map((k) => sites[k])
  // City Hall stands in the middle of its circle, so its marker goes to the nearest open ground.
  const { x, y } = id === 'city' ? safePoint(at[0].x, at[0].y) : at[0]
  cards.set(id, { id, name: name || (id === 'city' ? 'Tempe City Hall' : sites[id].name), lines, x, y })
  for (const s of at) spots.push({ id, x: s.x, y: s.y, r })
}
for (const row of list) add(...row)
const taken = new Set(list.flatMap(([id, , , ids = []]) => [id, ...ids]))
for (const s of places) {
  if (taken.has(s.id) || skip.test(s.name)) continue
  const kind = kinds.find(([test]) => test.test(s.name))
  // Skip a building whose door is inside another place's circle.
  if (kind && !spots.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 2)) add(s.id, kind[1], kind[2])
}
// The spot whose circle you are deepest inside, or nothing.
export function arrival(p) {
  let best, depth = 0
  for (const s of spots) {
    const d = Math.hypot(p.x - s.x, p.y - s.y) / s.r - 1
    if (d < depth) { depth = d; best = s }
  }
  return best
}
export function card(id, n) {
  const c = cards.get(id)
  if (!c) return
  const text = c.lines[n % c.lines.length], fact = text[0] === '!'
  return { name: c.name, fact, text: fact ? text.slice(1) : text }
}
