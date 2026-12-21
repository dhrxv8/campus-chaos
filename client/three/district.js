import {bays} from './surfaces.js'
import * as T from 'three'
import {geo} from '../geo/tempe.js'
import {elevation,benches,walkLamps} from '../geo/navigation.js'
import {sites,places} from '../core/world.js'
import {box,group,cyl,mesh,bake,sign,texture,maroon,metal,gold} from './geometry.js'
import {rng} from '../core/config.js'
// Each surface is one atlas of architectural bays, repeated in world metres.
function skin(style,local=false){
 const brick=style===0, glass=style===2, parking=style===3
 const rand=rng(314+style)
 const face=texture(local?1024:512,local?1024:512,c=>{
  c.fillStyle=['#af6449','#d3b79c','#40525f','#ac9987','#e2d4bf'][style]
  c.fillRect(0,0,512,512)
  if(brick)for(let y=0;y<512;y+=5)for(let x=-9;x<512;x+=16){
    c.fillStyle=rand()<.5?'rgba(87,40,25,.21)':'rgba(240,192,161,.19)'
    c.fillRect(x+(y%2)*8,y,15.4,4.5)
  }
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const x=i*128,y=j*128,margin=glass?1:parking?3:style===4?29:11,top=glass?2:parking?31:18
    const w=128-2*margin,h=glass?123:parking?69:81
    c.fillStyle='#302e2e';c.fillRect(x+margin,y+top,w,h)
    const shade=c.createLinearGradient(0,y+top,0,y+top+h)
    shade.addColorStop(0,'#1c262c');shade.addColorStop(.45,rand()>.47?'#8095a1':'#597384')
    shade.addColorStop(.65,'#394958');shade.addColorStop(1,'#192735')
    c.fillStyle=parking?'#393739':shade;c.fillRect(x+margin+3,y+top+3,w-6,h-6)
    if(!parking){
      c.fillStyle='#19191d';c.fillRect(x+63,y+top,3,h)
      c.fillRect(x+margin,y+top+16,w,2)
      c.fillStyle='#efdfc0';c.fillRect(x+margin-1,y+top+h,w+2,3)
    }
    c.fillStyle='#30211e44';c.fillRect(x,y,128,7)
    c.fillStyle='#fff7dc60';c.fillRect(x,y+123,128,5)
  }
 })
 if(local)bays(face,style)
 const night=texture(128,128,c=>{
   c.fillStyle='#000';c.fillRect(0,0,128,128)
   if(!parking)for(let i=0;i<16;i++)if(rand()>.46){
    c.fillStyle=rand()>.5?'#f7cb86':'#928265'
    for(let j=0;j<2;j++)c.fillRect((i%4)*32+5+j*12,Math.floor(i/4)*32+8,10,15)
   }
 })
 for(const t of [face,night])t.wrapS=t.wrapT=T.RepeatWrapping
 return new T.MeshStandardMaterial({map:face,emissiveMap:night,emissive:0xffe0ab,emissiveIntensity:0,roughness:glass?.29:.79,side:T.DoubleSide})
}
const models = new Set([30406665,28822655,30407398,15635252])
export function blocks(root){
 const skins=Array.from({length:5},(_,i)=>skin(i)), roof=new T.MeshStandardMaterial({color:0xc7b7a6,side:T.DoubleSide})
 const core=Array.from({length:5},(_,i)=>skin(i,true))
 const bins=new Map()
 function batch(x,y,mat){
  const key=[Math.floor(x/96),Math.floor(y/96),mat.uuid].join()
  if(!bins.has(key))bins.set(key,{pos:[],uv:[],mat})
  return bins.get(key)
 }
 const simple=new T.MeshStandardMaterial({side:T.DoubleSide,color:0x897d71})
 function panel(b,a,d,base,top,u,v){
  b.pos.push(a[0],base,a[1],d[0],base,d[1],a[0],top,a[1],d[0],base,d[1],d[0],top,d[1],a[0],top,a[1])
  b.uv.push(0,0,u,0,0,v,u,0,u,v,0,v)
 }
 for(const [id,rings,height,name,material] of geo.buildings){
   if(models.has(id))continue
   const [x,y]=rings[0][0]
   const style=/parking|garage/i.test(name)?3:/pavilion|glass|coor|brickyard|commons|manzanita|engineering|centerpoint|fulton/i.test(name+material)?2:
   /brick|union|murdo|greek|tooker|old |hall/i.test(name+material)?0:[0,1,4,1,0,4][id%6]
   const local=rings[0].some(([east,south])=>
     (Math.abs(east-877)<27 && south>1030&&south<1280)||
     (Math.abs(east-805)<36 && Math.abs(south-1034)<31)||
     (Math.abs(east-769)<37 && Math.abs(south-1182)<29)||
     (Math.abs(east-757)<31 && Math.abs(south-1243)<28))
   const b=batch(x,y,(local?core:skins)[style]),r=batch(x,y,roof)
   const contours=rings.map(ring=>ring.map(([x,y])=>new T.Vector2(x,y))),flat=contours.flat()
   const floor=flat.map(p=>elevation(p.x,p.y))
   const base=Math.min(...floor)-.39,top=Math.max(...floor)+height
   for(const tri of T.ShapeUtils.triangulateShape(contours[0],contours.slice(1)))for(const i of tri){
     const a=flat[i];r.pos.push(a.x,top,a.y);r.uv.push(0,0)
   }
   for(const ring of rings){
     for(let i=0;i<ring.length;i++){
       const a=ring[i],d=ring[(i+1)%ring.length]
       const n=Math.max(1,Math.round(Math.hypot(a[0]-d[0],a[1]-d[1])/1.79))
       panel(b,a,d,base,top,n/4,Math.max(1,Math.round((top-base)/2.3))/4)
       panel(r,a,d,top,top+.17,0,0)
     }
   }
 }
 for(const [path,,h] of geo.walls)for(let i=1;i<path.length;i++){
   const a=path[i-1],d=path[i],y=elevation(...a)
   panel(batch(...a,simple),a,d,y-.3,y+h,0,0)
 }
 for(const {pos,uv,mat} of bins.values()){
   if(!pos.length)continue
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.computeVertexNormals()
   mesh(root,g,mat,0,0,0)
 }
 return day=>{for(const s of [...skins,...core])s.emissiveIntensity=(1-day)*1.05}
}
export const lights=places.filter(a=>a.job||a.id==='GLVCC'||a.id==='GLVA').map(s=>[s.x+1.7,s.y+1.7])
lights.push(...walkLamps)
export function furnishing(root){
 const zones=new Map()
 function furniture(x,z){
  const sector=Math.floor(x/64)+Math.floor(z/64)*64
  if(!zones.has(sector))zones.set(sector,group(root))
  return zones.get(sector)
 }
 for(const {x,y:z} of benches){
  const o=group(furniture(x,z),x,elevation(x,z),z)
  for(let j=-1;j<2;j++)box(o,0,.295,.094*j,1.19,.046,.082,0x9a5f39)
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
 for(const s of places.filter(p=>p.job||['GLVCC','STPV','BYENG','plaza','stage','mill','w544817159','BA','X96','w28740161','w418165470'].includes(p.id))){
   const a=Math.atan2(s.x-s.cx,s.y-s.cy)
   const o=group(root,s.x+Math.cos(a)*(s.id==="plaza"?2.25:1.52),0,s.y-Math.sin(a)*1.52-(s.id==="plaza"?2.65:0))
   o.position.y=elevation(o.position.x,o.position.z)
   o.rotation.y=a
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
}
export function lake(root){
 const [,rings]=geo.land.find(([k,,n])=>k==='water'&&n==='Tempe Town Lake')
 const points=rings[0].map(([x,y])=>new T.Vector2(x,-y))
 const mat=new T.MeshStandardMaterial({color:0x448298,roughness:.24,metalness:.22,side:T.DoubleSide})
 const water=mesh(root,new T.ShapeGeometry(new T.Shape(points)),mat,0,elevation(sites.lake.cx,sites.lake.cy)+.18,0)
 water.rotation.x=-Math.PI/2;water.name='Lake surface'
 return t=>{water.position.y=elevation(sites.lake.cx,sites.lake.cy)+.18+.03*Math.sin(t)}
}
