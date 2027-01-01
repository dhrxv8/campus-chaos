import * as T from 'three'
import {point,offset,tile,tween,rig} from './scene.mjs'
import {asset,elevation,geo,sites,opening,vehicle,lens} from './game.mjs'
const {box,cyl,rod,group,ball,bake,gold}=geo
const {cat}=await asset('three/cat')
const {sprawl,straighten}=await asset('three/flop')
const {summonStage,monsoonScooter}=await asset('three/summon')
const {Game}=await asset('core/game')
const pi=Math.PI
const sat=x=>Math.max(0,Math.min(1,x))
const sm=x=>sat(x)**2*(3-2*sat(x))
const arc=(p,a,d,y)=>offset(p,d*Math.sin(a),y,d*Math.cos(a))
const look=(eye,aim,fov=46,dof=0,roll=0)=>({eye,aim,fov,dof,roll})
const ground=(x,z)=>elevation(x,z)*1.6
const freeze=t=>Math.min(t,.78)+Math.max(0,t-.78)*.035
const prep=(center,opts={})=>({center,range:185,light:[.6,.75,.45],size:42,amber:.41,haze:.0018,...opts})
const sun={amber:1,light:[.37,.136,-1],gain:1.03}
export const locations={
 dawn:prep(tile([800,3,1030]),{range:1190,size:520,haze:.00076,...sun,light:[.244,.143,-1]}),
 main:prep(point(803,1025),{range:295,size:128,haze:.0014,amber:.69,light:[-.67,.49,-.71]}),
 mall:prep(point(877.4,1231),{range:265,size:63,haze:.0017,light:[.105,.36,-1],amber:.67}),
 sun:prep(point(877.6,1233),{range:265,size:72,haze:.0016,...sun,light:[-.16,.19,-1]}),
 walk:prep(point(877.28,1189.67),{range:245,size:69,amber:.26,light:[-.34,.85,-.7]}),
 storm:prep(point(877.5,1232),{day:.58,amber:.16,light:[.33,.53,.8],gain:1.03}),
 skate:prep(point(877.45,1230),{range:208,size:72,amber:.23,light:[-.34,.76,.68]}),
 turf:prep(point(915.45,1310),{range:312,size:105,light:[.92,.64,.44],amber:.58}),
 stage:prep(point(802.53,1006.25),{range:185,size:36,haze:.0013,amber:.63,light:[-.54,.57,-.71]}),
 mill:prep(point(453.6,759),{day:.035,amber:.8,range:400,gain:1.23,size:93,haze:.0013}),
 millday:prep(point(453.6,759),{day:.79,amber:.95,range:355,gain:1,size:90,light:[.16,.25,-1]}),
 library:prep([0,1,0],{inside:true,range:40,size:33,day:.9,amber:.32,haze:.001,light:[.42,.62,-.76]}),
 study:prep([0,1,0],{inside:true,range:40,size:17,day:.5,amber:.5,gain:1.43,light:[-.47,.3,.95]}),
 quad:prep(point(803.2,1006),{range:221,size:65,light:[.61,.55,-.52],haze:.0023,amber:.39}),
 party:prep(point(877.4,1231),{range:190,size:36,day:.045,amber:.78,light:[.4,.39,.85],gain:1.23,haze:.0015}),
 peek:prep(point(700,515),{range:1380,size:620,day:.085,amber:1,gain:1.21,haze:.00047,light:[.6,.42,.14]}),
}
const aerial=(key,p,opts={})=>locations[key]=prep(tile(p),{range:705,size:315,light:[-.85,.52,.51],amber:.42,haze:.00054,...opts})
aerial('hayden',[762,2,1154],{range:331,size:140,light:[-.47,.76,.74],haze:.001})
aerial('union',[777,3,1238],{range:303,size:135,light:[-.61,.63,-.71],haze:.0011})
aerial('rec',[915,1,1395],{range:532,size:260,light:[-.51,.56,.64]})
aerial('bridge',[876,3,944],{range:260,size:132})
aerial('stadium',[886,6,635],{range:1120,size:440,amber:.62,haze:.00038})
aerial('lake',[443,-4,215],{range:976,amber:.88,haze:.00073,light:[.32,.153,-1]})
aerial('music',[568,4,1343],{range:325,size:183,amber:.8,haze:.0012,light:[-.77,.32,.66]})
aerial('city',[469,6,769],{range:935,amber:1,haze:.00062,day:.51,light:[-.16,.11,-1]})
const takes={}
function scene(id,sec,site,setup){
 takes[id]={id,sec,site,setup,frames:Math.round(sec*24)}
}
const fly=(id,sec,site,p,q,a,b,f,roll=0)=>scene(id,sec,site,()=> (t,u)=>look(tile(tween(p,q,u)),tile(tween(a,b,u)),f,0,roll*Math.sin(u*pi)))
fly('morning',4.5,'dawn',[754,92,1385],[805,71,1303],[790,38,969],[854,25,964],42,-.016)
fly('campus',5.5,'dawn',[729,115,1320],[803,61,1241],[839,9,989],[874,5,1004],48,.032)
fly('swoop',3.5,'bridge',[868,28,932],[881,14,966],[878,1.4,1011],[877,2.4,1059],60,-.052)
function walkers(g,people){
 const list=people.map(([x,z,i,speed,emote=0],k)=>{
  let a=rig(i,0,{npc:true,id:'npc'+k,skin:(k*2+2)%6,outfit:[4,3,7,2,5,1,0][k%7],pack:k%4})
  g.add(a.root)
  return t=>a.animate(t+16+k*.68,point(x,z+speed*t),speed>0?0:pi,Math.abs(speed),emote)
 })
 return t=>list.forEach(f=>f(t))
}
let pathCrowd=[[876.37,1221,4,.72],[879.49,1224,2,-.92],[879,1218,3,.78],[876.4,1211,5,-.6],[878.9,1210,1,.61],[877.3,1208,0,.83],[878.6,1241,1,-.61],[876.2,1240,2,.51]]
const oldCrowd=[[798.1,1013,1,1.05],[806.5,1021,3,-.95],[807.5,1022,1,-.95],[800.6,1027,5,1.15],[800.3,1006.5,2,1]]
for(const [id,sec,low] of [['oldmain',3,0],['welcome',4,1]])scene(id,sec,'main',g=>{
 const cast=walkers(g,oldCrowd)
 return (t,u)=>{
  cast(t)
  return low?look(tile(tween([799,5.4,999],[802.2,2.4,1005],u)),tile([803.8,5.72,1040]),41):
  look(tile(tween([794,6.48,1004],[800,3.83,1009],u)),tile([804,5.78,1041]),42)
 }
})
for(const [id,sec,low] of [['promenade',2.5,false],['descent',5,true]])scene(id,sec,low?'mall':'sun',g=>{
 const cast=walkers(g,pathCrowd)
 return (t,u)=>{
  cast(t)
  return look(point(877.83-.53*u,1239-9*u,low?8.7-6.95*sm(u):1.06+u*1.5),point(877.5,1217,low?1.2+1.7*u:6.4),low?54:59,0,.015*Math.sin(u*pi))
 }
})
const heroPath=(id,sec,site,i,mode,position,aiming,pose)=>scene(id,sec,site,g=>{
 const a=rig(i,mode);g.add(a.root)
 const cast=walkers(g,site==='quad'?oldCrowd:site==='walk'?[[876,1180,1,.7],[878.6,1179,3,-.7],[876.2,1172,5,.78],[879,1170,2,.91]]:pathCrowd.slice(0,6))
 return (t,u)=>{
  cast(t)
  const p=position(t,u)
  a.animate(...pose(p,t,u))
  return aiming(p,t,u)
 }
})
heroPath('board',2.5,'mall',2,2,(t,u)=>point(877.73,1226+t*2.08),(p,t,u)=>look(offset(p,1.15-.64*u,.196+u*.58,1.28+.91*u),offset(p,0,.25+.58*u,0),44,4,.055-.055*u),(p,t)=>[11+t*.59,p,0,2.2])
heroPath('fresh',2.5,'quad',0,0,(t,u)=>point(802.34,1004.1-t*.53),(p,t,u)=>look(offset(p,.73-.43*u,1.41+.1*u,-3.05+u*.79),offset(p,0,1.49,0),34,8),(p,t,u)=>[12+t*.82,p,pi-.29+.21*u,.64,0])
heroPath('errand',3.5,'quad',0,0,(t,u)=>point(802.4,1005.8-t*.84),(p,t,u)=>look(offset(p,1.72-.9*u,.65+.58*u,-3.6),offset(p,0,1.25,0),42,5),(p,t,u)=>[13+t,p,pi-.28,.84])
heroPath('handoff',6,'walk',0,0,(t,u)=>point(877.28,1193.88-4.21*(1-(1-u)**1.4)),(p,t,u)=>look(offset(p,-1.26+1.61*sm(u),3.95-2.219*sm(u),6.7-2.32*sm(u)),offset(p,.05+.297*sm(u),1.23-.05*sm(u),0),50+6*u,2.2*(1-u)),(p,t,u)=>[7+t,p,pi,.97*(1-u)**.4])
scene('strike',2.75,'storm',g=>{
 const a=rig(0);g.add(a.root)
 const event={id:'storm',n:2,x:877.94,y:1232,hx:878.99,hy:1231.5,angle:pi+.75,start:.47}
 const stage=summonStage(g),scooter=monsoonScooter();g.add(scooter)
 const base=point(877.76,1232),student=point(876.75,1232)
 return (t,u)=>{
  const age=t-event.start
  a.animate(8+t,student,1.38-.65*sm((t-1.25)*1.9),0,t>.86?4:0,t>2)
  scooter.visible=age>=1.16;scooter.rotation.y=event.angle;scooter.position.fromArray(point(event.x,event.y))
  stage({summons:[event],me:event,players:[],time:t,parked:scooter.visible?[event]:[]},ground,false)
  g.traverse(o=>{if(o.geometry?.type==='RingGeometry'&&o.geometry.parameters.innerRadius<.95)o.visible=false})
  let k=sm((t-.55)/1.1),f=Math.max(0,1-Math.abs(age-.27)/.13,.6-Math.abs(age-.61)/.16,.66-Math.abs(age-2.16)/.17)
  const frame=look(offset(base,1.52-k*1.58,1.03+.15*k,6.1-1.56*k),offset(base,.07,1.42+.56*Math.exp(-((t-.74)**2)*10)-.36*k,0),43,2,.015*f)
  return {...frame,flash:f*.66}
 }
})
scene('new',.75,'storm',g=>{
 const a=rig(0);g.add(a.root)
 return (t,u)=>{
  let p=point(876.75,1232)
  a.animate(t+11,p,.84,0,4,true)
  return look(arc(p,.48+.055*u,1.91-.13*u,1.61),offset(p,0,1.57,0),28,7)
 }
})
heroPath('speed',2,'skate',5,1,(t,u)=>point(877.55,1225+7.85*t),(p,t,u)=>look(offset(p,-1.56+u*1.3,.23+.6*u,2.68+.5*u),offset(p,0,.94,.22),52,3,.064-.1*u),(p,t)=>[7+t,p,0,4.91])
heroPath('late',1,'mall',0,0,(t,u)=>point(877.5,1227+4.1*t),(p,t,u)=>look(offset(p,.5-u,.61+.4*u,3.6-u*.6),offset(p,0,1.18,.02),44,4,-.05+.08*u),(p,t)=>[5+t,p,0,2.56])
scene('whiskers',1,'quad',g=>{
 const dean=cat(),p=point(802.3,1006);g.add(dean)
 dean.position.fromArray(p);dean.rotation.y=pi+.1
 return (t,u)=>{
  dean.userData.animate(4+t,0)
  return look(offset(p,-.24+.13*u,.58,-1.59+.59*sm(u)),offset(p,0,.5,0),29,8)
 }
})
scene('grid',1.5,'turf',g=>{
 const team=[0,1,4,2,5].map(i=>rig(i));team.forEach(a=>g.add(a.root))
 return (t,u)=>{
  team.forEach((a,j)=>a.animate(24+t+j*.167,point(913.5+j*.926,1310+(j%2)+t*(2.6+j*.14)),.04,2.68))
  let p=point(915.36,1311+t*2.98)
  return look(offset(p,-1.98+u*2.89,.79+u*.42,6.14),offset(p,0,1.08,0),41,3)
 }
})
for(const [id,sec,start] of [['crash',2,27.24],['president',3,14.21],['disaster',1,27.91]]){
 scene(id,sec,'stage',g=>{
  const max=opening(g,ground),cam=new T.PerspectiveCamera(51,16/9),target=new T.Vector3(),p=point(802.53,1006.25)
  return (t,u)=>{
   max.root.position.fromArray(p)
   max.frame(3+t,start+t,cam,target)
   if(id==='president')return look(offset(p,.56-.55*u,1.69,-3.69+.78*u),offset(p,.87-.14*u,1.74,0),34,5)
   if(id==='disaster')return look(offset(p,2.6-1.4*u,.92,-3.59),offset(p,-t*2,1.45,-.41),48,3,-.082*u)
   return look(offset(p,1.6-.92*u,1.54,-5.53+.89*u),offset(p,-(t-.63)*1.4,1.4,-.41),42,3)
  }
 })
}
fly('fpv',2,'mall',[877.5,2.4,1243],[877.51,1.54,1222],[877.5,2.28,1210],[877.5,2.14,1198],64,-.083)
export {takes}

