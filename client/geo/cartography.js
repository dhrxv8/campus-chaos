import {geo as g} from './tempe.js'
import {Grid} from './navigation.js'
// One drawing pass serves both the draped terrain and the north-up maps.
const shapes=new Grid(), all=[]
// Modelled in client/three/places/bridges.js, so only the flat maps draw them.
const raised=new Set([28740161,1123501297])
const collect=(kind,rings,width=0,name='',above=false)=>{
 const feature={kind,rings,width,name,above}
 shapes.add(feature,rings[0],width/2+.5);all.push(feature)
}
for(const [kind,rings,name] of g.land)collect(kind,rings,0,name)
for(const kind of ['road','walk','steps','rail'])
 for(const [type,w,name,points,bridge] of g.lines)if(kind===type&&!bridge)collect(kind,[points],w,name)
for(const [kind,w,name,points,bridge,id] of g.lines)if(bridge)collect(kind,[points],w,name,raised.has(id))
for(const [,p,,name] of g.buildings)collect('house',p,0,name)
for(const [p] of g.walls)collect('wall',[p],.2)
const colors={park:'#859a59',water:'#458b9f',lot:'#96918b',road:'#636568',walk:'#dbc6ad',steps:'#c1a78a',rail:'#585354',house:'#b16b52',wall:'#776859'}
const atlas={...colors,park:'#98ae83',water:'#5a9fae',road:'#fff5dc',walk:'#f6e9cf',house:'#9f5961',steps:'#f5dec0',lot:'#c4bcb1'}
export function drawDistrict(c,x,y,w,h,map=false){
 const palette=map?atlas:colors, list=new Set()
 const overview=w>500
 if(!overview)for(let j=Math.floor(y/16);j<=(y+h)/16;j++)for(let i=Math.floor(x/16);i<=(x+w)/16;i++)for(const f of shapes.at(i*16,j*16))list.add(f)
 c.fillStyle=map?'#cdbf9f':'#c8ad83'
 c.fillRect(x,y,w,h)
 // Ground finishes only. Draw mapped circulation over them so paths stay clear.
 if(!map){
   c.fillStyle=colors.park
   c.fillRect(748,1183.76,40,21)
   c.fillRect(785.5,1018.9,39.1,12.2)
   c.fillRect(742,1223,12.8,39.3)
   c.fillStyle='#bcaa97'
   c.fillRect(747.3,1232.8,8.5,16.25)
   c.fillRect(750.9,1179.3,35.3,4.67)
   c.fillRect(762.6,1182,19,8.06)
   c.fillRect(802,1021,5.3,12)
 }
 c.lineCap='butt';c.lineJoin='round'
 for(const {kind,rings,width,name,above} of overview?all:list){
   if(!map&&(above||kind==='house'))continue
   c.beginPath()
   for(const ring of rings){c.moveTo(...ring[0]);for(let j=1;j<ring.length;j++)c.lineTo(...ring[j]);if(!width)c.closePath()}
   if(!width){c.fillStyle=palette[kind];c.fill('evenodd');continue}
   function stroke(s,col){c.lineWidth=s;c.strokeStyle=col;c.stroke()}
   if(!map&&kind==='road')stroke(width+.65,'#c7bdb1')
   if(!map&&kind==='walk')stroke(width+.16,'#b99f82')
   stroke(width,!map&&name==='Palm Walk'?'#bd8566':palette[kind])
   if(!map&&kind==='walk'){
     c.setLineDash([.027,1.07]);stroke(width,'#78574466');c.setLineDash([])
     if(name==='Palm Walk'){stroke(width-.39,'#dfbc9a');stroke(width-.82,'#c18362');stroke(width-1,'#dcb693');c.setLineDash([.037,.86]);stroke(width-.51,'#805c4761');c.setLineDash([])}
   }
   if(!map&&kind==='road'&&width>=4){c.setLineDash([2.4,3.5]);stroke(.095,'#ebd290');c.setLineDash([])}
   if(!map&&kind==='rail'){stroke(width*.85,'#c2bbb3');stroke(width*.66,'#655f5e')}
 }
}

