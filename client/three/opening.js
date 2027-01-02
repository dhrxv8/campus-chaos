import * as T from 'three'
import { group, box, ball, rod, cyl, sign, mesh, bake, release, unit, maroon, white, metal, gold } from './geometry.js'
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
    const shock = s > beats.crash - .6 && s < beats.roll
    who.userData.talking = s >= 0 && s < beats.end - .6
    who.userData.glad = shock ? 0 : 1
    // Wave, brag with open hands, clutch the face when the podium goes, then cheer them off.
    const act = shock ? (s > beats.crash + 3.6 ? 5 : 4) : s < 0 ? 0 : s < 3 ? 1 : s > beats.roll ? 1 : s % 7 < 2.4 ? 4 : 0
    who.userData.animate(t, 0, act, 0)
    // He admires the scooter while it parks, and watches it leave with his podium.
    const look = s > beats.scooter + .8 && s < beats.crash - 1 ? .55 : s > beats.crash + .2 && s < beats.crash + 1.9 ? -.65 : 0
    who.rotation.y = look + .1 * Math.sin(t * .8)
  }
}
// The game's own mark: a saguaro in sunglasses. A burst of rays on maroon belongs to the university.
function saguaro(parent,x,y,z,r){
  const limb=(u,v,w,h)=>{
    box(parent,x+u*r,y+v*r,z,w*r,h*r,.012,gold)
    for(const k of sides)cyl(parent,x+u*r,y+(v+k*h/2)*r,z,w*r/2,w*r/2,.012,gold,20).rotation.x=Math.PI/2
  }
  limb(0,-.06,.44,1.5)
  for(const k of sides){
    limb(k*.62,k<0?.24:.38,.28,k<0?.42:.5)
    box(parent,x+k*.38*r,y+(k<0?-.04:.06)*r,z,.62*r,.24*r,.012,gold)
  }
  for(const k of sides)box(parent,x+k*.13*r,y+.44*r,z+.008,.22*r,.17*r,.008,0x2a0d16)
  box(parent,x,y+.5*r,z+.008,.5*r,.05*r,.008,0x2a0d16)
}
// The stage stands at the foot of Old Main's stair. It stays well clear of the fountain, which is
// six metres in front of it, so no camera ever has to stand in the water.
export const stageAt={x:sites.main.x+.45,z:sites.main.y-2.9}
// Where Sterling's face is, in the stage's metres. The cameras aim from it and the tests look for it.
export const face={x:0,y:1.92,z:0}
const PARK=2.15
// The first thing a new arrival sees: the scooter going past with the podium, and the president on foot
// behind it. It is scenery on this screen only, so nobody is spawned and nothing gets in the way.
export function runaway(scene) {
  const root=group(scene), cart=group(root), podium=group(cart,0,0,-1.25)
  box(podium,0,.62,0,.5,1.1,.7,0x602833)
  box(podium,0,1.2,0,.66,.09,.86,0x401c26)
  sign(podium,'CAMPUS CHAOS',.26,.72,0,.62,.17,'#781432','#ffcc38').rotation.y=Math.PI/2
  sign(podium,'CAMPUS CHAOS',-.26,.72,0,.62,.17,'#781432','#ffcc38').rotation.y=-Math.PI/2
  cart.add(vehicle(1,gold))
  const status=group(cart,0,1.55,0)
  for(const k of sides)sign(status,'SKILL ISSUE',.012*k,0,0,.9,.23,'#a8172f','#fff6e0').rotation.y=k*Math.PI/2
  const papers=Array.from({length:16},()=>box(root,0,0,0,.2,.006,.27,white))
  const max=group(root)
  let who, began, from
  if (typeof Image !== 'undefined') load(6).then(() => {
    if (!ready(6)) return
    who = person({ look: 6, skin: 6, hair: 8, hat: 0, pack: 4, extra: 0, features: 0, outfit: 0, shoes: 3, kind: 'president' })
    max.add(who)
  })
  // Points are metres across the view, a fixed way in front of where the player started.
  return (t, p, yaw, height) => {
    began ??= t
    from ??= { x: p.x*unit-Math.sin(yaw)*3.4, z: p.y*unit-Math.cos(yaw)*3.4, ax: Math.cos(yaw), az: -Math.sin(yaw) }
    const age=t-began
    const place=(o,across,lift=0)=>{
      const x=from.x+from.ax*across, z=from.z+from.az*across
      o.position.set(x,height(x/unit,z/unit)+lift,z)
    }
    place(cart,-10+age*4.6,Math.abs(Math.sin(t*17))*.03)
    cart.rotation.y=Math.atan2(from.ax,from.az)
    place(max,-14+age*3.9)
    max.rotation.y=cart.rotation.y
    who?.userData.animate(t,3.9,0,0)
    papers.forEach((o,i)=>{
      const left=age-i*.3, drop=Math.max(.02,1.5-left*left*.5)
      o.visible=left>0
      place(o,-11+i*.3*4.6+Math.sin(left*3+i)*.25,drop)
      o.rotation.set(drop>.03?left*3+i:0,i,drop>.03?Math.sin(left*5)*.8:0)
    })
    if (age < 8) return true
    release(root)
    scene.remove(root)
    return false
  }
}
export function opening(scene,height) {
  const root=group(scene), stage=group(root,0,.29,0)
  const {x,z}=stageAt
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
    saguaro(banner,0,2.37,.065,.3)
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
  saguaro(podium,0,.826,.222,.16)
  sign(podium,'CAMPUS',0,.535,.222,.649,.169,'#781432','#fff2d1')
  sign(podium,'CHAOS',0,.348,.222,.649,.177,'#781432','#ffcc38')
  for (const k of sides) {
    rod(podium,[k*.372,1.18,0],[k*.214,1.424,-.117],.012,metal)
    rod(podium,[k*.247,1.405,-.105],[k*.178,1.448,-.192],.035,0x13121a)
  }
  bake(podium)
  // The scooter wears its own status sign, so the joke reads with the sound off.
  const scooter=group(stage)
  scooter.add(vehicle(1,gold))
  scooter.rotation.y=-Math.PI/2
  const status=['SELF-DRIVING','UPDATING…','SKILL ISSUE'].map((text,i)=>{
    const o=group(scooter,0,1.38,0)
    o.rotation.y=Math.PI/2
    sign(o,text,0,0,0,.82,.21,i?'#a8172f':'#14503a','#fff6e0')
    return o
  })
  const confetti=Array.from({length:40},(_,i)=>box(stage,0,0,0,i%3?.146:.082,.004,i%3?.205:.093,i%3?white:gold))
  // One page of the master schedule finds him.
  const page=group(stage)
  box(page,0,0,0,.34,.008,.28,white)
  for(const j of [-1,0,1])box(page,0,.006,j*.07,.24,.002,.018,0x6c1d33)
  // A key light from the front. The morning sun is behind Old Main, which left his face in shade.
  const key=new T.PointLight(0xffe4c4,16,11,2)
  key.position.set(1.3,3.1,2.7)
  root.add(key)
  const eye=new T.Vector3(), aim=new T.Vector3()
  const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
  function frame(t,s,camera,focus){
    const poster=s<0, narrow=camera.aspect<1, impact=s-beats.crash, gag=s-beats.scooter
    const ride=Math.max(0,impact)
    // It rolls up politely, thinks about it, backs away to get a run-up, and goes.
    const park=ease(gag/1.7), back=ease((impact+1.7)/.9), charge=Math.max(0,impact+.8)
    let sx=4.3+(PARK-4.3)*park+back*1.15-charge*charge*2.2
    sx=Math.max(sx,-9)
    scooter.position.set(sx,.008,.932)
    scooter.rotation.z=back*(impact<-.8?.04*Math.sin(t*34):0)
    scooter.visible=gag>0 && impact<2.2
    const mood=impact>-1.9?(impact>-.6?2:1):0
    status.forEach((o,i)=>{o.visible=i===mood})
    const hit=Math.min(0,sx-.5)
    podium.position.x=impact>-.8?hit:0
    podium.rotation.z=Math.min(-hit*.4,.16)
    podium.position.y=Math.min(.09,-hit*.08)
    podium.visible=impact<2.2
    speak(t,s)
    for(const [i,sheet] of confetti.entries()){
      const age=impact-i*.014, speed=(i%8)*.35+2.14
      sheet.visible=age>0 && age<2.94
      if(!sheet.visible)continue
      const y=1.22+speed*age-2.36*age*age
      sheet.position.set((-.42+2*Math.cos(i*29))*age, Math.max(.01,y),.62+age*.58*Math.sin(i*11))
      sheet.rotation.set(y>0?age*(i%6):0,i+age*2,y>0?age*(i%7):0)
    }
    const drift=impact-1.8
    page.visible=drift>0
    const fall=ease(drift/2.4), left=1-fall
    page.position.set(.35*Math.sin(drift*4)*left,1.76+1.5*left,.07+.1*left)
    page.rotation.set(.42+.5*left*Math.sin(drift*5),.5,.16+.7*left*Math.cos(drift*4))
    // Shots. Each one keeps his face above the caption band.
    let subject='sterling'
    const u=(a,b)=>clamp((s-a)/(b-a),0,1)
    if(poster){
      const offset=narrow?0:-.44*camera.aspect
      eye.set(offset+.15*Math.sin(t*.4),1.9,narrow?3.98:3.4)
      aim.set(offset,1.5,0)
    }else if(s<beats.brag){
      // Crane in over the crowd that did not come.
      const k=ease(u(0,beats.brag))
      eye.set(1.5-1.2*k,2.5-.55*k,6.2-2*k)
      aim.set(0,1.55+.1*k,0)
    }else if(s<beats.campus){
      const k=u(beats.brag,beats.campus)
      eye.set(.75-.5*k,1.86,2.65-.35*k)
      aim.set(0,1.72,0)
    }else if(s<beats.scooter){
      const k=u(beats.campus,beats.scooter)
      eye.set(-1.5+.6*k,1.4,3.05-.3*k)
      aim.set(0,1.68,0)
    }else if(impact<-2.35){
      // Both of them in one frame: the president and the product.
      eye.set(1.1,1.75,5.5)
      aim.set(narrow?.9:.75,1.35,.3)
    }else if(impact<-1.5){
      // Insert: the scooter has a thought.
      subject='scooter'
      eye.set(PARK-.75,1.2,3.25)
      aim.set(narrow?PARK:PARK+.4,1,.93)
    }else if(impact<2.4){
      const k=ease((impact+.2)/1.2)
      eye.set(.5-.8*k,1.8,5.1)
      // A tall screen has to follow the scooter to keep it in the picture at all.
      aim.set(narrow?clamp(sx+.3,-.9,.9):.8-1.5*k,1.3,.3)
    }else if(s<beats.roll){
      // Hold on him, alone, wearing the schedule.
      const k=ease((s-beats.crash-2.4)/(beats.roll-beats.crash-2.4))
      eye.set(-.5+.3*k,1.98,2.5-.75*k)
      aim.set(0,1.76,0)
    }else{
      const k=ease(u(beats.roll,beats.end))
      eye.set(.2+.7*k,1.8+.9*k,2.9+2.7*k)
      aim.set(0,1.68-.1*k,0)
    }
    // A tall screen sees less to the sides, so it stands further back.
    if(narrow&&!poster){
      const more=subject==='scooter'?1.2:1.36
      eye.x=aim.x+(eye.x-aim.x)*more
      eye.z=aim.z+(eye.z-aim.z)*more
    }
    camera.position.copy(root.localToWorld(eye))
    focus.copy(root.localToWorld(aim))
    camera.lookAt(focus)
    return subject
  }
  return {root,frame,papers:[...confetti,page]}
}
