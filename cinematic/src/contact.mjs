/** Muted, full-duration diagnostic contact sheets. Each small frame keeps its aspect ratio. */
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
import {labels} from './timeline.mjs'
const dir='test-results/premiere'
mkdirSync(dir+'/qc',{recursive:true})
function sheet(file,name,picks,w,columns,rows){
 const select=picks.map(n=>'eq(n,'+n+')').join('+')
 execFileSync('ffmpeg',['-y','-hide_banner','-nostdin','-v','error','-threads','3','-i',file,'-an','-filter_threads','2',
  '-vf',"select='"+select+"',scale="+w+":-2:flags=area,tile="+columns+"x"+rows,'-fps_mode','passthrough','-q:v','3',dir+'/qc/'+name+'-%02d.jpg'])
}
const scans=process.argv.slice(2)
for(const mode of scans.length?scans:['trailer','intro','teaser','logo']){
 const label=labels[mode]
 const file=mode==='clean'?'client/assets/arrival.mp4':'cinematic/exports/CAMPUS-CHAOS-'+label+'.mp4'
 if(mode==='logo'){sheet(file,mode,[0,3,6,9,12,16,19,24,32,36,44,48,54,63,72,96,131,143],242,3,6);continue}
 const sequence=JSON.parse(readFileSync(dir+'/'+mode+'.json'))
 const anchors=sequence.flatMap(s=>[.2,.76].map(k=>s.frame+Math.floor(s.frames*k)))
 const vertical=mode==='teaser'
 sheet(file,mode+'-shots',anchors,vertical?154:250,vertical?5:4,vertical?4:6)
 const last=sequence.at(-1)
 const seconds=last.start+last.length
 const count=vertical?seconds*2:seconds, step=vertical?12:24
 const frames=Array.from({length:count},(_,i)=>Math.floor((i+.5)*step))
 sheet(file,mode+'-clock',frames,vertical?132:218,vertical?6:5,vertical?5:6)
 console.log(mode,anchors.length,'shot frames and',frames.length,'clock frames')
}
