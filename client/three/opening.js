import * as T from 'three'
import { group, box, ball, rod, cyl, sign, mesh, bake, unit, maroon, white, metal, gold } from './geometry.js'
import { vehicle } from './actors.js'
import { sites } from '../core/world.js'
import { clamp } from '../core/config.js'
import { beats } from '../core/story.js'

// Local +Z points north, out from the steps of Old Main. All coordinates below are metres.
const suit = 0x242639, lapel = 0x383850, skin = 0xb56a44, hair = 0xccbda9
const sides = [-1, 1]
function sterling(stage) {
  const max = group(stage), body = group(max, 0, .92, 0)
  for (const k of sides) {
    rod(max, [k*.14,.07,0], [k*.109,.98,0], .084, suit, .111)
    ball(max, k*.14,.063,.056,.097,.073,.171,0x271e26)
  }
  bake(max)
  cyl(body,0,.31,0,.29,.235,.642,suit,22).scale.z *= .64
  cyl(body,0,.585,0,.111,.19,.149,white).scale.z *= .78
  cyl(body,0,.669,0,.087,.083,.166,skin)
  ball(body,0,.479,.139,.122,.177,.05,white)
  rod(body,[0,.566,.197],[0,.124,.179],.017,maroon,.055)
  for(const k of sides){
    rod(body,[k*.136,.6,.133],[0,.229,.167],.055,lapel,.017)
    ball(body,k*.228,.543,0,.107,.112,.123,suit)
  }
  for(let i=0;i<4;i++)box(body,0,.225+i*.08,.22,.063-i*.008,.012,.008,gold).rotation.z=.36
  ball(body,.167,.463,.152,.023,.023,.011,gold)
  bake(body)
  const head = group(body,0,.676,0)
  ball(head,0,.16,.011,.174,.222,.171,skin)
  ball(head,0,.059,.032,.139,.114,.137,skin)
  ball(head,0,.111,.186,.036,.045,.038,skin)
  ball(head,0,.321,-.012,.187,.106,.18,hair)
  const arms=[]
  for (const k of sides) {
    ball(head,k*.165,.126,0,.033,.056,.039,skin)
    ball(head,k*.145,.24,-.035,.042,.117,.113,hair)
    ball(head,k*.073,.142,.157,.037,.024,.016,white)
    ball(head,k*.073,.142,.174,.014,.018,.01,metal)
    ball(head,k*.069,.149,.183,.004,.005,.003,white)
    ball(head,k*.071,.197,.169,.056,.012,.013,0x493934).rotation.z=.17*k
    mesh(head,new T.TorusGeometry(.055,.0065,7,24),metal,k*.079,.143,.19).scale.y=.8
    rod(head,[k*.134,.15,.19],[k*.171,.176,-.008],.005,metal)
    const arm = group(body,k*.252,.552,0)
    rod(arm,[0,0,0],[0,-.309,0],.091,suit,.075)
    ball(arm,0,-.308,0,.076,.076,.076,suit)
    bake(arm)
    const fore = group(arm,0,-.309,0)
    rod(fore,[0,0,0],[0,-.253,0],.075,suit,.059)
    cyl(fore,0,-.259,0,.055,.054,.035,white)
    ball(fore,0,-.333,0,.051,.091,.058,skin)
    ball(fore,-k*.04,-.31,.043,.025,.055,.023,skin)
    bake(fore)
    arms.push({arm,fore,k})
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.043
    ball(head,x,.326-.127*Math.abs(x),.096,.061,.115-.012*Math.abs(i-3),.076,hair).rotation.z=-.75
  }
  rod(head,[-.03,.148,.19],[.03,.148,.19],.005,metal)
  bake(head)
  const mouth=ball(head,0,.042,.173,.045,.01,.008,0x501e24)
  return (t,s)=>{
    const shock = s>beats.crash-.6 && s<beats.crash+7.6, talk = s>=0 && s<beats.end-.6
    head.rotation.set(.07*Math.sin(5*t)+(shock?.23:0), .19*Math.sin(t*1.66)+(shock?clamp(s-beats.crash-.8,-1,1)*.89:0),.045*Math.sin(2*t))
    mouth.scale.y = talk ? .009+.019*Math.abs(Math.sin(14*t)*Math.cos(4*t)) : .006
    body.rotation.y = .1*Math.sin(2*t)
    body.rotation.x = shock?-.19:0
    for(const {k,arm,fore} of arms){
      arm.rotation.x=-.51
      arm.rotation.z=k*(shock?1.8+.39*Math.sin(8*t):k===1 && s<beats.brag?1.12+.24*Math.sin(4*t):.36+.16*Math.cos(3*t+k))
      fore.rotation.x=shock?-.8:-1.29+.32*Math.sin(t*3+k)
      fore.rotation.z=k*(shock?.27:k===1&&s<beats.brag?.95:-.22)
    }
  }
}
function rosette(parent,x,y,z,r){
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8
    box(parent,x+Math.sin(a)*r*.77,y+Math.cos(a)*r*.77,z,r*.074,r*(j%2?.28:.46),.006,gold).rotation.z=-a
  }
  cyl(parent,x,y,z,r*.48,r*.48,.012,gold,32).rotation.x=Math.PI/2
}
export function opening(scene,height) {
  const root=group(scene), stage=group(root,0,.29,0)
  const x=sites.main.x+.45, z=sites.main.y-9.6
  root.position.set(x*unit,height(x,z),z*unit)
  root.rotation.y=Math.PI
  const set=group(stage)
  box(set,0,-.18,0,9.2,.36,3.4,0x361f2c)
  box(set,0,-.02,0,9.22,.034,3.43,0x6c1d33)
  box(set,0,-.046,1.72,9.21,.036,.024,gold)
  for (const k of sides) {
    const banner = group(set,1.68*k,0,-.82)
    banner.rotation.y=-k*.13
    cyl(banner,0,1.59,0,.021,.03,3.18,metal)
    ball(banner,0,3.21,0,.056,.056,.056,gold)
    box(banner,0,1.799,.034,.767,2.45,.047,maroon)
    for(const y of [.639,.72,2.938])box(banner,0,y,.065,.768,.04,.012,gold)
    rosette(banner,0,2.39,.065,.325)
    sign(banner,'TEMPE',0,1.864,.066,.68,.208,'#82132f','#ffdc7a')
    for(let j=0;j<3;j++)box(banner,0,1.105+.165*j,.065,.045,.045,.01,gold).rotation.z=Math.PI/4
  }
  bake(set)
  const speak=sterling(stage)
  const podium=group(stage,0,0,.446)
  box(podium,0,.59,0,.855,1.13,.388,0x602833)
  box(podium,0,.61,.2,.716,1,.032,maroon)
  box(podium,0,1.144,0,1.044,.094,.57,0x401c26)
  box(podium,0,1.091,0,1.052,.018,.577,gold)
  box(podium,0,.058,0,.977,.116,.521,0x411e27)
  rosette(podium,0,.826,.222,.169)
  sign(podium,'CAMPUS',0,.535,.222,.649,.169,'#781432','#fff2d1')
  sign(podium,'CHAOS',0,.348,.222,.649,.177,'#781432','#ffcc38')
  for (const k of sides) {
    rod(podium,[k*.372,1.18,0],[k*.214,1.424,-.117],.012,metal)
    rod(podium,[k*.247,1.405,-.105],[k*.178,1.448,-.192],.035,0x13121a)
  }
  bake(podium)
  const scooter=vehicle(1,gold)
  stage.add(scooter)
  scooter.rotation.y=Math.PI/2
  const confetti=Array.from({length:40},(_,i)=>box(stage,0,0,0,i%3?.146:.082,.004,i%3?.205:.093,i%3?white:gold))
  const eye=new T.Vector3(), aim=new T.Vector3()
  function frame(t,s,camera,focus){
    const poster=s<0, narrow=camera.aspect<1, impact=s-beats.crash
    const ride=Math.max(0,impact)
    scooter.position.set(-.48+impact*2.12,.008,.932)
    podium.position.x=ride*2.12
    podium.rotation.z=-Math.min(ride*.55,.13)
    podium.position.y=Math.min(.098,ride*.1)
    scooter.visible=impact>-5.2 && impact<2.8
    podium.visible=impact<2.8
    speak(t,s)
    for(const [i,sheet] of confetti.entries()){
      const age=impact-i*.014, speed=(i%8)*.35+2.14
      sheet.visible=age>0 && age<2.94
      if(!sheet.visible)continue
      const y=1.22+speed*age-2.36*age*age
      sheet.position.set((.42+2*Math.cos(i*29))*age, Math.max(.01,y),.62+age*.58*Math.sin(i*11))
      sheet.rotation.set(y>0?age*(i%6):0,i+age*2,y>0?age*(i%7):0)
    }
    if(poster){
      const offset=narrow?0:-.44*camera.aspect
      eye.set(offset+.15*Math.sin(t*.4),1.56,narrow?3.98:3.21)
      aim.set(offset,narrow?1.21:1.222,0)
    }else if(s<beats.brag){
      eye.set(-.95+s*.14,1.36,4.07-s*.3)
      aim.set(0,1.344+s*.036,.05)
    }else if(s<beats.campus){
      eye.set(.64-(s-beats.brag)*.083,1.648,1.65)
      aim.set(0,1.655,.07)
    }else if(s<beats.scooter){
      eye.set(1.75-(s-beats.campus)*.16,.92,3.05)
      aim.set(0,1.42,0)
    }else if(impact<3.4){
      eye.set(-1.82+(s-beats.scooter)*.3,1.17,4.83)
      aim.set(-.5+clamp(impact,-.32,1.1)*.82,1.1,.27)
    }else{
      eye.set(-.21,1.47,3.1-Math.min(1,(impact-3.4)/9)*1.93)
      aim.set(0,1.664,.042)
    }
    if(narrow&&!poster)eye.z*=1.36
    camera.position.copy(root.localToWorld(eye))
    focus.copy(root.localToWorld(aim))
    camera.lookAt(focus)
  }
  return {root,frame}
}
