// Render the same pose, light and lens for each option. The result opens
// locally even if the browser has no WebGL or access to a network.
import {writeFileSync, mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import * as T from 'three'
import {prepare,draw,point,offset,rig} from './scene.mjs'
import {lens,load} from './game.mjs'
import {looks} from './looks.mjs'
const dir='test-results/v2/fitting'
mkdirSync(dir,{recursive:true})
const w=864,h=1080,frame=Buffer.alloc(w*h*4)
const base=point(877.42,1228)
await prepare({center:base,range:105,size:18,amber:.25,haze:.0026,light:[-.45,.38,.86],day:.97,gain:1.12})
const random=Math.random
for(let i=0;i<6;i++){
 const {head}=await load(i)
 for(const [k,opts] of looks(i).entries()){
  // Use the same idle seed across clothing changes.
  let seed=1834+i
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const stage=new T.Group(),student=rig(i,0,opts)
  stage.add(student.root)
  student.model.userData.glad=true
  const height=head.eye[1]
  lens.fromArray(offset(base,0,height,1.6))
  for(let j=0;j<42;j++)student.animate(.8+j/24,base,0)
  const hero=student.model.children.find(m=>m.userData.person)
  // Hold for open eyes if an idle blink lands on the shutter.
  for(let j=42;j<49 && hero.morphTargetInfluences[0]>.02;j++)student.animate(.8+j/24,base,0)
  const forward=new T.Vector3()
  student.model.userData.bones.head.getWorldDirection(forward)
  const turn=-Math.atan2(forward.x,forward.z)+[.12,-.16,.06,-.17,.12,-.11][i]
  student.root.rotation.y=turn
  for(const [view,offsetY,dist,fov] of [['head',height-.157,1.5,32],['body',head.top*.5,3.68,33]]){
   const eye=offset(base,0,view==='head'?height:1.15,dist)
   draw({eye,aim:offset(base,0,offsetY,.05),at:4.2,dof:view==='head'?9:5,depth:dist-.13,fov},stage,w,h,frame)
   const out=spawnSync('ffmpeg',['-nostdin','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',w+'x'+h,'-i','-','-vf','scale=688:860:flags=lanczos','-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','-'],{input:frame})
   if(out.status)throw Error(out.stderr)
   writeFileSync(dir+'/'+i+'-'+k+'-'+view+'.jpg',out.stdout)
  }
 }
 console.log('Rendered all six views for student',i+1)
}
Math.random=random
