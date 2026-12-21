import * as T from 'three'
import {geo} from '../geo/tempe.js'
import {drawDistrict} from '../geo/cartography.js'
import {elevation} from '../geo/navigation.js'
import {texture} from './geometry.js'
import {rng} from '../core/config.js'
const size=64, steps=32
// Draw the most detailed paving close to the camera. Dispose tiles as the player travels.
export function terrain(root){
 const chunks=new Map()
 function patch(i,j,detail){
  const x=i*size,z=j*size
  const canvas=texture(detail,detail,c=>{
   const r=rng(i+177*j)
   c.save();c.scale(detail/size,detail/size);c.translate(-x,-z)
   drawDistrict(c,x,z,size,size)
   c.restore()
   if(detail>=512){
    for(let k=0;k<detail*14;k++){
      c.fillStyle=k%2?'#fff1d417':'#54250c14';c.fillRect(r()*detail,r()*detail,r()*2+.6,r()*2+.6)
    }
   }
  })
  canvas.anisotropy=8
  const plane=new T.PlaneGeometry(size,size,steps,steps).rotateX(-Math.PI/2)
  const a=plane.attributes.position
  for(let k=0;k<a.count;k++)a.setY(k,elevation(x+size/2+a.getX(k),z+size/2+a.getZ(k))-.018)
  plane.computeVertexNormals()
  const ground=new T.Mesh(plane,new T.MeshStandardMaterial({map:canvas,roughness:.93}))
  ground.position.set(x+size/2,0,z+size/2);ground.receiveShadow=true;ground.name='USGS terrain'
  root.add(ground)
  return {ground,detail}
 }
 let last=''
 return function refresh(x,z){
  const i=Math.floor(x/size),j=Math.floor(z/size)
  const key=i+j*100
  if(last===key)return
  last=key
  const want=new Map()
  for(let a=i-3;a<=i+3;a++)for(let b=j-3;b<=j+3;b++){
   if(a<0||b<0||a*size>geo.W||b*size>geo.H)continue
   const d=Math.max(Math.abs(a-i),Math.abs(b-j))
   want.set(a+b*100,[a,b,d===0?1024:d===1?512:128])
  }
  for(const [k,{ground,detail}] of chunks)if(want.get(k)?.[2]!==detail){
    ground.removeFromParent();ground.geometry.dispose();ground.material.map.dispose();ground.material.dispose();chunks.delete(k)
  }
  for(const [k,args] of want)if(!chunks.has(k))chunks.set(k,patch(...args))
 }
}

