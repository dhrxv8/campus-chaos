import * as T from 'three'
import { CSM } from './cascade.js'
import { air, airPars, lightDome, solve } from './sky.js'
import { wet } from './weather.js'
import { lightPeople } from './people-light.js'
import { rich } from './surfaces.js'

// Pixel budgets target 16:9 displays. The scene and the shadow passes have
// separate budgets so a long view can still keep the shadows near you sharp.
export const presets = {
  low: {
    pixels: 1280 * 720, shadows: [896, 512], shadowFar: 43, farShadowFrames: 12,
    far: 198, tiny: 3.5, haze: 0.009, ao: 0, bloom: 0, terrain: [768, 256], rain: 0.42,
  },
  medium: {
    pixels: 1920 * 1080, shadows: [1152, 768], shadowFar: 58, farShadowFrames: 8,
    far: 460, tiny: 2.5, haze: 0.0044, ao: 0.85, bloom: 0.05, terrain: [1536, 512], rain: 0.7,
    samples: 2, shadeScale: 3, taps: 6, contact: 0, blooms: 3, shafts: 0, sharpen: 0.13,
  },
  high: {
    pixels: 1920 * 1080, shadows: [1536, 1280], shadowFar: 68, farShadowFrames: 5,
    far: 920, tiny: 1.5, haze: 0.0026, ao: 1, bloom: 0.06, terrain: [2048, 640], rain: 1,
    samples: 4, shadeScale: 2, taps: 8, contact: 6, blooms: 4, shafts: 0.5, sharpen: 0.16, rich: 1,
  },
}

// True while the picture goes straight to the screen, as on Low. Glows drawn there are added after
// the tone curve, so the night lights have to allow for it.
export const direct = { value: false }

export const isQuality = (value) => value === 'auto' || Object.hasOwn(presets, value)
export function chosen() {
  if (!globalThis.location) return 'auto'
  const query = new URLSearchParams(location.search).get('quality')
  if (isQuality(query)) return query
  try {
    const saved = localStorage.getItem('cc:quality')
    if (isQuality(saved)) return saved
  } catch {}
  return 'auto'
}
// Automatic's steps from best to lowest: a setting and a share of its pixels. The last one is the
// floor; nothing below it still looks right.
export const ladder = [['high', 1], ['high', 0.72], ['medium', 1], ['medium', 0.72], ['low', 1], ['low', 0.8]]
function remembered() {
  try { const i = JSON.parse(localStorage.getItem('cc:auto')); return ladder[i] ? i : null } catch { return null }
}
// Start desktop play on High and touch devices on Medium in Automatic mode, or where it settled last time.
export const preference = (mode = chosen()) => {
  if (mode !== 'auto') return mode
  const last = remembered()
  if (last !== null) return ladder[last][0]
  return globalThis.matchMedia?.('(pointer: coarse) and (hover: none)').matches ? 'medium' : 'high'
}
// Watches frame times in Automatic mode and answers with a new step when one is due, else nothing.
// Eight seconds under 48 frames a second go one step down (four, if under 30). Half a minute of a
// steady 60 tries one step up; a step that then fails is left alone twice as long each time.
// A browser saving power holds frames to thirty a second whatever is drawn. If the floor is reached
// from thirty and the frames still come at thirty, quality was not the reason: go back and stay.
const halved = (mean) => Math.abs(mean * 30 - 1) < 0.07
export function pace(quality, from = remembered()) {
  let rung = from !== null && ladder[from]?.[0] === quality ? from : ladder.findIndex(([q]) => q === quality)
  let time = 0, frames = 0, late = 0, slow = 0, fast = 0, clock = 0, last, tried = null
  let descent = null, held = false
  const barred = ladder.map(() => ({ until: 0, wait: 120 }))
  const move = (to) => {
    rung = to; slow = fast = 0; clock = 0
    try { localStorage.setItem('cc:auto', to) } catch {}
    return { quality: ladder[to][0], scale: ladder[to][1] }
  }
  let now = 0
  const step = (t) => {
    const gap = t - last
    last = t
    // A hidden tab or a loading pause says nothing about speed, and nor do the first few seconds.
    if (!(gap > 0 && gap < 0.25)) return
    now += gap
    if ((clock += gap) < 5) return
    time += gap; frames++
    if (gap > 1 / 45) late++
    if (time < 4) return
    const mean = time / frames, jerky = late / frames
    time = frames = late = 0
    if (mean > 1 / 48) {
      fast = 0
      if (held && halved(mean)) return
      held = false
      if (++slow < 2 && mean <= 1 / 30) return
      if (rung < ladder.length - 1) {
        // A step up that did not hold is not tried again for a while.
        if (tried === rung) { barred[rung].until = now + barred[rung].wait; barred[rung].wait *= 2 }
        tried = null
        descent ??= { rung, capped: halved(mean) }
        return move(rung + 1)
      }
      if (descent?.capped && halved(mean)) {
        const back = descent.rung
        held = true; descent = null
        return move(back)
      }
    } else {
      slow = 0; descent = null; held = false
      if (mean < 1 / 57 && jerky < 0.03) fast++
      else fast = 0
      if (fast >= 8 && rung > 0 && now >= barred[rung - 1].until) { tried = rung - 1; return move(rung - 1) }
    }
  }
  step.scale = () => ladder[rung][1]
  return step
}


