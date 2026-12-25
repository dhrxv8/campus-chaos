import * as T from 'three'
import { veil, clouds, veilPars } from './weather.js'

// One atmosphere drives everything: the dome, the image-based light, the haze
// on geometry and the colour of the sun. Plain {x,y,z} objects are used on
// purpose: three.js clones Vector and Color uniforms but shares plain objects.
const v3 = (x, y, z) => ({ x, y, z })
export const air = {
  airSun: { value: v3(0.6, 0.6, 0.5) },
  airAway: { value: v3(0.5, 0.56, 0.62) },
  airToward: { value: v3(0.95, 0.85, 0.7) },
  airHigh: { value: v3(0.2, 0.34, 0.6) },
  // 1 / haze height, density scale, distance at which the world closes, how low the sun is
  airShape: { value: { x: 0.018, y: 0.15, z: 235, w: 0 } },
}
const inner = {
  // relative air mass of the sun, strength, dusk fade, night amount
  sunMass: { value: { x: 1.2, y: 5, z: 1, w: 0 } },
  key: { value: v3(4, 3.8, 3.3) },
  moon: { value: v3(-0.4, 0.7, 0.5) },
  bounce: { value: v3(0.3, 0.24, 0.18) },
  // Painted sunset, 0 to 1
  glow: { value: 0 },
  // Real weather: shift of the cloud edge, grey ceiling, dust
  clouds,
}

// Vertical optical depths at roughly 650, 550 and 450 nm for clean desert air.
const rayleigh = [0.05, 0.108, 0.243],
  ozone = [0.021, 0.033, 0.002],
  dust = [0.062, 0.066, 0.07],
  dustColor = [0.97, 0.9, 0.79]
