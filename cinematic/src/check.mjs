import {prepare,draw,point,rig,tile,offset} from './scene.mjs'
import {views} from './game.mjs'
import * as T from 'three'
import {writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const W=+(process.env.W||960),H=W*9/16,frame=Buffer.alloc(W*H*4)
let p=point(877.5,1232),group=new T.Group(),hero=rig(1)
group.add(hero.root)
for(let i=0;i<20;i++)hero.animate(1+i/24,p,.3,0,1,true)
const exportFrame=(i,opt)=>{
 console.time('render');draw({...opt,at:2},group,W,H,frame);console.timeEnd('render')
 spawnSync('ffmpeg',['-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',W+'x'+H,'-i','-','-frames:v','1','-y','test-results/premiere/scout'+i+'.jpg'],{input:frame})
}
for(const i of [1,0,2,3,4,5,7,9]){
 let v=views[i]
 console.time('setup');let n=await prepare({center:tile(v.target),range:[5,7].includes(i)?680:265,size:i===5?370:90,inside:i===3,day:i===9?.04:1,amber:.84,light:[.62,.48,-.27]});console.log(i,n);console.timeEnd('setup')
 exportFrame(i,{eye:tile(v.eye),aim:tile(v.target),fov:v.fov})
 if(i===1){
  exportFrame(11,{eye:offset(p,.56,1.45,2.37),aim:offset(p,0,1.44,0),fov:35,dof:6})
  for(let j=0;j<7;j++){console.time('fps');draw({eye:offset(p,.56,1.45,2.37),aim:offset(p,0,1.44,0),fov:35,dof:6},group,W,H,frame);console.timeEnd('fps')}
 }
}
