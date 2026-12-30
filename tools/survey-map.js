// Photographs the finished 3D map from straight above, as heights and as colour, for tools/compare_survey.py.
// Everything a player can see is measured, hand-modelled landmarks included, not the data behind it.
// Usage: node tools/survey-map.js [OUTPUT_DIR]      Writes heights.f32 (all), solid.f32 (no plants), colour.u8, census.json, plan.json
import {createServer} from 'node:http'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {respond} from '../server/static.js'
import {geo} from '../client/geo/tempe.js'
const out=process.argv[2]||'test-results/survey',PER=2,TILE=256
mkdirSync(out,{recursive:true})
const W=Math.round(geo.W*PER),H=Math.round(geo.H*PER)
const page_=`<!doctype html><meta charset="utf-8"><canvas id="scene"></canvas><canvas id="labels"></canvas>
<script type="importmap">{"imports":{"three":"/vendor/three.module.min.js"}}</script>
<script type="module">
import * as T from 'three'
import {view,cameraSettings} from '/three/view.js'
import {unit} from '/three/geometry.js'
import {air} from '/three/sky.js'
cameraSettings.maxDPR=1
let gl,scene
const app=view(document.querySelector('#scene'),document.querySelector('#labels'),o=>gl=new T.WebGLRenderer({...o,preserveDrawingBuffer:true}))
const real=gl.render.bind(gl)
gl.render=(s,c)=>{if(c.isPerspectiveCamera&&s.fog!==undefined&&s.children.length>3)scene=s;real(s,c)}
// World height in the red channel. Works for plain, instanced and batched meshes.
const height=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:\`varying float y;
#include <common>
#include <batching_pars_vertex>
void main(){
#include <batching_vertex>
#include <begin_vertex>
vec4 w=vec4(transformed,1.);
#ifdef USE_BATCHING
w=batchingMatrix*w;
#endif
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
w=modelMatrix*w;y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}\`,fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y,1.,0.,1.);}'})
const target=new T.WebGLRenderTarget(1,1,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
const wait=()=>new Promise(requestAnimationFrame)
const soft=/leaf|leaves|canopy|frond|palm(?! walk)|bush|shrub|plants|fine (grass|leaves)|foliage|hedge|scrub|\\btrees?\\b|trunk/i
// Trees, planting, sky, weather and effects are not buildings.
const plant=o=>{for(let p=o;p;p=p.parent)if(soft.test(p.name||''))return true;const m=[o.material].flat()[0]||{};return soft.test(m.name||'')||m.alphaTest>0||m.isPointsMaterial||o.isSprite||o.isPoints||o.isLine}
const thin=o=>{const m=[o.material].flat()[0]||{};return m.transparent&&!m.depthWrite||m.visible===false||/sky|\\brain|dust|cloud|ridge|moon|sun disc/i.test(o.name||'')||m.blending===T.AdditiveBlending}
window.move=async(x,z)=>{app.shot({name:'survey',eye:[x,60,z],target:[x+.01,0,z],fov:60,hour:12});for(let i=0;i<60;i++){app.draw(null,i/60+2,1,new Set());if(i%6===0)await wait()}}
function ortho(x0,z0,w,h){const c=new T.OrthographicCamera(-w/2*unit,w/2*unit,h/2*unit,-h/2*unit,.1,900);c.position.set((x0+w/2)*unit,500,(z0+h/2)*unit);c.up.set(0,0,-1);c.lookAt(c.position.x,0,c.position.z);c.updateMatrixWorld();return c}
window.heights=(x0,z0,w,h,per,trees)=>{
 const W=Math.round(w*per),H=Math.round(h*per);target.setSize(W,H)
 const hid=[],keep=new Map();scene.updateMatrixWorld()
 scene.traverse(o=>{if(!o.visible||!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;if(thin(o)||(!trees&&plant(o))){o.visible=false;hid.push(o)}else if(o.frustumCulled===undefined){}})
 const old=scene.background,fog=scene.fog;scene.background=null;scene.fog=null;scene.overrideMaterial=height
 gl.setRenderTarget(target);gl.setClearColor(0,0);gl.clear();real(scene,ortho(x0,z0,w,h))
 const px=new Float32Array(W*H*4);gl.readRenderTargetPixels(target,0,0,W,H,px)
 gl.setRenderTarget(null);scene.overrideMaterial=null;scene.background=old;scene.fog=fog;hid.forEach(o=>o.visible=true)
 const a=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=((H-1-j)*W+i)*4;a[j*W+i]=px[k+1]?px[k]/unit:NaN}
 let s='';const b=new Uint8Array(a.buffer);for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(0,b.subarray(i,i+32768));return btoa(s)
}
// Plain colour from above under a noon sky, without fog or weather. Values are linear light.
const paint=new T.WebGLRenderTarget(1,1,{type:T.FloatType,samples:4})
window.colour=(x0,z0,w,h,per)=>{
 const W=Math.round(w*per),H=Math.round(h*per);paint.setSize(W,H)
 const old=scene.background,fog=scene.fog,hid=[];scene.background=null;scene.fog=null
 scene.traverse(o=>{if(o.visible&&(o.isMesh||o.isPoints||o.isSprite)&&thin(o)&&!/terrain|water/i.test(o.name||'')){o.visible=false;hid.push(o)}})
 gl.setRenderTarget(paint);gl.setClearColor(0,0);gl.clear();real(scene,ortho(x0,z0,w,h))
 const px=new Float32Array(W*H*4);gl.readRenderTargetPixels(paint,0,0,W,H,px)
 gl.setRenderTarget(null);scene.background=old;scene.fog=fog;hid.forEach(o=>o.visible=true)
 const b=new Uint8Array(W*H*3);for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(let c=0;c<3;c++)b[(j*W+i)*3+c]=255*Math.min(1,Math.max(0,px[((H-1-j)*W+i)*4+c]*gl.toneMappingExposure*.5))**.4545
 let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(0,b.subarray(i,i+32768));return btoa(s)
}
window.census=()=>{const n={};scene.traverse(o=>{if(o.isMesh&&o.visible){let p=o,path=[];while(p&&p!==scene){path.unshift(p.name||p.type);p=p.parent}const k=(plant(o)?'PLANT ':thin(o)?'THIN ':'')+path.slice(-2).join('/')+' | '+([o.material].flat()[0].name||[o.material].flat()[0].type);n[k]=(n[k]||0)+1}});return n}
window.ready=true
</script>`
const server=createServer((q,r)=>q.url.startsWith('/survey')?(r.setHeader('Content-Type','text/html'),r.end(page_)):respond(q,r))
await new Promise(d=>server.listen(0,'127.0.0.1',d))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio', '--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const all=new Float32Array(W*H).fill(NaN),solid=new Float32Array(W*H).fill(NaN),colour=new Uint8Array(W*H*3)
try{
 const page=await browser.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',e=>console.log('PAGE ERROR',e.message))
 page.on('console',m=>m.type()==='error'&&console.log('console',m.text(),m.location().url))
 await page.goto('http://127.0.0.1:'+server.address().port+'/survey?openmap')
 await page.waitForFunction('window.ready',null,{timeout:90000})
 for(let z=0;z<geo.H;z+=TILE)for(let x=0;x<geo.W;x+=TILE){
  const w=Math.min(TILE,geo.W-x),h=Math.min(TILE,geo.H-z),pw=Math.round(w*PER),ph=Math.round(h*PER)
  await page.evaluate(([x,z])=>window.move(x,z),[x+w/2,z+h/2])
  if(!x&&!z)writeFileSync(out+'/census.json',JSON.stringify(await page.evaluate(()=>window.census()),null,1))
  for(const [into,trees] of [[solid,false],[all,true]]){
   const a=new Float32Array(new Uint8Array(Buffer.from(await page.evaluate(a=>window.heights(...a),[x,z,w,h,PER,trees]),'base64')).buffer)
   for(let j=0;j<ph&&z*PER+j<H;j++)into.set(a.subarray(j*pw,j*pw+Math.min(pw,W-x*PER)),(z*PER+j)*W+x*PER)
  }
  const c=new Uint8Array(Buffer.from(await page.evaluate(a=>window.colour(...a),[x,z,w,h,PER]),'base64'))
  for(let j=0;j<ph&&z*PER+j<H;j++)colour.set(c.subarray(j*pw*3,(j*pw+Math.min(pw,W-x*PER))*3),((z*PER+j)*W+x*PER)*3)
  process.stdout.write('.')
 }
}finally{await browser.close();server.close()}
writeFileSync(out+'/heights.f32',Buffer.from(all.buffer));writeFileSync(out+'/solid.f32',Buffer.from(solid.buffer));writeFileSync(out+'/colour.u8',colour)
writeFileSync(out+'/plan.json',JSON.stringify({W,H,per:PER,unit:geo.unit,west:geo.west,north:geo.north,dx:geo.dx,dy:geo.dy,buildings:geo.buildings.map(([id,rings,h,name])=>({id,rings,h,name})),lines:geo.lines,trees:geo.trees}))
console.log('\n'+W+'x'+H,'written to',out)
