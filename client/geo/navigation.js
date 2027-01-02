import { studyBays } from './facility-plans.js'
import './additions.js'
import './landmark-plans.js'
import {geo as g} from './tempe.js'
import {obstacles} from './plazas.js'
import {sites,rowAt,heightOn,walls,closed} from './levels.js'
import {standing,trunkRadius,undrawn} from './trunks.js'
import {parked,kindOf,sizes} from './parked.js'
import {columns} from './columns.js'
import {booths,tent} from './life.js'
import * as street from './streets-data.js'
import {unpack} from './unpack.js'
export const project=(lat,lon)=>({x:(lon-g.west)*g.dx,y:(g.north-lat)*g.dy})
export const coordinates=({x,y})=>({lat:g.north-y/g.dy,lon:g.west+x/g.dx})
const cell = 16
const key=(x,y)=>Math.floor(x/cell)+Math.floor(y/cell)*256
const empty=[]
export class Grid{
  cells=new Map()
  add(value,pts,pad=0){
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
    for(const [x,y] of pts){l=Math.min(l,x-pad);r=Math.max(r,x+pad);t=Math.min(t,y-pad);b=Math.max(b,y+pad)}
    for(let j=Math.floor(t/cell);j<=Math.floor(b/cell);j++) for(let i=Math.floor(l/cell);i<=Math.floor(r/cell);i++){
      const id=i+j*256
      if(!this.cells.has(id))this.cells.set(id,[])
      this.cells.get(id).push(value)
    }
  }
  at(x,y){return this.cells.get(key(x,y))||empty}
}
// The same test for outlines with thousands of corners: only the edges that cross this height are looked at.
export function within(x,y,f){
 if(!f.bands){
  f.bands=new Map()
  for(const ring of f.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const a=ring[i],b=ring[j]
   if(a[1]!==b[1])for(let k=Math.floor(Math.min(a[1],b[1]));k<=Math.max(a[1],b[1]);k++){let l=f.bands.get(k);if(!l)f.bands.set(k,l=[]);l.push(a[0],a[1],b[0],b[1])}
  }
 }
 const l=f.bands.get(Math.floor(y));let inside=false
 if(l)for(let i=0;i<l.length;i+=4){const v=l[i+1],w=l[i+3];if(v>y!==w>y&&x<(l[i+2]-l[i])*(y-v)/(w-v)+l[i])inside=!inside}
 return inside
}
export function contains(x,y,contours){
  let inside=false
  for(const ring of contours){
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j]
      if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside
    }
  }
  return inside
}
const collision=new Grid(),nav=new Grid(),shade=new Grid()
// Tempe City Hall is an inverted pyramid, so its mapped outline is the roof, 12 m wider than
// the glass at street level. This one solid is replaced by what stands on the ground: the glass
// base plus a margin that keeps heads out of the 45 degree glass, and the stair tower.
// client/three/landmarks/city-hall.js draws from the same numbers. Lengths are game units.
export const cityHall=(()=>{
 const ring=g.buildings.find(b=>b[0]===182798022)[1][0],xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1])
 const l=Math.min(...xs),r=Math.max(...xs),half=(r-l)/2/Math.SQRT2,rise=7.85
 // Tower: distance from the centre to its near and far face along the south-east axis, half width.
 return {x:(l+r)/2,y:(Math.min(...ys)+Math.max(...ys))/2,half,rise,foot:half-rise+.4,margin:1.1,tower:[12.5,16.3,1.4]}
})()
// Rectangle in the building's own axes (across, and out to the south-east) as a map ring.
const turned=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>[cityHall.x+(u+v)*Math.SQRT1_2,cityHall.y+(v-u)*Math.SQRT1_2])
export const cityHallSolids=(()=>{
 const s=cityHall.foot+cityHall.margin,[near,far,w]=cityHall.tower
 return [[turned(-s,s,-s,s)],[turned(-w-.15,w+.15,near-.15,far+.15)]]
})()
export const replacedSolids=g.solids.filter(p=>contains(cityHall.x,cityHall.y,p))
// A small outline round a mapped tree that is not drawn is a post nobody can see.
const unseen=new Set(g.solids.filter(([ring])=>{
 const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t
 return w<1.2&&h<1.2&&undrawn.some(o=>o.x>l&&o.x<l+w&&o.y>t&&o.y<t+h)
}))
for(const p of g.solids)if(!replacedSolids.includes(p)&&!unseen.has(p))collision.add(p,p[0])
export const unseenSolids=unseen.size
for(const p of cityHallSolids)collision.add(p,p[0])
for(const p of obstacles)collision.add([p],p)
for(let i=0;i<g.triangles.length;i+=3){
 const tri=g.triangles.slice(i,i+3).map(j=>g.vertices[j])
 nav.add([tri],tri)
}
export const trees=g.trees.map(([x,y,row],i)=>({x,y,row,type:.25+(i%5)*.07}))
for(const t of trees)shade.add(t,[[t.x,t.y]],2)
for (const [l,t,r,b] of studyBays) shade.add({l,t,r,b},[[l,t],[r,b]])
export const inShade=p=>shade.at(p.x,p.y).some(t=>t.l===undefined ? (p.x-t.x)**2+(p.y-t.y)**2<3 : p.x>=t.l&&p.x<=t.r&&p.y>=t.t&&p.y<=t.b)
export const path=(x,y)=>nav.at(x,y).some(t=>contains(x,y,t))
// Trunks, posts and parked cars are many and small, so they sit in a finer grid of their own.
// A trunk or post is a circle {x,y,r}; a car is also a turned box {c,s,hw,hl} inside that circle.
const smallCells=new Map(),fine=4,smallKey=(i,j)=>i+j*1024
const cellsAround=(o,fn)=>{for(let i=Math.floor((o.x-o.r)/fine);i<=Math.floor((o.x+o.r)/fine);i++)for(let j=Math.floor((o.y-o.r)/fine);j<=Math.floor((o.y+o.r)/fine);j++)fn(smallKey(i,j))}
const addSmall=o=>cellsAround(o,id=>{if(!smallCells.has(id))smallCells.set(id,[]);smallCells.get(id).push(o)})
export const trunks=[]
const inSmall=(x,y,boxes)=>{
 const a=smallCells.get(smallKey(Math.floor(x/fine),Math.floor(y/fine)))
 if(a)for(const o of a){
  if(boxes&&!o.hw)continue
  const dx=x-o.x,dy=y-o.y
  if(dx*dx+dy*dy>=o.r*o.r)continue
  if(!o.hw||(Math.abs(dx*o.c-dy*o.s)<o.hw&&Math.abs(dx*o.s+dy*o.c)<o.hl))return true
 }
 return false
}
// A doorway or a meeting spot must never have a trunk or a post in it.
export function clearTrunks(x,y,gap){
 const found=new Set()
 cellsAround({x,y,r:gap+1},id=>{for(const o of smallCells.get(id)||[])if(!o.hw&&Math.hypot(o.x-x,o.y-y)<o.r+gap)found.add(o)})
 for(const o of found){
  const k=trunks.indexOf(o)
  if(k>=0)trunks.splice(k,1)
  cellsAround(o,id=>smallCells.set(id,smallCells.get(id).filter(t=>t!==o)))
 }
}
// What a wide ride may not push more of itself into: walls and cars, not a thin post that it would
// snag its corner on.
export function broad({x,y}){
 if(x<.5||x>g.W-.5||y<.5||y>g.H-.5)return true
 for(const p of collision.at(x,y))if(contains(x,y,p))return true
 return inSmall(x,y,true)
}
export function blocked({x,y}){
 if(x<.5||x>g.W-.5||y<.5||y>g.H-.5)return true
 for(const p of collision.at(x,y))if(contains(x,y,p))return true
 return inSmall(x,y)
}
// From an open point, a walk can enter a solid only by crossing a wall edge.
// Compare the two segments on the coordinate axes and on both normals.
// A small clearance accounts for the game moving along X before Y each tick.
export function openWalk(a, b, margin = 0.04) {
  if (b.x < .5 || b.x > g.W - .5 || b.y < .5 || b.y > g.H - .5) return false
  const l = Math.min(a.x, b.x) - margin, r = Math.max(a.x, b.x) + margin
  const t = Math.min(a.y, b.y) - margin, bottom = Math.max(a.y, b.y) + margin
  const dx = b.x - a.x, dy = b.y - a.y, pad = margin * (Math.abs(dx) + Math.abs(dy))
  for (let u = Math.floor(l / cell); u <= Math.floor(r / cell); u++) for (let v = Math.floor(t / cell); v <= Math.floor(bottom / cell); v++) {
    for (const rings of collision.at(u * cell, v * cell)) for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const p = ring[j], q = ring[i]
        if (Math.min(p[0], q[0]) > r || Math.max(p[0], q[0]) < l || Math.min(p[1], q[1]) > bottom || Math.max(p[1], q[1]) < t) continue
        const s = (p[0] - a.x) * dy - (p[1] - a.y) * dx, h = (q[0] - a.x) * dy - (q[1] - a.y) * dx
        if (Math.min(s, h) > pad || Math.max(s, h) < -pad) continue
        const x = q[0] - p[0], y = q[1] - p[1], edgePad = margin * (Math.abs(x) + Math.abs(y))
        const near = (a.x - p[0]) * y - (a.y - p[1]) * x, far = (b.x - p[0]) * y - (b.y - p[1]) * x
        if (Math.min(near, far) <= edgePad && Math.max(near, far) >= -edgePad) return false
      }
    }
  }
  // Trunks, posts and cars near the walk.
  for (let u = Math.floor(l / fine); u <= Math.floor(r / fine); u++) for (let v = Math.floor(t / fine); v <= Math.floor(bottom / fine); v++)
    for (const o of smallCells.get(smallKey(u, v)) || []) if (crossesSmall(o, a, b, margin)) return false
  return true
}
// Whether the straight walk from a to b comes within the margin of a small solid. Whoever starts
// right against one may still walk away from it.
function crossesSmall(o, a, b, margin) {
  const dx = b.x - a.x, dy = b.y - a.y
  if (o.hw) {
    const own = (p) => [(p.x - o.x) * o.c - (p.y - o.y) * o.s, (p.x - o.x) * o.s + (p.y - o.y) * o.c]
    const from = own(a), to = own(b)
    const pad = Math.abs(from[0]) < o.hw + margin && Math.abs(from[1]) < o.hl + margin ? 0 : margin
    // Clip the walk to the box on each of its two axes.
    let lo = 0, hi = 1
    for (const [p, q, half] of [[from[0], to[0], o.hw + pad], [from[1], to[1], o.hl + pad]]) {
      const d = q - p
      if (Math.abs(d) < 1e-9) { if (Math.abs(p) >= half) return false; continue }
      const s = (-half - p) / d, e = (half - p) / d
      lo = Math.max(lo, Math.min(s, e))
      hi = Math.min(hi, Math.max(s, e))
    }
    return lo < hi
  }
  const len = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.y - a.y) * dy) / len))
  const keep = Math.min(o.r + margin, Math.max(o.r, Math.hypot(a.x - o.x, a.y - o.y) - 1e-6))
  return Math.hypot(a.x + dx * k - o.x, a.y + dy * k - o.y) < keep
}
// Things placed later that stop walkers, as rings of points.
export const addSolid=ring=>collision.add([ring],ring)
const roofs=new Grid()
for(const [,rings,h] of g.buildings)roofs.add([rings,h],rings.flat())
// Height of the tallest building over this spot, with a little to spare for parapets.
export function roofAt(x,y){
 let top=0
 for(const [rings,h] of roofs.at(x,y))if(h+.6>top&&contains(x,y,rings))top=h+.6
 return top
}
export function safePoint(x,y,pathsOnly=false){
 for(let i=0;i<60;i++){
   for(let j=0;j<=i*6;j++){
    const a=j*6.283/(i*6+1),p={x:x+.27*i*Math.cos(a),y:y+.27*i*Math.sin(a)}
    if(!blocked(p)&&(!pathsOnly||path(p.x,p.y)))return p
   }
 }
 return {x:g.spawn[0],y:g.spawn[1]}
}
export const benches=g.seats.map(([x,y],index)=>({x,y,index}))
// A backrest has a fixed side. Players approaching from either direction,
// bystanders and the rendered bench all use the same unobstructed front.
export const seatAt = (bench, side) => ({ x: bench.x, y: bench.y + side * 0.392 })
export const seatSide = bench => [1, -1].find(side => !blocked(seatAt(bench, side)))
// Street furniture shares one layout between simulation and rendering.
// Only selected sites alongside the mapped date-palm rows receive furniture.
export const palmCourt=trees.filter(t=>t.row && Math.abs(t.x-877)<4.5 && t.y>1030 && t.y<1280)
  .map(({x,y},i)=>({x,y,side:x<877?-1:1,slot:(Math.floor(i/2)+(x<877?2:0))%5}))
