import {chapterIndex} from '../client/core/story.js'
// A high-entropy, HttpOnly browser cookie identifies a returning anonymous guest. The server signs
// it, so nobody can make up a guest. Only its digest is used as a database key. No credential ever
// enters a snapshot.
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {writer} from './writer.js'
import {address} from './address.js'
import {closet} from '../client/core/community.js'
import {restore} from '../client/core/bucket.js'
import {restoreAura,saveAura} from '../client/core/aura.js'

// SECRET, or a key made once and kept beside the saves. Until either is set, cookies last one run.
let secret=process.env.SECRET||randomBytes(32).toString('hex')
export function useSecret(dir){
 if(process.env.SECRET)return void(secret=process.env.SECRET)
 const file=resolve(dir,'secret')
 try{
  mkdirSync(dir,{recursive:true})
  writeFileSync(file,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'})
 }catch(err){if(err.code!=='EEXIST')return void console.warn('Guest key not saved',err.code)}
 const kept=readFileSync(file,'utf8').trim()
 if(kept.length<32)throw Error('The guest key in '+file+' is damaged. Delete it to make a new one.')
 secret=kept
}
const digest=token=>createHash('sha256').update(token).digest('hex')
const sign=token=>createHmac('sha256',secret).update(token).digest('base64url')
// A stable nickname for an address, so files never hold the address itself.
export const tag=text=>createHmac('sha256',secret).update('address:'+text).digest('base64url').slice(0,16)
const cookies=(req,rule)=>rule.exec(req.headers?.cookie || '')
export function visitor(req){
 const match=cookies(req,/(?:^|;\s*)tempe_guest=([a-f0-9]{64})\.([\w-]{43})(?:;|$)/)
 return match&&timingSafeEqual(Buffer.from(match[2]),Buffer.from(sign(match[1])))?digest(match[1]):null
}
// New guests per address per hour. A dorm shares an address, so this is generous.
const HOUR=3600000,fresh=new Map()
function welcome(who,now){
 const most=Number(process.env.GUESTS_PER_ADDRESS)||60
 let n=fresh.get(who)
 if(!n||now-n.since>HOUR){
  if(fresh.size>5000)for(const [k,v] of fresh)if(now-v.since>HOUR||fresh.size>10000)fresh.delete(k)
  fresh.set(who,n={since:now,count:0})
 }
 return ++n.count<=most
}
export function issue(req,res,book,now=Date.now()){
 if(visitor(req))return
 // A save from before cookies were signed moves over: its holder gets the same token back, signed,
 // and the unsigned form stops working once the signed one has been used.
 const old=cookies(req,/(?:^|;\s*)tempe_guest=([a-f0-9]{64})(?:;|$)/)?.[1]
 let token=old&&book?.unsigned(digest(old))?old:null
 if(!token){
  if(!welcome(address(req),now))return
  token=randomBytes(32).toString('hex')
 }
 const secure=req.socket?.encrypted||req.headers?.['x-forwarded-proto']==='https'||process.env.NODE_ENV==='production'
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Set-Cookie','tempe_guest='+token+'.'+sign(token)+'; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly'+(secure?'; Secure':''))
}
// Saves untouched for this long are dropped. The cookie itself lasts a year.
const KEEP=400,DAY=86400000
export function profiles(dir,{max=Number(process.env.MAX_GUESTS)||20000,clock=Date.now}={}){
 const file=resolve(dir,'guests.json'),active=new Map(),today=()=>Math.floor(clock()/DAY)
 let db=new Map()
 try{db=new Map(JSON.parse(readFileSync(file,'utf8')))}catch(err){if(err.code!=='ENOENT')throw err}
 // Each guest is turned into text once and reused, so saving stays quick with thousands of them.
 const rows=new Map()
 const row=([id,data])=>{let text=rows.get(id);if(!text)rows.set(id,text=JSON.stringify([id,data]));return text}
 const out=writer(file,()=>'['+Array.from(db,row).join(',')+']')
 const forget=id=>{db.delete(id);rows.delete(id);out.touch()}
 for(const [id,data] of db){
  if(data.seen===undefined)data.seen=today()
  else if(today()-data.seen>KEEP)forget(id)
 }
 // Over the limit, the ones who have been away longest go, guests with no progress first.
 function trim(){
  if(db.size<=max)return
  const worth=d=>(d.score||d.chapter||d.owned?.length?1e6:0)+d.seen
  const spare=[...db].filter(([id])=>!active.has(id)).sort((a,b)=>worth(a[1])-worth(b[1]))
  for(const [id] of spare.slice(0,db.size-Math.floor(max*0.95)))forget(id)
 }
 const saved=p=>({...values(p),list:structuredClone(p.list),auraLog:saveAura(p)})
 const values=p=>Object.fromEntries(['chapter','look','cash','gpa','score','aura','owned',...Object.keys(closet)].map(k=>[k,p[k]]))
 function commit(id,p){
   const old=db.get(id),data={...saved(p),seen:today(),signed:old?.signed}
   if(old&&row([id,old])===JSON.stringify([id,data]))return
   db.set(id,data);rows.delete(id);out.touch()
   if(!old)trim()
 }
 const commitAll=()=>{for(const [id,p] of active)commit(id,p)}
 return {
   // True for a save made before cookies were signed whose owner has not come back since.
   unsigned:id=>db.has(id)&&!db.get(id).signed,
   attach(id,p){
    if(!id||active.has(id))return false
    const prev=db.get(id)
    if(prev){
      const {look,cash,gpa,score,owned}=prev
      Object.assign(p,{cash,gpa,score,owned,chapter:chapterIndex(prev.chapter),list:restore(prev.list)})
      restoreAura(p,prev.aura,prev.auraLog)
      if(look===p.look)for(const k of Object.keys(closet))if(Number.isInteger(prev[k]))p[k]=prev[k]
      if(!prev.signed){prev.signed=1;rows.delete(id);out.touch()}
    }
    active.set(id,p)
    return true
   },
   release(id,p){
     if(active.get(id)!==p)return
     commit(id,p);active.delete(id)
   },
   persist(){commitAll();return out.save()},
   flush(){commitAll();out.flush()}
 }
}
