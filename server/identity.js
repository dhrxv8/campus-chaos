import {chapterIndex} from '../client/core/story.js'
// A high-entropy, HttpOnly browser cookie identifies a returning anonymous guest.
// Only its digest is used as a database key. No credential ever enters a snapshot.
import {createHash,randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {resolve} from 'node:path'
import {closet} from '../client/core/community.js'
import {restore} from '../client/core/bucket.js'
import {restoreAura,saveAura} from '../client/core/aura.js'

export function visitor(req){
 const match=/(?:^|;\s*)tempe_guest=([a-f0-9]{64})(?:;|$)/.exec(req.headers?.cookie || '')
 return match?createHash('sha256').update(match[1]).digest('hex'):null
}
export function issue(req,res){
 if(visitor(req))return
 const secure=req.socket?.encrypted||req.headers?.['x-forwarded-proto']==='https'||process.env.NODE_ENV==='production'
 const token=randomBytes(32).toString('hex')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Set-Cookie','tempe_guest='+token+'; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly'+(secure?'; Secure':''))
}
export function profiles(dir){
 const file=resolve(dir,'guests.json'),active=new Map()
 let db=new Map(),dirty=false
 try{db=new Map(JSON.parse(readFileSync(file,'utf8')))}catch(err){if(err.code!=='ENOENT')throw err}
 const saved=p=>({...values(p),list:structuredClone(p.list),auraLog:saveAura(p)})
 const values=p=>Object.fromEntries(['chapter','look','cash','gpa','score','aura','owned',...Object.keys(closet)].map(k=>[k,p[k]]))
 function commit(id,p){
   const data=saved(p)
   if(JSON.stringify(data)!==JSON.stringify(db.get(id))){db.set(id,data);dirty=true}
 }
 return {
   attach(id,p){
    if(!id||active.has(id))return false
    const prev=db.get(id)
    if(prev){
      const {look,cash,gpa,score,owned}=prev
      Object.assign(p,{cash,gpa,score,owned,chapter:chapterIndex(prev.chapter),list:restore(prev.list)})
      restoreAura(p,prev.aura,prev.auraLog)
      if(look===p.look)for(const k of Object.keys(closet))if(Number.isInteger(prev[k]))p[k]=prev[k]
    }
    active.set(id,p)
    return true
   },
   release(id,p){
     if(active.get(id)!==p)return
     commit(id,p);active.delete(id)
   },
   flush(){
     for(const [id,p] of active)commit(id,p)
     if(!dirty)return
     try{
       mkdirSync(dir,{recursive:true})
       writeFileSync(file+'.tmp',JSON.stringify([...db]),{mode:0o600})
       renameSync(file+'.tmp',file);dirty=false
     }catch(err){console.warn('Guest persistence unavailable',err.code)}
   }
 }
}
