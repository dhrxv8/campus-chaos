import {courtLines, playingSurfaces} from './east-courts.js'
import {geo as g} from './tempe.js'
import {Grid,within,palmCourt} from './navigation.js'
import {ground} from './landscape.js'
import {plazas} from './plazas.js'
import {drawFields,fieldCover} from './school-fields.js'
import {raisedWays} from './lake-bridges.js'
import {unpaved} from './unpaved.js'
// One drawing pass serves both the draped terrain and the north-up maps.
const shapes=new Grid(), all=[]
// Modelled in client/three/places/bridges.js, so only the flat maps draw them.
const raised=new Set([28740161,1123501297,...raisedWays])
const collect=(kind,rings,width=0,name='',above=false,dirt=false)=>{
 const feature={kind,rings,width,name,above,dirt}
 shapes.add(feature,rings[0],width/2+.5);all.push(feature)
}
for(const [kind,rings,name] of g.land)collect(kind,rings,0,name)
for(const kind of ['road','walk','steps','rail'])
 for(const [type,w,name,points,bridge,id] of g.lines)if(kind===type&&!bridge)collect(kind,[points],w,name,false,unpaved.has(id))
for(const [kind,w,name,points,bridge,id] of g.lines)if(bridge)collect(kind,[points],w,name,raised.has(id))
for(const [,p,,name] of g.buildings)collect('house',p,0,name)
for(const [p] of g.walls)collect('wall',[p],.2)
// Real ground cover under the mapped paths and roads, from 2025 aerial photography.
const cover=new Grid(),tones={1:'#7f9a55',2:'#7d6c52',3:'#ab9478',4:'#b9846a',5:'#a89d90',6:'#7a7672',7:'#3fa9c4',8:'#c4b6a2',9:'#b8b4a9'},layers=[]
// East of Palm Walk and south of Tyler Mall the trace reads reddish decomposed granite as brick. Street
// photos from 2025 show planted granite there, so only the hand-measured brick stays.
const granite=r=>r[0].every(([x,y])=>x>882&&y>1040)
for(const [traced,rows] of ground)for(const rings of rows){
 const kind=traced===4&&granite(rings)?3:traced,f={kind,rings,order:layers.length};layers.push(f);cover.add(f,rings[0],.5)
}
// Lawns that were dormant and brown on the photo day, so the trace read them as gravel: the round
// lawn between the two Palo Verde domes. Placed from the domes, sized from the same photo.
{
 const domes=g.buildings.filter(([id,r])=>(id===3444657||id===3444658)&&r[0].length>18).map(([,r])=>r[0].reduce((a,p)=>[a[0]+p[0]/r[0].length,a[1]+p[1]/r[0].length],[0,0])).sort((a,b)=>a[0]-b[0])
 if(domes.length===2){
  const [[a,b],[c,d]]=domes,l=c-a,x=a+l*.503,y=(b+d)/2+l*.041
  const f={kind:1,rings:[Array.from({length:40},(_,i)=>[x+l*.215*Math.cos(i*.15708),y+l*.215*Math.sin(i*.15708)])],order:layers.length}
  layers.push(f);cover.add(f,f.rings[0],.5)
 }
}
for(const [kind,ring] of [...plazas,...fieldCover]){const f={kind,rings:[ring],order:layers.length,own:true};layers.push(f);cover.add(f,ring,.5)}
// Palm Walk: loose gravel runs flush to the concrete under the palms, except where there is lawn and at
// the open crossing by the mall, as photographed in 2025.
for(const {x,y,side} of palmCourt.filter(t=>t.y<1047||t.y>1066).filter(t=>coverAt(t.x,t.y)!==1)){
 const a=x-side*.8,b=x+side*1.3,ring=[[a,y-2.66],[b,y-2.66],[b,y+2.66],[a,y+2.66]],f={kind:3,rings:[ring],order:layers.length,straight:true};layers.push(f);cover.add(f,ring,.5)
}
// Round the corners of traced outlines.
function soft(c,ring){
 const n=ring.length,mid=i=>[(ring[i%n][0]+ring[(i+1)%n][0])/2,(ring[i%n][1]+ring[(i+1)%n][1])/2]
 c.moveTo(...mid(0));for(let i=1;i<=n;i++)c.quadraticCurveTo(...ring[i%n],...mid(i));c.closePath()
}
function drawCover(c,x,y,w,h){
 let list=layers
 if(w<=500){const s=new Set();for(let j=Math.floor(y/16);j<=(y+h)/16;j++)for(let i=Math.floor(x/16);i<=(x+w)/16;i++)for(const f of cover.at(i*16,j*16))s.add(f);list=[...s].sort((a,b)=>a.order-b.order)}
 c.lineJoin='round'
 for(const {kind,rings,own,straight} of list){
  if(own)continue
  if(straight){c.beginPath();rings[0].forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=tones[kind];c.fill();continue}
  c.beginPath();for(const r of rings)soft(c,r)
  c.fillStyle=c.strokeStyle=tones[kind];c.lineWidth=.5;c.stroke();c.fill('evenodd')
  if(kind===7){c.lineWidth=.55;c.strokeStyle='#e9e2d4';c.stroke()}
 }
}
// Topmost surveyed ground class at a point, 0 for open gravel, and whether a road or path is close.
export function coverAt(x,y){
 if(x>=1142 && y<=802 && playingSurfaces.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b))return 8
 let kind=0,order=-1;for(const f of cover.at(x,y))if(f.order>order&&within(x,y,f)){kind=f.kind;order=f.order}return kind}
