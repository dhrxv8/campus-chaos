import {mod} from './story.js'
import {facilities} from '../geo/facilities.js'
import {clamp,dist,rng,FLIGHT} from './config.js'
import {inFurniture,reach} from './rooms.js'
import {geo} from '../geo/tempe.js'
import {nameOf} from '../geo/names.js'
import {blocked,broad,safePoint,inShade,path,roofAt,elevation,openWalk,clearTrunks} from '../geo/navigation.js'
import { scooterSweep, scooterVelocity } from './scooter.js'
import '../geo/boulders.js'
export {blocked,path,trees} from '../geo/navigation.js'
const activities={"plaza":["Club recruitment season is all twelve months.",""],"mu":["The lunch line is a three-credit seminar.","food"],"hayden":["Four silent floors. One very loud bag of chips.","study"],"main":["A cap tossed here in May is still waiting to land.","study"],"palm":["The palms have perfect attendance.",""],"stadium":["The student section registers on local seismographs.","gym"],"lake":["Home to the undefeated duck rowing team.",""],"hill":["The A stands for Almost caught the bus.",""],"dorm":["Quiet hours begin approximately never.","rest"],"eng":["The vending machine accepts pull requests.","gig"],"gym":["The squat rack has a waitlist until graduation.","gym"],"mill":["The neon signs are powered by group chat drama.",""],"bar":["Every night is open mic. Even finals night.","dance"],"taco":["The salsa comes with a liability waiver.","food"],"loft":["The upstairs neighbor is training a bowling team.","party"],"cafe":["Espresso counts toward your lab requirement.","coffee"],"hall":["Seats in the back cost extra.","study"],"lab":["Somebody reserved Room B for a nap.","private"],"pizza":["The pizza is cut into irrational numbers.","food"],"gammage":["Even the ramps have a flair for the dramatic.",""],"stage":["A suspicious number of DJs major in accounting.",""]}
// These pins would fall in closed courtyards or behind a railing, so they stand at the nearest open doorway or stair.
const doorways={main:[802.08,1027.2],ISTB5:[966,1029],VDSB:[1048,1605],VDSC:[1070,1643],VDSCB:[1045,1569],VDSD:[1040,1649],VDSE:[1039,1607],VDSG:[1022,1537],VDSH:[1047,1523],VDSI:[1039,1478],VDSJ:[1050,1481],
 // Keep the ASU reference pin at the building centre, but route to its public side.
 BYAC:[514.52,827.1], ECANX:[887,1162.6], ECE:[883.5,1115.6], ECC:[883.25,1141.3], WG:[656.65,826.6],
 STAUF:[641.65,1087.3], MASH:[551.65,1105], UGB:[469.45,1096.76], PS9:[506.6,1132.1], RP02:[558,848.2], 190:[544,1140.55], SAF:[911,534], THERM:[910,1262.3], 183:[1708,714.5], 184:[1617.7,696.6], '185A':[1145.75,577.2],
 PBS:[1146.6,566.4], PSHED:[1194,569.9], WTC:[1169,717], FMMEY:[1453.6,611.6], STADIP:[855,513.3],
 VDSTC:[1085,1683.5], X39:[1139,1680.5], X62:[1190.5,1124.4], L20:[1026,704], SLSTDM:[1470,762],
 BRO:[1396.5,674], RFPF:[1164.5,747], SDSP:[1377,774.6], BTPS:[1141,506], BBTS:[1389.2,698.75], '186A':[1409.4,1663], '186B':[1385.1,1688], '054A':[1064,997]
}
export const places=geo.sites.map(([id,name,code,cx,cy,x,y],i)=>{
 name=nameOf(id,name)
 ;[x,y]=doorways[id]||[x,y]
 const [info,job]=activities[id]||[name+' · '+code,'']
 if(id==='hill')name='A-Mountain · Hayden Butte'
 if(id==='plaza')name='Palm Walk · Campus board'
 if(id==='mill')name='Mill Avenue'
 if(id==='stadium')name='Mountain America Stadium'
 const [pinX,pinY] = facilities[id] || [cx,cy]
 return {id,name,code,cx,cy,pinX,pinY,x,y,i,info,job,w:job?14:0,h:job?9:0}
})
// Keep the former College Avenue Commons row in places so saved site indices remain stable.
// Its OSM pin and the university's Helmick Center pin lead to the same door.
export const destinations = places.filter((site) => site.id !== 'w544817159')
// Short codes such as MA and USE can have dozens of nearer substring matches.
// Prefer a specific room or wing, then its building code, before sorting by distance.
export function findPlaces(query, origin) {
  const term = query.trim().toLowerCase()
  if (!term) return []
  const matches = []
  for (const site of destinations) {
    const id = site.id.toLowerCase(), code = site.code.toLowerCase(), name = site.name.toLowerCase()
    const alias = site.id === 'HLMK' ? 'college avenue commons cavc' : ''
    if (id !== term && !name.includes(term) && !code.includes(term) && !alias.includes(term)) continue
    const rank = id === term ? 0 : code === term || name === term ? 1 : 2
    matches.push({ site, rank, distance: dist(site, origin) })
  }
  return matches.sort((a, b) => a.rank - b.rank || a.distance - b.distance).slice(0, 8).map((a) => a.site)
}
export function mapSite(x, y) {
  const d = a => Math.hypot(a.pinX-x, a.pinY-y)
  return destinations.reduce((best, a) => d(a)<d(best)?a:best)
}
export const sites = Object.fromEntries(places.map((s) => [s.id, s]))
for (const s of places) clearTrunks(s.x, s.y, 0.9)
export const buildings = places.filter((p) => p.w)
export const closest = (p, list = places) =>
  list.reduce((a, b) => (!a || dist(p, b) < dist(p, a) ? b : a), null)
