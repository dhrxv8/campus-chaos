// Steam, splashes, sparks and one very ambitious soup. Two point clouds and one set of droplets.
import * as T from 'three'
import { TABLE } from './shared.js'
const own = (g) => ((g.userData.own = true), g)
function cloud(root, max, blending) {
  const geo = own(new T.BufferGeometry()), live = [], put = (name, n) => { const a = new T.BufferAttribute(new Float32Array(max * n), n).setUsage(T.DynamicDrawUsage); geo.setAttribute(name, a); return a }
  const pos = put('position', 3), tint = put('tint', 4), size = put('size', 2)
  const px = { value: 700 }
  const points = new T.Points(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending, uniforms: { px },
    vertexShader: 'attribute vec4 tint;attribute vec2 size;uniform float px;varying vec4 c;varying float turn;void main(){c=tint;turn=size.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(px*size.x/-p.z,420.);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec4 c;varying float turn;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=(1.-r)*(1.-r);
      if(turn>=0.){float s=sin(turn),k=cos(turn);vec2 q=mat2(k,-s,s,k)*p;a*=.35+1.3*noise(q*1.9+turn*3.);}else a=pow(1.-r,3.)*1.4;
      gl_FragColor=vec4(c.rgb,c.a*a);}`,
  }))
  points.frustumCulled = false
  points.renderOrder = 6
  const size2 = new T.Vector2()
  points.onBeforeRender = (r, s, cam) => { const target = r.getRenderTarget(); px.value = (cam.projectionMatrix.elements[5] * (target ? target.height : r.getDrawingBufferSize(size2).y)) / 2 }
  root.add(points)
  return {
    points,
    clear() { live.length = 0 },
    add(p) { if (live.length >= max) live.shift(); live.push({ age: 0, vx: 0, vy: 0, vz: 0, lift: 0, drag: 1, grow: 0, turn: Math.random() * 6, spin: 0, ...p }) },
    step(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const a = live[i]
        a.age += dt
        if (a.age > a.life) { live.splice(i, 1); continue }
        const k = Math.exp(-a.drag * dt)
        a.vx *= k; a.vz *= k; a.vy = a.vy * k + a.lift * dt
        a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt
        a.turn += a.turn < 0 ? 0 : a.spin * dt
      }
      live.forEach((a, i) => {
        const k = a.age / a.life, f = Math.min(1, k * 6) * (1 - k)
        pos.setXYZ(i, a.x, a.y, a.z)
        tint.setXYZW(i, ...a.c, a.a * f)
        size.setXY(i, a.r + a.grow * a.age, a.turn)
      })
      geo.setDrawRange(0, live.length)
      pos.needsUpdate = tint.needsUpdate = size.needsUpdate = true
    },
  }
}
export function effects(root) {
  const soft = cloud(root, 240, T.NormalBlending), glow = cloud(root, 200, T.AdditiveBlending), r = Math.random, both = () => r() * 2 - 1
  const max = 300, drops = [], bead = new T.InstancedMesh(own(new T.IcosahedronGeometry(1, 2)), new T.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, envMapIntensity: 2.4, emissive: 0xffffff, emissiveIntensity: 0 }), max)
  // Droplets of a glowing drink should glow too. Each instance colour doubles as its light.
  bead.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor*.42*smoothstep(.75,1.,max(vColor.r,max(vColor.g,vColor.b)));') }
  bead.frustumCulled = false
  bead.count = 0
  bead.setColorAt(0, new T.Color(1, 1, 1))
  root.add(bead)
  // Paper confetti, drawn as thin instanced cards.
  const paper = [], cards = new T.InstancedMesh(own(new T.PlaneGeometry(0.045, 0.028)), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.7, emissive: 0x332a22 }), 170)
  cards.frustumCulled = false
  cards.count = 0
  cards.setColorAt(0, new T.Color(1, 1, 1))
  root.add(cards)
  const m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(), c = new T.Color(), up = new T.Vector3(0, 1, 0), e = new T.Euler()
  const drop = (d) => { if (drops.length >= max) drops.shift(); drops.push({ age: 0, wet: 0, ...d }) }
  const fx = {
    parts: [soft.points, glow.points, bead, cards], soft, glow,
    steam(x, y, z, k = 1) { soft.add({ x: x + both() * 0.02, y, z: z + both() * 0.02, vx: both() * 0.02 + 0.02, vy: 0.1 + r() * 0.07, vz: both() * 0.02, lift: 0.02, r: 0.035 * k, grow: 0.085 * k, life: 1.9 + r(), c: [1, 0.88, 0.78], a: 0.075, spin: both() * 0.6, drag: 0.2 }) },
    splash(x, y, z, tint, n = 26, power = 1) {
      for (let i = 0; i < n; i++) {
        const a = r() * 6.3, o = (0.12 + r() * 0.5) * power
        drop({ x: x + Math.cos(a) * 0.02, y, z: z + Math.sin(a) * 0.02, vx: Math.cos(a) * o, vy: (0.9 + r() * 1.5) * power, vz: Math.sin(a) * o, r: 0.0022 + r() * r() * 0.0075, c: tint, life: 1.5 })
      }
      for (let i = 0; i < 5; i++) soft.add({ x, y: y + 0.02, z, vx: both() * 0.2, vy: 0.4 + r() * 0.4, vz: both() * 0.2, r: 0.04, grow: 0.22, life: 0.4, c: tint.map((k) => 0.4 + k * 0.6), a: 0.3, drag: 3 })
    },
    sparks(x, y, z, tint, n = 26) {
      for (let i = 0; i < n; i++) { const a = r() * 6.3, o = r() * 0.55; glow.add({ x, y, z, vx: Math.cos(a) * o, vy: 0.5 + r() * 1.5, vz: Math.sin(a) * o, lift: -1.6, r: 0.018 + r() * 0.02, life: 0.5 + r() * 0.7, c: tint.map((k) => k * 2.4), a: 1, turn: -1, drag: 1.2 }) }
      glow.add({ x, y, z, r: 0.5, grow: 0.9, life: 0.4, c: tint, a: 0.8, turn: -1 })
    },
    puff(x, y, z, to, n = 34) {
      for (let i = 0; i < n; i++) {
        const k = r()
        soft.add({ x: x + both() * 0.03, y: y + r() * 0.05, z: z + both() * 0.03, vx: (to[0] - x) * (0.45 + k * 0.7) + both() * 0.15, vy: 0.35 + r() * 0.5, vz: (to[2] - z) * (0.45 + k * 0.7) + both() * 0.15, lift: 0.1, r: 0.07, grow: 0.24, life: 1.5 + r() * 1.1, c: [0.4 + r() * 0.16, 0.6 + r() * 0.12, 0.14], a: 0.17, spin: both(), drag: 0.7 })
      }
    },
    geyser(x, y, z, tint, k) {
      for (let i = 0; i < 6; i++) {
        const a = r() * 6.3, o = r() * 0.32
        drop({ x: x + both() * 0.02, y, z: z + both() * 0.02, vx: Math.cos(a) * o, vy: (3.1 + r() * 1.6) * k, vz: Math.sin(a) * o, r: 0.003 + r() * r() * 0.013, c: tint, life: 2 })
      }
      for (let i = 0; i < 3; i++) soft.add({ x: x + both() * 0.025, y: y + r() * 0.2, z: z + both() * 0.025, vx: both() * 0.13, vy: (2.6 + r() * 1.5) * k, vz: both() * 0.13, lift: -2.6, r: 0.09, grow: 0.34, life: 0.7 + r() * 0.5, c: tint.map((n) => 0.1 + n * 0.8), a: 0.5, spin: both() * 3, drag: 0.8 })
    },
    dust(x, y, z) { for (let i = 0; i < 4; i++) soft.add({ x, y, z, vx: both() * 0.25, vy: 0.08, vz: both() * 0.25, r: 0.02, grow: 0.1, life: 0.35, c: [1, 0.86, 0.7], a: 0.2, drag: 4 }) },
    confetti(x, y, z, tints, n = 90) {
      for (let i = 0; i < n; i++) { if (paper.length >= 170) paper.shift(); const a = r() * 6.3, o = r() * 1.9; paper.push({ age: 0, x, y, z, vx: Math.cos(a) * o, vy: 2.4 + r() * 2.7, vz: Math.sin(a) * o, c: tints[i % tints.length], a: r() * 6, b: 3 + r() * 7, life: 4 + r() * 2 }) }
    },
    step(dt) {
      soft.step(dt)
      glow.step(dt)
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]
        d.age += dt
        if (d.age > d.life) { drops.splice(i, 1); continue }
        if (d.wet) continue
        d.vy -= 9 * dt
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt
        const on = Math.abs(d.x) < TABLE.width / 2 && Math.abs(d.z) < TABLE.length / 2, floor = on ? TABLE.top : 0.004
        if (d.vy < 0 && d.y < floor && d.y > floor - 0.2) { d.y = floor; d.wet = 1; d.life = d.age + 2.5 + r() * 2 }
      }
      drops.forEach((d, i) => {
        const fade = Math.min(1, (d.life - d.age) * 1.5)
        if (d.wet) m.compose(v.set(d.x, d.y + 0.0005, d.z), q.identity(), s.set(d.r * 2.3, d.r * 0.28, d.r * 2).multiplyScalar(fade))
        else {
          v.set(d.vx, d.vy, d.vz)
          const long = 1 + Math.min(1.6, v.length() * 0.4)
          m.compose(new T.Vector3(d.x, d.y, d.z), q.setFromUnitVectors(up, v.normalize()), s.set(d.r, d.r * long, d.r).multiplyScalar(fade))
        }
        bead.setMatrixAt(i, m)
        bead.setColorAt(i, c.setRGB(...d.c))
      })
      bead.count = drops.length
      bead.instanceMatrix.needsUpdate = bead.instanceColor.needsUpdate = true
      for (let i = paper.length - 1; i >= 0; i--) {
        const p = paper[i], k = Math.exp(-1.5 * dt)
        p.age += dt
        if (p.age > p.life) { paper.splice(i, 1); continue }
        p.vx *= k; p.vz *= k; p.vy = p.vy * k - 3.3 * dt
        if (p.y > 0.02) { p.x += (p.vx + Math.sin(p.age * p.b) * 0.3) * dt; p.y = Math.max(0.02, p.y + p.vy * dt); p.z += p.vz * dt }
      }
      paper.forEach((p, i) => {
        const fall = p.y > 0.021
        m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(fall ? p.age * p.b : Math.PI / 2, p.a + (fall ? p.age * 2 : 0), 0)), s.setScalar(Math.min(1, (p.life - p.age) * 2)))
        cards.setMatrixAt(i, m)
        cards.setColorAt(i, c.set(p.c))
      })
      cards.count = paper.length
      cards.instanceMatrix.needsUpdate = cards.instanceColor.needsUpdate = true
    },
    clear() { drops.length = paper.length = 0; soft.clear(); glow.clear() },
  }
  return fx
}
