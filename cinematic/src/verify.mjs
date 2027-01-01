// No player or audio output. Decode both streams fully, check timestamps and analyze sound digitally.
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import assert from 'node:assert/strict'
import {labels,durations} from './timeline.mjs'
const dir='test-results/premiere',folder='cinematic/exports'
mkdirSync(dir,{recursive:true})
const modes=process.argv.slice(2)
if(!modes.length) {
 modes.push('trailer','clean','intro','logo','teaser')
 if(existsSync(folder+'/CAMPUS-CHAOS-Reveal-UHD.mp4'))modes.push('uhd')
 if(existsSync(folder+'/CAMPUS-CHAOS-Student-Cut.mp4'))modes.push('student')
 if(existsSync(folder+'/CAMPUS-CHAOS-Student-Cut-UHD.mp4'))modes.push('student4k')
 if(existsSync(folder+'/CAMPUS-CHAOS-Preview.mp4'))modes.push('preview')
}
async function digest(file){
 const h=createHash('sha256')
 for await(const b of createReadStream(file))h.update(b)
 return h.digest('hex')
}
for(const mode of modes){
 const label=mode==='uhd'?'Reveal-UHD':mode==='preview'?'Preview':labels[mode]
 const seconds=['uhd','preview'].includes(mode)?durations.trailer:durations[mode]
 const file=mode==='clean'?'client/assets/arrival.mp4':folder+'/CAMPUS-CHAOS-'+label+'.mp4'
 const probe=(args)=>JSON.parse(execFileSync('ffprobe',['-v','error',...args,'-of','json',file],{maxBuffer:4*1024*1024}))
 const {streams,format}=probe(['-show_streams','-show_format'])
 const [v,a]=streams
 const [w,h]=mode==='logo'||mode==='uhd'||mode==='student4k'?[3840,2160]:mode==='teaser'?[1080,1920]:mode==='preview'?[1280,720]:[1920,1080]
 assert.deepEqual([v.width,v.height,v.codec_name,v.pix_fmt,v.avg_frame_rate,Number(v.nb_frames)],[w,h,'h264','yuv420p','24/1',24*seconds])
 assert.deepEqual([a.codec_name,a.sample_rate,a.channels],['aac','48000',2])
 assert(Math.abs(+v.duration-seconds)<.001)
 assert(Math.abs(+a.duration-seconds)<.024)
 const pts=probe(['-select_streams','v:0','-show_packets','-show_entries','packet=pts_time']).packets.map(p=>Number(p.pts_time)).sort((a,b)=>a-b)
 assert.equal(pts.length,seconds*24)
 for (const [i,t] of pts.entries()) assert(Math.abs(t-i/24)<.00001,'Frame '+i+' off grid at '+t)
 const filter='scale=288:-2:flags=area,blackdetect=d=0.10:pix_th=0.07,freezedetect=n=-50dB:d=0.75'
 const result=spawnSync('ffmpeg',['-nostdin','-xerror','-nostats','-hide_banner','-v','info','-threads','3','-i',file,'-map','0:v:0','-map','0:a:0','-filter_threads','2','-vf',filter,'-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{stdio:['ignore','ignore','pipe'],encoding:'utf8'})
 assert.equal(result.status,0,result.stderr.slice(-600))
 const report=result.stderr
 const lufs=Number(report.match(/I:\s*(-?[\d.]+) LUFS/)?.[1])
 const peak=Number(report.match(/Peak:\s*(-?[\d.]+) dBFS/)?.[1])
 const flags=report.split('\n').filter(l=>l.includes('black_start')||l.includes('freeze_')).map(l=>l.slice(l.lastIndexOf(']')+2))
 assert(Number.isFinite(lufs)&&lufs>-22&&peak<=0,'Out-of-range audio level '+lufs+' / '+peak)
 const info={file,lufs,truePeak:peak,flags,seconds,width:w,height:h,frames:pts.length,fps:24,codec:v.codec_name,audio:a.codec_name,rate:Number(a.sample_rate),channels:a.channels,audioDuration:+a.duration,bytes:Number(format.size),sha256:await digest(file)}
 writeFileSync(dir+'/'+mode+'-verified.json',JSON.stringify(info,null,2)+'\n')
 console.log(info.file,info.frames,'frames verified',lufs,peak,flags)
}