export const bikeStands=[],walkLamps=[]
function footprint(x,y,w,d){
 const rect=[[x-w,y-d],[x+w,y-d],[x+w,y+d],[x-w,y+d]]
 collision.add([rect],rect)
}
// Keep intersections (including East Orange Street) open for east-west travel.
const crossings=[]
for(const [type,w,name,pts] of g.lines){
 if(name==='Palm Walk'||!['walk','road','steps'].includes(type))continue
 for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],[X,Z]=pts[i]
  if(Math.min(x,X)>884||Math.max(x,X)<871||Math.min(z,Z)>1284||Math.max(z,Z)<1028)continue
  crossings.push([x,z,X-x,Z-z,w/2])
 }
}
function crosses(x,z,r){
 return crossings.some(([a,b,u,v,w])=>{
   const k=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
   return Math.hypot(x-a-k*u,z-b-k*v)<w+r
 })
}
for(const t of palmCourt){
 const x=t.x+t.side*.27,y=t.y+2.48
 if(crosses(x,y,.65)||blocked({x,y})||blocked({x:x+.63,y})||blocked({x:x-.63,y}))continue
 if(t.slot===1){
   benches.push({x,y,index:benches.length})
   footprint(x,y,.66,.26)
 } else if(t.slot===2) {
   walkLamps.push([x,y])
   footprint(x,y,.115,.115)
 } else if(t.slot===3) {
   bikeStands.push({x,y})
   footprint(x,y,.51,.62)
 }
}
// Trunks, posts and cars go in last, so street furniture is where it has always been.
for(const t of standing){
 if(t[4]===2)continue
 const o={x:t[0],y:t[1],r:trunkRadius(t)}
 if(blocked(o))continue
 trunks.push(o)
 addSmall(o)
}
// Lamp posts, signal posts, bins and the columns of the shade roofs.
export const posts=[...unpack(street.props.lamp).map(p=>[p,.2]),...unpack(street.props.cobra).map(p=>[p,.2]),...unpack(street.props.bin).map(p=>[p,.3]),
 ...[...street.signals,...street.masts].map(p=>[p,.2]),...columns.map(c=>[[c.x,c.z],.22])].map(([[x,y],r])=>({x,y,r}))
