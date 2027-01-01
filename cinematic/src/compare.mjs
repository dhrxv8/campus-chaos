import {readFileSync,writeFileSync} from 'node:fs'
import {cast} from '../../client/core/story.js'
const image=(i,k,v)=>'data:image/jpeg;base64,'+readFileSync('test-results/v2/fitting/'+i+'-'+k+'-'+v+'.jpg').toString('base64')
const wardrobe=cast.map(({name,role},i)=>({
 name,role,photos:[0,1,2].map(k=>[image(i,k,'head'),image(i,k,'body')])
}))
const page=readFileSync('cinematic/src/compare.html','utf8')
writeFileSync('cinematic/exports/CAMPUS-CHAOS-Looks.html',page.replace('/*CAST*/[]',()=>JSON.stringify(wardrobe)))