export function onPath(x,y,r=0){
 if(x>778&&x<827&&y>957&&y<1026){const k=coverAt(x,y);if([[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>coverAt(x+a,y+b)===k)&&k<3&&k)return false}
 for(const f of shapes.at(x,y)){
  if(!f.width){if(f.kind!=='park'&&within(x,y,f))return true;continue}
  const p=f.rings[0],reach=f.width/2+r
  for(let i=1;i<p.length;i++){
   const [a,b]=p[i-1],dx=p[i][0]-a,dy=p[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
   if(Math.hypot(x-a-dx*t,y-b-dy*t)<reach)return true
  }
 }
 return false
}
const colors={park:'#859a59',water:'#458b9f',lot:'#96918b',road:'#6b6764',walk:'#c0b4a5',steps:'#c1a78a',rail:'#585354',house:'#b16b52',wall:'#776859'}
const atlas={...colors,park:'#98ae83',water:'#5a9fae',road:'#fff5dc',walk:'#f6e9cf',house:'#9f5961',steps:'#f5dec0',lot:'#c4bcb1'}
export function drawDistrict(c,x,y,w,h,map=false){
 const palette=map?atlas:colors, list=new Set()
 const overview=w>500
 if(!overview)for(let j=Math.floor(y/16);j<=(y+h)/16;j++)for(let i=Math.floor(x/16);i<=(x+w)/16;i++)for(const f of shapes.at(i*16,j*16))list.add(f)
 c.fillStyle=map?'#cdbf9f':'#ab947a'
 c.fillRect(x,y,w,h)
 // Ground finishes only. Draw mapped circulation over them so paths stay clear.
 if(!map){
   drawCover(c,x,y,w,h)
   c.fillStyle=colors.park
   c.fillRect(785.5,1018.9,39.1,12.2)
   c.fillRect(742,1223,12.8,39.3)
   c.fillStyle='#bcaa97'
   c.fillRect(747.3,1232.8,8.5,16.25)
   c.fillRect(802,1021,5.3,12)
 }
 c.lineCap='butt';c.lineJoin='round'
 const order={road:1,rail:2}
 const rank=f=>f.dirt?.5:order[f.kind]||0
 const rows=[...(overview?all:list)];if(!map)rows.sort((a,b)=>rank(a)-rank(b))
 // All kerb edges first, so junctions stay open.
 if(!map)for(const {kind,rings,width,above,dirt} of rows)if(kind==='road'&&!above&&!dirt){c.beginPath();rings[0].forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.lineWidth=width+.65;c.strokeStyle='#b3aaa0';c.stroke()}
 for(const {kind,rings,width,name,above,dirt} of rows){
   if(!map&&(above||kind==='house'||kind==='park'))continue
   c.beginPath()
   for(const ring of rings){c.moveTo(...ring[0]);for(let j=1;j<ring.length;j++)c.lineTo(...ring[j]);if(!width)c.closePath()}
   // The lake has its own water surface. Ground inside its outline that stands above it is the concrete bank.
   if(!width){c.fillStyle=!map&&kind==='water'&&name==='Tempe Town Lake'?'#b3aa9b':palette[kind];c.fill('evenodd');continue}
   function stroke(s,col){c.lineWidth=s;c.strokeStyle=col;c.stroke()}
   if(!map&&kind==='walk')stroke(width+.16,'#b4a797')
   stroke(width,dirt&&!map?'#a08a70':palette[kind])
   if(!map&&kind==='walk'){
     c.setLineDash([.027,1.07]);stroke(width,'#78574466');c.setLineDash([])
     // Two long joints run the length of the concrete.
     if(name==='Palm Walk'){stroke(width*.68+.05,'#94877a');stroke(width*.68,palette[kind]);c.setLineDash([.03,1.6]);stroke(width,'#78574466');c.setLineDash([])}
   }
   if(!map&&kind==='rail'){stroke(width*.85,'#c2bbb3');stroke(width*.66,'#655f5e')}
 }
 // Measured plazas last: brick with a pale soldier course, then lawns and beds with a concrete edge.
 if(!map)for(const [kind,ring] of plazas){
  if(ring.every(p=>p[0]<x-1)||ring.every(p=>p[0]>x+w+1)||ring.every(p=>p[1]<y-1)||ring.every(p=>p[1]>y+h+1))continue
  c.beginPath();ring.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()
  if(kind!==4&&kind!==3&&kind<8){c.lineWidth=.34;c.strokeStyle='#c0b4a5';c.stroke()}
  c.fillStyle=tones[kind];c.fill()
  if(kind>7){ // joints between the cast slabs
   const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),x0=Math.max(x,Math.min(...xs)),x1=Math.min(x+w,Math.max(...xs)),z0=Math.max(y,Math.min(...zs)),z1=Math.min(y+h,Math.max(...zs))
   c.save();c.clip();c.beginPath();c.lineWidth=.07;c.strokeStyle='#8d7f6c5c'
   for(let a=Math.ceil(x0/1.9)*1.9;a<x1;a+=1.9){c.moveTo(a,z0);c.lineTo(a,z1)}
   for(let b=Math.ceil(z0/1.9)*1.9;b<z1;b+=1.9){c.moveTo(x0,b);c.lineTo(x1,b)}
   c.stroke();c.restore()
  }
 }
 if(!map)drawFields(c,x,y,w,h)
 courtLines(c,x,y,w,h)
}