for(const o of posts)addSmall(o)
// A walker's body adds a little round each car; the gap between two in neighbouring bays stays open.
export const carBoxes=parked.map(([x,y,a])=>{
 const [w,l]=sizes[kindOf(x,y)],hw=w/g.unit+.08,hl=l/g.unit+.08
 return {x,y,c:Math.cos(a),s:Math.sin(a),hw,hl,r:Math.hypot(hw,hl)}
})
for(const o of carBoxes)addSmall(o)
// The club tables of life.js: four canopy legs, and the table with its chairs.
export const stalls=booths.flatMap(([x,y,nx,nz])=>[
 ...[-1,1].flatMap(u=>[-1,1].map(o=>({x:x+(nz*u+nx*o)*tent.leg,y:y+(nz*o-nx*u)*tent.leg,r:tent.legRadius}))),
 {x:x+nx*tent.out,y:y+nz*tent.out,c:nz,s:nx,hw:tent.halfWidth,hl:tent.halfDepth,r:Math.hypot(tent.halfWidth,tent.halfDepth)}])
for(const o of stalls)addSmall(o)
// Whether a spot is inside the walls of the survey or the built ground, leaving out trunks, posts and cars.
export const inWall=({x,y})=>collision.at(x,y).some(p=>contains(x,y,p))
// Bilinear sampling of pixel-centred DEM. Height in simulation units relative to NAVD88 355 m.
// The dining court west of Hayden Library lies one storey below the lawn, down two flights of steps.
export const court={x0:719.4,x1:735.8,z0:1151.1,z1:1170,deep:2.6,stair:[725.6,729.3]}
function sunk(x,z){
 if(x<court.x0||x>court.x1||z<court.z0||z>court.z1)return 0
 if(x<court.stair[0]||x>court.stair[1]||z<1160.8)return court.deep
 return court.deep*(z>1169.4?0:z>1165.6?(1169.4-z)/7.6:z>1164.4?.5:.5+(1164.4-z)/7.2)
}
// Terraces, sunken courts, ramps and steps (levels.js) lie over the natural ground.
export function elevation(x,z){const r=rowAt(x,z);return r?heightOn(r,x,z,lawn):lawn(x,z)-sunk(x,z)}
export function lawn(x,z){
 const u=Math.min(566.99999,Math.max(0,x/g.W*568-.5)), v=Math.min(596.99999,Math.max(0,z/g.H*598-.5))
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=i+j*568,h=g.terrain
 const y=((h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[o+568]*(1-a)+h[o+569]*a)*b)/(10*g.unit)
 // The 5 m DEM ramps onto the ice plant roof. The north loading apron
 // stays low to the angled wall in the ground returns of the stadium survey.
 if(x>845&&x<866&&z>509&&z<519){
   const delta=z-513.4-(x-847.5)*2.7/15.6
   const blend=Math.max(0,Math.min(1,(x-845)/2.5,(866-x)/2.9,(delta+4)/2.6,(2.9-delta)/1.4))
   return y+((2.55-.029*(x-847.5))/g.unit-y)*blend
 }
 // Blend out the pre-construction excavation under the new Novus Place plaza.
 if(x>1177&&x<1238&&z>770&&z<848) return y+(.1-y)*Math.min(1,(x-1177)/6,(1238-x)/6,(z-770)/6,(848-z)/6)
 return y
}
const lengths=[0]
g.rail.slice(1).forEach(([x,y],i)=>lengths.push(lengths[i]+Math.hypot(x-g.rail[i][0],y-g.rail[i][1])))
export function tram(t){
 const d=t*8%lengths.at(-1)
 const i=Math.max(1,lengths.findIndex(s=>s>d))
 const [x,y]=g.rail[i-1], [u,v]=g.rail[i], f=(d-lengths[i-1])/(lengths[i]-lengths[i-1])
 return {x:x+(u-x)*f,y:y+(v-y)*f,angle:Math.atan2(y-v,u-x)}
}
// Walls of the built ground stop walkers wherever the ground on their two sides differs by more than a step.
export const built=sites.map(s=>({...s,drops:walls(s,lawn)}))
for(const {rows} of built)for(const [x,z,u,v,kind] of rows)if(closed.has(kind))addSolid([[x-.15,z-.15],[u+.15,z-.15],[u+.15,v+.15],[x-.15,v+.15]])
for(const {drops} of built)for(const {a,b,hi,lo,n} of drops)if(Math.max(hi[0]-lo[0],hi[1]-lo[1])>.19){
 const w=.2,[x,z]=a,[u,v]=b
 addSolid(n==='x'?[[x-w,z],[x+w,z],[u+w,v],[u-w,v]]:[[x,z-w],[u,v-w],[u,v+w],[x,z+w]])
}
