// Each interval stays tied to a musical downbeat or to one of the deliberate comedy stops.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {edits} from './timeline.mjs'
import {existsSync} from 'node:fs'
const dir='test-results/premiere'
mkdirSync(dir,{recursive:true})
const save=(file,s)=>writeFileSync(dir+'/'+file,s)
const fps=24, bpm=146, beat=60/bpm
const lengths=[108,72,60,60,60,66,18,48,24,36,24,48,48,36,48,48,36,36,36,60,48,36,36,36,24,48,48,48,48,48,48,72,24,36,36,48,48,36,36,96,144,36,108]
let original=0
const base=edits.trailer.split(' ').map((clip,i)=>{
 const frame=original,frames=lengths[i]
 original+=frames
 return {clip,frame,frames}
})
if(existsSync(dir+'/trailer.json'))assert.deepEqual(JSON.parse(readFileSync(dir+'/trailer.json','utf8')).map(({clip,frame,frames})=>({clip,frame,frames})),base)
const F=t=>Math.round(t*fps)
const drum=(at,n)=>F(at+n*beat)
const offsets={
 oldmain:[7.5,-7],
 speed:[18.5,0],late:[18.5,5],grid:[18.5,7],whiskers:[18.5,11],crash:[18.5,13],
 fpv:[18.5,18],glide:[18.5,23],mu:[18.5,27],books:[18.5,32],read:[18.5,36],
 sports:[18.5,40],cross:[18.5,44],stadium:[18.5,48],water:[18.5,53],gammage:[18.5,58],
 downtown:[18.5,62],neon:[18.5,66],party:[18.5,69],frat:[18.5,72],gym:[18.5,77],
 study:[18.5,81],scoot:[18.5,86],club:[18.5,91],moon:[18.5,96],
 president:[63,-8],disaster:[63,0],explore:[63,2],race:[63,6],friends:[63,10],
 flop:[63,15],chase:[63,20],jump:[63,24],lookout:[63,28],
 'title-landscape':[78,0]
}
const cuts=base.map(({clip,frame,frames})=>{
 const spec=offsets[clip],start=spec?drum(...spec):frame
 return {clip,originalFrame:frame,originalLength:frames,frame:start,start:start/fps,
 ...(spec?{anchor:spec[0],beat:spec[1],msFromBeat:+((start/fps-spec[0]-spec[1]*beat)*1000).toFixed(3)}:{})}
})
const C=Object.fromEntries(cuts.map(c=>[c.clip,c]))
for(const [i,cut] of cuts.entries()){
 cut.frames=(cuts[i+1]?.frame??2160)-cut.frame
 cut.length=cut.frames/fps
 assert(cut.frames>0 && Math.abs(cut.frames-cut.originalLength)<=12,JSON.stringify(cut))
}
assert.equal(cuts.length,43)
assert.equal(cuts.reduce((n,c)=>n+c.frames,0),2160)
save('student.json',JSON.stringify(cuts,null,2)+'\n')
// Speaker, body, optional second line, presentation and time span in frames.
const messages=[
 [drum(7.5,-16),C.oldmain.frame,'roommate','where are u'],
 [drum(7.5,-12),C.oldmain.frame,'me','on campus'],
 [C.oldmain.frame,180,'roommate','give me a landmark'],
 [drum(7.5,-4),180,'me','i’m by the palm tree'],
 [240,300,'me','the tall one'],
 [300,350,'roommate','i’m praying for u'],
 [408,444,'payment','God requested $1.00','Scooter unlock'],
 [C.glide.frame, C.books.frame,'roommate','did u pass the MU?'],
 [drum(18.5,28),C.books.frame,'me','yeah'],
 [C.books.frame,C.sports.frame,'roommate','hayden?'],
 [C.read.frame,C.sports.frame,'me','yeah'],
 [C.stadium.frame,C.gammage.frame,'roommate','the stadium???'],
 [C.water.frame,C.gammage.frame,'me','bro i hit the ocean'],
 [C.downtown.frame,C.party.frame,'roommate','how far are u'],
 [C.neon.frame,C.party.frame,'roommate','WHY IS IT DARK'],
 [C.lookout.frame+2,1865,'me','i can see all of tempe'],
 [1824,1865,'roommate','can u see ur schedule']
]
save('messages.json',JSON.stringify(messages.map(row=>row[0]))+'\n')
const roster=[
 ['frat','THE FRAT LEGEND','“i know a guy”','the guy is his dad'],
 ['gym','THE GYM MOGGER','315 bench','0.8 GPA'],
 ['study','THE STUDY GREMLIN','“i’m so cooked”','got a 104'],
 ['scoot','THE SCOOTER MENACE','hits you','says “you’re good”'],
 ['club','THE CLUB PRESIDENT','you made eye contact','you’re treasurer now'],
 ['moon','THE MOONWALK GUY','“My major? Floor.”','']
].map(([id,role,line,end])=>[C[id].frame,C[id].frame+C[id].frames,role,line,end])
const jokes=[
 [C.whiskers.frame,C.crash.frame,'aside','my academic advisor'],
 [C.fpv.frame,C.glide.frame,'sign','WALK ONLY ZONE'],
 [C.president.frame+2,C.disaster.frame-1,'president','A few words on pedestrian safety…'],
 [C.friends.frame, C.flop.frame,'gain','made friends','+200 AURA'],
 [C.flop.frame,C.chase.frame,'loss','ate shit in front of them','−150 AURA'],
 [2016,2052,'student','bro where’s my class?'],
 [2052,2078,'friend','which building?'],
 [2078,2123,'student','it says polytechnic']
]
const time=n=>new Date(Math.round(n*1000/24)).toISOString().slice(11,23).replace('.',',')
const script=[...messages,...roster,...jokes].sort((a,b)=>a[0]-b[0])
const quote=v=>'"'+String(v).replaceAll('"','""')+'"'
const csv=[['Speaker / graphic','In (seconds)','Out (seconds)','Text','Follow-up'],...script.map(([a,b,w,s,l])=>[w,(a/24).toFixed(3),(b/24).toFixed(3),s,l||''])]
save('student.csv',csv.map(a=>a.map(quote).join(',')).join('\n')+'\n')
const srt=script.map(([a,b,w,s,l],i)=>{
 const stamp=roster.some(row=>row[2]===w)?w+'\n':''
 return (i+1)+'\n'+time(a)+' --> '+time(Math.min(b,script[i+1]?.[0]??2160))+'\n'+stamp+s+(l?'\n'+l:'')+'\n'
}).join('\n')
save('student.srt',srt)
const table=rows=>rows.map(row=>'{'+row.map(x=>JSON.stringify(x)).join(',')+'}').join(',\n')
save('student.h',[
 'struct Edit { int from, length, start, duration; };',
 'static const Edit reel[]={'+table(cuts.map(c=>[c.originalFrame,c.originalLength,c.frame,c.frames]))+'};',
 'struct Copy { int from, to; const char *who, *line, *tail=""; };',
 ...Object.entries({messages,roster,jokes}).map(([name,rows])=>'static const Copy '+name+'[]={'+table(rows)+'};')
].join('\n')+'\n')
console.log('Student cut',cuts.length,'shots',script.length,'cues',bpm,'bpm')
