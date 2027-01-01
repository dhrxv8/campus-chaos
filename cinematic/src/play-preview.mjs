// Offline camera pass through the actual lobby and a local game simulation.
// Run with GAME_ROOT=. so that the campus comes from the playable checkout.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import * as T from 'three'
import {raw} from './adapter.mjs'
import {cast,lens} from './game.mjs'
import {prepare,draw,point,offset,rig} from './scene.mjs'
import {lobby} from '../../client/three/lobby.js'
import {release} from '../../client/three/geometry.js'
import {Game} from '../../client/core/game.js'
const W=1280,H=720,fps=24,frames=42
const dir='test-results/v2'
mkdirSync(dir,{recursive:true})
const buffer=Buffer.alloc(W*H*4),ctx=raw.canvas(buffer,W,H)
const encoder=spawn('ffmpeg',['-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','bgra','-s',W+'x'+H,'-framerate','24','-i','-','-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-c:v','libx264','-crf','16','-threads','3','-preset','veryfast','-movflags','+faststart',dir+'/play-preview.mp4'],{stdio:['pipe','ignore','inherit']})
const type=(x,y,size,text,color=0xfff7eaff,max=500)=>raw.draw(ctx,17,x,y,size,max,text,color,0)
const scene=new T.Group(),walk=lobby(scene),camera=new T.PerspectiveCamera(54,W/H,.055,390),focus=new T.Vector3()
const send=async()=>{
 type(20,699,13,'© OpenStreetMap contributors',0xfff7eade)
 if(!encoder.stdin.write(Buffer.from(buffer)))await once(encoder.stdin,'drain')
}
await prepare({center:point(801.35,1003),range:135,size:35,light:[.52,.45,-.76],amber:.4,day:.97,gain:1.03})
for(let f=-80;f<frames*6;f++){
 const t=10+f/fps,look=Math.max(0,Math.floor(f/frames))
 walk.frame(t,camera,focus,{look,chosen:true,playing:f%frames>=11,release})
 lens.copy(camera.position)
 if(f<0)continue
 draw({eye:camera.position.toArray(),aim:focus.toArray(),fov:54,at:t,depth:3.55,dof:3.4},scene,W,H,buffer)
 const x=735
 raw.draw(ctx,0,x-29,232,514,239,0x200d1ee8)
 raw.draw(ctx,0,x-29,232,6,239,0xffc448ff)
 type(x,273,17,'CAMPUS CHAOS     /     CAST     0'+(look+1)+'   OF   06',0xffc448ff)
 type(x,337,49,cast[look].name,0xfff5e4ff,445)
 type(x,381,25,cast[look].role,0xf4e4deff)
 type(x,433,20,cast[look].perk,0xffd379ff,446)
 await send()
 if(f%frames===0)console.log('Cast',look)
}
walk.clear(release)
const sim=new Game(()=>{})
const crew=[0,4,2,3,1,5].map((look,i)=>{
 const p=sim.add('preview'+i,{name:'Guest'+i,look})
 if(!i)sim.action(p,{t:'start',i:0})
 p.x += [0,-1,1,-.54,.53,1.35][i]
 p.y += [0,1.32,1.71,3.45,3.19,4.96][i]
 sim.action(p,{t:'input',x:0,y:1,run:true})
 const actor=rig(look)
 scene.add(actor.root)
 return {p,actor}
})
const me=crew[0].p
await prepare({center:point(me.x,me.y+8),range:170,size:49,light:[-.5,.58,-.7],amber:.35,day:.97,gain:1.08})
lens.set(0,-1e4,0)
for(let f=0;f<fps*5;f++){
 const t=f/fps
 sim.tick(1/fps)
 for(const {actor,p} of crew)actor.animate(10+t,point(p.x,p.y),0,Math.hypot(p.vx,p.vy))
 const target=point(me.x,me.y),eye=offset(target,-.347,1.18+4.42*Math.sin(.125),-4.42*Math.cos(.125))
 draw({eye,aim:offset(target,-.347,1.18,0),at:20+t,fov:56+1.38*Math.hypot(me.vx,me.vy)},scene,W,H,buffer)
 raw.draw(ctx,0,22,24,335,44,0x200d1edc)
 type(37,52,18,'PALM WALK    /    STORY PREVIEW',0xffd05aff)
 await send()
}
encoder.stdin.end()
const [code]=await once(encoder,'close')
if(code)throw Error('Video export failed')
console.log('Palm Walk finish',me.x,me.y)
