import {water,flow} from './water.js'
import * as T from 'three'
import {geo} from '../geo/tempe.js'
import {elevation,benches,seatSide,walkLamps,contains} from '../geo/navigation.js'
import {massing} from '../geo/massing.js'
import {finish,onMill} from '../geo/finishes.js'
import {facade} from './facades.js'
import {owned,looks} from './places/index.js'
import {doors,doorOn} from '../geo/doors.js'
import {roofColours,upperRoofColours} from '../geo/roof-colours.js'
import {sites,places} from '../core/world.js'
import {box,group,cyl,mesh,bake,sign,maroon,metal,gold,bench} from './geometry.js'
import {floors} from '../geo/floors.js'
// Landmarks with their own models: Old Main, Hayden, Gammage, stadium, arena, City Hall.
const models = new Set([30406665,28822655,30407398,15635252,28753079,182798022])
const area=ring=>Math.abs(ring.reduce((s,[x,y],i)=>{const [u,v]=ring[(i+1)%ring.length];return s+x*v-u*y},0))/2*2.56
// Outlines come from OpenStreetMap, roof planes from the USGS lidar survey.
export function blocks(root){
 const skins=new Map(),bins=new Map(),tint=new T.Color(),dust=new T.Color(0xe2cdb2)
 const skin=style=>{if(!skins.has(style))skins.set(style,facade(style));return skins.get(style)}
 const flat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2})
 function batch(x,y,mat){
  const key=[Math.floor(x/96),Math.floor(y/96),mat.uuid].join()
  if(!bins.has(key))bins.set(key,{pos:[],uv:[],color:[],mat})
  return bins.get(key)
 }
 function paint(b,n,hex,shade=1,haze=.2){tint.setHex(hex).lerp(dust,haze).multiplyScalar(shade);for(let i=0;i<n;i++)b.color.push(tint.r,tint.g,tint.b)}
 function panel(b,a,d,base,top,u,v0,v1,hex,shade){
  b.pos.push(a[0],base,a[1],d[0],base,d[1],a[0],top,a[1],d[0],base,d[1],d[0],top,d[1],a[0],top,a[1])
  b.uv.push(0,v0,u,v0,0,v1,u,v0,u,v1,0,v1)
  paint(b,6,hex,shade)
 }
 function cap(b,rings,y,hex,shade,haze){
   const contours=rings.map(ring=>ring.map(([x,y])=>new T.Vector2(x,y))),all=contours.flat()
   for(const tri of T.ShapeUtils.triangulateShape(contours[0],contours.slice(1)))for(const i of tri){
     b.pos.push(all[i].x,y,all[i].y);b.uv.push(0,0)
   }
   paint(b,b.pos.length/3-b.color.length/3,hex,shade,haze)
 }
 const edges=(rings,fn)=>{for(const ring of rings)for(let i=0;i<ring.length;i++){
   const a=ring[i],d=ring[(i+1)%ring.length];fn(a,d,Math.max(1,Math.round(Math.hypot(a[0]-d[0],a[1]-d[1])/1.79))/4)
 }}
 geo.buildings.forEach(([id,rings,height,name],index)=>{
   if(models.has(id)||owned.has(id))return
   const [x,y]=rings[0][0],floor=rings.flat().map(([x,y])=>elevation(x,y))
   const low=Math.min(...floor),high=Math.max(...floor),size=area(rings[0])
   const [main,tiers]=massing[index]||[high+height,[]]
   const look=finish(id,name,size,(main-low)*1.6,x,y,rings[0].some(([x,y])=>onMill(x,y)),looks),roof=roofColours[id]??look.roof
   // A roof read from a photo keeps its own colour, a little darker because it faces the sun squarely.
   const tone=id in roofColours?[.82,0]:[]
   const b=batch(x,y,skin(look.style)),r=batch(x,y,flat)
   const storeys=floors[id]??Math.max(1,Math.round((main-high)/2.3)),floorHeight=Math.max(1.5,(main-high)/storeys)
   let base=high
   edges(rings,(a,d)=>panel(r,a,d,low-.39,high,0,0,0,look.wall,.72))
   if(look.shop&&main-high>2){
     const front=Math.min(floorHeight,2.5),shop=batch(x,y,skin('shop'))
     edges(rings,(a,d,u)=>panel(shop,a,d,high,high+front,u,0,.25,look.wall))
     // A cloth awning or metal canopy over the pavement on every shopfront longer than 4 m.
     edges(rings,(a,d)=>{
       const l=Math.hypot(a[0]-d[0],a[1]-d[1])
       if(l<2.5||(!onMill(a[0],a[1])&&!onMill(d[0],d[1])))return
       const n=[(d[1]-a[1])/l,(a[0]-d[0])/l],mid=[(a[0]+d[0])/2,(a[1]+d[1])/2]
       const side=contains(mid[0]+n[0]*.1,mid[1]+n[1]*.1,rings)?-.75:.75
       const q=p=>[p[0]+n[0]*side,p[1]+n[1]*side],A=q(a),D=q(d),hi=high+front*.86,lo=hi-.28
       r.pos.push(a[0],hi,a[1],d[0],hi,d[1],A[0],lo,A[1],d[0],hi,d[1],D[0],lo,D[1],A[0],lo,A[1])
       for(let i=0;i<6;i++)r.uv.push(0,0)
       paint(r,6,[0x7d2b36,0x3f5a4c,0x4a4744,0xb58a45][id%4])
     })
     base=high+front
   }
   const row=h=>(h-high)/floorHeight/4
   if(main>base)edges(rings,(a,d,u)=>panel(b,a,d,base,main,u,row(base),row(main),look.wall))
   edges(rings,(a,d)=>panel(r,a,d,main,main+(size>330?.4:.08),0,0,0,look.wall,.93))
   cap(r,rings,main,roof,...tone)
   const levels=[main,...new Set(tiers.map(t=>t[0]))]
   for(const [tier,[top,shape]] of tiers.entries()){
     const own=upperRoofColours[id]?.[tier],lid=own??roof,finishAs=own!==undefined?[.82,0]:tone
     const from=levels[levels.indexOf(top)-1],cover=area(shape[0])/size,plant=cover<.16||(cover<.5&&top-from<2)
     edges(shape,(a,d,u)=>panel(plant?r:b,a,d,from,top,plant?0:u,plant?0:row(from),plant?0:row(top),plant?lid:look.wall,plant?.82:1))
     if(!plant)edges(shape,(a,d)=>panel(r,a,d,top,top+.3,0,0,0,look.wall,.93))
     cap(r,shape,top,lid,...finishAs)
   }
 })
 // Doors at the surveyed entrances, on plain blocks and on models that show a blank wall there.
 for(const [id,px,py,grand,add] of doors){
   if(!add)continue
   const [,rings,height]=geo.buildings.find(b=>b[0]===id),{at,along,out,length}=doorOn(px,py,rings)
   const wide=Math.min(grand?1.7:1.2,length-.1),tall=Math.min(1.5,height-.15),floor=elevation(at[0],at[1])
   if(wide<.5||tall<1)continue
   const b=batch(at[0],at[1],flat)
   const leaf=(half,gap,top,hex,shade)=>panel(b,...[-half,half].map(t=>[at[0]+along[0]*t+out[0]*gap,at[1]+along[1]*t+out[1]*gap]),floor,floor+top,0,0,0,hex,shade)
   leaf(wide/2+.1,.04,tall+.12,0x8d8f8c,.8);leaf(wide/2,.055,tall,0x26343d,.3);leaf(.04,.07,tall,0x8d8f8c,.8)
 }
 for(const [path,,h] of geo.walls)for(let i=1;i<path.length;i++){
   const a=path[i-1],d=path[i],y=elevation(...a)
   panel(batch(...a,flat),a,d,y-.3,y+h,0,0,0,0x897d71)
 }
 for(const {pos,uv,color,mat} of bins.values()){
   if(!pos.length)continue
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setAttribute('color',new T.Float32BufferAttribute(color,3))
   g.computeVertexNormals()
   mesh(root,g,mat,0,0,0)
 }
 return day=>{for(const s of skins.values())s.emissiveIntensity=(1-day)*1.05}
}
export const lights=places.filter(a=>a.job||a.id==='GLVCC'||a.id==='GLVA').map(s=>[s.x+1.7,s.y+1.7])
lights.push(...walkLamps)
// A waist-high directory beside an entrance can fill a shoulder camera.
// Test the short eye-to-player segment in world metres (not an infinite ray).
export function obscuresPlayer(at, eye, focus, padding = 0) {
  const dx = eye.x - focus.x, dz = eye.z - focus.z
  const t = Math.max(0, Math.min(1, ((at.x - focus.x)*dx + (at.z - focus.z)*dz) / (dx*dx + dz*dz || 1)))
  const height = focus.y + .86 + t * (eye.y - focus.y - .86) - at.y
  if (height < -.2 || height > 2.32) return false
  const x = focus.x + t*dx - at.x, z = focus.z + t*dz - at.z
  return x*x + z*z < (1.01 + padding) ** 2
}
export function furnishing(root){
 const signs=[]
 const zones=new Map()
 function furniture(x,z){
  const sector=Math.floor(x/64)+Math.floor(z/64)*64
  if(!zones.has(sector))zones.set(sector,group(root))
  return zones.get(sector)
 }
 for(const seat of benches){
  const {x,y:z}=seat
  const o=group(furniture(x,z),x,elevation(x,z),z)
  if(seatSide(seat)===-1)o.rotation.y=Math.PI
  for(let j=-1;j<2;j++)box(o,0,bench.centre,.094*j,1.19,bench.plank,.082,0x9a5f39)
  for(let j=0;j<3;j++)box(o,0,.46+j*.09,-.15,1.18,.072,.045,0xb4774c)
  for(const k of [-1,1]){
    box(o,k*.47,.16,0,.052,.34,.29,metal)
    box(o,k*.515,.44,0,.043,.036,.374,metal)
    box(o,k*.515,.358,.153,.029,.169,.031,metal)
    box(o,k*.47,.028,0,.129,.05,.385,metal)
    for(const y of [.46,.55,.64])cyl(o,k*.47,y,-.124,.01,.01,.011,0xbcb5ae,6).rotation.x=Math.PI/2
    box(o,k*.47,.42,-.17,.044,.47,.049,metal)
  }
 }
 for(const [x,z] of lights){
   const o=group(furniture(x,z),x,elevation(x,z),z)
   cyl(o,0,1.5,0,.031,.054,3,metal)
   cyl(o,0,.16,0,.081,.112,.32,metal)
   for(const y of [.31,2.68,2.95])cyl(o,0,y,0,.07,.07,.066,0x997752)
   for(const k of [-1,1])for(const j of [-1,1])box(o,k*.162,3.09,j*.162,.027,.203,.027,metal)
   box(o,0,3.08,0,.34,.14,.34,0xffedbe)
   box(o,0,3.2,0,.46,.08,.46,metal)
 }
 for(const s of places.filter(p=>p.job||['GLVCC','STPV','BYENG','plaza','stage','mill','HLMK','BA','X96','w28740161','w418165470'].includes(p.id))){
   const a=Math.atan2(s.x-s.cx,s.y-s.cy)
   // Keep the directory outside the curved cheeks of Old Main's front stair.
   const side=s.id==='main'?4.65:1.52
   const o=group(root,s.x+Math.cos(a)*(s.id==='plaza'?2.25:side),0,s.y-Math.sin(a)*side-(s.id==='plaza'?2.65:0))
   o.position.y=elevation(o.position.x,o.position.z)
   o.rotation.y=a
   signs.push({ o, at: o.position.clone().multiplyScalar(root.scale.x) })
   box(o,0,.62,0,.91,1.28,.108,maroon);box(o,0,1.275,0,.91,.054,.11,gold)
   const front=s.id==='plaza'?'PALM WALK':s.name.toUpperCase()
   for(let i=0;i<2;i++){
     const side=group(o);side.rotation.y=i*Math.PI
     sign(side,front,0,.94,.057,.89,.32)
     sign(side,s.id==='plaza'?'CAMPUS BOARD':s.code.length>7?'TEMPE':s.code,0,.56,.058,.74,.21,'#77152d','#ffffff')
   }
   bake(o)
 }
 for(const o of zones.values())bake(o)
 return (eye, focus) => {
   for (const { o, at } of signs) o.visible = !eye || !obscuresPlayer(at, eye, focus, o.visible ? 0 : .12)
 }
}
export function lake(root){
 const [,rings]=geo.land.find(([k,,n])=>k==='water'&&n==='Tempe Town Lake')
 const points=rings[0].map(([x,y])=>new T.Vector2(x,-y))
 const surface=mesh(root,new T.ShapeGeometry(new T.Shape(points)),water(),0,elevation(sites.lake.cx,sites.lake.cy)+.18,0)
 surface.rotation.x=-Math.PI/2;surface.name='Lake surface'
 return t=>{flow(t);surface.position.y=elevation(sites.lake.cx,sites.lake.cy)+.18+.03*Math.sin(t)}
}