const total = rayleigh.map((a, i) => a + ozone[i] + dust[i])
const mass = (y) => 1 / (Math.max(y, 0) + 0.025 * Math.exp(-11 * Math.max(y, 0)))
const list = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`

// Exact single scattering through a flat slab plus an isotropic term for the
// light that bounces more than once. It reddens by itself as the sun sinks.
const scatter = `
vec3 skyLight(vec3 v){
  float mu=max(v.y,0.),mv=1./(mu+.025*exp(-11.*mu)),c=dot(v,airSun);
  const vec3 tau=${list(total)},ray=${list(rayleigh)},mie=${list(dust.map((a, i) => a * dustColor[i]))};
  float hg=.0325/pow(max(1.543-1.476*c,.02),1.5)+.022;
  vec3 x=tau*(sunMass.x-mv);
  x=mix(x,vec3(.001),lessThan(abs(x),vec3(.001)));
  vec3 slab=mv*exp(-tau*mv)*(1.-exp(-x))/x;
  vec3 again=(ray+mie)*.105*exp(-tau*sunMass.x*.42)*(1.-exp(-tau*mv))/tau*mix(vec3(1.),vec3(.47,.88,1.42),min(mu*2.4,1.));
  return (((ray*.0597*(1.+c*c)+mie*hg)*slab+again)*sunMass.y+vec3(.012,.036,.092)*airShape.w*smoothstep(.02,.6,mu))*sunMass.z;
}`
function skyLight(v, sun, m, strength, low) {
  const mv = mass(v[1]),
    c = v[0] * sun.x + v[1] * sun.y + v[2] * sun.z
  const hg = 0.0325 / Math.max(1.543 - 1.476 * c, 0.02) ** 1.5 + 0.022
  return total.map((tau, i) => {
    let x = tau * (m - mv)
    if (Math.abs(x) < 0.001) x = 0.001
    const slab = (mv * Math.exp(-tau * mv) * (1 - Math.exp(-x))) / x,
      mie = dust[i] * dustColor[i]
    const again =
      (((rayleigh[i] + mie) * 0.105 * Math.exp(-tau * m * 0.42) * (1 - Math.exp(-tau * mv))) / tau) *
      lerp(1, [0.47, 0.88, 1.42][i], Math.min(Math.max(v[1], 0) * 2.4, 1))
    const blue = [0.012, 0.036, 0.092][i] * low * step(0.02, 0.6, v[1])
    return ((rayleigh[i] * 0.0597 * (1 + c * c) + mie * hg) * slab + again) * strength + blue
  })
}
export const airPars = `
uniform vec3 airSun,airAway,airToward,airHigh;
uniform vec4 airShape;
vec3 airColor(vec3 v){
  float g=.5+.5*dot(normalize(vec3(v.x,0.,v.z)+1e-5),normalize(vec3(airSun.x,0.,airSun.z)+1e-5));
  vec3 c=mix(airAway,airToward,g*g*g);
  return mix(c,airHigh,clamp(v.y*1.35,0.,.8));
}`

const step = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
const lerp = (a, b, k) => a + (b - a) * k
const put = (o, a) => {
  o.x = a[0]
  o.y = a[1]
  o.z = a[2]
}
const gray = (a) => a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722
const nightHigh = [0.013, 0.021, 0.047],
  nightLow = [0.04, 0.04, 0.066],
  cityGlow = [0.085, 0.054, 0.036]

// The view keeps its shadow light at least 11 degrees above the horizon.
// Recover where the sun really is from that direction and the day amount.
export function solve(direction, day, state = {}) {
  let { x, y, z } = direction
  if (Math.abs(z - 31) < 1e-6 && Math.abs(x) <= 54.001) {
    const s =
      day > 0 && day < 1 ? (day - 0.46) / 4 : Math.sqrt(Math.max(0, 1 - (x / 54) ** 2)) * (day < 0.5 ? -1 : 1)
    y = s * 48
  }
  const n = Math.hypot(x, y, z),
    sun = v3(x / n, y / n, z / n),
    up = sun.y
  const dusk = up > 0.02 ? 1 : Math.exp((up - 0.02) * 11),
    night = 1 - step(-0.24, 0.0, up),
    m = Math.min(mass(Math.max(up, 0.018)), 21)
  const strength = 6.6
  put(air.airSun.value, [sun.x, sun.y, sun.z])
  Object.assign(inner.sunMass.value, { x: m, y: strength, z: dusk, w: night })
  // Painted evening: orange at the horizon, pink above it, violet overhead. Strongest at sunset.
  const glow = Math.exp(-(((up - 0.01) / 0.17) ** 2))
  inner.glow.value = glow
  // Sunlight after its trip through the air, softened toward white the way a
  // camera balanced for the scene would show it.
  let key = total.map((tau) => Math.exp(-tau * m))
  const g = gray(key),
    low = 1 - step(0.05, 0.42, up)
  key = key.map((k) => lerp(k, g, lerp(0.12, 0.2, low)) / Math.max(g, 1e-3))
  key = key.map((k, i) => lerp(k, [1.62, 0.9, 0.5][i], glow * 0.6))
  const force = lerp(1.9, 4.75, step(0.0, 0.4, up)) * step(-0.045, 0.07, up)
  put(inner.key.value, key.map((k) => (k * force) / Math.PI))
  // A nearly full moon stands opposite the sun.
  const mn = Math.hypot(x * 0.55, 40, 31)
  put(inner.moon.value, [(-x * 0.55) / mn, 40 / mn, 31 / mn])
  const h = Math.hypot(sun.x, sun.z) || 1,
    sx = sun.x / h,
    sz = sun.z / h,
    lift = 0.055
  const at = (a, b, e = lift) => skyLight([a * Math.sqrt(1 - e * e), e, b * Math.sqrt(1 - e * e)], sun, m, strength, low).map((c) => c * dusk)
  const dark = (a, city) => a.map((c, i) => c * 0.86 + night * lerp(nightLow[i], cityGlow[i], city))
  const dye = (a, b) => a.map((c, i) => lerp(c, b[i], glow * 0.8))
  const back = dye(dark(at(-sx, -sz).map((c, i) => c * 0.65 + at(-sz, sx)[i] * 0.35), 0.35), [0.5, 0.25, 0.23]),
    front = dye(dark(at(sx, sz), 0.6), [0.9, 0.42, 0.17]),
    high = dye(at(-sz, sx, 0.62).map((c, i) => c + night * nightHigh[i]), [0.24, 0.17, 0.33])
  air.airShape.value.w = low
  put(air.airAway.value, back)
  // Looking into the sun the haze glows, but it must never clip to white.
  const peak = Math.max(...front, 0.001),
    ease = Math.min(1, 1.12 / peak)
  put(air.airToward.value, front.map((c) => c * ease))
  put(air.airHigh.value, high)
  const lit = Math.max(0, up) * force
  put(
    inner.bounce.value,
    [0.36, 0.27, 0.2].map((a, i) => a * ((lit * key[i]) / Math.PI + high[i] * 0.9 + back[i] * 0.25)),
  )
  // Shadow caster: the sun while it matters, then the moon.
  const lunar = up < -0.045
  const e = Math.max(up, 0.155),
    f = Math.sqrt(1 - e * e) / h
  state.direction ??= new T.Vector3()
  if (lunar) state.direction.set(inner.moon.value.x, inner.moon.value.y, inner.moon.value.z)
  else state.direction.set(sun.x * f, e, sun.z * f)
  state.color ??= new T.Color()
  if (lunar) state.color.setRGB(0.6, 0.74, 1)
  else state.color.setRGB(...key)
  state.intensity = lunar ? 0.62 * step(0.045, 0.2, -up) : force
  state.up = up
  state.night = night
  state.low = low
  state.dusk = dusk
  state.glow = glow
  state.sun = sun
  veil(air, inner, state)
  return state
}

// Tiling noise: R soft billows, G finer billows, B cirrus fibres, A ridges.
let noiseMap
function noise() {
  if (noiseMap) return noiseMap
  const n = 256,
    data = new Uint8Array(n * n * 4)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const layer = (px, py) => {
    const grid = Float32Array.from({ length: px * py }, rnd)
    const at = (i, j) => grid[(j % py) * px + (i % px)]
    return (u, v) => {
      const x = u * px,
        y = v * py,
        i = Math.floor(x),
        j = Math.floor(y)
      let a = x - i,
        b = y - j
      a = a * a * a * (a * (a * 6 - 15) + 10)
      b = b * b * b * (b * (b * 6 - 15) + 10)
      return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b)
    }
  }
  const soft = [5, 10, 20, 40].map((p) => layer(p, p)),
    fine = [16, 32, 64, 128].map((p) => layer(p, p)),
    streak = [layer(4, 14), layer(8, 40), layer(16, 90), layer(30, 128)],
    ridge = [7, 17, 39, 90].map((p) => layer(p, 1))
  const sum = (f, u, v) => (f[0](u, v) * 8 + f[1](u, v) * 4 + f[2](u, v) * 2.2 + f[3](u, v) * 1.2) / 15.4
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = j / n,
        k = (j * n + i) * 4
      data[k] = 255 * sum(soft, u, v)
      data[k + 1] = 255 * sum(fine, u, v)
      data[k + 2] = 255 * sum(streak, u, v)
      data[k + 3] = 255 * sum(ridge, u, 0)
    }
  noiseMap = new T.DataTexture(data, n, n, T.RGBAFormat)
  noiseMap.wrapS = noiseMap.wrapT = T.RepeatWrapping
  noiseMap.magFilter = T.LinearFilter
  noiseMap.minFilter = T.LinearMipmapLinearFilter
  noiseMap.generateMipmaps = true
  noiseMap.needsUpdate = true
  return noiseMap
}

const vertexShader = `varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.0)).xyww;}`
const pars = `varying vec3 ray;
uniform vec4 sunMass;uniform vec3 key,moon,bounce;uniform float glow;
${airPars}${scatter}${veilPars}
vec3 evening(vec3 col,vec3 v){
  if(glow<.004)return col;
  float h=max(v.y,0.),toward=.5+.5*dot(normalize(v.xz+1e-5),normalize(airSun.xz+1e-5));
  vec3 low=mix(vec3(.86,.31,.17),vec3(1.12,.42,.09),toward*toward),mid=mix(vec3(.4,.14,.3),vec3(.72,.22,.2),toward),top=vec3(.085,.075,.29);
  vec3 paint=mix(mix(low,mid,smoothstep(.0,.3,h)),top,smoothstep(.2,.85,h));
  return mix(col,paint,glow*.86);
}
vec3 nightSky(vec3 v){
  float h=max(v.y,0.);
  // Phoenix lies to the west and north-west of Tempe.
  float town=.55+.45*dot(normalize(v.xz+1e-5),vec2(-.78,-.62));
  return mix(${list(nightLow)},${list(nightHigh)},smoothstep(0.,.48,h))+${list(cityGlow)}*exp(-h*9.)*town;
}`
export function skyDome(scene) {
  const shader = new T.ShaderMaterial({
    uniforms: {
      light: { value: 1 },
      sun: { value: new T.Vector3() },
      time: { value: 0 },
      sunset: { value: 1 },
      noiseMap: { value: noise() },
      ...air,
      ...inner,
    },
    depthWrite: false,
    side: T.BackSide,
    vertexShader,
    fragmentShader: `${pars}