// The world tour. A receding movement across the Mall becomes a push toward Hayden.
scene('glide',1.5,'mall',g=>{
 const a=rig(2,2),b=rig(5,1);g.add(a.root,b.root)
 const cast=walkers(g,pathCrowd.slice(0,5))
 return(t,u)=>{
  cast(t)
  const p=point(876.86,1233-5.71*t)
  a.animate(9+t,p,pi,3.9); b.animate(10+t,point(878.2,1234-7.8*t),pi,4.95)
  return look(offset(p,1.5-.91*u,.47+u*2.1,3.37+3.8*u),offset(p,.93,1.22,-2.1),54,1,-.042+.09*u)
 }
})
scene('mu',2,'union',g=>{
 const cast=walkers(g,[[764,1199,1,.93],[767,1205,4,-.83],[773,1208,3,-.72],[766.3,1203,2,.52],[761,1204,5,-1],[772,1203,0,.93]])
 return(t,u)=>{cast(t);return look(tile(tween([757,2.55,1193],[764.6,1.73,1195],u)),tile([771.02,3.74,1210.4]),67)}
})
scene('books',2,'hayden',g=>{
 const cast=walkers(g,[[749,1178,1,.7],[752,1175,4,-.82],[753,1175,0,-.72],[751,1172,2,.58],[755,1177,3,-.78]])
 return(t,u)=>{cast(t);return look(tile(tween([738.4,2.77,1182],[746.4,1.56,1182.2],u)),tile([762.1,5.5,1165]),68)}
})
scene('read',1.5,'library',g=>{
 const readers=[1,4,3,5].map(i=>rig(i));readers.forEach(a=>g.add(a.root))
 return(t,u)=>{
  readers[0].animate(3+t,[2.8,0,6.89],pi*.16,0,0,false,0,'reach')
  readers[1].animate(6+t,[-3.3,0,6.47],-.55)
  readers[2].animate(8+t,[-.34,0,1-t*1.34],pi,.9)
  readers[3].animate(6+t,[-6.6,0,-.49],-.71,0,1)
  return look(tile(tween([6.48,1.23,2.07],[3.64,1.04,1.15],u)),tile([-5.9,1.09,.47]),65)
 }
})
fly('sports',1.5,'rec',[831,42,1460],[863,31,1473],[914,5,1398],[919,5,1398],52,.035)
fly('cross',1.5,'bridge',[852.23,13.75,914.9],[867,10,917],[876,3.09,945],[877,3.3,945],52,-.037)
fly('stadium',2.5,'stadium',[973.7,77,725],[905.2,56,753.3],[885.47,2.97,635.73],[890,2.78,631],56,.047)
fly('water',2,'lake',[419,1.53,245.7],[428,.15,243.4],[476,-3.3,185],[475,-3.55,191],59)
fly('gammage',1.5,'music',[532,3.05,1373.8],[539,2.83,1376],[569.95,6.92,1341.2],[573,7.31,1344],58)
fly('downtown',1.5,'city',[370,61,831],[405,45,823],[456,12,664],[468,11,657],52,-.05)
scene('neon',1.5,'mill',g=>{
 const cast=walkers(g,[[448.3,764,5,-.9],[449,760,1,.7],[457.5,765,4,.7],[458.3,763,0,.86],[457.8,746,3,-.71]])
 return(t,u)=>{cast(t);return look(tile(tween([453,1.96,781],[452,1.29,760],u)),tile([448.98,3.25,720.03]),68,0,-.035+u*.07)}
})

