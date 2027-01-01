// Caption spotting list for the on-screen script, including optional speaker labels for recording.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { arrivalCues } from '../../client/arrival-cues.js'
import assert from 'node:assert/strict'
const src=readFileSync('cinematic/title/overlay.mm','utf8')
const timecode=(n)=>new Date(Math.round(n*1000)).toISOString().slice(11,23).replace('.',',')
const chapter=s=>src.split(' '+s+'[]={')[1].split('};')[0]
const cues=s=>[...chapter(s).matchAll(/\{([\d.]+),([\d.]+),"([^"]+)"\}/g)].map(m=>[+m[1],+m[2],m[3]])
const narrator=cues('dialogue').map(([a,b,line])=>[a,b,line,a===17||a===84||a===86.5?'Student':a===85.5?'Friend':'Narrator'])
const players=[...chapter('people').matchAll(/\{([\d.]+),([\d.]+),"([^"]+)","([^"]+)","([^"]+)"\}/g)].map(m=>[+m[1],+m[2],m[5],m[3]+' '+m[4]])
const story=[...narrator,...players].sort((x,y)=>x[0]-y[0])
assert.equal(story.length,20)
assert.deepEqual(cues('arrival'),arrivalCues)
mkdirSync('cinematic/exports',{recursive:true})
for(const [title,script] of [['Reveal',story],['Opening',arrivalCues]]){
 const srt=script.map(([a,b,text],i)=>(i+1)+'\n'+timecode(a)+' --> '+timecode(b)+'\n'+text+'\n').join('\n')
 writeFileSync('cinematic/exports/CAMPUS-CHAOS-'+title+'.srt',srt)
}
const quote=v=>'"'+String(v).replaceAll('"','""')+'"'
const lines=[['Edit','Speaker','In (seconds)','Out (seconds)','Text'],...story.map(([a,b,t,role])=>['Reveal',role,a,b,t]),...arrivalCues.map(([a,b,t])=>['Opening','Narrator',a,b,t])]
writeFileSync('cinematic/exports/Dialogue.csv',lines.map(row=>row.map(quote).join(',')).join('\n')+'\n')
