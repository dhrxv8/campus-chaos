import * as T from 'three'
import { clamp } from '../core/config.js'
// Real weather on top of the painted sky. sky.js calls veil() after it has worked out the
// light, view.js calls tick() once per frame. With no reading everything here is neutral.
// x: how far the cloud edge moves, y: grey ceiling 0 to 1, z: dust 0 to 1. A plain object,
// shared by the dome you see and the one that lights the campus.
export const clouds = { value: { x: 0, y: 0, z: 0, w: 0 } }
export const veilPars = `
uniform vec4 clouds;
vec3 ceiling(vec3 col){
  vec3 lid=mix(airAway,airHigh,.35)*1.12;
  return mix(col,lid,clamp(clouds.y*.94+clouds.z*.8,0.,.97));
}`
const now = { shift: 0, grey: 0, dust: 0, haze: 1, rain: 0, wet: 0, dim: 1 }
// How wet the ground is, 0 to 1. Every built-in material reads it, see grading.js.
export const wet = { value: { x: 0, y: 0, z: 0, w: 0 } }
let flash = 0, strike = 9, dark = 0
export function aim(w) {
  if (!w) return { shift: 0, grey: 0, dust: 0, haze: 1, rain: 0, wet: 0, dim: 1 }
  const { cloud, rain, dust, fog, storm } = w
  return {
    // The usual sky has a few clouds, so a few leaves it alone and none clears it.
    shift: cloud < 0.2 ? -0.08 : cloud < 0.6 ? (cloud - 0.2) * 0.16 : 0.04 + (cloud - 0.6) * 0.55,
    grey: Math.max(cloud > 0.6 ? (cloud - 0.6) * 1.9 : 0, rain ? 0.72 + rain * 0.08 : 0, storm ? 0.85 : 0),
    dust: dust ? 0.9 : 0,
    haze: 1 + (rain ? 0.5 + rain * 0.4 : 0) + (dust ? 9 : 0) + (fog ? 5 : 0),
    rain,
    wet: rain ? Math.min(1, 0.6 + rain * 0.2) : 0,
    // A film rain is darker than the real one, so lamps and windows glow.
    dim: storm ? 0.4 : rain ? 0.74 : dust ? 0.9 : 1,
  }
}
const mix = (a, b, k) => a + (b - a) * k
export function veil(air, inner, state) {
  const { grey, dust } = now, sum = clamp(grey + dust, 0, 1)
  state.veil = sum * 0.6
  // The night is dark enough already.
  state.dim = (1 - (1 - now.dim) * (1 - 0.85 * (state.night || 0)) + 0.3 * (state.night || 0) * grey) * (1 + flash)
  dark = state.night || 0
  if (!sum) return
  for (const u of [air.airAway, air.airToward, air.airHigh]) {
    const c = u.value, l = c.x * 0.2126 + c.y * 0.7152 + c.z * 0.0722
    const tone = dust > grey ? [1.42, 1, 0.58] : [0.86, 0.98, 1.2]
    ;['x', 'y', 'z'].forEach((k, i) => (c[k] = mix(c[k], l * tone[i] * (1 - grey * 0.22), sum * 0.88)))
  }
  for (const u of [inner.key, inner.bounce]) for (const k of ['x', 'y', 'z']) u.value[k] *= 1 - sum * (u === inner.key ? 0.72 : 0.35)
  inner.glow.value *= 1 - sum * 0.8
  state.glow *= 1 - sum * 0.8
  state.intensity *= 1 - sum * 0.9
}
const COUNT = 2600, BOX = 22, TALL = 14
function drops() {
  const at = new Float32Array(COUNT * 3).map(() => Math.random())
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('seed', new T.InstancedBufferAttribute(at, 3))
  const m = new T.Mesh(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { time: { value: 0 }, eye: { value: new T.Vector3() }, power: { value: 0 } },
    // Each drop keeps its place in the world and wraps around the camera as it moves.
    vertexShader: `attribute vec3 seed;uniform float time;uniform vec3 eye;varying float a;varying vec2 at;
void main(){
  vec3 box=vec3(${BOX}.,${TALL}.,${BOX}.);
  vec3 p=seed*box;p.y-=time*(13.+seed.x*5.);p.x+=time*1.9;
  p=mod(p-eye,box)-box*.5;
  a=smoothstep(${BOX / 2}.,5.,length(p.xz))*smoothstep(1.2,3.4,length(p));
  vec3 side=normalize(cross(vec3(-.12,1.,0.),p+1e-4));
  at=vec2(position.x,position.y);
  p+=eye+vec3(-.075,.62,0.)*position.y*(.7+seed.z*.6)+side*position.x*(.0045+.0011*length(p));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
    fragmentShader: `uniform float power;varying float a;varying vec2 at;
void main(){gl_FragColor=vec4(.6,.7,.84,a*power*(1.-at.x*at.x)*smoothstep(0.,.25,at.y)*smoothstep(1.,.4,at.y));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }))
  m.frustumCulled = false
  m.renderOrder = 101
  m.name = 'Rain'
  return m
}
export function weatherStage(scene) {
  let rain, started = false
  return {
    haze: () => now.haze,
    tick(w, dt, t, camera, outside, detail = 1) {
      const goal = aim(w), k = started ? 1 - Math.exp(-dt * 0.35) : 1
      // The first reading is simply there. Later changes roll in over several seconds.
      if (w) started = true
      for (const key of Object.keys(now)) now[key] = Math.abs(goal[key] - now[key]) < 0.004 ? goal[key] : mix(now[key], goal[key], key === 'wet' && goal.wet < now.wet ? k * 0.12 : k)
      Object.assign(clouds.value, { x: now.shift, y: now.grey, z: now.dust })
      Object.assign(wet.value, { x: outside ? now.wet : 0, y: t % 1000, z: now.rain, w: detail })
      // Far lightning: one soft glow, many seconds apart, and none for people who asked for less motion.
      flash *= Math.exp(-dt * 5)
      if (w?.storm && outside && (strike -= dt) < 0) {
        strike = 14 + Math.random() * 18
        if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) flash = 0.7
      }
      if (outside && now.rain > 0.05 && !rain) scene.add((rain = drops()))
      if (!rain) return
      rain.visible = outside && now.rain > 0.05
      const u = rain.material.uniforms
      u.time.value = t % 1000
      u.eye.value.copy(camera.position)
      u.power.value = Math.min(0.8, 0.4 + now.rain * 0.14) * (1 - dark * 0.5)
      rain.geometry.instanceCount = Math.round(COUNT * Math.min(1, 0.35 + now.rain * 0.24) * detail)
    },
  }
}
