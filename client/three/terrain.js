import {paving,dusk,groundKinds} from './surfaces.js'
import * as T from 'three'
import {geo} from '../geo/tempe.js'
import {drawDistrict} from '../geo/cartography.js'
import {elevation,lawn,court} from '../geo/navigation.js'
// The ground sheet has a point every two units, so it dips below the whole sunken court with room to
// spare. The court model draws the real floor, walls and the paving around its edge.
const sheet=(x,z)=>x>718.5&&x<737.5&&z>1150.5&&z<1171.5?lawn(x,z)-court.deep-1.2:elevation(x,z)
import {texture} from './geometry.js'
import {rng} from '../core/config.js'
const size=64, steps=32
// Draw the most detailed paving close to the camera. Dispose tiles as the player travels.
// One coarse sheet under the whole map, so far streets and lawns show beyond the detailed
// tiles. It is cut away where detailed tiles are always loaded.
function distant(root){
 const w=geo.W,h=geo.H,map=texture(2048,2048,c=>{c.scale(2048/w,2048/h);drawDistrict(c,0,0,w,h)})
 map.anisotropy=8
 const g=new T.PlaneGeometry(w,h,150,158).rotateX(-Math.PI/2),a=g.attributes.position
 for(let k=0;k<a.count;k++)a.setY(k,elevation(w/2+a.getX(k),h/2+a.getZ(k))-.42)
 g.computeVertexNormals()
 const centre={value:new T.Vector2()},m=new T.MeshStandardMaterial({map,roughness:.95})
 m.onBeforeCompile=s=>{
  s.uniforms.centre=centre;s.uniforms.dusk=dusk
  s.vertexShader='varying vec2 plan;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplan=position.xz;')
  s.fragmentShader='varying vec2 plan;uniform vec2 centre;uniform float dusk;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.75,1.,.7)*dusk*smoothstep(.022,.04,diffuseColor.g-diffuseColor.r)*.34;').replace('#include <map_fragment>','vec2 away=abs(plan-centre);if(max(away.x,away.y)<95.)discard;\n#include <map_fragment>\n#ifdef USE_FOG\ndiffuseColor.rgb=natural(diffuseColor.rgb);\n#endif\nvec3 seen=diffuseColor.rgb;float green=smoothstep(.022,.04,seen.g-seen.r);diffuseColor.rgb=mix(seen,worn(seen),tarmac(seen)*(1.-green));\n#ifdef USE_FOG\nvec4 stony=cliff(seen);diffuseColor.rgb=mix(diffuseColor.rgb,stony.rgb,stony.a*(1.-green));\n#endif').replace('void main() {',groundKinds+'void main() {')
 }
 const sheet=new T.Mesh(g,m);sheet.position.set(w/2,0,h/2);sheet.receiveShadow=true;sheet.name='Distant ground';root.add(sheet)
 return (i,j)=>centre.value.set((i+.5)*size-w/2,(j+.5)*size-h/2)
}
export function terrain(root){
 const chunks=new Map(),far=distant(root)
 function patch(i,j,detail){
  const x=i*size,z=j*size
  const canvas=texture(detail,detail,c=>{
   const r=rng(i+177*j)
   c.save();c.scale(detail/size,detail/size);c.translate(-x,-z)
   drawDistrict(c,x,z,size,size)
   c.restore()
   if(detail>=512){
    for(let k=0;k<7000;k++){
      c.fillStyle=k%2?'#fff1d417':'#54250c14';c.fillRect(r()*detail,r()*detail,r()*2+.6,r()*2+.6)
    }
   }
  })
  canvas.anisotropy=8
  const plane=new T.PlaneGeometry(size,size,steps,steps).rotateX(-Math.PI/2)
  const a=plane.attributes.position
  for(let k=0;k<a.count;k++)a.setY(k,sheet(x+size/2+a.getX(k),z+size/2+a.getZ(k))-.018)
  plane.computeVertexNormals()
  const ground=new T.Mesh(plane,paving(canvas))
  ground.position.set(x+size/2,0,z+size/2);ground.receiveShadow=true;ground.name='USGS terrain'
  root.add(ground)
  return {ground,detail}
 }
 const drop=({ground})=>{ground.removeFromParent();ground.geometry.dispose();ground.material.map.dispose();ground.material.dispose()}
 let last='',pending=[]
 return function refresh(x,z){
  const i=Math.floor(x/size),j=Math.floor(z/size)
  const key=i+j*100
  if(last===key){
   const e=pending.shift()
   if(e){const old=chunks.get(e[0]);chunks.set(e[0],patch(...e[1]));if(old)drop(old)}
   return
  }
  last=key;far(i,j)
  const want=new Map()
  for(let a=i-3;a<=i+3;a++)for(let b=j-3;b<=j+3;b++){
   if(a<0||b<0||a*size>geo.W||b*size>geo.H)continue
   const d=Math.max(Math.abs(a-i),Math.abs(b-j))
   want.set(a+b*100,[a,b,d===0?2048:d===1?1024:128])
  }
  // Retain the higher resolution mesh when it moves one ring out.
  for(const [k,c] of chunks)if(!want.has(k)){drop(c);chunks.delete(k)}
  pending=[]
  // Draw missing ground at once. Sharpen the coarser tiles one frame at a time, nearest first.
  const first=!chunks.size
  for(const [k,args] of [...want].sort((a,b)=>b[1][2]-a[1][2])){
    const old=chunks.get(k)
    if(old&&old.detail>=args[2])continue
    if(!old&&(first||args[2]>128)&&args[2]>128)chunks.set(k,patch(args[0],args[1],args[2]))
    else pending.push([k,args])
  }
 }
}

