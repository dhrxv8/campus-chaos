import {raw} from './adapter.mjs'
import {scene,campus,readingRoom,person,cast,lens,elevation,vehicle,geo} from './game.mjs'
import * as T from 'three'
const room=new T.Scene()
readingRoom(room)
const fields=new WeakMap(), poses=new WeakMap(), channels=new WeakMap()
let images=new Map()
const floats=a=>new Float32Array(a)
const data=(a,n=3)=>{
 if(!a)return null
 if(a.array instanceof Float32Array&&a.itemSize===n)return a.array
 const b=new Float32Array(a.count*n)
 for(let i=0;i<a.count;i++)for(let j=0;j<n;j++)b[n*i+j]=a.getComponent(i,j)
 return b
}
function shape(o,moving){
 let g=o.geometry,m=o.material;if(!o.isMesh||m?.name==="screen"||!g?.attributes.position||Array.isArray(m)||!m.visible||m.opacity<(moving?.12:.36)||(!moving&&m.transparent&&!m.depthWrite))return
 if(!g.boundingSphere)g.computeBoundingSphere()
 const sphere=g.boundingSphere
 let fieldsOf=fields.get(g)
 if(!fieldsOf){
  const a=g.attributes,n=a.position.count
  const skin=a.skinIndex?new Float32Array(n*8):null,masks=a.tint?new Float32Array(n*3):null
  if(skin)for(let i=0;i<n;i++){
   for(let k=0;k<4;k++){
    skin[i*8+k]=a.skinIndex.getComponent(i,k);skin[i*8+k+4]=a.skinWeight.getComponent(i,k)
   }
   if(masks)masks.set([a.tint.getX(i),a.shade?.getX(i)??1,a.scalp?.getX(i)??0],3*i)
  }
  const targets=g.morphAttributes.position||[]
  const morph=targets.length?new Float32Array(targets.length*n*3):null
  targets.forEach((a,i)=>morph.set(data(a),i*n*3))
  fields.set(g,fieldsOf={n,pos:data(a.position),nor:data(a.normal),col:data(a.color),uv:data(a.uv,2),ix:g.index?Uint32Array.from(g.index.array):null,skin,masks,morph,targets})
 }
 const {n,pos,nor,col,uv,ix,skin,masks,morph,targets}=fieldsOf
 let id=0
 if(m.map?.image?.data&&uv){
  if(!images.has(m.map)){
   const {width:w,height:h,data:b}=m.map.image
   images.set(m.map,raw.texture(b,w,h,+!!m.map.flipY,+(m.map.wrapS===T.RepeatWrapping||m.map.wrapT===T.RepeatWrapping)))
  }
  id=images.get(m.map)
 }
 let rig=null,tint=null
 if(o.isSkinnedMesh){
  if(!poses.has(o.skeleton))poses.set(o.skeleton,0)
  o.skeleton.update();rig=o.skeleton.boneMatrices
  if(masks){
   if(!channels.has(m)){
    const shader={uniforms:{},vertexShader:'',fragmentShader:''}
    m.onBeforeCompile(shader)
    channels.set(m,shader.uniforms)
   }
   const {tints,brim,eyes,gaze}=channels.get(m)
   if(tints)tint=floats([...tints.value.flatMap(q=>q.toArray()),...brim.value.toArray(),...(eyes ? [...eyes.value.flatMap(q=>q.toArray()),...gaze.value.toArray()] : [])])
  }
 }
 const count=o.isInstancedMesh?o.count:1,matrices=new Float32Array(count*19)
 if(o.isInstancedMesh){
  const mat=new T.Matrix4(),color=new T.Color()
  for(let i=0;i<count;i++){
   o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);mat.toArray(matrices,19*i)
   if(o.instanceColor)o.getColorAt(i,color)
   color.toArray(matrices,19*i+16)
  }
 }else{ o.matrixWorld.toArray(matrices);matrices.set([1,1,1],16) }
 const flags=(channels.get(m)?.everyday?.value ? 2048 : 0)|(tint?.length===31?128:0)|(m.alphaTest>0||m.transparent?1:0)|(m.isMeshBasicMaterial||m.emissive?.getHex()&&m.emissiveIntensity>.3?2:0)|(o.isSkinnedMesh?4:0)|(m.name?.includes('facade ')?8:0)|
 (m.metalness>.28||/glass|pane|window|glaz/i.test(m.name)?16:0)|(m.name==='open water'?32:0)|(o.name==='USGS terrain'?64:0)
 raw.shape(floats([n,(ix?.length||n)/3,count,id,flags,+moving,...(m.color||new T.Color()).toArray(),...sphere.center.toArray(),sphere.radius,targets.length,...(o.morphTargetInfluences||[])]),
 matrices,pos,nor,m.vertexColors?col:null,uv,ix,skin,rig,morph,tint,masks)
}
export const tile=([x,y,z])=>[x*1.6,y*1.6,z*1.6]
export const point=(x,z,h=0)=>[x*1.6,elevation(x,z)*1.6+h,z*1.6]
export const offset=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
export const tween=(p,q,t)=>p.map((v,i)=>v+t*(q[i]-v))
export const rig=(look,mode=0,opts={})=>{
 const root=new T.Group(),model=person({look,...cast[look]?.style,...opts})
 if(mode)root.add(vehicle(mode,opts.col))
 model.position.y=[0,.23,.134,.07,-.016,0,0,0,0][mode]
 if(mode===2)model.rotation.y=1.17
 if(mode===3)model.position.z=-.216
 if(mode===4)model.position.x=-.336
 root.add(model)
 function animate(t,p,yaw=0,speed=0,emote=0,talk=false,lift=0,hands=''){
  root.position.fromArray(p);root.rotation.y=yaw;root.position.y+=lift
  model.userData.talking=talk;model.userData.animate(t,speed,emote,mode,false,lift,hands)
 }
 return {root,model,animate}
}
export async function prepare({center,light=[.5,.6,-.4],range=230,size=65,day=1,amber=.72,haze=.0025,gain=.94,inside=false}){
 images=new Map();const block=inside?room:scene
 if(!inside)for(let i=0;i<6;i++)campus.update(1,day,new T.Vector3(...center))
 await new Promise(r=>setImmediate(r))
 raw.reset(floats([...center,...light,range,size,day,amber,haze,gain]))
 block.updateMatrixWorld(true)
 block.traverseVisible(o=>shape(o,false))
 return raw.castShadow()
}
export function draw({eye,aim,fov=50,roll=0,at=0,dof=0,depth=0,flash=0,lamps=[]},moving,w,h,buffer){
 raw.reset();lens.fromArray(eye)
 moving?.updateMatrixWorld(true)
 moving?.traverseVisible(o=>shape(o,true))
 raw.render(floats([w,h,...eye,...aim,fov,roll,at,depth||Math.hypot(...eye.map((x,i)=>x-aim[i])),dof,flash]),buffer,floats(lamps.flat()),lamps.length)
}
