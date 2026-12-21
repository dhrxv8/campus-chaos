// Loopback-only QA server. Production never serves these routes.
import { createServer } from 'node:http'
import { respond } from '../server/static.js'
import { serve } from '../server/socket.js'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const port=3211,origin='http://localhost:'+port
process.env.DATA_DIR='./test-results/profiles'
const root=resolve('test-results')
mkdirSync(root,{recursive:true})
const http=createServer(async(req,res)=>{
 if(req.headers.host!=='localhost:'+port){res.writeHead(403);return res.end()}
 const url=new URL(req.url,origin)
 if(req.method==='GET'&&url.pathname==='/review'){
  res.setHeader('Content-Type','text/html')
  res.setHeader('Permissions-Policy','microphone=(), camera=()')
  return res.end(readFileSync('tests/review.html'))
 }
 if(req.method==='POST'&&req.headers.origin===origin&&/^\/(before|after|low|high|medium)-(palm|hayden|mu|main|walk)\.(jpg|json)$/.test(url.pathname)){
   const chunks=[]
   let n=0
   for await(const chunk of req){
     n+=chunk.length
     if(n>3600000){res.writeHead(413);return res.end()}
     chunks.push(chunk)
   }
   const data=Buffer.concat(chunks)
   if(url.pathname.endsWith('.jpg')?data[0]!==255||data[1]!==216:data[0]!==123){res.writeHead(400);return res.end()}
   writeFileSync(resolve(root,url.pathname.slice(1)),data)
   return res.end('Saved')
 }
 return respond(req,res)
})
serve(http)
http.listen(port,'127.0.0.1',()=>console.log('Graphics and voice review at '+origin+'/review'))
