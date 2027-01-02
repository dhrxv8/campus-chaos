import * as T from 'three'
import { texture } from './geometry.js'
import { sport } from '../geo/school-fields.js'

// The picture sheets are the largest download. They come in beside the campus build, not before it:
// placeholders stand in until each sheet is decoded. Each crop has a small inset against bleeding.
const sheets = new Map()
export function imagePart(name, callback) {
  if (typeof Image === 'undefined') return
  if (!sheets.has(name)) {
    sheets.set(
      name,
      import('./atlas.js').then((atlas) => {
        const img = new Image()
        img.src = atlas[name]
        return img.decode().then(() => img)
      }),
    )
  }
  sheets
    .get(name)
    .then(callback)
    .catch(() => {})
}
// Settles when every sheet asked for so far has arrived or failed. Null when none was asked for.
export const painting = () => (sheets.size ? Promise.allSettled([...sheets.values()]) : null)
function tile(i, fill) {
  const tex = texture(512, 512, (c) => {
    c.fillStyle = fill
    c.fillRect(0, 0, 512, 512)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 8
  imagePart('surfaces', (img) => {
    const w = img.width / 2,
      h = img.height / 2,
      c = tex.image.getContext('2d')
    c.drawImage(img, (i % 2) * w + 6, Math.floor(i / 2) * h + 6, w - 12, h - 12, 0, 0, 512, 512)
    tex.needsUpdate = true
  })
  return tex
}
let items
function textures() {
  return (items ??= [tile(0, '#aa5838'), tile(2, '#bda893'), tile(3, '#699345')])
}
export function masonry(m) {
  const [brick, stone] = textures()
  for (const surf of [m.brick, m.clay]) {
    surf.map = brick
    surf.bumpMap = brick
    surf.bumpScale = 0.025
    surf.roughness = 0.82
    surf.color.setHex(surf === m.clay ? 0xcebbb4 : 0xf5ede2)
  }
  m.concrete.bumpMap = stone
  m.concrete.bumpScale = 0.012
  m.glass.metalness = 0.48
  m.glass.roughness = 0.16
  m.glass.envMapIntensity = 1.25
  imagePart('windows', (img) => {
    const tex = m.glass.map
    tex.image
      .getContext('2d')
      .drawImage(
        img,
        img.width * 0.51,
        img.height * 0.07,
        img.width * 0.23,
        img.height * 0.168,
        0,
        0,
        512,
        512,
      )
    tex.needsUpdate = true
  })
}
export function bays(tex, style) {
  if (style === 3) return
  imagePart('windows', (img) => {
    const ctx = tex.image.getContext('2d'),
      n = tex.image.width
    ctx.drawImage(img, 0, 0, n, n)
    if (style === 0) {
      const brick = textures()[0]
      for (let i = 0; i < 4; i++) ctx.drawImage(brick.image, 0, (i * n) / 4, n, n * 0.061)
    }
    if (style === 2) {
      ctx.fillStyle = '#23527355'
      ctx.fillRect(0, 0, n, n)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = '#203342'
        ctx.fillRect(0, (j * n) / 4, n, n * 0.056)
        ctx.fillStyle = '#75909f'
        ctx.fillRect(0, (j * n) / 4 + n * 0.029, n, n * 0.004)
      }
    }
    tex.needsUpdate = true
  })
}
// The low-resolution district mask defines OSM roads and paths. Sample fine
// albedo independently, anchored in metres across tile borders.
// Pink evening light turns grass almost black, so lawns get a little of their own colour back.
export const dusk = { value: 0 }
// What the drawn ground colours mean, for the near tiles and the far sheet alike.
export const groundKinds = `
// Asphalt is the only grey ground: cool, dark and a little worn.
float tarmac(vec3 c){
  float hue=(c.r-c.b)/max(c.r,.001);
  return step(0.,hue)*(1.-smoothstep(.17,.23,hue))*(1.-smoothstep(.34,.42,c.r));
}
vec3 worn(vec3 c){return vec3(.44,.405,.38)*(.45*c.r+.16);}
#ifdef USE_FOG
float lean(){return 1.-inverseTransformDirection(normalize(vNormal),viewMatrix).y;}
// The survey calls bare rock on the butte asphalt or concrete. Too steep to pave, so show it as open ground. Mapped roads are darker and stay.
vec3 natural(vec3 c){
  float wild=smoothstep(.012,.035,lean())*smoothstep(4.,11.,cameraPosition.y+vAir.y)*step(.168,c.r)*(1.-smoothstep(.4,.44,c.r));
  return mix(c,vec3(.407,.296,.195),wild*step(c.g,c.r));
}
// Steep natural ground is weathered rock: warm browns in tilted bands with darker clefts.
vec4 cliff(vec3 c){
  vec3 at=cameraPosition+vAir;
  if(at.y<=4.||c.r-c.b<.02)return vec4(0.);
  float crag=smoothstep(.03,.12,lean()+(wetNoise(at.xz*.09)-.5)*.07)*smoothstep(4.,11.,at.y)*step(.02,c.r-c.b);
  if(crag<.01)return vec4(0.);
  float bend=wetNoise(at.xz*.05)*6.+wetNoise(at.xz*.4)*.7,tilt=at.y+at.x*.18;
  float band=wetNoise(vec2(tilt*.9+bend,3.))*.65+wetNoise(vec2(tilt*3.1+bend*2.,9.))*.35;
  float lump=wetNoise(at.xz*.7)*.5+wetNoise(at.xz*2.3)*.3+wetNoise(at.xz*7.)*.2;
  vec3 tone=mix(vec3(.2,.105,.066),vec3(.44,.27,.17),smoothstep(.25,.75,band*.32+lump*.68));
  return vec4(tone*(.72+.56*lump),crag*(.55+.4*smoothstep(.3,.6,lump)));
}
#endif
`
// A painted colour as the shader sees it, in linear light.
const linear = (hex) => `vec3(${new T.Color(hex).toArray().map((v) => v.toFixed(3))})`

export function paving(canvas) {
  const m = new T.MeshStandardMaterial({ map: canvas, roughness: 0.88 })
  const [, aggregate, grass] = textures()
  m.onBeforeCompile = (shader) => {
    shader.uniforms.aggregateMap = { value: aggregate }
    shader.uniforms.grassMap = { value: grass }
    shader.uniforms.dusk = dusk
    shader.fragmentShader =
      'uniform float dusk;uniform sampler2D aggregateMap; uniform sampler2D grassMap;\n' +
      shader.fragmentShader.replace('void main() {', groundKinds + 'float offBlend(vec3 c,vec3 a,vec3 b){vec3 d=b-a;return distance(c,a+d*clamp(dot(c-a,d)/dot(d,d),0.,1.));}\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.75,1.,.7)*dusk*lawn*.34;').replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
#ifdef USE_FOG
     diffuseColor.rgb=natural(diffuseColor.rgb);
#endif
     vec2 tile=vMapUv*42.;
     vec2 footprint=fwidth(vMapUv)*64.;
     float near=1.-smoothstep(.015,.075,max(footprint.x,footprint.y));
     vec3 stone=texture2D(aggregateMap,tile).rgb;
     float grain=texture2D(aggregateMap,vMapUv*17.3+.37).g-.42;
     // The mask is soft. Cut it to a crisp edge that wobbles a little, like real turf and gravel.
     // The green-blue hard courts keep their painted colour. Only yellow-green ground is grass.
     float lawn=smoothstep(.022,.04,diffuseColor.g-diffuseColor.r+grain*.03)*step(diffuseColor.b,diffuseColor.r);
     vec3 blades=texture2D(grassMap,vMapUv*33.).rgb,wide=texture2D(grassMap,vMapUv*3.1+.2).rgb;
     float warmth=diffuseColor.b/max(diffuseColor.r,.001);
     // Loose ground: desert gravel, and dark mulch in the planted beds.
     float loose=(1.-smoothstep(.55,.62,warmth))*smoothstep(.02,.05,diffuseColor.r-diffuseColor.b)*(1.-lawn);
     // Fired brick is much redder than sand of the same brightness.
     float brick=smoothstep(.3,.36,(diffuseColor.r-diffuseColor.g)/max(diffuseColor.r,.001))*(1.-lawn);loose*=1.-brick;
     float paved=(1.-loose)*(1.-lawn)*smoothstep(.02,.05,diffuseColor.r-diffuseColor.b);
     // The school's running track and ball diamonds are as red as brick, but they are rubber and clay.
     // Their edges blend into the turf beside them, so the whole blend counts.
     float sport=1.-step(.02,min(offBlend(diffuseColor.rgb,${linear(sport.track)},${linear(sport.turf)}),offBlend(diffuseColor.rgb,${linear(sport.clay)},${linear(sport.grass)})));
     brick*=1.-sport;paved*=1.-sport;loose=mix(loose,.5,sport);
     // Large light concrete slabs with a saw-cut joint. Each slab has a tone of its own.
     vec2 slab=vMapUv*vec2(40.),cell=floor(slab),gap=abs(fract(slab)-.5),px=fwidth(slab);
     vec2 cut=smoothstep(vec2(.488)-px,vec2(.494),gap),lip=smoothstep(vec2(.47)-px,vec2(.486),gap);
     float seam=max(cut.x,cut.y)*near,round=max(lip.x,lip.y)*near;
     float own=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453)-.5;
     float tar=tarmac(diffuseColor.rgb)*(1.-lawn);
     paved*=1.-tar;
     vec3 dust=clamp((stone-vec3(.52,.38,.27))*.34+1.,vec3(.8),vec3(1.16));
     vec3 base=diffuseColor.rgb*dust;
     base=mix(base,mix(base,vec3(dot(base,vec3(.33)))*vec3(1.24,1.05,.8),.55)*(1.04+own*.1)*(1.-round*.04)*(1.-seam*.18),paved*(1.-brick));
     if(tar>.01){
       float age=.86+.5*(texture2D(grassMap,vMapUv*1.7+.6).g-.3)+.25*(wide.g-.4);
       base=mix(base,worn(diffuseColor.rgb)*age*(1.+grain*.55),tar);
     }
     if(brick>.01){
       vec2 b=vMapUv*64./vec2(.2,.1);b.x+=.5*mod(floor(b.y),2.);
       vec2 id=floor(b),e=abs(fract(b)-.5),w=fwidth(b);float seen=1.-smoothstep(.3,.9,max(w.x,w.y));
       float tone=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5453),line=max(smoothstep(.455-w.x,.485,e.x),smoothstep(.41-w.y,.47,e.y));
       base=mix(base,base*mix(vec3(.84,.8,.78),vec3(1.16,1.13,1.1),tone)*(1.-line*.36),brick*seen);
     }
     // Pebbles: rounded cells, each with its own colour, dark in the gaps.
     vec2 q=vMapUv*1500.,gravelFootprint=fwidth(q);
     float fine=1.-smoothstep(.25,.9,max(gravelFootprint.x,gravelFootprint.y));
     if(loose*fine>.01){
       vec2 at=floor(q);float best=9.;vec2 id=at;
       for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 c=at+vec2(a,b),o=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);float d=length(c+.2+.6*o-q);if(d<best){best=d;id=c;}}
       float tone=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5453);
       vec3 pebble=mix(vec3(.8,.76,.72),vec3(1.2,1.15,1.1),tone)*(1.08-.34*smoothstep(.3,.7,best));
       base*=mix(vec3(1.),pebble,loose*fine);
     }