export const privateZone = (z) => !!z && (z.startsWith('party:') || z.startsWith('study:') || z.startsWith('game:') || z === 'lab')
export function barrier(a, b) {
  return a.zone !== b.zone && (privateZone(a.zone) || privateZone(b.zone))
}
export function region(p) {
  return p.zone ? sites[p.zone]?.name || (p.zone.startsWith('game:') ? 'Arcade' : library(p.zone) ? 'Group study room' : 'Apartment party') : closest(p).name
}
// A booked study room looks like the reading room, but only its crew is inside.
export const library = (z) => !!z && (z === 'hayden' || z.startsWith('study:'))
export const fountain = { x: geo.fountain[0], z: geo.fountain[1], r: geo.fountain[2] }
export const readingTables = [-2, -1, 0, 1, 2].map((i) => ({ x: 3.061 * i, z: -3.029 }))
export function hitsFurniture(p) {
  if (!p.zone || p.zone.startsWith('game:')) return false
  if (!library(p.zone)) { const d = door(p.zone); return inFurniture(p.zone, p.x - d.x, p.y - d.y) }
  const x = p.x - sites.hayden.x,
    z = p.y - sites.hayden.y
  return readingTables.some((q) => {
    const d = x - q.x,
      y = z - q.z
    return d * d + y * y < 0.713 ** 2 || (Math.abs(d) - 0.96) ** 2 + (y + 0.15) ** 2 < 0.53 ** 2
  })
}
export const door = (z) => sites[z] || (library(z) ? sites.hayden : sites.loft)
// Acceleration, lift-off, corner grip and braking rates in inverse seconds.
// Indexed like SPEED. Longboards coast and cars take time to change direction.
export const handling=[null,[4.5,3.9,8,9],[3.6,1.7,5.1,6],[3.2,2.5,7.1,8],[2.6,3.4,5.5,7.5],[1.87,2.1,3.75,6.2],[2.2,1.5,2.4,3],[1.1,.8,1.5,1.6],[2.5,2,4.2,6.6]]
// The rides with a reverse gear (cart, delivery car, sports car), and how fast it goes: 9 mph.
export const GEARED = new Set([4, 5, 8]), REVERSE = 2.5
// Feet, in tiles (1.6 m) a second: a 1.4 m/s walk, a 3 m/s jog and a 6.5 m/s sprint.
export const GAIT = { walk: 0.875, jog: 1.9, sprint: 4.1, indoors: 1.45 }
// Pushing off, winding up into the sprint and stopping, in tiles a second each second. Then how
// fast the direction of travel comes round, at a jog and flat out, in radians a second.
const PUSH = 11, WIND = 3.5, BRAKE = 18, PIVOT = 13, SWING = 7
// A light push on the stick walks, a full one (or a key) jogs, Shift or the rim of a touch stick sprints.
export function gait(p, input) {
  const tilt = Math.min(1, Math.hypot(input.x, input.y))
  if (tilt < 0.01) return 0
  if (p.zone) return tilt * GAIT.indoors
  if (input.run && p.energy > 2 && p.hunger !== 0) return GAIT.sprint
  return tilt <= 0.5 ? tilt * 2 * GAIT.walk : GAIT.walk + (tilt - 0.5) * 2 * (GAIT.jog - GAIT.walk)
}
// Quick to answer but never instant. p.pace is the speed the legs are making, which a wall
// under your shoulder does not take away.
function stride(p, input, dt) {
  const want = gait(p, input), now = Math.hypot(p.vx, p.vy)
  // A crawl has no direction worth keeping.
  let pace = now > 0.05 ? Math.max(now, p.pace || 0) : 0, way = Math.atan2(p.vx, p.vy)
  const to = want ? Math.atan2(input.x, input.y) : way
  if (now <= 0.05) way = to
  const turn = Math.atan2(Math.sin(to - way), Math.cos(to - way))
  const rate = PIVOT + (SWING - PIVOT) * clamp((pace - GAIT.jog) / (GAIT.sprint - GAIT.jog), 0, 1)
  // Doubling back brakes to a jog and plants a foot, instead of swinging wide in a circle.
  const back = Math.abs(turn) > 2.6
  if (!back) way += clamp(turn, -rate * dt, rate * dt)
  else if (pace <= GAIT.jog) way = to
  if (back && pace > GAIT.jog) pace = Math.max(GAIT.jog, pace - BRAKE * dt)
  else if (want < pace) pace = Math.max(want, pace - BRAKE * dt)
  else if (pace < GAIT.jog) pace = Math.min(want, GAIT.jog, pace + PUSH * dt)
  else pace = Math.min(want, pace + WIND * dt)
  p.pace = pace
  // Dead straight stays dead straight.
  const clean = (v) => (Math.abs(v) < 1e-9 ? 0 : v)
  return [clean(Math.sin(way) * pace), clean(Math.cos(way) * pace)]
}
// Half the girth of each ride, indexed like SPEED. Flying ones are measured on the ground.
const girth = [0, 0.22, 0.2, 0.22, 0.55, 0.6, 0.18, 0, 0.6]
function scrape(x, y, r) {
  return broad({ x: x + r, y }) + broad({ x: x - r, y }) + broad({ x, y: y + r }) + broad({ x, y: y - r })
}
// Steps off a ride onto open ground beside it, so nobody is left standing inside the thing.
export function alight(p, heading) {
  const wide = heading.mode >= 4 ? 0.95 : 0.6
  for (const reach of [wide, wide + 0.35])
    for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0, Math.PI / 4, -Math.PI / 4]) {
      const x = p.x + Math.sin(heading.angle + a) * reach, y = p.y + Math.cos(heading.angle + a) * reach
      if (blocked({ x, y }) || !openWalk(p, { x, y }, 0.08) || Math.abs(elevation(x, y) - elevation(p.x, p.y)) > 0.25) continue
      Object.assign(p, { x, y })
      return true
    }
  return false
}
// Faces of the butte steeper than anybody walks. Judged half a tile ahead, so kerbs and stairs pass.
function cliff(x, y, dx, dy) {
  const k = 0.5 / (Math.hypot(dx, dy) || 1)
  return Math.abs(elevation(x + dx * k, y + dy * k) - elevation(x, y)) > 0.9
}
// Ways to turn a step that a surface refused, gentlest first.
const slides = [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.42, -1.42, 1.52, -1.52]
// How high a rider must be to pass over this spot, in tiles above the ground. Nothing flies off the map.
export function clearance(p) {
  if (!blocked(p)) return 0
  if (p.x < 0.5 || p.y < 0.5 || p.x > geo.W - 0.5 || p.y > geo.H - 0.5) return Infinity
  return roofAt(p.x, p.y) || 2.6
}
// Climbing and sinking. A roof holds you up like the ground does.
function hover(p, input, dt) {
  const f = FLIGHT[p.vehicle], floor = p.alt > 0 ? clearance(p) : 0, gas = p.gas ?? 1
  let want = clamp(+input.up || 0, -1, 1) * f.climb
  if (f.gas) {
    // The leaf blower runs dry, then lets you down gently. It fills up again on the ground.
    if (want > 0 && gas <= 0) want = -1.5
    else if (!want && p.alt > 0) want = gas > 0 ? -0.25 : -1.5
    p.gas = clamp(gas + (p.alt > floor + 0.02 || want > 0 ? -dt * (want > 0 ? 1 : 0.35) : dt * 3) / f.gas, 0, 1)
  }
  p.climb = (p.climb || 0) + (want - (p.climb || 0)) * (1 - Math.exp(-dt * 3.2))
  p.alt = clamp((p.alt || 0) + p.climb * dt, floor, Math.max(f.top, floor))
  if (p.alt === floor && p.climb < 0) p.climb = 0
}
export function move(p, input, dt) {
  if (p.scooterBlocked) delete p.scooterBlocked
  // The server moves passengers and anyone holding part of a couch. Matches have no walking.
  if (p.ride || p.carrying || p.zone?.startsWith('game:')) return
  if (p.scooterStep) return
 if(p.seated!=null){if(!input.x&&!input.y)return; p.seated=null}
  // Walking to a seat, the server does the steering. A key takes it back.
  if(p.toSeat&&!input.x&&!input.y)return
  const mag = Math.max(1, Math.hypot(input.x, input.y))
  // Students, cats and patrol keep their steady pace. Players have weight.
  const player = !!p.input && !p.npc
  const speed = p.zone
    ? GAIT.indoors
    : p.vehicle
      ? p.speed
      : input.run && p.energy > 2 && p.hunger !== 0
        ? 3.45
        : 1
  let vx = (input.x / mag) * speed,
    vy = (input.y / mag) * speed
  if (p.summonRide && !p.zone) {
    ;[vx, vy] = scooterVelocity(p, input, dt)
  } else if (p.vehicle) {
    const [throttle,drag,grip,brake]=handling[p.vehicle]||handling[1]
    let desired=Math.hypot(vx,vy)
    const nx=desired?vx/desired:0,ny=desired?vy/desired:0
    const forward=nx*p.vx+ny*p.vy, going=Math.hypot(p.vx,p.vy)
    // Reverse is chosen at a standstill, by pulling back.
    if(player&&desired&&going<=0.3)p.reverse=!!input.back&&GEARED.has(p.vehicle)
    if(p.reverse)desired=Math.min(desired,REVERSE)
    // Pulling against the way you are rolling is the brake, not a way to go there at once.
    const against=player&&going>0.3&&forward<-0.5*going
    const braking=(input.run||against)&&!FLIGHT[p.vehicle] // up high, that key means down
    const slow=braking||forward<0
    const retain=Math.exp(-dt*(slow?brake:desired?grip:drag))
    const boost = p.vehicle === 1 && !p.task ? mod(p, 'scooterPull', 1) : 1
    const drive=(braking?0:desired)+(forward-(braking?0:desired))*Math.exp(-dt*(slow?brake:throttle*boost))
    vx=nx*drive+(p.vx-forward*nx)*retain
    vy=ny*drive+(p.vy-forward*ny)*retain
    if((!desired||braking)&&Math.hypot(vx,vy)<.04)vx=vy=0
  } else if (player) [vx, vy] = stride(p, input, dt)
  p.vx = vx
  p.vy = vy
  const flying = !!FLIGHT[p.vehicle] && !p.zone
  if (flying) hover(p, input, dt)
  if (Math.abs(vx) > 0.25) p.face = Math.sign(vx)
  // A ride left standing keeps pointing the way it was last going.
  if (p.vehicle && Math.hypot(vx, vy) > 0.4) {
    const nose = p.reverse ? -1 : 1
    p.rideHeading = Math.round(Math.atan2(nose * vx, nose * vy) * 100) / 100
  }
  const d = door(p.zone), room = reach(p.zone)
  const grounded = !(flying && p.alt > 0)
  // Put somebody who ended up inside something (a teleport, a landing) back on open ground.
  if (player && !p.zone && grounded && blocked(p)) Object.assign(p, safePoint(p.x, p.y))
  // Whoever starts inside a table, say after a teleport, may walk out of it.
  const stuck = !!p.zone && hitsFurniture(p)
  const r = player && p.vehicle && !p.summonRide && grounded ? girth[p.vehicle] : 0
  // Takes the step if nothing is there. A ride may not push more of itself into a wall than it already has.
  const step = (x, y, heading) => {
    if (p.zone) {
      x = clamp(x, d.x - room[0], d.x + room[0])
      y = clamp(y, d.y - room[1], d.y + room[1])
    }
    const old = { x: p.x, y: p.y }
    if (player && !p.zone && grounded && cliff(old.x, old.y, x - old.x, y - old.y)) return false
    if (p.zone) { if (!stuck && hitsFurniture({ zone: p.zone, x, y })) return false }
    else if (!grounded) { if (clearance({ x, y }) > p.alt) return false }
    else if (p.summonRide) { if (!scooterSweep(x, y, old.x, old.y, heading)) return false }
    else if (blocked({ x, y }) || (r && scrape(x, y, r) > scrape(old.x, old.y, r))) return false
    p.x = x
    p.y = y
    return true
  }
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) * dt / 0.1))
  for (let i = 0; i < n && (p.vx || p.vy); i++) {
    const h = dt / n
    if (step(p.x + p.vx * h, p.y + p.vy * h, p.scooterHeading)) continue
    if (p.summonRide) p.scooterBlocked = true
    // Slide along whatever is in the way, and round its corners. Indoor furniture is all square.
    const slid = player && !p.zone && slides.some((a) => {
      // Turned steps lose speed with the angle, but never crawl.
      const c = Math.cos(a), s = Math.sin(a), k = Math.max(c, 0.25), u = (p.vx * c + p.vy * s) * k, v = (p.vy * c - p.vx * s) * k
      // A scooter turns its nose along the wall, unless it is rolling backwards.
      const forward = p.summonRide && u * Math.sin(p.scooterHeading) + v * Math.cos(p.scooterHeading) >= 0
      const heading = p.summonRide ? (forward ? Math.atan2(u, v) : p.scooterHeading) : undefined
      if (!step(p.x + u * h, p.y + v * h, heading)) return false
      p.vx = u
      p.vy = v
      if (p.summonRide) p.scooterHeading = heading
      return true
    })
    if (slid) continue
    // Dead on a post or the last few centimetres of a corner: step round it. A thick trunk met head-on
    // leaves no way forward within 0.7 of straight, so look nearly sideways too.
    if (player && !p.zone && !p.summonRide) {
      const len = Math.hypot(p.vx, p.vy), dx = p.vx / len, dy = p.vy / len
      const side = [1, -1].find((k) => {
        const x = p.x - k * dy * 0.12, y = p.y + k * dx * 0.12
        return !blocked({ x, y }) && [0, 0.7, -0.7, 1.3, -1.3].some((a) => !blocked({ x: x + (dx * Math.cos(a) + dy * Math.sin(a)) * 0.12, y: y + (dy * Math.cos(a) - dx * Math.sin(a)) * 0.12 }))
      })
      if (side && step(p.x - side * dy * len * h, p.y + side * dx * len * h)) continue
    }
    if (!step(p.x + p.vx * h, p.y, p.scooterHeading)) p.vx = 0
    if (!step(p.x, p.y + p.vy * h, p.scooterHeading)) p.vy = 0
  }
  if (!p.vx && !p.vy) delete p.pace
}
export const shaded=p=>p.zone||inShade(p)
// A name that suggests a woman sits at an even place and one that suggests a man at an odd one (see passerBy).
export const students = [
  'Kai',
  'Mo',
  'Nia',
  'Rey',
  'Sunny',
  'Jay',
  'Ash',
  'Max',
  'Bea',
  'Pip',
  'River',
  'Sky',
  'Remy',
  'Bo',
  'Zee',
  'Kit',
]
// Students who stroll and hang out on the walk to the Old Main fountain,
const strollers=[[802.2,1013.6],[801.5,1009.4],[796,1006.4],[795.4,1010.6],[808.6,1007],[808.2,1011.8],[804.4,1015.4],[798.6,1001.3],[806.6,1000.8],[802.8,1006.6],
 // and on Palm Walk.
 [875.6,1112],[878.4,1108],[876.4,1104],[878,1099.4],[875.2,1096],[877,1090],[878.6,1126],[876,1130],[877.6,1136],[875.4,1142]]
