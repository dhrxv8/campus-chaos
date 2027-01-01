// Actual animated game geometry at a shared camera distance, with the
// cinematic lighting pass. No retouching or portrait stand-ins.
import { mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import * as T from 'three'
import {prepare,draw,point,offset,rig} from './scene.mjs'
import {lens} from './game.mjs'
const dir='test-results/v2/cast'
mkdirSync(dir,{recursive:true})
const w=1152,h=1080,frame=Buffer.alloc(w*h*4)
const base=point(877.42,1228)
await prepare({center:base,range:105,size:18,amber:.25,haze:.0026,light:[-.45,.38,.86],day:.97,gain:1.14})
const panels=[]
for(const i of [0,1,2,3,4,5]){
 const stage=new T.Group(),student=rig(i)
 stage.add(student.root)
 student.model.userData.glad=true
 const height=[1.685,1.761,1.719,1.514,1.594,1.567][i], turn=[-.19,-.22,-.3,.14,-.15,.04][i]
 const aim=offset(base,0,height-.177,.04),eye=offset(base,.04,height-.005,1.55)
 lens.fromArray(eye)
 for(let j=0;j<38;j++)student.animate(.34+j/24,base,turn)
 draw({eye,aim,at:4.2,dof:9,depth:1.42,fov:33},stage,w,h,frame)
 panels.push(Buffer.from(frame))
}
const res=spawnSync('ffmpeg',['-nostdin','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgra','-s',w+'x'+h,'-framerate','24','-i','-','-vf','scale=768:720:flags=lanczos,tile=3x2:padding=5:color=0x170e11','-q:v','2','-frames:v','1','cinematic/exports/CAMPUS-CHAOS-Cast.jpg'],{input:Buffer.concat(panels)})
if(res.status) throw Error(res.stderr)
