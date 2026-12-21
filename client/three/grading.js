import * as T from 'three'
import { CSM } from './cascade.js'

export const presets = {
  low: { pixels: 1280 * 720, shadows: 1024, far: 198, ao: 0, bloom: 0 },
  medium: { pixels: 1920 * 1080, shadows: 1280, far: 266, ao: 0.65, bloom: 0.075 },
  high: { pixels: 1920 * 1080, shadows: 1536, far: 288, ao: 0.95, bloom: 0.12 },
}
export function preference() {
  try {
    const v = new URLSearchParams(location.search).get('quality') || localStorage.getItem('cc:quality')
    if (Object.hasOwn(presets, v)) return v
  } catch {}
  return 'medium'
}

// A half-float environment with an unclipped solar disc and warm desert ground bounce.
function arizona() {
  const w = 256,
    h = 128,
    data = new Uint16Array(w * h * 4)
  const sun = new T.Vector3(-0.68, 0.45, -0.58).normalize(),
    ray = new T.Vector3()
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const elev = ((j + 0.5) / h - 0.5) * Math.PI,
        angle = ((i + 0.5) / w - 0.5) * Math.PI * 2
      ray.set(Math.cos(angle) * Math.cos(elev), Math.sin(elev), Math.sin(angle) * Math.cos(elev))
      const haze = Math.exp(-4 * Math.abs(ray.y))
      const dot = Math.max(0, ray.dot(sun)),
        disk = 17 * dot ** 520 + 1.36 * dot ** 16
      const color = ray.y > 0 ? [0.17, 0.41, 0.86] : [0.36, 0.23, 0.14]
      const channels = [
        color[0] + haze * 0.7 + disk,
        color[1] + haze * 0.5 + disk * 0.84,
        color[2] + haze * 0.26 + disk * 0.67,
        1,
      ]
      channels.forEach((x, k) => {
        data[(j * w + i) * 4 + k] = T.DataUtils.toHalfFloat(x)
      })
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
const vertexShader = `varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`
function pass(fragmentShader, uniforms) {
  const scene = new T.Scene()
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthWrite: false,
    depthTest: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  mesh.frustumCulled = false
  scene.add(mesh)
  return scene
}
const extract = `
varying vec2 st;
uniform sampler2D world;
uniform vec2 texel;
void main(){
 vec3 light=vec3(0.);
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){
  vec3 a=texture2D(world,st+texel*vec2(float(i),float(j))*2.8).rgb;
  light+=max(a-vec3(1.1),vec3(0.));
 }
 gl_FragColor=vec4(light/9.,1.);
}`
const compose = `
varying vec2 st;
uniform sampler2D world,highlights,zBuffer;
uniform float gain,ao,nearPlane,farPlane;
uniform vec2 texel;
float depthAt(vec2 p){
 float z=texture2D(zBuffer,p).x;
 return nearPlane*farPlane/(farPlane-z*(farPlane-nearPlane));
}
float side(vec2 offset,float depth,float r){
 float dz=depth-depthAt(st+offset);
 return clamp((dz-.012)/r,-1.,1.)*(1.-smoothstep(.52*r,1.32*r,abs(dz)));
}
// Opposing samples cancel the gradient on unobstructed ground.
float valley(vec2 dir,float d,float r){
 vec2 off=dir*texel*clamp(r*375./d,1.2,12.);
 // Both taps must belong to nearby surfaces. This rejects silhouettes
 // where the sky or a person crosses a foreground depth discontinuity.
 float a=side(off,d,r),b=side(-off,d,r);
 return max(0.,a+b)*smoothstep(.0,.08,min(abs(a),abs(b))+.016);
}
float luma(vec3 v){return dot(v,vec3(.299,.587,.114));}
void main(){
 vec3 c=texture2D(world,st).rgb;
 vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
 vec3 a=texture2D(world,st-x).rgb,b=texture2D(world,st+x).rgb;
 vec3 u=texture2D(world,st-y).rgb,v=texture2D(world,st+y).rgb;
 vec2 g=vec2(luma(a-b),luma(u-v));
 float contrast=length(g);
 // Filter along contrasting edges without blurring low-frequency detail.
 if(contrast>.08){
   vec2 along=vec2(g.y,-g.x)*texel*.62/contrast;
   vec3 aa=(texture2D(world,st-along).rgb+texture2D(world,st+along).rgb)*.5;
   c=mix(c,aa,.67);
 }else c=max(c+(4.*c-a-b-u-v)*.056,vec3(0.));
 float d=depthAt(st);
 if(d<90.){
   float occ=valley(vec2(1.,0.),d,.165)+valley(vec2(0.,1.),d,.165)
    +valley(vec2(.71,.71),d,.36)+valley(vec2(-.71,.71),d,.36);
   c*=1.-min(.54,occ*.19*ao)*(1.-smoothstep(38.,90.,d));
 }
 vec3 glow=vec3(0.);
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)
    glow+=texture2D(highlights,st+vec2(float(i),float(j))*texel*5.7).rgb;
 c+=glow*gain/9.;
 c*=vec3(1.045,1.00,.968);
 c=(c*(2.44*c+.03))/(c*(2.43*c+.59)+.14);
 c=mix(vec3(luma(c)),c,1.055);
 c+=vec3(-.004,.004,.018)*max(0.,1.-luma(c)*1.7);
 c*=1.-.23*dot(st-.5,st-.5);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <colorspace_fragment>
}`
export function grading(renderer, scene, camera, sun) {
  if (!renderer.isWebGLRenderer) return { draw: () => renderer.render(scene, camera), set: () => {} }
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  let quality,
    config,
    split,
    lastAspect = 0,
    lastFov = 0,
    frame = 0
  const anchor = new T.Vector3(),
    orientation = new T.Quaternion()
  scene.environment = arizona()
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const world = new T.WebGLRenderTarget(1, 1, { type: hdr ? T.HalfFloatType : T.UnsignedByteType })
  world.depthTexture = new T.DepthTexture(1, 1)
  const highlights = new T.WebGLRenderTarget(1, 1, { type: world.texture.type, depthBuffer: false })
  const uniforms = {
    world: { value: world.texture },
    highlights: { value: highlights.texture },
    zBuffer: { value: world.depthTexture },
    texel: { value: new T.Vector2() },
    gain: { value: 0 },
    ao: { value: 0 },
    nearPlane: { value: camera.near },
    farPlane: { value: camera.far },
  }
  const bright = pass(extract, uniforms),
    finish = pass(compose, uniforms)
  const seen = new WeakSet()
  function setup(m) {
    if (!m?.isMeshStandardMaterial || seen.has(m)) return
    seen.add(m)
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
  function set(level) {
    quality = level
    config = presets[level]
    // Keep one rig across setting changes. Resize its maps without recompiling materials.
    if (!split) {
      split = new CSM({
        camera,
        parent: scene,
        cascades: 2,
        mode: 'practical',
        maxFar: 96,
        lightNear: 0.5,
        lightFar: 241,
        lightMargin: 68,
        shadowMapSize: config.shadows,
        shadowBias: -0.000075,
      })
      split.fade = true
      sun.visible = false
    }
    split.shadowMapSize = config.shadows
    split.maxFar = level === 'low' ? 43 : level === 'high' ? 68 : 58
    for (const l of split.lights) {
      l.shadow.normalBias = 0.032
      l.shadow.mapSize.setScalar(config.shadows)
      l.shadow.map?.dispose()
      l.shadow.map = null
    }
    camera.far = config.far
    uniforms.farPlane.value = camera.far
    uniforms.ao.value = config.ao
    uniforms.gain.value = config.bloom
    lastAspect = 0
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
  }
  set(preference())
  function draw(direction, day, t) {
    camera.updateMatrixWorld()
    if (camera.aspect !== lastAspect || Math.abs(lastFov - camera.fov) > 0.4) {
      lastAspect = camera.aspect
      lastFov = camera.fov
      split.updateFrustums()
    }
    scene.environmentIntensity = 0.09 + day * 0.32
    scene.environmentRotation.y = Math.atan2(direction.z, direction.x) - 0.7
    split.lightDirection.copy(direction).normalize().negate()
    for (const l of split.lights) {
      l.color.copy(sun.color)
      l.intensity = sun.intensity
    }
    split.update()
    // Keep near shadows synchronized with the animated pose. Distant objects
    // reuse the previous shadow transform until a new depth pass is drawn.
    const far = split.lights[1].shadow
    far.autoUpdate = false
    far.needsUpdate =
      !far.map ||
      ++frame % 2 === 0 ||
      anchor.distanceToSquared(camera.position) > 1 ||
      Math.abs(orientation.dot(camera.quaternion)) < 0.999
    if (far.needsUpdate) {
      anchor.copy(camera.position)
      orientation.copy(camera.quaternion)
    }
    scene.traverseVisible((o) => {
      if (o.isMesh) setup(o.material)
    })
    if (quality === 'low') {
      renderer.render(scene, camera)
      return
    }
    const w = renderer.domElement.width,
      h = renderer.domElement.height
    if (world.width !== w || world.height !== h) {
      world.setSize(w, h)
      highlights.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
      uniforms.texel.value.set(1 / w, 1 / h)
    }
    renderer.setRenderTarget(world)
    renderer.render(scene, camera)
    renderer.setRenderTarget(highlights)
    renderer.render(bright, screen)
    renderer.setRenderTarget(null)
    renderer.render(finish, screen)
  }
  return { draw, set }
}
