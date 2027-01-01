// Whole beats at 146 BPM, rounded once on the absolute 24 fps timeline.
// Column 3 is an optional frame within the original take, not a time stretch.
import { mkdirSync, writeFileSync } from 'node:fs'
const dir='test-results/v2'
mkdirSync(dir,{recursive:true})
const cuts=[
 [0,'morning',19],[5,'oldmain',14],[9,'wake'],[13,'laces',12],
 [16,'strike',17],[20,'new'],[21,'speed'],[25,'pass',4],[29,'board',6],
 [32,'fpv',0],[34,'whiskers',3],[36,'race',1],[39,'glide',3],[42,'pursuit'],
 [46,'grid',2],[49,'stadium',12],[52,'books',3],[54,'study',5],[58,'frat',3],
 [61,'gym',3],[64,'club',3],[67,'moon',1],[70,'friends',4],[74,'flop',4],
 [78,'disaster',0],[80,'chase',1],[83,'downtown',3],[85,'party'],[87,'jump',2],
 [90,'lookout',15],[94,'panic'],[97,'silence',15],[104,'title-landscape']
]
const frame=n=>Math.round(n*24*60/146)
const list=cuts.map(([beat,clip,trim=0],i)=>{
 const at=frame(beat),end=frame(cuts[i+1]?.[0]??118)
 return {clip,beat,frame:at,start:at/24,frames:end-at,trim}
})
writeFileSync(dir+'/first.json',JSON.stringify(list,null,2)+'\n')
console.log('Frames',frame(118), 'Length',frame(118)/24,'seconds')