#ifdef USE_FOG
     vec4 stony=cliff(diffuseColor.rgb);
     base=mix(base,stony.rgb*(1.+grain*.6),stony.a*(1.-lawn)*(1.-tar));
#endif
     float mow=.94+.16*(wide.g-.4)+grain*.22;
     vec3 turf=mix(vec3(.116,.186,.05),vec3(.172,.232,.066),smoothstep(.3,.62,wide.g))*mow*mix(vec3(1.),blades*vec3(2.5,1.9,2.6)+.32,.42);
#ifdef USE_FOG
     // Nothing outdoors is one even tone: broad patches, thirsty grass, and the mower's stripes on lawns.
     vec2 spot=(cameraPosition+vAir).xz;
     float broad=wetNoise(spot*.09)*.65+wetNoise(spot*.31)*.35-.5;
     float stripe=clamp(sin(spot.x*1.96)*4.,-1.,1.)*(1.-smoothstep(1.,2.6,fwidth(spot.x)*1.96));
     turf=mix(turf,turf*vec3(1.4,1.16,.75),smoothstep(.0,.3,wetNoise(spot*.17+7.)-.5)*.9);
     turf*=1.+broad*.5+stripe*.09;
     base*=1.+broad*.13;
#endif
     diffuseColor.rgb=mix(base,turf,lawn);
   `,
      )
  }
  return m
}

// Sun that passes through thin leaves and petals, and an optional sway in the wind.
export function translucent(material, amount, time) {
  material.onBeforeCompile = (s) => {
    if (time) {
      s.uniforms.time = time
      s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float sway=sin(time*1.6+instanceMatrix[3].x*2.1+instanceMatrix[3].z*1.7+position.x*3.);
      transformed.xz+=sway*.035*position.y;
      #endif`)
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${glowThrough(amount)}`)
  }
  material.customProgramCacheKey = () => 'thin' + amount + !!time
  return material
}
export const glowThrough = (amount) => `#if NUM_DIR_LIGHTS > 0
  {float behind=.5-.5*dot(normal,directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.12,.6)*directionalLights[0].color*behind*behind*${amount.toFixed(2)};}
  #endif`

