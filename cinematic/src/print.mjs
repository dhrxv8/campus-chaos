// Conform both trailers and the opening. Prefer new takes, leaving all earlier
// masters and original camera negatives intact.
import { readFileSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { pipeline } from 'node:stream/promises'
import { edits } from './timeline.mjs'
const mode=process.argv[2], dir='test-results/v2', base='test-results/premiere'
const first=mode==='first', intro=mode==='clean'
if(!['clean','first','long'].includes(mode))throw Error('Expected first, long or clean')
const latest=new Set('morning campus swoop whiskers fpv mu books sports cross stadium water gammage downtown neon title-landscape'.split(' '))
const cut=first?JSON.parse(readFileSync(dir+'/first.json')):edits[intro?'clean':'trailer'].split(' ').map(clip=>({clip}))
const audio=intro?base+'/opening.wav':dir+'/'+mode+'.wav'
const output=intro?'client/assets/arrival.mp4':'cinematic/exports/CAMPUS-CHAOS-'+(first?'First-Period':'Student-Continuous')+'.mp4'
const name=intro?'Arrival':first?'First Period':'Student Cut • Continuous'
const source=clip=>((existsSync(dir+'/rushes/'+clip+'.mp4')||!latest.has(clip))?dir:base)+'/rushes/'+clip+'.mp4'
const frames=clip=>Number(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',clip]))
let total=0, ranges=[]
const list=cut.map(({clip,trim=0,frames:use})=>{
 const file=source(clip)
 if(!existsSync(file))throw Error('Missing '+file)
 const n=frames(file)
 if(!n||use+trim>n)throw Error('Too few frames in '+file)
 if(first)ranges.push('between(n,'+(total+trim)+','+(total+trim+use-1)+')')
 total+=n
 return "file '../"+file.slice('test-results/'.length)+"'"
})
const path=dir+'/'+mode+'.ffconcat'
writeFileSync(path,['ffconcat version 1.0',...list,''].join('\n'))
const count=first?cut.reduce((a,b)=>a+b.frames,0):intro?720:2160
if(!first && total!==count)throw Error('Unexpected duration: '+total)
const ff=['-nostdin','-hide_banner','-loglevel','error','-y','-threads','3']
const filter=(first?"select='"+ranges.join('+')+"',setpts=N/(24*TB),":'')+'gblur=sigma=.5:steps=1:planes=1,scale=in_color_matrix=bt709,format=bgra'
const decode=spawn('ffmpeg',[...ff,'-f','concat','-safe','0','-i',path,'-an','-vf',filter,'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','bgra','-threads','2','-'],{stdio:['ignore','pipe','inherit']})
const overlay=spawn(dir+'/overlay',[first?'first':intro?'clean':'student','0'],{stdio:['pipe','pipe','inherit']})
const tmp=dir+'/'+mode+'-export.mp4'
const encode=spawn('ffmpeg',[...ff,'-f','rawvideo','-pix_fmt','bgra','-s','1920x1080','-framerate','24','-i','-','-i',audio,'-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf',intro?'23':'17','-g','48','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-ar','48000','-b:a','288k','-movflags','+faststart','-metadata','title=Campus Chaos • '+name,'-metadata','comment=Game engine cinematic. Map © OpenStreetMap contributors.'+(intro?'':' Mo Bamba by Sheck Wes. Private review.'),'-progress',dir+'/'+mode+'.progress',tmp],{stdio:['pipe','ignore','inherit']})
const check=async p=>{const [code]=await once(p,'exit');if(code)throw Error(p.spawnfile+' failed: '+code)}
await Promise.all([check(decode),check(overlay),check(encode),pipeline(decode.stdout,overlay.stdin),pipeline(overlay.stdout,encode.stdin)])
if(frames(tmp)!==count)throw Error('Incomplete export')
renameSync(tmp,output)
console.log(output,count,'frames')
