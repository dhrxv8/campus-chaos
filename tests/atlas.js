// Fixed-camera screenshots of the map: node tests/atlas.js OUTPUT_DIR [name filter]
import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {respond} from '../server/static.js'
const out=process.argv[2]||'test-results/atlas',only=process.argv[3]&&new RegExp(process.argv[3])
mkdirSync(out,{recursive:true})
const server=createServer((q,r)=>q.url.startsWith('/atlas')?(r.setHeader('Content-Type','text/html'),r.end(readFileSync('tests/atlas.html'))):respond(q,r))
await new Promise(d=>server.listen(0,'127.0.0.1',d))
const shots=JSON.parse(readFileSync('tests/atlas-views.json','utf8')).filter(s=>!only||only.test(s.id))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio', '--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}})
 page.on('pageerror',e=>console.log('PAGE ERROR',e.message))
 page.on('console',m=>m.type()==='error'&&console.log('console',m.text()))
 await page.goto('http://127.0.0.1:'+server.address().port+'/atlas?openmap')
 await page.waitForFunction('window.ready',null,{timeout:60000})
 for(const s of shots){
  const info=await page.evaluate(s=>window.shoot(s),s.tour??{...s,still:process.env.FPS!=='1'})
  await page.screenshot({path:out+'/'+s.id+'.jpg',type:'jpeg',quality:88})
  console.log(s.id,JSON.stringify(info))
 }
}finally{await browser.close();server.close()}