// Extras only High pays for on every wall and window pixel. grading.js sets this with the quality; it
// is one number the card reads, so changing setting recompiles nothing.
export const rich = { value: 0 }
// Adds `code` to a material's fragment shader, behind the switch above and after its own light is
// read, keeping what the material already adds. `name` tells the compiled programs apart.
function extra(material, name, uniforms, code) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.onBeforeCompile = function (s, renderer) {
    before.call(this, s, renderer)
    Object.assign(s.uniforms, { rich }, uniforms())
    for (const line of ['uniform float rich;', ...Object.keys(uniforms()).map((u) => `uniform sampler2D ${u};`)])
      if (!s.fragmentShader.includes(line)) s.fragmentShader = line + '\n' + s.fragmentShader
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_FOG
if(rich>.5){${code}}
#endif`)
  }
  material.customProgramCacheKey = () => name + key
  return material
}
// One picture repeated along a wall, or one flat colour, looks printed. Real walls are patchy: lighter
// and warmer here, duller there, metres at a time. It is worked out from where the point is in the
// world, so no two walls match. Only for things that never move, or the patches would slide on them.
export function weathered(material, depth = 1) {
  return extra(material, 'weathered ' + depth, () => ({}), `
vec3 at=cameraPosition+vAir;vec2 spot=vec2(at.x+at.z*.77,at.y*1.4+(at.x-at.z)*.31);
float tone=wetNoise(spot*.55)*.65+wetNoise(spot*1.9+31.)*.35;
diffuseColor.rgb*=1.+(tone-.5)*vec3(1.,.9,.78)*${depth.toFixed(2)};
`)
}
// What a window sees across the way: one strip of treetops and roofs, wrapped round the horizon.
let across
function skyline() {
  return (across ??= (() => {
    const map = texture(512, 64, (c, w, h) => {
      let seed = 7
      const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let x = 0; x < w; x += 34 + r() * 40) {
        const wide = 24 + r() * 46, tall = h * (0.22 + r() * 0.42)
        if (r() > 0.55) { c.fillStyle = r() > 0.5 ? '#5b4a3e' : '#3d4348'; c.fillRect(x, h - tall, wide, tall) }
        else for (let k = 0; k < 14; k++) {
          c.fillStyle = ['#1d2b1a', '#243620', '#2d4026'][k % 3]
          c.beginPath(); c.arc(x + r() * wide, h - tall * (0.3 + r() * 0.55), 6 + r() * 9, 0, Math.PI * 2); c.fill()
        }
      }
      c.fillStyle = '#26271f'; c.fillRect(0, h * 0.8, w, h * 0.2)
    })
    map.wrapS = T.RepeatWrapping
    return map
  })())
}
// Glass shows what stands opposite: sky above, treetops and roofs below, and more of both the flatter
// you look along it. One look at the strip above, added over the pane's own picture, so it shifts as
// you walk past. `pane` says how much of a point is glass, where one material also paints the wall.
export function glazed(material, pane = '1.') {
  return extra(material, 'glazed ' + pane, () => ({ across: { value: skyline() } }), `
vec3 way=normalize(vAir),face=inverseTransformDirection(normal,viewMatrix),back=reflect(way,face);
vec4 there=texture2D(across,vec2(atan(back.z,back.x)*.477,clamp(back.y*2.6+.06,0.,1.)));
float slant=1.-max(0.,-dot(way,face));
totalEmissiveRadiance+=mix(airColor(back)*.9,there.rgb,there.a)*(.3+.6*slant*slant*slant)*${pane};
`)
}

// Softens a strong picture texture: less colour, a little more light.
export function mute(material, keep, gain) {
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,${keep.toFixed(2)})*${gain.toFixed(2)};`)
  }
  material.customProgramCacheKey = () => 'mute' + keep + '/' + gain
  return material
}
