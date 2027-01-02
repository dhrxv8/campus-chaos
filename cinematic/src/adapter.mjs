import {createRequire} from 'node:module'
export const raw=createRequire(import.meta.url)('../../test-results/premiere/camera.node')
const palette=new Map()
function paint(s){
  if(typeof s!=='string')s=s?.color||'#aaaaaa'
  if(palette.has(s))return palette.get(s)
  let h=s.replace('#','')
  if(h.length===3)h=h.split('').map(c=>c+c).join('')
  let n=parseInt(h.length===6?h+'ff':h,16)
  if(s.startsWith('rgb')){
    // Fractional colour channels must be quantised before packing or they bleed
    // into the next channel. Brick and stone painters both use fractional RGB.
    const [r,g,b,a=1]=s.match(/-?[.\d]+/g).map(Number)
    const byte=v=>Math.min(255,Math.max(0,Math.round(v)))
    n=((byte(r)<<24)|(byte(g)<<16)|(byte(b)<<8)|byte(a*255))>>>0
  }
  if(s==='white')n=0xffffffff
  if(s==='black')n=255
  palette.set(s,n);return n
}
class Canvas{
 getContext(){
  if(this.ctx)return this.ctx
  const w=this.width,h=this.height,p=this.data=Buffer.alloc(w*h*4)
  const c=raw.canvas(p,w,h), d=raw.draw
  const ctx={canvas:this,lineWidth:1,fillStyle:'#000',strokeStyle:'#000',font:'12px Arial',
    fillRect(x,y,u,v){d(c,0,x,y,u,v,paint(this.fillStyle))},
    strokeRect(x,y,u,v){this.beginPath();d(c,15,x,y,u,v);this.stroke()},
    fill(){d(c,5,paint(this.fillStyle))},stroke(){d(c,6,paint(this.strokeStyle),this.lineWidth)},
    fillText(t,x,y,a=0){d(c,17,x,y,Number(this.font?.match(/([\d.]+)px/)?.[1]||15),a,String(t),paint(this.fillStyle),this.textAlign==='center'?.5:this.textAlign==='right'?1:0)},
    measureText(t){return {width:t.length*Number(this.font?.match(/([\d.]+)px/)?.[1]||15)*.59}},
    drawImage(img,...p){if(!img.data)return;const [a,b,sx,sy,x,y,u,v]=p.length===8?p:[0,0,img.width,img.height,p[0],p[1],p[2]??img.width,p[3]??img.height];d(c,16,x,y,u,v,img.data,img.width,img.height,a,b,sx,sy)},
    createLinearGradient(){return {addColorStop(i,c){if(!this.color||i<=.5)this.color=c}}},
    createRadialGradient(){return this.createLinearGradient()},
    roundRect(...p){this.rect(...p.slice(0,4))},setLineDash(){},clip(){},strokeText(){},clearRect(){},ellipse(x,y,rx,ry,a,b,r){this.save();this.translate(x,y);this.rotate(a);this.scale(rx,ry);this.arc(0,0,1,b,r);this.restore()}
  }
  for(const [i,name] of ['','beginPath','moveTo','lineTo','closePath','','','save','restore','scale','translate','rotate','arc','quadraticCurveTo','bezierCurveTo','rect'].entries())if(name)ctx[name]=(...p)=>d(c,i,...p)
  return this.ctx=ctx
 }
}
globalThis.Image=class{
 set src(s){const b=raw.decode(Buffer.from(s.split(',')[1],'base64'));if(b){this.width=b.readUInt32LE(0);this.height=b.readUInt32LE(4);this.data=b.subarray(8)}}
 async decode(){if(!this.data)throw Error('Texture not decoded')}
}
globalThis.document={createElement:()=>new Canvas}
let seed=23761
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
