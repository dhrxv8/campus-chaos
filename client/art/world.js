import { guide, guidePoint } from '../geo/walks.js'
import {drawDistrict} from '../geo/cartography.js'
import {tram,benches} from '../geo/navigation.js'
import { W, H, rng, dist, clamp } from '../core/config.js'
import { sites, destinations, buildings, trees, path, region, door } from '../core/world.js'
import { down } from '../core/falls.js'
import { painter, buffer, palm, star, ink, gold, cream, cactus } from './pixels.js'
import { avatar } from './avatars.js'
import { flatScooter, flatSummons } from './summon.js'
import { stepProgress } from '../core/scooter.js'
export const T = 24
function label(c, x, y, str, fg = cream, bg = ink, size = 10) {
  c.save()
  c.font = 'bold ' + size + 'px monospace'
  c.textAlign = 'center'
  const w = Math.round(c.measureText(str).width / 2)
  if (bg) {
    c.fillStyle = bg
    c.fillRect(x - w - 4, y - size - 2, 2 * w + 8, size + 6)
  }
  c.fillStyle = fg
  c.fillText(str, x, y)
  c.restore()
}
function room(c, p, t) {
  const { box: b, oval } = painter(c),
    d = door(p.zone),
    x = d.x * T - 8 * T,
    y = d.y * T - 6 * T,
    party = p.zone.startsWith('party:') || p.zone === 'bar'
  b(x, y, T * 16, T * 12, ink)
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 16; i++)
      b(
        x + i * T + 1,
        y + j * T + 1,
        T - 1,
        T - 1,
        party
          ? ['#9e4479', '#522665', '#4c437f'][Math.abs(i + j + Math.floor(t * 2)) % 3]
          : j < 2
            ? '#763a41'
            : (i + j) % 2
              ? '#db9265'
              : '#ce8059',
      )
  for (let a = 0; a < 12; a++) {
    b(x + 8 + a * 32, y + 4, 27, 26, '#4b2442')
    b(x + 9 + a * 32, y + 8, 25, 12, a % 2 ? gold : '#367685')
  }
  if (party)
    for (let a = 0; a < 5; a++)
      oval(
        x + 192 + Math.sin(t + a * 5) * 144,
        y + 140 + Math.cos(t * 1.4 + a) * 100,
        31,
        16,
        '#ffdc5b66',
      )
  label(c, d.x * T, y + 26, region(p).toUpperCase(), gold)
}
export function renderer(el) {
  const c = el.getContext('2d')
  return (s, t) => {
    const p = s.me,
      k = innerWidth < 720 ? 1.45 : clamp(innerWidth / 785, 1.45, 2.8)
    const w = Math.ceil(innerWidth / k),
      h = Math.ceil(innerHeight / k)
    if (el.width !== w || el.height !== h) {
      el.width = w
      el.height = h
      c.imageSmoothingEnabled = false
    }
    const ox = Math.round(w / 2 - p.x * T),
      oy = Math.round(h / 2 - p.y * T)
    c.fillStyle = ink
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(ox, oy)
    if (p.zone) room(c, p, t)
    else {
      c.save(); c.scale(T,T);drawDistrict(c,-ox/T,-oy/T,w/T,h/T,true)
 for(const q of benches){if(dist(q,p)>30)continue;c.fillStyle='#422f2c';c.fillRect(q.x-.58,q.y-.2,1.16,.4)}
 for(const q of trees){if(dist(q,p)>30)continue;c.fillStyle='#557643';c.beginPath();c.arc(q.x,q.y,.42,0,6.283);c.fill()}
 c.restore()
 const {box:b}=painter(c)
 for(let j=0;j<3;j++){
 const q=tram(s.time-j*.61)
 const x=q.x*T,y=q.y*T
        b(x, y, 98, 28, ink)
        b(x + 2, y + 1, 94, 22, '#eee3cd')
        b(x + 1, y + 20, 96, 6, '#bb2152')
        for (let i = 0; i < 5; i++) b(x + 4 + i * 19, y + 6, 14, 10, '#36637c')
      }
      const dark = clamp((Math.abs(s.hour - 12) - 4) / 3, 0, 1)
      if (dark) {
        b(-ox, -oy, w, h, 'rgba(31,15,80,' + dark * 0.58 + ')')
        for (const a of buildings) {
          const x = a.x * T,
            y = a.y * T
          const glow = c.createRadialGradient(x, y, 4, x, y, 65)
          glow.addColorStop(0, '#ffc25e66')
          glow.addColorStop(1, '#ff993300')
          b(x - 65, y - 65, 130, 130, glow)
          b(x - 17, y - 32, 34, 27, '#ffc95488')
        }
      }
    }
    if (s.radius) {
      c.strokeStyle = '#90ffceaa'
      c.lineWidth = 1.6
      c.setLineDash([5, 5])
      c.beginPath()
      c.arc(p.x * T, p.y * T, s.radius * T, 0, Math.PI * 2)
      c.stroke()
      c.setLineDash([])
    }
    for (const o of s.props || []) {
      const [w2, d2, col] = { couch: [1.9, 0.72, '#c4532f'], steps: [3.4, 4.6, '#b98b57'], door: [2.4, 0.3, '#7a4a2b'], desk: [1.3, 0.6, '#8a6a48'], ring: [1.9, 1.9, '#ffcd4255'] }[o.kind]
      c.save()
      c.translate(o.x * T, o.y * T)
      c.rotate(-o.angle)
      c.fillStyle = col
      c.fillRect((-w2 / 2) * T, (-d2 / 2) * T, w2 * T, d2 * T)
      c.restore()
      if (o.name) label(c, o.x * T, o.y * T - 12, o.name, gold)
    }
    if (!p.zone) flatSummons(c, s, T)
    const actors = [p, ...s.players, ...s.npcs]
    actors.sort((a, b) => a.y - b.y)
    for (const q of actors) {
      if (
        (q.zone && q.zone !== p.zone) ||
        (!q.npc && p.zone !== q.zone) ||
        Math.abs(q.x - p.x) * T > w / 2 + 40 ||
        Math.abs(q.y - p.y) * T > h / 2 + 65
      )
        continue
      c.save()
      c.translate(Math.round(q.x * T), Math.round(q.y * T))
      const { oval, box: b } = painter(c)
      oval(0, 0, 10, 3, '#250f3180')
      if (q.summonRide) flatScooter(c, q.scooterHeading)
      if (q.scooterStep) {
        const step = q.scooterStep, move = stepProgress(step, s.time)
        c.translate(step[2] * (1 - move) * T, step[3] * (1 - move) * T - Math.sin(Math.PI * move) * 4)
      }
      if (q.summonRide) c.translate(0, -3)
      if (q.kind === 'skater') {
        b(-12, -2, 24, 3, ink)
        b(-10, -2, 20, 1, gold)
      }
      if (q.speaking || (s.radius && q.audible)) {
        c.beginPath()
        c.strokeStyle = q.speaking ? '#5dffb6' : '#b5fff2'
        c.lineWidth = 1.8
        c.ellipse(0, -1, q.speaking ? 14 + 2 * Math.sin(t * 12) : 12, 5, 0, 0, Math.PI * 2)
        c.stroke()
        if (q.speaking)
          for (let i = 0; i < 3; i++)
            b(11 + i * 3, -25, 2, Math.round(6 + 4 * Math.sin(t * 16 + i * 2)), '#70ffad')
      }
      const flat = down(q, s.time)
      if (flat) {
        c.save()
        c.rotate((Math.sin(q.fellDir) < 0 ? -1 : 1) * Math.min(1, (s.time - q.fellAt) / 0.3) * 1.5)
      }
      avatar(c, q, t, q.kind === 'cat' ? 0.5 : 1, !q.summonRide && Math.hypot(q.vx, q.vy) > 0.2)
      if (flat) c.restore()
      if (!q.npc || q.kind === 'character' || q.kind === 'cat') label(c, 0, -39, q.name, q === p ? gold : cream)
      const bubble = s.bubbles?.get(q.id)
      if (bubble && bubble.end > t) {
        const lines = bubble.text.match(/.{1,29}/gu) || []
        for (let i = 0; i < lines.length; i++)
          label(c, 0, -45 - (lines.length - i) * 13, lines[i], ink, cream, 10)
      }
      if (q.kind === 'club') label(c, 0, -37, 'JOIN US!', cream, '#ad2444', 9)
      c.restore()
    }
    const goal = p.task?.mark || sites[p.task?.goal] || s.pinpoint
    if (goal && !p.zone) {
      const next = p.task ? guidePoint(p, goal) : goal
      const a = Math.atan2(next.y - p.y, next.x - p.x)
      const d = Math.min(
        dist(next, p) * T,
        (w * 0.35) / Math.abs(Math.cos(a)),
        (h * 0.32) / Math.abs(Math.sin(a)),
      )
      const x = p.x * T + Math.cos(a) * d,
        y = p.y * T + Math.sin(a) * d
      c.save()
      c.translate(x, y - 8 + Math.sin(t * 4) * 3)
      c.rotate(a)
      painter(c).poly(
        [
          [11, 0],
          [-6, -7],
          [-3, 0],
          [-6, 8],
        ],
        ink,
      )
      painter(c).poly(
        [
          [8, 0],
          [-4, -5],
          [0, 0],
          [-4, 6],
        ],
        gold,
      )
      c.restore()
      label(c, Math.round(x), Math.round(y) + 14, goal.name + ' · ' + Math.ceil(dist(goal, p)), gold)
    }
    c.restore()
  }
}
let paper
const labeled=['plaza','mu','hayden','stadium','hill','main','mill','lake','gammage','gym','dorm','GLVCC','eng','lab','HLMK','bar']
export function map(canvas,s,big=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=s.me
 if(!paper){
   paper=document.createElement('canvas');paper.width=Math.ceil(W*1.7);paper.height=Math.ceil(H*1.7)
   const base=paper.getContext('2d');base.scale(paper.width/W,paper.height/H);drawDistrict(base,0,0,W,H,true)
 }
 const scale=p.vehicle?2.08:3.11
 const u=big?w/W:scale,v=big?h/H:scale
 const ox=big?0:w/2-p.x*u,oy=big?0:h/2-p.y*v
 c.fillStyle='#302434';c.fillRect(0,0,w,h);c.drawImage(paper,ox,oy,u*W,v*H)
 if(!big){
   c.fillStyle='#1425347c';c.fillRect(0,0,w,h)
   c.strokeStyle='#ffffff14';c.lineWidth=1
   for(let x=ox%56;x<w;x+=56){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
   for(let y=oy%56;y<h;y+=56){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
 }
 const goal=p.task?.mark||sites[p.task?.goal]||s.pinpoint
 const dot=(x,y,r,col)=>{c.beginPath();c.arc(x*u+ox,y*v+oy,r,0,2*Math.PI);c.fillStyle=col;c.strokeStyle=ink;c.lineWidth=1.7;c.fill();c.stroke()}
 const route=guide(p,goal)
 if(route.length>1){
  c.lineJoin='round'
  c.beginPath();c.moveTo(ox+route[0].x*u,oy+route[0].y*v)
  for(const pt of route)c.lineTo(ox+pt.x*u,oy+pt.y*v)
  c.strokeStyle='#73122f';c.lineWidth=big?5:10;c.stroke()
  c.strokeStyle='#ffda6c';c.lineWidth=big?2.7:5;c.stroke()
 }
 if(big) for(const a of destinations) dot(a.pinX,a.pinY,1.4,'#f9e6bbad')
 const used=[]
 for(const id of new Set([goal?.id,...Object.keys(s.votes||{}),...labeled])){
   const a=sites[id];if(!a)continue
   const x=a.pinX*u+ox,y=a.pinY*v+oy
   if(x<0||x>w||y<0||y>h)continue
   dot(a.pinX,a.pinY,big?3:6,id===goal?.id?gold:'#ffe9c5')
   if(big){
     const name=({plaza:'Palm Walk',GLVCC:'Greek Village',gym:'Fitness Complex',hill:'A-Mountain',stadium:'Stadium',eng:'Engineering',lab:'Noble Library',mu:'MU',main:'Old Main',HLMK:'Helmick'}[id]||a.name)+(s.votes?.[id]?' · '+s.votes[id]:'')
     const px=Math.max(49,Math.min(w-49,x)),width=name.length*3.1+5
     for(const offset of [-8,16,-24,32]){
       const py=y+offset
       if(py<15||py>h-5||used.some(([a,b,d])=>Math.abs(a-px)<d+width&&Math.abs(b-py)<17))continue
       used.push([px,py,width]);label(c,px,py,name,goal?.id===id?gold:cream,ink,10);break
     }
   }
 }
 if(goal)star(c,clamp(goal.x*u+ox,13,w-13),clamp(goal.y*v+oy,13,h-13),gold,big?7:12)
 for(const f of s.friends||[])star(c,f.x*u+ox,f.y*v+oy,'#ff61e9',big?7:12)
 for(const f of s.crew||[])star(c,big?f.x*u+ox:clamp(f.x*u+ox,13,w-13),big?f.y*v+oy:clamp(f.y*v+oy,13,h-13),'#7fe0ff',big?7:12)
 for(const q of s.players)dot(q.x,q.y,big?3:7,'#68eaca')
 if(big){dot(p.x,p.y,5,cream);label(c,w-13,16,'N',cream,ink,10)}
 else{
   c.save()
   c.translate(w/2,h/2)
   c.rotate(-(s.yaw||0))
   c.beginPath();c.moveTo(0,0);c.arc(0,0,84,-2.28,-.86);c.closePath()
   c.fillStyle='#fff8d54f';c.fill()
   c.beginPath();c.moveTo(0,-21);c.lineTo(14,13);c.lineTo(0,7);c.lineTo(-14,13);c.closePath()
   c.fillStyle='#ffffff';c.lineWidth=5;c.strokeStyle='#171920';c.stroke();c.fill()
   c.restore()
   label(c,w-29,36,'N','#ffdc78','#181924',22)
   c.fillStyle='#fff';c.fillRect(21,h-22,25*scale/1.6,4)
   c.font='bold 16px Arial';c.fillText('25 m',21,h-29)
 }
}