// Where everyone stands never changes, and finding the spots takes about a fifth of a second,
// so it is done once. Each campus gets its own copies to move around.
let placed
export function crowd() {
  return (placed ??= place()).map((p) => ({ ...p, home: { ...p.home } }))
}
function place() {
  const r = rng(2026)
const anchors=['plaza','palm','mu','hayden','main','stage','mill','bar','pizza','GLVCC','GLVA','dorm','stadium','gym','hill','lake','hall','eng','lab','HLMK','gammage','taco','loft']
 return Array.from({length:238+strollers.length},(_,i)=>{
  const own=strollers[i-238],a=sites[anchors[i%anchors.length]],angle=r()*6.28,d=i===0?5:3+r()*19
  const {x,y}=own?safePoint(own[0],own[1],true):safePoint(a.x+Math.cos(angle)*d,a.y+Math.sin(angle)*d,true)
    return {
      id: 'npc' + i,
      name: students[i % 16],
      look: i % 6,
      body: 7 + (i * 4) % 15,
      outfit: (i * 5) % 6,
      x,
      y,
      home: { x, y }, nightlife: !own&&["mill","bar","GLVCC","GLVA","pizza"].includes(a.id),
      face: 1,
      kind: own ? 'student' : i % 13 === 0 ? 'mascot' : i % 9 === 0 || i===23 ? 'skater' : i % 15 === 0 || i===46 ? 'club' : 'student',
      vx: 0,
      vy: 0,
      energy: 100,
      npc: true,
    }
  }).filter((p) => !blocked(p))
}