// ---- Shared shader chunks -------------------------------------------------
// Haze is applied to linear light before the film curve, so the direct Low path
// and the HDR path give the same picture. Every built-in material gets it.
const chunk = T.ShaderChunk
function swap(name, from, to) {
  if (!chunk[name].includes(from)) throw Error('three.js changed its ' + name + ' shader')
  chunk[name] = chunk[name].replace(from, to)
}
chunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAir;\n#endif'
chunk.fog_vertex = '#ifdef USE_FOG\nvAir=mvPosition.xyz*mat3(viewMatrix);\n#endif'
chunk.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vAir;uniform float fogDensity;
${airPars}
uniform vec4 airWet;
float wetHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wetNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wetHash(i),wetHash(i+vec2(1.,0.)),f.x),mix(wetHash(i+vec2(0.,1.)),wetHash(i+1.),f.x),f.y);}
vec3 throughAir(vec3 c){
  float span=length(vAir);
  vec3 way=vAir/max(span,.001);
  // Haze thins with height. Integrate it along the ray.
  float rise=clamp(way.y*span*airShape.x,-4.,8.);
  float column=abs(rise)<.01?1.-rise*.5:(1.-exp(-rise))/rise;
  float depth=span*fogDensity*airShape.y*exp(-airShape.x*max(cameraPosition.y,0.))*column;
  // Keep downward views legible without thinning the horizon or exposing the far clip.
  depth*=1.-.26*smoothstep(18.,95.,cameraPosition.y)*smoothstep(.12,.72,-way.y);
  float edge=span/airShape.z;edge*=edge;edge*=edge;
  return mix(airColor(way),c,exp(-depth-edge*edge));
}
#endif`
chunk.fog_fragment = ''
// A soft shadow edge reads the map sixteen times for every lit pixel, a large part of what a picture
// costs. High keeps that. The other settings read nine, which gives an edge about two thirds as wide.
// A light says which through its radius (1 soft, 0 nine reads), so changing setting needs no recompile.
swap('shadowmap_pars_fragment', '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
if (shadowRadius < 0.5) {
  vec2 texel = 1.0 / shadowMapSize, at = shadowCoord.xy * shadowMapSize, near = floor(at), lean = (at - near - 0.5) * 0.5;
  vec2 uv = (near + 0.5) * texel, low = 0.25 - lean, high = 0.25 + lean;
  #define LIT(x, y) texture2DCompare(shadowMap, uv + texel * vec2(x, y), shadowCoord.z)
  shadow = low.y * (low.x * LIT(-1.0, -1.0) + 0.5 * LIT(0.0, -1.0) + high.x * LIT(1.0, -1.0))
    + 0.5 * (low.x * LIT(-1.0, 0.0) + 0.5 * LIT(0.0, 0.0) + high.x * LIT(1.0, 0.0))
    + high.y * (low.x * LIT(-1.0, 1.0) + 0.5 * LIT(0.0, 1.0) + high.x * LIT(1.0, 1.0));
  #undef LIT
} else {`)
swap('shadowmap_pars_fragment', '#elif defined( SHADOWMAP_TYPE_VSM )', '}\n#elif defined( SHADOWMAP_TYPE_VSM )')
// Rain on everything that faces the sky: darker and glossier, with puddles that mirror the sky and
// rings where drops land. This chunk runs after the normal is known and before any light is added.
chunk.clearcoat_normal_fragment_begin += `
#ifdef USE_FOG
if(airWet.x>.004){
  vec3 wetAt=cameraPosition+vAir,wetUp=inverseTransformDirection(normal,viewMatrix),wetWay=normalize(vAir);
  float level=smoothstep(.5,.95,wetUp.y),wetFar=length(vAir),soak=airWet.x*(.1+.9*level),puddle=0.;
  float green=smoothstep(.0,.04,diffuseColor.g-diffuseColor.r);
  if(wetUp.y>.96)puddle=smoothstep(.52,.68,wetNoise(wetAt.xz*.5)*.8+wetNoise(wetAt.xz*1.9)*.2)*smoothstep(.96,.99,wetUp.y)*(1.-green)*airWet.x;
  if(puddle>.02){
    vec2 ring=vec2(0.);
    if(wetFar<20.*airWet.w&&airWet.z>.05)for(int k=0;k<2;k++){
      vec2 q=wetAt.xz*(2.2+float(k)*1.3)+float(k)*7.3,cell=floor(q),o=fract(q)-.5;
      float seed=wetHash(cell),beat=fract(airWet.y*(.9+seed*.5)+seed*9.),r=length(o)+1e-4;
      ring+=o/r*sin((r-beat*.5)*46.)*smoothstep(.1,.0,abs(r-beat*.5))*(1.-beat)*step(seed,.75);
    }
    normal=normalize((viewMatrix*vec4(normalize(vec3(ring.x*.12,1.,ring.y*.12)),0.)).xyz);
    wetUp=inverseTransformDirection(normal,viewMatrix);
  }
  // Water is darker than the wet paving round it and gives the sky back only at a low angle. A
  // glossy puddle and a bright one on top of that read as a patch of snow.
  diffuseColor.rgb*=1.-soak*.42-puddle*.42;
  roughnessFactor=mix(roughnessFactor,mix(.42,.6,puddle),soak*level);
  float skim=pow(1.-clamp(dot(-wetWay,wetUp),0.,1.),5.);
  vec3 up=reflect(wetWay,wetUp);up.y=abs(up.y);
  totalEmissiveRadiance+=airColor(up)*(puddle*(.01+.22*skim)+soak*level*(1.-green*.7)*.12*skim);
}
#endif`
chunk.tonemapping_fragment =
  '#ifdef USE_FOG\ngl_FragColor.rgb=throughAir(gl_FragColor.rgb);\n#endif\n' + chunk.tonemapping_fragment
for (const { uniforms } of Object.values(T.ShaderLib)) if (uniforms?.fogDensity) Object.assign(uniforms, air, { airWet: wet })

// AgX film curve (Troy Sobotka; fit by Benjamin Wrensch) with a mild grade.
// It rolls saturated light off toward white, which keeps skin from going orange.
swap(
  'tonemapping_pars_fragment',
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping(vec3 color){
  const mat3 into=mat3(.842479,.0423282,.0423757,.0784336,.8784686,.0784336,.0792237,.0791661,.879143);
  const mat3 back=mat3(1.196879,-.0528969,-.0529716,-.0980209,1.1519031,-.0980435,-.0990297,-.0989612,1.1510737);
  vec3 x=into*max(color*toneMappingExposure,vec3(0.));
  x=clamp((log2(max(x,1e-6))+12.47393)/16.5,0.,1.);
  vec3 y=x*x,z=y*y;
  x=15.5*z*y-40.14*z*x+31.96*z-6.868*y*x+.4298*y+.1191*x-.00232;
  x=1.05*pow(max(x,vec3(0.)),vec3(1.42));
  float l=dot(x,vec3(.2126,.7152,.0722));
  // Full colour for soft tones, less for ones that are already strong, so brick stays brick.
  float top=max(x.r,max(x.g,x.b)),rich=(top-min(x.r,min(x.g,x.b)))/max(top,.001);
  // Leaves and lawns are held back a little, or they turn lime and look moulded.
  float leaf=smoothstep(.0,.15,(x.g-max(x.r,x.b))/max(top,.001));
  x=l+(x-l)*mix(mix(1.26,.92,smoothstep(.4,.95,rich)),.98,leaf);
  // Cool the deep shadows, warm the highlights, by a hair.
  x*=mix(vec3(1.07,1.0,.89),vec3(1.03,1.005,.955),smoothstep(.05,.7,l));
  return pow(clamp(back*x,0.,1.),vec3(2.2));
}`,
)

// ---- Post passes ----------------------------------------------------------
const vertexShader = `varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`
const plane = new T.PlaneGeometry(2, 2)
function pass(fragmentShader, uniforms, extra = {}) {
  const scene = new T.Scene()
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    ...extra,
  })
  const mesh = new T.Mesh(plane, mat)
  mesh.frustumCulled = false
  scene.add(mesh)
  scene.matrixWorldAutoUpdate = false
  scene.material = mat
  return scene
}
const depthPars = `
varying vec2 st;
uniform sampler2D zBuffer;
uniform vec2 texel,lens;
uniform float nearPlane,farPlane;
float depthAt(vec2 p){
 float z=texture2D(zBuffer,p).x;
 return nearPlane/(1.-z+z*nearPlane/farPlane);
}`
// Half resolution. R: ambient occlusion, G: contact shadow, BA: packed depth.
const occlude = `${depthPars}
uniform vec3 toLight;
vec3 place(vec2 p,float d){return vec3((p*2.-1.)*lens*d,-d);}
// Read whole depth pixels and place them at their own centres. Anything else
// makes flat ground shade itself in bands at shallow angles.
vec2 snap(vec2 p){return (floor(p/texel)+.5)*texel;}
vec3 at(vec2 p){p=snap(p);return place(p,depthAt(p));}
void main(){
 vec2 here=snap(st+texel*.25);
 float d=depthAt(here);
 // Store linear depth below the AO cutoff to preserve precision on the long view.
 vec2 pack=fract(min(.9999,d/70.)*vec2(1.,255.));pack.x-=pack.y/255.;
 gl_FragColor=vec4(1.,1.,pack);
 if(d>70.)return;
 vec3 p=place(here,d);
 vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
 vec3 r=at(here+dx)-p,l=p-at(here-dx),u=at(here+dy)-p,b=p-at(here-dy);
 vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
 vec2 cell=mod(floor(gl_FragCoord.xy),4.);
 float order=mod(cell.x*5.+cell.y*7.+floor(cell.y*.5)*2.,16.)/16.;
 float radius=.62,reach=min(radius/(d*lens.y*2.),.14),sum=0.;
 vec2 aspect=vec2(lens.y/lens.x,1.);
 for(int i=0;i<TAPS;i++){
  float k=(float(i)+.35+order*.6)/float(TAPS),a=float(i)*2.39996+order*6.28318;
  vec3 q=at(here+vec2(cos(a),sin(a))*aspect*reach*k)-p;
  float m=dot(q,q),f=max(0.,1.-m/(radius*radius));
  sum+=max(0.,dot(q,n)-.008-d*.0016)/sqrt(m+.0004)*f;
 }
 float open=clamp(1.-sum*1.9/float(TAPS),0.,1.);
 float sunlit=1.;
#if STEPS>0
 if(d<26.&&dot(n,toLight)>.05){
  float len=.1+d*.022;
  vec3 from=p+n*(.006+d*.0012);
  for(int i=0;i<STEPS;i++){
   vec3 q=from+toLight*len*(float(i)+.4+order)/float(STEPS);
   vec2 s=q.xy/(-q.z*lens)*.5+.5;
   vec3 hit=at(s);
   float gap=hit.z-q.z;
   // The blocker must stand clear of the surface that receives the shadow.
   if(gap>.003+d*.0009&&gap<.09+d*.012&&dot(hit-p,n)>.008+d*.0025){sunlit=float(i)/float(STEPS)*.55;break;}
  }
  sunlit=mix(sunlit,1.,smoothstep(16.,26.,d));
 }
#endif
 float fade=smoothstep(42.,70.,d);
 gl_FragColor.rg=vec2(mix(open*open*(3.-2.*open)*.4+open*.6,1.,fade),sunlit);
}`
// Four-by-four filtering cancels the repeated sample rotation on one surface.
const smooth4 = `
varying vec2 st;uniform sampler2D shade;uniform vec2 shadeTexel;
void main(){
 vec4 mid=texture2D(shade,st);
 float d=(mid.b+mid.a/255.)*70.,w=0.;vec2 sum=vec2(0.);
 for(int i=0;i<4;i++)for(int j=0;j<4;j++){
  vec4 s=texture2D(shade,st+(vec2(float(i),float(j))-1.5)*shadeTexel);
  float k=max(1e-4,1.-abs((s.b+s.a/255.)*70.-d)/(.05+d*.035));
  sum+=s.rg*k;w+=k;
 }
 gl_FragColor=vec4(sum/w,mid.ba);
}`
const shrink = `
varying vec2 st;uniform sampler2D source;uniform vec2 pixel;uniform float cut;
vec3 pick(vec2 o){
 vec3 c=min(texture2D(source,st+o*pixel).rgb,vec3(24.));
 if(cut>0.){
  // Soft knee, and a weight that stops single hot pixels from flickering.
  float l=max(c.r,max(c.g,c.b)),k=clamp(l-cut*.6,0.,cut*.8);
  c*=max(l-cut,k*k/(cut*1.6))/max(l,1e-4);
  c/=1.+l*.22;
 }
 return c;
}
void main(){
 vec3 c=pick(vec2(0.))*.25;
 c+=(pick(vec2(-1.,-1.))+pick(vec2(1.,-1.))+pick(vec2(-1.,1.))+pick(vec2(1.,1.)))*.125;
 c+=(pick(vec2(-2.,0.))+pick(vec2(2.,0.))+pick(vec2(0.,-2.))+pick(vec2(0.,2.)))*.0625;
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
}`
const spread = `
varying vec2 st;uniform sampler2D source;uniform vec2 pixel;uniform float blend;
void main(){
 vec3 c=texture2D(source,st).rgb*4.;
 for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=texture2D(source,st+vec2(float(i),float(j))*pixel).rgb;
 c+=(texture2D(source,st+vec2(pixel.x*1.5,0.)).rgb+texture2D(source,st-vec2(pixel.x*1.5,0.)).rgb
    +texture2D(source,st+vec2(0.,pixel.y*1.5)).rgb+texture2D(source,st-vec2(0.,pixel.y*1.5)).rgb)*2.;
 gl_FragColor=vec4(c/16.*blend,1.);
}`
const rays = `
varying vec2 st;uniform sampler2D zBuffer;uniform vec3 beam;uniform vec2 lens;
void main(){
 vec2 way=(beam.xy-st)/20.,p=st;
 float sum=0.,fall=1.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 p+=way*j;
 for(int i=0;i<18;i++){
  float r=length((p-beam.xy)*vec2(lens.x/lens.y,1.));
  sum+=step(.99999,texture2D(zBuffer,p).x)*smoothstep(.55,0.,r)*fall;
  fall*=.95;p+=way;
 }
 gl_FragColor=vec4(vec3(sum/12.),1.);
}`
const compose = `${depthPars}
uniform sampler2D world,glow,shade,shafts;
uniform float gain,ao,sharpen,contact;
uniform vec2 shadeTexel;
uniform vec3 beam,beamColor;
float luma(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}
vec3 tame(vec3 c){return c/(1.+luma(c));}
void main(){
 vec3 c=texture2D(world,st).rgb;
 // Sharpen in a compressed range so bright edges do not ring.
 vec3 t=tame(c),near4=tame(texture2D(world,st-vec2(texel.x,0.)).rgb)+tame(texture2D(world,st+vec2(texel.x,0.)).rgb)
  +tame(texture2D(world,st-vec2(0.,texel.y)).rgb)+tame(texture2D(world,st+vec2(0.,texel.y)).rgb);
 float edge=luma(t-near4*.25);
 c*=clamp(1.+clamp(edge,-.05,.05)*sharpen*4./max(luma(t),.03),.75,1.3);
 float d=depthAt(st);
 if(d<70.&&ao>0.){
  // Depth-aware upsample of the half-resolution shading.
  vec2 sum=vec2(0.);float w=0.;
  for(int i=0;i<2;i++)for(int j=0;j<2;j++){
   vec4 s=texture2D(shade,st+(vec2(float(i),float(j))-.5)*shadeTexel);
   float k=1./(.004+abs((s.b+s.a/255.)*70.-d)/d);
   sum+=s.rg*k;w+=k;
  }
  sum/=w;
  float bright=luma(c);
  // Occlusion belongs to the ambient light, so direct sun keeps most of its strength.
  float open=mix(1.,sum.x,ao*mix(1.,.5,smoothstep(.12,.7,bright)));
  c*=mix(vec3(open),vec3(1.),vec3(.1,.05,.03)*(1.-open));
  c*=1.-(1.-sum.y)*contact*smoothstep(.05,.3,bright);
 }
 c+=texture2D(glow,st).rgb*gain;
 if(beam.z>0.)c+=beamColor*texture2D(shafts,st).r*beam.z;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 vec2 q=st-.5;
 gl_FragColor.rgb*=1.-dot(q,q)*.3;
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
}`

export function grading(renderer, scene, camera, sun, initial = preference()) {
  if (!renderer.isWebGLRenderer) return { draw: () => renderer.render(scene, camera), set: () => {} }
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  let quality,
    config,
    split,
    lastAspect = 0,
    lastFit = 0,
    frame = 0
  const anchor = new T.Vector3(),
    orientation = new T.Quaternion(),
    lastSun = new T.Vector3(),
    farSun = new T.Vector3()
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const gl = renderer.getContext()
  const maxSamples = hdr ? (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)?.[0] ?? 0) : 0
  let world, shadeA, shadeB, shaftMap
  const chain = []
  const one = (value) => ({ value })
  const uniforms = {
    world: one(null),
    glow: one(null),
    shade: one(null),
    shafts: one(null),
    zBuffer: one(null),
    texel: one(new T.Vector2()),
    shadeTexel: one(new T.Vector2()),
    lens: one(new T.Vector2()),
    toLight: one(new T.Vector3()),
    beam: one(new T.Vector3()),
    beamColor: one(new T.Color()),
    gain: one(0),
    ao: one(0),
    contact: one(0),
    sharpen: one(0),
    nearPlane: one(camera.near),
    farPlane: one(camera.far),
  }
  const local = { source: one(null), pixel: one(new T.Vector2()), cut: one(0), blend: one(1) }
  const occlusion = pass(occlude, uniforms, { defines: { TAPS: 8, STEPS: 0 } }),
    blur = pass(smooth4, uniforms),
    down = pass(shrink, local),
    up = pass(spread, local, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }),
    beams = pass(rays, uniforms),
    finish = pass(compose, uniforms, { toneMapped: true })
  function run(scene, target) {
    renderer.setRenderTarget(target)
    renderer.render(scene, screen)
  }
  const target = (w, h, options) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, ...options })
  function drop() {
    for (const t of [world, shadeA, shadeB, shaftMap, ...chain]) t?.dispose()
    world?.depthTexture?.dispose()
    world = shadeA = shadeB = shaftMap = null
    chain.length = 0
  }
  function allocate(w, h) {
    drop()
    world = target(w, h, { depthBuffer: true, samples: Math.min(config.samples, maxSamples) })
    world.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType)
    const hw = Math.ceil(w / config.shadeScale),
      hh = Math.ceil(h / config.shadeScale),
      byte = { type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }
    shadeA = target(hw, hh, byte)
    shadeB = target(hw, hh, byte)
    if (config.shafts) shaftMap = target(Math.ceil(w / 4), Math.ceil(h / 4), { type: T.UnsignedByteType })
    for (let i = 0, k = 4; i < config.blooms; i++, k *= 2)
      chain.push(target(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))))
    uniforms.world.value = world.texture
    uniforms.zBuffer.value = world.depthTexture
    uniforms.glow.value = chain[0].texture
    uniforms.shafts.value = shaftMap?.texture ?? null
    uniforms.texel.value.set(1 / w, 1 / h)
    uniforms.shadeTexel.value.set(1 / hw, 1 / hh)
  }

  // ---- Image-based light --------------------------------------------------
  // Six small sky faces, then one filter pass. While the sun creeps along only
  // one of these seven steps runs in a frame; a jump in time does all of them.
  const dome = hdr && lightDome(),
    cube = hdr && new T.WebGLCubeRenderTarget(64, { type: T.HalfFloatType, generateMipmaps: false }),
    probe = hdr && new T.CubeCamera(0.1, 20, cube),
    filter = hdr && new T.PMREMGenerator(renderer)
  let light = null,
    stage = -1
  const lit = new T.Vector3(0, -9, 0)
  function skyProbe(at) {
    if (!hdr) return
    const moved = lit.distanceTo(at)
    if (!light || moved > 0.24) {
      probe.update(renderer, dome)
      light = filter.fromCubemap(cube.texture, light)
      scene.environment = light.texture
      lit.copy(at)
      stage = -1
      return
    }
    if (stage < 0 && moved > (quality === 'low' ? 0.06 : 0.028)) {
      lit.copy(at)
      stage = 0
    }
    if (stage < 0) return
    const old = renderer.getRenderTarget()
    if (stage < 6) {
      renderer.setRenderTarget(cube, stage)
      renderer.render(dome, probe.children[stage])
      stage++
    } else {
      filter.fromCubemap(cube.texture, light)
      stage = -1
    }
    renderer.setRenderTarget(old)
  }

  const seen = new WeakSet()
  function setup(m) {
    if (!m?.isMeshStandardMaterial || seen.has(m)) return
    seen.add(m)
    // Leaves get smooth edges from the multisampled image.
    if (m.alphaTest > 0 && !m.transparent) m.alphaToCoverage = true
    const before = m.onBeforeCompile,
      key = m.customProgramCacheKey()
    split.setupMaterial(m)
    const light = m.onBeforeCompile
    m.onBeforeCompile = function (shader, r) {
      light(shader)
      before.call(this, shader, r)
    }
    m.customProgramCacheKey = () => key + '|tempeCSM'
    m.addEventListener('dispose', () => split.shaders.delete(m))
  }
  // The cascades follow a stand-in camera whose lens changes in coarse steps,
  // so shadows hold still while the view widens during a run.
  const fit = new T.PerspectiveCamera(56, 1, camera.near, camera.far)
  fit.matrixAutoUpdate = false
  function set(level) {
    if (level === quality) return
    quality = level
    config = presets[level]
    // Keep one rig across setting changes. Resize its maps without recompiling materials.
    if (!split) {
      split = new CSM({
        camera: fit,
        parent: scene,
        cascades: 2,
        mode: 'custom',
        // A tight first cascade gives crisp contact around the player.
        customSplitsCallback: (n, near, far, out) => out.push(quality === 'low' ? 0.2 : 0.165, 1),
        maxFar: 96,
        lightNear: 0.5,
        lightFar: 241,
        lightMargin: 68,
        shadowMapSize: config.shadows[0],
        shadowBias: -0.000075,
      })
      split.fade = true
      sun.visible = false
    }
    split.maxFar = config.shadowFar
    direct.value = !hdr || !config.ao
    rich.value = config.rich || 0
    split.lights.forEach((l, i) => {
      l.shadow.normalBias = i ? 0.075 : 0.028
      l.shadow.radius = config.rich || 0
      if (l.shadow.mapSize.x !== config.shadows[i]) {
        l.shadow.mapSize.setScalar(config.shadows[i])
        l.shadow.map?.dispose()
        l.shadow.map = null
      }
    })
    camera.far = fit.far = config.far
    camera.updateProjectionMatrix()
    air.airShape.value.z = config.far * 0.83
    uniforms.farPlane.value = camera.far
    uniforms.ao.value = config.ao
    uniforms.gain.value = config.bloom
    uniforms.sharpen.value = config.sharpen || 0
    uniforms.contact.value = config.contact ? 0.5 : 0
    if (config.taps) {
      occlusion.material.defines = { TAPS: config.taps, STEPS: config.contact }
      occlusion.material.needsUpdate = true
    }
    drop()
    lastAspect = 0
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.toneMapping = T.CustomToneMapping
  }
  set(initial)

  // Lights made by the view. It writes them every frame, before draw.
  const sky = {}
  let ambient, fill
  const tint = new T.Color(),
    spot = new T.Vector3()
  function balance(direction, day, room) {
    ambient ??= scene.children.find((o) => o.isHemisphereLight)
    fill ??= scene.children.find((o) => o.isDirectionalLight && o !== sun && !split.lights.includes(o))
    solve(direction, day, sky)
    const indoor = !!room || (ambient && ambient.intensity > 1.5)
    if (room) {
      // The rooms bring their own light. The sky only fills the glossy reflections.
      scene.environmentIntensity = 0.1 + 0.3 * day
      renderer.toneMappingExposure = room.exposure ?? 1.7
      lightPeople()
      return { color: sun.color, intensity: sun.intensity, indoor }
    }
    if (indoor) {
      scene.environmentIntensity = 0.12 + 0.25 * day
      renderer.toneMappingExposure = 1.35
      lightPeople()
      return { color: sun.color, intensity: sun.intensity, indoor }
    }
    // The sky map now carries the ambient colour. These two only soften it.
    scene.environmentIntensity = 0.72
    if (ambient) {
      const a = air.airAway.value,
        h = air.airHigh.value,
        b = 0.16
      ambient.intensity = (hdr ? 1 : 1.35) * (1 + 0.45 * day)
      // Evenings and nights stay readable: soft rose light at sunset, blue after dark.
      const g = sky.glow, n = sky.night * (1 - g)
      ambient.color.setRGB(h.x * 0.7 + a.x * b + g * 0.3 + n * 0.09, h.y * 0.6 + a.y * b + g * 0.4 + n * 0.15, h.z * 0.46 + a.z * b + g * 0.44 + n * 0.24)
      ambient.groundColor.setRGB(0.4, 0.29, 0.19).multiplyScalar(0.12 + day + g * 0.9)
    }
    if (fill) {
      // Portrait light on the select screen, a trace of bounce elsewhere.
      fill.intensity = fill.intensity > 0.9 ? 0.9 : 0.12 * day
      fill.color.set(0xfff0e2)
    }
    const s = sky.up
    // Fixed exposure for each hour: open up as the light goes.
    renderer.toneMappingExposure =
      (1.95 + 0.5 * sky.low * (1 - sky.night) + 1.6 * sky.night * (s < 0 ? 1 : 0.5)) * (sky.dim ?? 1)
    lightPeople(renderer.toneMappingExposure, sky)
    return sky
  }
  function draw(direction, day, room) {
    camera.updateMatrixWorld()
    const key = balance(direction, day, room)
    const lens = camera.fov <= 69 ? 69 : camera.fov <= 88 ? 88 : camera.fov <= 110 ? 110 : 130
    const refit = camera.aspect !== lastAspect || lens !== lastFit
    if (refit) {
      lastAspect = fit.aspect = camera.aspect
      lastFit = fit.fov = lens
      split.updateFrustums()
    }
    fit.matrixWorld.copy(camera.matrixWorld)
    // A change of weather relights the campus the same way a moving sun does.
    skyProbe(spot.set(sky.sun.x, sky.sun.y, sky.sun.z + sky.veil))
    // Move the caster in small steps so edges do not crawl every frame.
    if (lastSun.distanceToSquared(sky.direction) > 3e-6) lastSun.copy(sky.direction)
    split.lightDirection.copy(lastSun).negate()
    for (const l of split.lights) {
      l.color.copy(key.color)
      l.intensity = key.intensity
    }
    // Keep moving characters and the camera in sync with the near map. The
    // wide map can reuse its transform longer and refresh early on a cut or turn.
    frame++
    const near = split.lights[0].shadow
    const far = split.lights[1].shadow
    const moved = anchor.distanceToSquared(camera.position) > 6.25 ||
      Math.abs(orientation.dot(camera.quaternion)) < 0.992 || farSun.distanceToSquared(lastSun) > 0.01
    far.autoUpdate = false
    far.needsUpdate = refit || moved || !far.map || frame % config.farShadowFrames === 1
    near.autoUpdate = quality === 'high'
    near.needsUpdate = refit || moved || !near.map || frame % 2 === 0
    split.update()
    if (far.needsUpdate) {
      anchor.copy(camera.position)
      orientation.copy(camera.quaternion)
      farSun.copy(lastSun)
    }
    scene.traverseVisible((o) => {
      if (!o.isMesh) return
      if (Array.isArray(o.material)) o.material.forEach(setup)
      else setup(o.material)
    })
    if (!hdr || !config.ao) {
      renderer.render(scene, camera)
      return
    }
    const w = renderer.domElement.width,
      h = renderer.domElement.height
    if (world?.width !== w || world?.height !== h) allocate(w, h)
    renderer.setRenderTarget(world)
    renderer.render(scene, camera)
    const tall = Math.tan((camera.fov * Math.PI) / 360)
    uniforms.lens.value.set(tall * camera.aspect, tall)
    uniforms.nearPlane.value = camera.near
    // Shadow maps are not redrawn for the full-screen passes.
    const auto = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    if (config.ao) {
      uniforms.toLight.value.copy(lastSun).transformDirection(camera.matrixWorldInverse)
      uniforms.contact.value = config.contact && !key.indoor ? 0.5 * Math.min(1, key.intensity) : 0
      uniforms.shade.value = shadeA.texture
      run(occlusion, shadeA)
      run(blur, shadeB)
      uniforms.shade.value = shadeB.texture
    }
    // Progressive glow: shrink step by step, then add the levels on the way up.
    let from = world
    chain.forEach((to, i) => {
      local.source.value = from.texture
      local.pixel.value.set(1 / from.width, 1 / from.height).multiplyScalar(i ? 1 : 1.6)
      local.cut.value = i ? 0 : 1.15 / renderer.toneMappingExposure
      run(down, to)
      from = to
    })
    const clear = renderer.autoClear
    renderer.autoClear = false
    for (let i = chain.length - 1; i > 0; i--) {
      local.source.value = chain[i].texture
      local.pixel.value.set(1 / chain[i].width, 1 / chain[i].height)
      local.blend.value = 0.9
      run(up, chain[i - 1])
    }
    renderer.autoClear = clear
    uniforms.beam.value.z = 0
    if (config.shafts && !key.indoor && sky.up > -0.02) {
      spot.transformDirection(camera.matrixWorldInverse)
      if (spot.z < -0.25) {
        const x = 0.5 - spot.x / spot.z / tall / camera.aspect / 2,
          y = 0.5 - spot.y / spot.z / tall / 2,
          off = Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5))
        const k = config.shafts * (1 - T.MathUtils.smoothstep(off, 0.5, 0.95))
        if (k > 0.01) {
          uniforms.beam.value.set(x, y, k)
          tint.copy(sky.color).multiplyScalar(0.3 + 0.35 * sky.low)
          uniforms.beamColor.value.copy(tint)
          run(beams, shaftMap)
        }
      }
    }
    run(finish, null)
    renderer.shadowMap.autoUpdate = auto
  }
  return { draw, set }
}