uniform float time;uniform sampler2D noiseMap;
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float heap(vec2 p){
  float a=texture2D(noiseMap,p).r,b=texture2D(noiseMap,p*2.7+.31).g,c=texture2D(noiseMap,p*8.3-.17).g;
  return a*.76+b*.17+c*.07;
}
void main(){
  vec3 v=normalize(ray);
  float h=max(v.y,0.),night=sunMass.w,c=dot(v,airSun);
  vec3 col=skyLight(vec3(v.x,h,v.z));
  // A clearer painted blue overhead, for the friendly film look.
  col=max(mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.+.42*(1.-night)*smoothstep(0.,.3,h)),0.);
  col=ceiling(evening(col,v));
  if(night>.001){
    vec3 dark=nightSky(v);
    vec3 cell=floor(v*92.),at=normalize(cell+.28+.44*vec3(hash(cell),hash(cell+7.),hash(cell+19.)));
    float s=hash(cell+3.7),far=length(v-at)*92.;
    float star=smoothstep(.955,1.,s);
    dark+=mix(vec3(.72,.82,1.),vec3(1.,.86,.7),hash(cell+41.))*star*star*1.3*smoothstep(.13,.02,far)
      *(.8+.2*sin(time*2.3+s*900.))*smoothstep(.04,.4,h);
    float band=dot(v,normalize(vec3(.55,.35,-.76)));
    dark+=vec3(.017,.016,.022)*exp(-band*band*16.)*texture2D(noiseMap,v.xz*.9).r*smoothstep(.1,.6,h);
    vec3 off=v-moon;
    float d=length(off)/.0165;
    float face=smoothstep(1.,.93,d)*step(0.,dot(v,moon));
    float maria=texture2D(noiseMap,off.xy*9.+.4).r;
    dark=mix(dark,vec3(1.25,1.22,1.12)*(.62+.62*smoothstep(.3,.62,maria)),face);
    dark+=vec3(.16,.19,.25)*exp(-d*.42)+vec3(.018,.023,.035)*exp(-d*.07);
    col+=dark*night*(1.-clouds.y);
  }
  // Fair-weather cumulus under thin cirrus, both lit from the side of the sun.
  if(v.y>.015){
    vec2 p=v.xz/(v.y+.42)*.21+vec2(time*.0009,time*.00034);
    vec2 toSun=normalize((night>.9?moon.xz:airSun.xz)+1e-5);
    float d=heap(p),cover=smoothstep(.592,.642,d+clouds.x-night*.055);
    float fade=smoothstep(.02,.17,v.y);
    float wisp=texture2D(noiseMap,v.xz/(v.y+.7)*mat2(.97,.24,-.24,.97)*vec2(.3,.42)+(texture2D(noiseMap,p*.9).rg-.5)*.22+vec2(time*.0002,.2)).b;
    wisp=smoothstep(.44,.84,wisp)*.14*(1.-night*.6)*smoothstep(.4,.62,texture2D(noiseMap,p*.31+.6).r)*fade;
    vec3 lit=key*(night>.9?0.:1.)*.72+airHigh*.42+airAway*.16;
    float rim=pow(max(c,0.),9.);
    col=mix(col,lit*.62+airToward*(.16+rim*.55),wisp);
    if(cover>.003){
      float thick=max(0.,heap(p+toSun*.021)-.47)*4.2;
      float shade=exp(-thick*1.55)*mix(1.,.72,cover)+.16;
      vec3 body=key*(night>.9?0.:1.)*(.24+shade*.86)+airHigh*.5+airAway*.2+night*vec3(.03,.028,.035);
      body+=glow*mix(vec3(.3,.12,.17),vec3(.7,.26,.12),max(c,0.))*(.35+shade*.5);
      body+=key*rim*(1.-cover)*1.6;
      col=mix(col,body,cover*fade*mix(.93,1.,night));
    }
  }
  // Distant desert ranges close the view where the terrain ends.
  float turn=atan(v.x,-v.z)/6.28318;
  float broad=.5+.5*sin(turn*18.85+1.1)*sin(turn*31.4+4.);
  float back=(texture2D(noiseMap,vec2(turn*2.,.5)).a-.28)*.115*(.35+broad);
  float front=(texture2D(noiseMap,vec2(turn*3.+.37,.5)).a-.36)*.075*(1.25-broad);
  vec3 haze=airColor(vec3(v.x,0.,v.z));
  col=mix(haze,col,smoothstep(-.01,.1,v.y));
  float soft=fwidth(v.y)+.0004;
  vec3 rock=haze*vec3(.62,.68,.8);
  col=mix(col,mix(haze,rock,.62*smoothstep(-.012,.03,v.y)),smoothstep(soft,-soft,v.y-back));
  col=mix(col,mix(haze,rock*.8,.8*smoothstep(-.012,.026,v.y)),smoothstep(soft,-soft,v.y-front));
  if(v.y>max(back,front)){
    float open=1.-clouds.y;
    col+=open*key*vec3(1.,.9,.74)*(.42*pow(max(c,0.),900.)+.09*pow(max(c,0.),90.))*sunMass.z;
    col+=open*(key+.02)*26.*smoothstep(.999945,.99997,c)*sunMass.z;
  }
  gl_FragColor=vec4(max(col,vec3(0.))+(hash(vec3(gl_FragCoord.xy,1.))-.5)*.0035*(col+.02),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(155, 32, 16), shader)
  sky.name = 'Sky dome'
  sky.renderOrder = 100
  sky.frustumCulled = false
  scene.add(sky)
  return sky
}

// The same air without disc, clouds or stars, over sunlit desert ground.
export function lightDome() {
  const scene = new T.Scene()
  const dome = new T.Mesh(
    new T.SphereGeometry(5, 24, 12),
    new T.ShaderMaterial({
      uniforms: { ...air, ...inner },
      depthWrite: false,
      side: T.BackSide,
      vertexShader,
      fragmentShader: `${pars}
void main(){
  vec3 v=normalize(ray);
  vec3 col=ceiling(evening(min(skyLight(vec3(v.x,max(v.y,0.),v.z)),vec3(2.2)),v))+nightSky(v)*sunMass.w;
  gl_FragColor=vec4(mix(bounce+.012*sunMass.w,col,smoothstep(-.06,.03,v.y)),1.);
}`,
    }),
  )
  dome.frustumCulled = false
  scene.add(dome)
  return scene
}