// Closeups retain the game's own cast, outfits and skeletal animation.
const emissive=color=>new T.MeshBasicMaterial({color})
function gym(g,p){
 const rack=group(g,...offset(p,0,0,-1.26))
 for(const k of [-1,1]){
  box(rack,1.15*k,1.25,0,.086,2.5,.11,0x232637)
  box(rack,1.15*k,.065,0,.19,.12,1.38,0x373945)
  for(let j=0;j<12;j++)box(rack,1.15*k,.46+.15*j,.059,.035,.035,.011,0xd0bba7)
  for(let j=0;j<3;j++)cyl(rack,k*(1.23+j*.085),1.42,.13,.267,.267,.08,[0x931635,0x222231,0x931635][j],28).rotation.z=pi*.5
  cyl(rack,k*1.54,1.42,.13,.077,.077,.11,0xd7c7ab,18).rotation.z=pi*.5
 }
 cyl(rack,0,1.42,.13,.031,.031,3.61,0xdee4ee,16).rotation.z=pi*.5
 box(rack,0,2.41,0,2.31,.105,.107,0x931635)
 bake(rack)
}
function stack(g,x,y,z,n){
 for(let i=0;i<n;i++){
  const book=group(g,x+Math.sin(i*31)*.034,y+.027+i*.055,z)
  book.rotation.y=.36*Math.cos(7*i+x)
  box(book,0,0,0,.246,.054,.179,[0x922334,0xd18b21,0x0b6065,0x25375b][i%4])
  box(book,0,0,.005,.24,.04,.18,0xebd6b3)
 }
}
function lab(g,p){
 const desk=group(g,...p);desk.rotation.y=pi
 box(desk,0,.985,.508,2.1,.061,.72,0x884537)
 for(const k of [-1,1])for(const j of [.21,.81])box(desk,.953*k,.49,j,.044,.98,.044,0x2f2a3d)
 for(let k=0;k<6;k++){
  const cup=group(desk,k%2?-.39-k*.053:.45+.077*k,1.016,.4+Math.sin(k*15)*.178)
  cyl(cup,0,.091,0,.061,.045,.18,0xeed4ac)
  cyl(cup,0,.081,0,.058,.053,.07,k%2?0x94152d:0x872d17)
  cyl(cup,0,.188,0,.067,.068,.015,0x261e36)
 }
 stack(desk,-.81,1.016,.64,7);stack(desk,.68,1.016,.675,4)
 const mac=group(desk,0,1.026,.465)
 box(mac,0,0,0,.56,.021,.36,0x858999)
 const lid=group(mac,0,.172,.226);lid.rotation.x=.24
 box(lid,0,0,0,.559,.341,.023,0x333348)
 box(lid,0,.002,-.014,.54,.316,.004,emissive(0x71bcff))
 cyl(lid,0,0,.015,.041,.041,.008,emissive(0xffc052),6).rotation.x=pi*.5
 const other=mac.clone();other.position.x=-.49;other.position.z+=.116;other.rotation.y=-.43;other.scale.setScalar(.7);desk.add(other)
}
const portraits=[
 ['frat',1,'quad',point(802.4,1006)],['gym',2,'turf',point(915.2,1310)],
 ['study',3,'study',[.18,0,4.38]],['scoot',5,'skate',point(877.71,1227)],
 ['club',4,'mall',point(877.47,1229)],['moon',0,'party',point(877.45,1230)]
]
for(const [id,i,site,base] of portraits)scene(id,2,site,g=>{
 const a=rig(i,i===5?1:0);g.add(a.root)
 if(i===2)gym(g,base)
 if(i===3)lab(g,base)
 if(i===4){
  const stand=group(g,...offset(base,.95,0,-1.25))
  box(stand,0,1.06,0,.94,1.39,.045,0x791331)
  for(const k of [-1,1])box(stand,k*.41,.39,0,.051,.78,.044,0x312039)
  geo.sign(stand,'JOIN US',0,1.44,.032,.88,.27,'#791331','#ffcb36')
  box(stand,0,.922,.031,.68,.68,.016,0xffe4b5)
  for(let x=0;x<5;x++)for(let y=0;y<5;y++)if((x+y)%3!==0)box(stand,-.235+x*.117,.689+y*.117,.042,.107,.107,.016,0x472340)
 }
 const wind=i===0?walkers(g,[[875.78,1222,1,2.3],[879.05,1223,5,2.6],[876.7,1224,3,2.4]]):i===1?walkers(g,oldCrowd):i===4?walkers(g,pathCrowd.slice(0,4)):null
 return(t,u)=>{
  const s=freeze(t),r=sm(s/.78)
  wind?.(s)
  const p=offset(base,0,0,i===5?s*6.5:i===0?-s*.98:i===1?-s*1.03:0)
  let yaw=i===1||i===3?pi-.32+.19*r:i===0?-.26+.27*r:.24-.17*r
  a.animate((i===3?.9:7.2)+s,p,yaw,i===5?4.1:0,i===3||i===5?0:i===4?1:7,i!==0&&s>.16,0,i===3?'type':'')
  const turn=i===1||i===3?-1:1
  let h=i===5?1.6:i===3?1.39:i===0?1.16:1.4
  const cam=offset(p,turn*(1.13-.97*r-.32*u),i===2?.45+.44*r:i===3?1.73:i===5?.51+.69*r:i===0?.44+.4*r:.89+.4*r,turn*((i===0?4.9:i===5?3.9:i===3?2.41:3.54)-r*(i===3?.45:i===0?1.3:1.07)-u*.13))
  const aim=offset(p,turn*(i===0?-1.07:i===3?-.42:i===5?-.86:-.69),h,0)
  const frame=look(cam,aim,i===0?41:i===3?36:i===5?42:35,5.6,(1-r)*[.06,.033,-.047,-.019,.035,-.106][i])
  if(i===0)frame.lamps=[[290,255,211,.105,.02,.09],[1630,405,167,.015,.06,.17]]
  if(i===3)frame.lamps=[[1330,769,245,.021,.072,.17]]
  return frame
 }
})
function dancers(g){
 const mix=[[0,0,0,7],[-1.3,-.47,1,7],[1.37,-.65,4,3],[-2.3,-1.91,2,7],[2.32,-2.1,5,2],[.68,-2.36,3,1],[-.72,-3,2,2]]
 const actors=mix.map(([x,z,i,e],j)=>{
  const a=rig(i);g.add(a.root)
  const p=offset(point(877.46,1230),x,0,z)
  return t=>a.animate(t+7+j*.348,p,-x*.38,0,e)
 })
 const colors=[0xff306d,0xfdb025,0x3a9cff,0x61ecf5].map(emissive)
 for(let k=0;k<19;k++){
  let x=-5.4+.6*k
  ball(g,...offset(point(877.46,1230),x,2.64+.031*x*x,-3.85),.057,.067,.057,colors[k%4])
  if(k<18)rod(g,offset(point(877.46,1230),x,2.64+.031*x*x,-3.85),offset(point(877.46,1230),x+.6,2.64+.031*(x+.6)**2,-3.85),.007,0x212034)
 }
 const paper=Array.from({length:132},(_,i)=>box(g,0,0,0,.059,.015,.114,colors[i%4]))
 return t=>{
  actors.forEach(f=>f(t))
  paper.forEach((q,j)=>{
   q.position.fromArray(offset(point(877.46,1230),Math.sin(41*j)*3.34+Math.sin(t*2+j)*.51,((j*5.81+57-t*1.77)%4.7),-.5+Math.cos(j*17.9)*2.32))
   q.rotation.set(t*5+j,t*2.4+j*23,t*4+j*.13)
  })
 }
}
for(const [id,sec,site] of [['party',1,'party'],['friends',2,'turf'],['jump',1.5,'party']])scene(id,sec,site,g=>{
 const go=dancers(g)
 if(site==='turf')g.position.fromArray(tween([0,0,0],point(915.46,1310).map((v,i)=>v-point(877.46,1230)[i]),1))
 const p=site==='turf'?point(915.46,1310):point(877.46,1230)
 return(t,u)=>{
  go(t+(id==='jump'?1.38:0))
  const frame=id==='party'?look(offset(p,1.6-2.13*u,1.4,4.68-u*.94),offset(p,0,1.36,0),51,2,-.04+.09*u):id==='friends'?
   look(arc(p,.41-.68*u,5.17+.82*u,.89+.56*u),offset(p,0,1.07,0),42,2):
   look(arc(p,-.9+1.41*u,3.44+3.51*u,1.11+5.92*u),offset(p,0,1.05,-.85),52,1,.083*sm(u))
  if(site==='party')frame.lamps=[[217+342*u,385,260,.18,.02,.13],[1610-121*u,339+133*u,204,.01,.13,.24]]
  return frame
 }
})

