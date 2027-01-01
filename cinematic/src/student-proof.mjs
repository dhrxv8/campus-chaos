import {readFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const d='test-results/premiere'
const shots=JSON.parse(readFileSync(d+'/student.json')),samples=process.argv.slice(2).map(Number)
const render=(program,args,input)=>{
 const result=spawnSync(program,args,{input,maxBuffer:24*1024*1024})
 if(result.status)throw Error(result.stderr)
 return result.stdout
}
mkdirSync(d+'/student-frames',{recursive:true})
const ff=(args,input)=>render('ffmpeg',['-v','error','-y','-nostdin','-threads','2',...args],input)
const raw=['-f','rawvideo','-pix_fmt','bgra']
for(let t of samples){
 let frame=Math.round(t*24),cut=shots.find(k=>k.frame<=frame&&frame<k.frame+k.frames)
 let i=Math.round((frame-cut.frame)*(cut.originalLength-1)/(cut.frames-1))
 const b=ff(['-ss',String(i/24),'-i',d+'/rushes/'+cut.clip+'.mp4','-an','-frames:v','1',...raw,'pipe:1'])
 const pixels=render(d+'/overlay',['proof',String(frame)],b)
 ff([...raw,'-s','1920x1080','-i','pipe:0','-vf','scale=820:-2','-frames:v','1','-q:v','2',d+'/student-frames/'+t+'.jpg'],pixels)
}
