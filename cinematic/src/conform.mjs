// Resolve and verify the frame-accurate edit before ffmpeg reads any media.
import { readFileSync,writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { edits,durations } from './timeline.mjs'
const mode=process.argv[2]
const dir='test-results/premiere'
const cuts=edits[mode].split(' ')
let frames=0
const list=[],timeline=[]
for(const clip of cuts){
 const src='rushes/'+clip+'.mp4'
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=nb_frames,r_frame_rate,width,height','-of','json',dir+'/'+src])).streams[0]
 if(info.r_frame_rate!=='24/1'||info.width!==(mode==='teaser'?1080:1920)||info.height!==(mode==='teaser'?1920:1080))throw Error('Format mismatch in '+clip)
 const n=Number(info.nb_frames)
 if(!n)throw Error('Missing frames in '+clip)
 list.push("file '"+src+"'")
 timeline.push({clip,frame:frames,start:frames/24,length:n/24,frames:n})
 frames+=n
}
if(frames!==durations[mode]*24)throw Error(mode+' contains '+frames+' frames')
writeFileSync(dir+'/'+mode+'.ffconcat',['ffconcat version 1.0',...list,''].join('\n'))
writeFileSync(dir+'/'+mode+'.json',JSON.stringify(timeline,null,2)+'\n')
console.log(mode,frames,'frames,',frames/24,'seconds')