// A story-mode simulation. Input, collisions and party members update on the same tick.
scene('explore',1.5,'walk',g=>{
 const sim=new Game(()=>{})
 const players=[0,4,2].map((i,k)=>{
  const p=sim.add('student'+k,{name:['Dee','June','Alex'][k],look:i})
  if(!k)sim.action(p,{t:'start',i:0})
  else{p.x+=k===1?-1.16:1.16;p.y+=k===1?1.81:1.23}
  sim.action(p,{t:'input',x:0,y:1,run:true})
  const a=rig(i);g.add(a.root);return {p,a}
 })
 const cast=walkers(g,[[876,1200,4,.89],[879.28,1206,3,-.75],[877.35,1209,1,.94]])
 return(t,u,i)=>{
  if(i>=0)sim.tick(1/24)
  cast(t)
  for(const {a,p} of players)a.animate(10+t,point(p.x,p.y),0,Math.hypot(p.vx,p.vy))
  const me=players[0].p,p=point(me.x,me.y)
  return look(offset(p,-.347,1.731+.037*Math.sin(13*t),-4.386),offset(p,-.347,1.18,0),56)
 }
})
scene('race',1.5,'skate',g=>{
 const a=rig(5,1),b=rig(1,1),c=rig(4,2);g.add(a.root,b.root,c.root)
 return(t,u)=>{
  const p=point(876.8,1222+8.05*t)
  a.animate(t+4,p,0,5);b.animate(t+4.42,offset(p,2.16,0,1.27-3.89*u),0,4.7);c.animate(t+4.25,offset(p,1,0,-1.92-4.61*u),0,4.36)
  return look(offset(p,-1.11+3.01*sm(u),.32+.21*u,4.82-.78*u),offset(p,.85,.91,-.04),45,2.6,.106-.14*u)
 }
})
scene('flop',2,'turf',g=>{
 const a=rig(1),b=rig(0),c=rig(2);g.add(a.root,b.root,c.root)
 const wrap=group(a.root);wrap.add(a.model)
 const p=point(915.2,1310)
 return(t,u)=>{
  const now=t<.6?t:.60+(t-.6)*.78,q={fellAt:.45,fellDir:.26}
  straighten(a.model)
  a.animate(3+now,p,pi+.2,0,now<.45?8:0)
  sprawl(wrap,a.model,q,now,pi+.2,1)
  b.animate(2+t,offset(p,1.57,0,-.5),-.63,0,t>.73?5:2)
  c.animate(1+t,offset(p,-1.32,0,-.49),.55,0,t>.73?4:7)
  const r=sm((t-.52)*2.42)
  return look(offset(p,-1.61+1.74*u,1.43-r*.55,4.58-.52*u),offset(p,.09,1.06-r*.42,r*.38),43,2,-.036+.076*r)
 }
})
scene('chase',1.5,'mill',g=>{
 const a=rig(1,4),b=rig(5,1);g.add(a.root,b.root)
 return(t,u)=>{
  const p=point(453.6,769-t*8.38)
  a.animate(6+t,p,pi,8.3);b.animate(5+t,offset(p,-2.09,0,1.46-3.45*u),pi,8.1)
  return look(offset(p,3.04-3.49*u,.57+1.14*u,-6.1),offset(p,-.69,1,0),49,1.88,.104-.15*u)
 }
})
scene('lookout',4,'peek',g=>{
 const a=rig(0);g.add(a.root)
 const p=point(700,516)
 return(t,u)=>{
  a.animate(.6+t*.53,p,.018,0,0,false)
  const r=1-(1-u)**1.6
  return look(offset(p,1.22-1.8*r,1.837+1.49*r,-2.82-r*3.06),offset(p,.05,1.22+.38*r,0),48+4*r,2.6*(1-r))
 }
})
heroPath('panic',1.5,'mall',0,0,(t,u)=>point(877.32,1225+4.74*t-1.76*t*t),(p,t,u)=>look(offset(p,-.92+.58*u,.92+.5*u,3.32-.66*u),offset(p,0,1.33,0),39,5,-.04+.044*u),(p,t,u)=>[8+t,p,-.5*sm(u),Math.max(0,3.2-3.3*u),u>.74?4:0,true])
scene('silence',4.5,'mall',g=>{
 const a=rig(0),b=rig(3);g.add(a.root,b.root)
 const p=point(877.32,1228.2)
 const cast=walkers(g,pathCrowd.slice(2,6))
 return(t,u)=>{
  cast(t)
  a.animate(.14+t*.8,offset(p,.66,0,0),-1.12-.24*sm(t/2),0,t>.82&&t<2.72?4:0,t>1&&t<3.04)
  b.animate(.08+t*.8,offset(p,-.66,0,0),1.18+.17*sm(t/2),0,t<.74?4:0,t<.86)
  return look(offset(p,.17-.22*u,1.53,3.04-.39*u),offset(p,0,1.48,0),33,7)
 }
})

