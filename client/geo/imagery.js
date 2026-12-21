import * as T from 'three'
import {geo} from './tempe.js'
// Local tangent basis. WGS84 ellipsoid height = NAVD88 ground + GEOID18 separation.
export function earthMatrix(offset=0){
 const phi=(geo.north-geo.H/geo.dy/2)*Math.PI/180,lambda=(geo.west+geo.W/geo.dx/2)*Math.PI/180
 const sp=Math.sin(phi),cp=Math.cos(phi),sl=Math.sin(lambda),cl=Math.cos(lambda)
 const e2=.00669437999014,R=6378137/Math.sqrt(1-e2*sp*sp),h=355-29.757
 const anchor=new T.Vector3((R+h)*cp*cl,(R+h)*cp*sl,(R*(1-e2)+h)*sp)
 const east=new T.Vector3(-sl,cl,0),up=new T.Vector3(cp*cl,cp*sl,sp),south=new T.Vector3(sp*cl,sp*sl,-cp)
 return new T.Matrix4().set(...east.toArray(),geo.W*.8-east.dot(anchor),...up.toArray(),offset-up.dot(anchor),...south.toArray(),geo.H*.8-south.dot(anchor),0,0,0,1)
}
export function imagery(scene,camera,renderer){
 if(typeof location==='undefined'||!/^https?:$/.test(location.protocol)||new URLSearchParams(location.search).has('openmap'))return ()=>{}
 const badge=document.querySelector('#map-provider'),label=document.querySelector('#provider-source')
 let tiles,dead=false,started=0,failures=0,active=false
 function display(show){
   if(tiles)tiles.group.visible=show
   if(active===show)return
   active=show
   badge.hidden=!show
   document.body.classList.toggle('photo',show)
 }
 function stop(){
  dead=true;display(false)
  if(tiles){scene.remove(tiles.group);tiles.dispose();tiles=null}
 }
 async function setup(){
  const res=await fetch('/map-config',{cache:'no-store'})
  if(!res.ok)return
  const {key,offset}=await res.json()
  if(!key)return
  const src=new URL('./geo/stream.js',document.baseURI).href
  const [{stream}]=await Promise.all([import(src),badge.querySelector('img').decode()])
  tiles=stream(key)
  tiles.group.matrixAutoUpdate=false
  tiles.group.matrix.copy(earthMatrix(offset))
  tiles.group.matrixWorldNeedsUpdate=true
  tiles.setCamera(camera)
  tiles.group.visible=false
  scene.add(tiles.group)
  tiles.addEventListener('load-error',()=>{failures++})
  started=performance.now()
 }
 setup().catch(stop)
 return (outdoors,openCampus)=>{
   if(dead||!tiles)return
   if(!outdoors){display(false);return}
   try{
     camera.updateMatrixWorld()
     tiles.group.updateMatrixWorld(true)
     tiles.setResolutionFromRenderer(camera,renderer)
     tiles.update()
     const sources=tiles.getAttributions().filter(a=>a.type==='string'&&a.value).map(a=>a.value).join(' · ')
     const ready=!!sources&&Array.from(tiles.visibleTiles).some(t=>t.geometricError<12)
     if(failures>=3||(!ready&&performance.now()-started>30000)){stop();return}
     if(ready){started=performance.now();failures=0}
     if(label.textContent!==sources)label.textContent=sources
     display(ready)
     if(ready)openCampus.visible=false
   }catch{stop()}
 }
}
