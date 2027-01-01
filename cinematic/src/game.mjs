import './adapter.mjs'
import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import * as T from 'three'
const root=process.env.GAME_ROOT|| (existsSync('worktrees/game/client/three/campus.js')?'worktrees/game':'.')
export const asset=p=>import(pathToFileURL(resolve(root,'client',p+'.js')))
export const {buildCampus,elevation}=await asset('three/campus')
export const {sites,readingTables}=await asset('core/world')
export const {views}=await asset('three/tour')
export const {cast}=await import('../../client/core/story.js')
export const {person,load,lens}=await import('../../client/three/people.js')
export const {vehicle}=await asset('three/vehicles')
export const {opening}=await import('../../client/three/opening.js')
export const {readingRoom}=await asset('three/reading-room')
export const geo=await asset('three/geometry')
export const scene=new T.Scene()
export const campus=buildCampus(scene)
await Promise.all(Array.from({length:7},(_,i)=>load(i)))
scene.updateMatrixWorld(true)
if(process.env.PROBE){
 let count=0,inst=0,tris=0,n=0,geos=new Set()
 scene.traverseVisible(o=>{if(o.isMesh){count++;geos.add(o.geometry);n+=o.geometry.attributes.position.count;inst+=o.count||0;tris+=(o.count||1)*(o.geometry.index?.count||o.geometry.attributes.position.count)/3}})
 console.log(count,inst,tris,n,geos.size,process.memoryUsage(),views,readingTables?.slice(0,4))
}