// First period. Follow the shoes into the run, then reverse the chase camera.
// Positions are in metres relative to the same moving subject on Palm Walk.
heroPath('laces',2,'walk',0,0,
 (t,u)=>point(877.36,1182+2.91*t),
 (p,t,u)=>look(offset(p,.82+.4*u,.105+.21*u,-.81+1.48*u),offset(p,.03,.27+.11*u,.09),42,4,-.026+.046*u),
 (p,t)=>[8+t,p,0,2.91])
heroPath('wake',2,'sun',0,0,
 (t,u)=>point(877.31,1229-1.19*t),
 (p,t,u)=>look(offset(p,-1.26+.68*u,1.39+.34*u,2.14+.93*u),offset(p,.14,1.54,.025),38,6),
 (p,t,u)=>[6+t,p,Math.PI+.34*sm(u),1.19])
heroPath('pass',2,'skate',5,1,
 (t,u)=>point(877.42,1222+7.5*t),
 (p,t,u)=>look(offset(p,1.91-.59*u,.24+.87*u,-2.25+4.61*u),offset(p,0,.84+.32*u,.12),58,4,.085-.21*u),
 (p,t)=>[7+t,p,0,4.69])
scene('pursuit',2,'walk',g=>{
 const runners=[0,3,1].map(i=>rig(i))
 for(const r of runners)g.add(r.root)
 return(t,u)=>{
  const p=point(877.4,1194.4-3.5*t)
  runners.forEach((r,i)=>r.animate(5+t+i*.21,offset(p,[0,-1.09,1.28][i],0,[0,.7,-.83][i]),pi,3.5))
  return look(offset(p,-.9+1.25*u,1.73+.028*Math.sin(14*t),4.1-u*1.65),offset(p,0,1.12,-1.04),54,2,-.04+.062*u)
 }
})
