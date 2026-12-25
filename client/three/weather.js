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
const now = { shift: 0, grey: 0, dust: 0, haze: 1, rain: 0 }
export function aim(w) {
  if (!w) return { shift: 0, grey: 0, dust: 0, haze: 1, rain: 0 }
  const { cloud, rain, dust, fog, storm } = w
  return {
    // The usual sky has a few clouds, so a few leaves it alone and none clears it.
    shift: cloud < 0.2 ? -0.08 : cloud < 0.6 ? (cloud - 0.2) * 0.16 : 0.04 + (cloud - 0.6) * 0.55,
    grey: Math.max(cloud > 0.6 ? (cloud - 0.6) * 1.9 : 0, rain ? 0.72 + rain * 0.08 : 0, storm ? 0.85 : 0),
    dust: dust ? 0.75 : 0,
    haze: 1 + (rain ? 0.5 + rain * 0.4 : 0) + (dust ? 6 : 0) + (fog ? 5 : 0),
    rain,
  }
}
const mix = (a, b, k) => a + (b - a) * k
export function veil(air, inner, state) {
  const { grey, dust } = now, sum = clamp(grey + dust, 0, 1)
  state.veil = sum * 0.6
  if (!sum) return
  for (const u of [air.airAway, air.airToward, air.airHigh]) {
    const c = u.value, l = c.x * 0.2126 + c.y * 0.7152 + c.z * 0.0722
    const tone = dust > grey ? [1.32, 1, 0.66] : [0.94, 0.99, 1.08]
    ;['x', 'y', 'z'].forEach((k, i) => (c[k] = mix(c[k], l * tone[i] * (1 - grey * 0.22), sum * 0.88)))
  }
  for (const u of [inner.key, inner.bounce]) for (const k of ['x', 'y', 'z']) u.value[k] *= 1 - sum * (u === inner.key ? 0.72 : 0.35)
  inner.glow.value *= 1 - sum * 0.8
  state.glow *= 1 - sum * 0.8
  state.intensity *= 1 - sum * 0.8
}
const COUNT = 1100, BOX = 26, TALL = 15
function drops() {
  const at = new Float32Array(COUNT * 6), end = new Float32Array(COUNT * 2)
  for (let i = 0; i < COUNT; i++) {
    const p = [Math.random(), Math.random(), Math.random()]
    at.set([...p, ...p], i * 6)
    end[i * 2 + 1] = 1
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('end', new T.BufferAttribute(end, 1))
  const m = new T.LineSegments(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, eye: { value: new T.Vector3() }, power: { value: 0 } },
    // Each drop keeps its place in the world and wraps around the camera as it moves.
    vertexShader: `attribute float end;uniform float time;uniform vec3 eye;varying float a;
void main(){
  vec3 box=vec3(${BOX}.,${TALL}.,${BOX}.);
  vec3 p=position*box;p.y-=time*(15.+position.x*4.);p.x+=time*1.6;
  p=mod(p-eye,box)-box*.5;
  a=smoothstep(${BOX / 2}.,4.,length(p.xz))*smoothstep(.6,2.2,length(p));
  p+=eye;p.y+=end*.5;p.x-=end*.05;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
    fragmentShader: `uniform float power;varying float a;
void main(){gl_FragColor=vec4(.62,.7,.8,a*power);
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
    tick(w, dt, t, camera, outside) {
      const goal = aim(w), k = started ? 1 - Math.exp(-dt * 0.35) : 1
      // The first reading is simply there. Later changes roll in over several seconds.
      if (w) started = true
      for (const key of Object.keys(now)) now[key] = Math.abs(goal[key] - now[key]) < 0.004 ? goal[key] : mix(now[key], goal[key], k)
      Object.assign(clouds.value, { x: now.shift, y: now.grey, z: now.dust })
      if (now.rain > 0.05 && !rain) scene.add((rain = drops()))
      if (!rain) return
      rain.visible = outside && now.rain > 0.05
      const u = rain.material.uniforms
      u.time.value = t % 1000
      u.eye.value.copy(camera.position)
      u.power.value = Math.min(0.62, 0.26 + now.rain * 0.13)
      rain.geometry.setDrawRange(0, 2 * Math.round(COUNT * Math.min(1, 0.3 + now.rain * 0.25)))
    },
  }
}
