import {spawn,spawnSync} from 'node:child_process'
import {mkdirSync,existsSync,renameSync} from 'node:fs'
import {once} from 'node:events'
import * as T from 'three'
import {lens} from './game.mjs'
import {prepare,draw} from './scene.mjs'
import {locations,takes} from './shots.mjs'
import {portrait} from './timeline.mjs'
const proof=process.env.PROOF==='1'
const vertical=process.env.VERTICAL==='1'
const w=Number(process.env.W||(vertical?(proof?360:1080):(proof?768:1920)))
const h=Math.round(w*(vertical?16/9:9/16))
if(w%2||h%2)throw Error('Width and height must both be even.')
const folder=process.env.FILM_DIR || 'test-results/premiere/'+(proof?'proof':'rushes')
mkdirSync(folder,{recursive:true})
let previous=''
const selection=process.argv.slice(2)
const filtered=(selection.length?selection:vertical?Object.keys(portrait):Object.keys(takes)).map(i=>takes[i])
const frames=Buffer.alloc(w*h*4)
for(const q of filtered){
 if(!q)throw Error('Unknown shot')
 const {id,site,setup}=q
 const out=folder+'/'+(vertical?'v-':'')+id
 const [startAt,length,vFov]=vertical?portrait[id]:[0,q.sec,null]
 const startFrame=Math.round(startAt*24),count=Math.round(length*24)
 if(startFrame+count>q.frames)throw Error('Trim exceeds shot length in '+id)
 if(!proof&&existsSync(out+'.mp4')&&!process.env.REDO)continue
 let start=performance.now(),tris=0
 if(previous!==site){tris=await prepare(locations[site]);previous=site}
 let stage=new T.Group(),shoot=await setup(stage)
 await new Promise(r=>setImmediate(r))
 let encoder
 const command=['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgra','-s',w+'x'+h,'-framerate','24','-i','-','-an']
 if(!proof)encoder=spawn('ffmpeg',[...command,'-c:v','libx264','-threads','3','-crf','14','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-vf','scale=out_color_matrix=bt709',out+'.tmp.mp4'],{stdio:['pipe','ignore','inherit']})
 const picks=[0,Math.floor(count*.47),count-1]
 lens.set(0,-1e4,0)
 for(let i=-8;i<startFrame+count;i++){
  const t=Math.max(0,i)/24,u=Math.max(0,i)/(q.frames-1)
  const spec=shoot(t,u,i);lens.fromArray(spec.eye)
  if(i<startFrame||proof&&!picks.includes(i-startFrame))continue
  if(vertical){
   spec.fov=vFov
   if(id==="disaster")spec.aim[0]+=u*.94
   if(id==="race")spec.aim[0]+=.235*(1-u)
  }
  draw({...spec,at:t+5},stage,w,h,frames)
  if(proof){
   const r=spawnSync('ffmpeg',[...command,'-q:v','2','-frames:v','1',out+'-'+picks.indexOf(i-startFrame)+'.jpg'],{input:frames})
   if(r.status!==0)throw Error(r.stderr)
  }else if(!encoder.stdin.write(Buffer.from(frames)))await once(encoder.stdin,'drain')
 }
 if(!proof){
  encoder.stdin.end()
  const [code]=await once(encoder,'close')
  if(code)throw Error('Encoding error on '+id)
  renameSync(out+'.tmp.mp4',out+'.mp4')
 }
 console.log(id,count,Math.round(tris/1000)+'k',((performance.now()-start)/1000).toFixed(2)+'s',Math.round(process.memoryUsage().rss/1048576)+'MiB')
}
