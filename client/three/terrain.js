import {paving,dusk,groundKinds} from './surfaces.js'
import * as T from 'three'
import {geo} from '../geo/tempe.js'
import {drawDistrict} from '../geo/cartography.js'
import {elevation,lawn,court} from '../geo/navigation.js'
import {sites,rowAt,heightOn} from '../geo/levels.js'
// The ground sheet has a point every two units, so it dips below the whole sunken court with room to
// spare. The court model draws the real floor, walls and the paving around its edge.
const sheet=(x,z)=>x>718.5&&x<737.5&&z>1150.5&&z<1171.5?lawn(x,z)-court.deep-1.2:elevation(x,z)
import {texture} from './geometry.js'
import {settle} from './slim.js'
import {fine} from './detail.js'
const size=64, steps=32
// Under a terrace, a sunken court or steps the sheet is cut along their edges, and every piece lies at its own
// height. The models draw the walls between the pieces and the treads, so the sheet dips below those.
export function trim(geometry,x,z){
 const near=sites.filter(({box:[a,b,c,d]})=>a<=x+size&&c>=x&&b<=z+size&&d>=z)
 if(!near.length)return
 const cell=size/steps,index=[...geometry.index.array],keep=[],pos=[],nor=[],uv=[]
 for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){
  const X=x+i*cell,Z=z+j*cell,rows=near.flatMap(s=>s.rows).filter(r=>r[0]<=X+cell&&r[2]>=X&&r[1]<=Z+cell&&r[3]>=Z)
  if(!rows.length){keep.push(...index.slice((j*steps+i)*6,(j*steps+i)*6+6));continue}
  const cuts=(from,a,b)=>[...new Set([from,...rows.flatMap(r=>[r[a],r[b]]).filter(v=>v>from+1e-4&&v<from+cell-1e-4),from+cell])].sort((p,q)=>p-q)
  const xs=cuts(X,0,2),zs=cuts(Z,1,3),h=[[X,Z],[X+cell,Z],[X,Z+cell],[X+cell,Z+cell]].map(([p,q])=>lawn(p,q))
  // Uncovered ground keeps to the straight edges of its neighbours.
  const natural=(p,q)=>{const s=(p-X)/cell,t=(q-Z)/cell;return (h[0]*(1-s)+h[1]*s)*(1-t)+(h[2]*(1-s)+h[3]*s)*t}
  for(let m=1;m<zs.length;m++)for(let k=1;k<xs.length;k++){
   const [a,b,c,d]=[xs[k-1],zs[m-1],xs[k],zs[m]],r=rowAt((a+c)/2,(b+d)/2),low=r&&(r[4]==='steps'||r[4]==='corner')?.2:0
   const y=[[a,b],[a,d],[c,d],[c,b]].map(([p,q])=>[p,(r?heightOn(r,p,q,lawn):natural(p,q))-low-.018,q])
   const u=(y[3][1]-y[0][1]+y[2][1]-y[1][1])/2/(c-a),v=(y[1][1]-y[0][1]+y[2][1]-y[3][1])/2/(d-b),l=Math.hypot(u,1,v)
   for(const n of [0,1,2,0,2,3]){pos.push(y[n][0]-x-size/2,y[n][1],y[n][2]-z-size/2);nor.push(-u/l,1/l,-v/l);uv.push((y[n][0]-x)/size,1-(y[n][2]-z)/size)}
  }
 }
 const count=geometry.attributes.position.count,join=(name,extra,n)=>geometry.setAttribute(name,new T.Float32BufferAttribute([...geometry.attributes[name].array,...extra],n))
 geometry.setIndex(keep);geometry.computeVertexNormals()
 join('position',pos,3);join('normal',nor,3);join('uv',uv,2)
 geometry.setIndex([...keep,...Array.from({length:pos.length/3},(_,k)=>count+k)])
}
// Draw the most detailed paving close to the camera. Dispose tiles as the player travels.
const whole = (w, h) => {
 const map = texture(2048, 2048, (c) => { c.scale(2048 / w, 2048 / h); drawDistrict(c, 0, 0, w, h) }, fine())
 map.anisotropy = 8
 return settle(map)
}
// The colour of bare ground, shown on the far sheet until its picture arrives.
function bare() {
 const map = new T.DataTexture(new Uint8Array([0xab, 0x94, 0x7a, 255]), 1, 1)
 map.colorSpace = T.SRGBColorSpace
 map.needsUpdate = true
 return map
}
// Cuts a flat sheet of nx by nz squares into `parts` rows of `parts` pieces, so the ones off screen
// are left out. The normals come along, so no seam shows where two pieces meet.
function pieces(g,nx,nz,parts){
 const out=[]
 for(let pj=0;pj<parts;pj++)for(let pi=0;pi<parts;pi++){
  const a=Math.round(pi*nx/parts),b=Math.round((pi+1)*nx/parts),c=Math.round(pj*nz/parts),d=Math.round((pj+1)*nz/parts),wide=b-a+1
  const piece=new T.BufferGeometry(),index=[]
  for(const [name,from] of Object.entries(g.attributes)){
   const n=from.itemSize,to=new Float32Array(wide*(d-c+1)*n)
   for(let j=c;j<=d;j++)to.set(from.array.subarray((j*(nx+1)+a)*n,(j*(nx+1)+b+1)*n),(j-c)*wide*n)
   piece.setAttribute(name,new T.BufferAttribute(to,n))
  }
  for(let j=0;j<d-c;j++)for(let i=0;i<b-a;i++){
   const p=j*wide+i,q=p+wide
   index.push(p,q,p+1,q,q+1,p+1)
  }
  piece.setIndex(index)
  out.push(piece)
 }
 g.dispose()
 return out
}
// One coarse sheet under the whole map, so far streets and lawns show beyond the detailed
// tiles. It is cut away where detailed tiles are always loaded.
function distant(root, later){
 const w=geo.W,h=geo.H,map=later?bare():whole(w,h)
 const g=new T.PlaneGeometry(w,h,150,158).rotateX(-Math.PI/2),a=g.attributes.position
 for(let k=0;k<a.count;k++)a.setY(k,lawn(w/2+a.getX(k),h/2+a.getZ(k))-.42)
 g.computeVertexNormals()
 const centre={value:new T.Vector2()},m=new T.MeshStandardMaterial({map,roughness:.95})
 m.onBeforeCompile=s=>{
  s.uniforms.centre=centre;s.uniforms.dusk=dusk
  s.vertexShader='varying vec2 plan;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplan=position.xz;')
  s.fragmentShader='varying vec2 plan;uniform vec2 centre;uniform float dusk;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.75,1.,.7)*dusk*smoothstep(.022,.04,diffuseColor.g-diffuseColor.r)*.34;').replace('#include <map_fragment>','vec2 away=abs(plan-centre);if(max(away.x,away.y)<95.)discard;\n#include <map_fragment>\n#ifdef USE_FOG\ndiffuseColor.rgb=natural(diffuseColor.rgb);\n#endif\nvec3 seen=diffuseColor.rgb;float green=smoothstep(.022,.04,seen.g-seen.r);diffuseColor.rgb=mix(seen,worn(seen),tarmac(seen)*(1.-green));\n#ifdef USE_FOG\nvec4 stony=cliff(seen);diffuseColor.rgb=mix(diffuseColor.rgb,stony.rgb,stony.a*(1.-green));\n#endif').replace('void main() {',groundKinds+'void main() {')
 }
 for(const piece of pieces(g,150,158,4)){
  const sheet=new T.Mesh(piece,m);sheet.position.set(w/2,0,h/2);sheet.receiveShadow=true;sheet.name='Distant ground';root.add(sheet)
 }
 return {
  centre: (i,j)=>centre.value.set((i+.5)*size-w/2,(j+.5)*size-h/2),
  picture(next){m.map.dispose();m.map=next},
 }
}
function worker(done) {
 if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null
 try {
  const w = new Worker(new URL('./ground-worker.js', import.meta.url), { type: 'module' })
  w.onmessage = (e) => done(e.data)
  w.onerror = () => done(null)
  return w
 } catch { return null }
}
export function terrain(root){
 const chunks = new Map()
 let receive = null
 let painter = worker((data) => receive(data))
 // The far sheet is hazy and a long way off, so nothing waits for its picture.
 const far = distant(root, !!painter)
 if (painter) painter.postMessage({ whole: true, w: geo.W, h: geo.H, pixels: Math.round(2048 * fine()) })
 function tile(i, j, detail) {
  const x = i * size, z = j * size
  const map = texture(detail, detail, (c) => {
   c.save()
   c.scale(detail / size, detail / size)
   c.translate(-x, -z)
   drawDistrict(c, x, z, size, size)
   c.restore()
  })
  map.anisotropy = detail >= 512 ? 8 : 4
  return settle(map)
 }
 // A tile painted by the worker arrives as a picture ready for the card.
 function arrived(bitmap, pixels) {
  const map = new T.Texture(bitmap)
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = pixels >= 512 ? 8 : 4
  map.userData.size = [pixels, pixels]
  map.onUpdate = () => { map.onUpdate = null; bitmap.close() }
  map.needsUpdate = true
  return map
 }
 function patch(i,j,detail,map){
  const x=i*size,z=j*size
  const plane=new T.PlaneGeometry(size,size,steps,steps).rotateX(-Math.PI/2)
  const a=plane.attributes.position
  for(let k=0;k<a.count;k++)a.setY(k,sheet(x+size/2+a.getX(k),z+size/2+a.getZ(k))-.018)
  plane.computeVertexNormals();trim(plane,x,z)
  const ground=new T.Mesh(plane,paving(map || tile(i, j, detail)))
  ground.position.set(x+size/2,0,z+size/2);ground.receiveShadow=true;ground.name='USGS terrain'
  root.add(ground)
  return {ground,detail}
 }
 const drop=({ground})=>{ground.removeFromParent();ground.geometry.dispose();ground.material.map.dispose();ground.material.dispose()}
 let last, lastDetail, pending = [], want = new Set(), busy = false
 function swap(chunk, map, pixels) {
  const old = chunk.ground.material.map
  chunk.ground.material.map = map
  chunk.detail = pixels
  old.dispose()
 }
 let farPainted = false
 receive = (data) => {
  // Without the worker, paint here as before.
  if (!data) {
   painter = null
   if (!farPainted) far.picture(whole(geo.W, geo.H))
   return
  }
  const { id, a, b, pixels, bitmap } = data
  if (data.whole) {
   farPainted = true
   return far.picture(arrived(bitmap, pixels))
  }
  busy = false
  if (!want.has(id)) return bitmap.close()
  const map = arrived(bitmap, pixels), chunk = chunks.get(id)
  if (chunk) swap(chunk, map, pixels)
  else chunks.set(id, patch(a, b, pixels, map))
 }
 // The call made while the campus is being built names no setting. The first frame brings the
 // camera and the setting, and paints the ground then: painting here too was thrown away.
 return function refresh(x, z, detail) {
  if (!detail) return
  const i = Math.floor(x / size), j = Math.floor(z / size), key = i + j * 100
  if (last === key && lastDetail?.[0] === detail[0] && lastDetail[1] === detail[1]) {
   const next = !busy && pending.shift()
   if (next) {
    const { id, a, b, pixels } = next
    if (painter) {
     busy = true
     painter.postMessage({ id, a, b, pixels, x: a * size, z: b * size, size })
    } else {
     const chunk = chunks.get(id)
     if (chunk) swap(chunk, tile(a, b, pixels), pixels)
     else chunks.set(id, patch(a, b, pixels))
    }
   }
   return
  }
  last = key
  lastDetail = detail
  far.centre(i, j)
  // Fill the hole in the coarse ground immediately. Repaint at most one tile
  // per frame after that, reusing its mesh and keeping a bounded texture budget.
  want = new Set()
  pending = []
  for (let a = i - 3; a <= i + 3; a++) for (let b = j - 3; b <= j + 3; b++) {
   if (a < 0 || b < 0 || a * size > geo.W || b * size > geo.H) continue
   const d = Math.max(Math.abs(a - i), Math.abs(b - j))
   const id = a + b * 100, pixels = detail[d] ?? 128
   want.add(id)
   if (d <= 1 && !chunks.has(id)) chunks.set(id, patch(a, b, Math.min(pixels, 256)))
   if (chunks.get(id)?.detail !== pixels) pending.push({ id, a, b, pixels, d })
  }
  for (const [id, chunk] of chunks) if (!want.has(id)) {
   drop(chunk)
   chunks.delete(id)
  }
  pending.sort((a, b) => a.d - b.d)
 }
}

