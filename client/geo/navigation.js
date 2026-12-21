import {geo as g} from './tempe.js'
export const project=(lat,lon)=>({x:(lon-g.west)*g.dx,y:(g.north-lat)*g.dy})
export const coordinates=({x,y})=>({lat:g.north-y/g.dy,lon:g.west+x/g.dx})
const key=(x,y)=>Math.floor(x/16)+Math.floor(y/16)*256
const empty=[]
export class Grid{
  cells=new Map()
  add(value,pts,pad=0){
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
    for(const [x,y] of pts){l=Math.min(l,x-pad);r=Math.max(r,x+pad);t=Math.min(t,y-pad);b=Math.max(b,y+pad)}
    for(let j=Math.floor(t/16);j<=Math.floor(b/16);j++) for(let i=Math.floor(l/16);i<=Math.floor(r/16);i++){
      const id=i+j*256
      if(!this.cells.has(id))this.cells.set(id,[])
      this.cells.get(id).push(value)
    }
  }
  at(x,y){return this.cells.get(key(x,y))||empty}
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
for(const p of g.solids)collision.add(p,p[0])
for(let i=0;i<g.triangles.length;i+=3){
 const tri=g.triangles.slice(i,i+3).map(j=>g.vertices[j])
 nav.add([tri],tri)
}
export const trees=g.trees.map(([x,y,row],i)=>({x,y,row,type:.25+(i%5)*.07}))
for(const t of trees)shade.add(t,[[t.x,t.y]],2)
export const inShade=p=>shade.at(p.x,p.y).some(t=>(p.x-t.x)**2+(p.y-t.y)**2<3)
export const path=(x,y)=>nav.at(x,y).some(t=>contains(x,y,t))
export function blocked({x,y}){
 if(x<.5||x>g.W-.5||y<.5||y>g.H-.5)return true
 for(const p of collision.at(x,y))if(contains(x,y,p))return true
 return false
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
// Bilinear sampling of pixel-centred DEM. Height in simulation units relative to NAVD88 355 m.
export function elevation(x,z){
 const u=Math.min(566.99999,Math.max(0,x/g.W*568-.5)), v=Math.min(596.99999,Math.max(0,z/g.H*598-.5))
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=i+j*568,h=g.terrain
 return ((h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[o+568]*(1-a)+h[o+569]*a)*b)/(10*g.unit)
}
const lengths=[0]
g.rail.slice(1).forEach(([x,y],i)=>lengths.push(lengths[i]+Math.hypot(x-g.rail[i][0],y-g.rail[i][1])))
export function tram(t){
 const d=t*8%lengths.at(-1)
 const i=Math.max(1,lengths.findIndex(s=>s>d))
 const [x,y]=g.rail[i-1], [u,v]=g.rail[i], f=(d-lengths[i-1])/(lengths[i]-lengths[i-1])
 return {x:x+(u-x)*f,y:y+(v-y)*f,angle:Math.atan2(y-v,u-x)}
}
