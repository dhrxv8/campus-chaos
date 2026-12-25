import * as T from 'three'
import { group, box, ball, rod, cyl, sign, mesh, bake, unit, maroon, white, metal, gold } from './geometry.js'
import { vehicle } from './actors.js'
import { load, person, ready } from './people.js'
import { sites } from '../core/world.js'
import { clamp } from '../core/config.js'
import { beats } from '../core/story.js'

// Local +Z points north, out from the steps of Old Main. All coordinates below are metres.
const sides = [-1, 1]
// President Sterling is a film-style person like everyone else, drawn once his body has loaded.
function sterling(stage) {
  const max = group(stage)
  let who
  if (typeof Image !== 'undefined') load(6).then(() => {
    if (!ready(6)) return
    who = person({ look: 6, skin: 6, hair: 8, hat: 0, pack: 4, extra: 0, features: 0, outfit: 0, shoes: 3, kind: 'president' })
    who.userData.glad = 1
    max.add(who)
  })
  return (t, s) => {
    if (!who) return
    const shock = s > beats.crash - .6 && s < beats.crash + 7.6
    who.userData.talking = s >= 0 && s < beats.end - .6
    who.userData.glad = shock ? 0 : 1
    // Wave, brag with open hands, clutch the face when the podium goes, then cheer them off.
    const act = shock ? (s > beats.crash + .5 ? 5 : 4) : s < 0 ? 0 : s < 3.2 ? 1 : s > beats.roll ? 1 : s % 7 < 2.4 ? 4 : 0
    who.userData.animate(t, 0, act, 0)
    who.rotation.y = (shock ? clamp(s - beats.crash - .8, -1, 1) * .5 : 0) + .1 * Math.sin(t * .8)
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
