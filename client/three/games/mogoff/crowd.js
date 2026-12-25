// Eighteen onlookers, phones up. They bounce on the beat, lean in on streaks, recoil at a
// flinch, and lower their phones, slowly, when somebody hits the floor.
import * as T from 'three'
import { flesh } from './aura.js'
import { finish } from './light.js'
import { DROP } from './stage.js'
const own = (g) => { g.userData.own = true; return g }
const spots = [
  [-1.95, 3.8], [-2.6, 4.05], [-2.0, 4.75], [-3.3, 4.45], [-1.55, 5.3], [-6.1, 3.6], [-6.3, 2.2], [-6.0, 0.8], [-7.2, 2.9],
  [1.9, 3.85], [2.55, 3.95], [2.1, 4.85], [3.25, 4.5], [1.5, 5.4], [6.1, 3.5], [6.3, 2.1], [6.1, 0.7], [7.2, 2.8],
]
export function crowd(kit, root, light, amount) {
  const { body } = kit, people = []
  const cloth = light.lit({}, { key: 0.42 })
  const near = spots.filter((_, i) => i % 9 < Math.ceil(amount / 2))
  near.forEach(([x, z], i) => {
    const b = body({ look: (i * 5 + 1) % 6, outfit: (i * 3 + 2) % 8, hair: (i * 7) % 6, skin: (i * 5) % 6, hat: [0, 0, 1, 0, 2, 0, 3][i % 7], extra: i % 4 ? 0 : 1, pack: 4 })
    const mesh = flesh(b)
    mesh.material = cloth
    mesh.castShadow = mesh.receiveShadow = false
    b.root.position.set(x, -DROP, z)
    b.root.rotation.y = Math.atan2(-x * 0.75, -z + 0.2)
    b.root.scale.setScalar(0.95 + ((i * 37) % 10) / 90)
    root.add(b.root)
    people.push({ b, x, z, seed: i * 1.7, hand: i % 3 ? 1 : -1, films: i % 5 !== 3 })
  })
  const film = people.filter((p) => p.films)
  const shape = new T.Shape(), w = 0.043, h = 0.088, r = 0.014
  shape.moveTo(-w + r, -h); shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r); shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h)
  shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r); shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h)
  const phones = new T.InstancedMesh(own(new T.ExtrudeGeometry(shape, { depth: 0.006, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 })), light.shader({
    transparent: false, depthWrite: true,
    vertexShader: 'varying vec3 p;varying float side;void main(){p=position;side=normal.z;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;varying float side;uniform vec3 uTint[2];uniform float uPush;void main(){
      vec2 q=p.xy/vec2(.043,.088);vec3 c=vec3(.03);
      if(side>.5&&abs(q.x)<.9&&abs(q.y)<.93){c=mix(uTint[0],uTint[1],smoothstep(-.1,.1,q.x-(uPush-.5)*1.5))*(.45+.5*smoothstep(.6,.1,abs(q.y)));
        for(int i=0;i<2;i++){vec2 d=q-vec2(float(i)*.9-.45,-.05);c+=vec3(1.1)*smoothstep(.16,.1,length(d*vec2(1.,.45)));}
        c+=vec3(1.4,.1,.1)*smoothstep(.12,.08,length(q-vec2(0.,-.78)));}
      gl_FragColor=vec4(c*1.25,1.);${finish}}`,
  }), film.length)
  phones.frustumCulled = false
  root.add(phones)
  // Camera flashes: a star of light at one phone at a time.
  const pos = new Float32Array(film.length * 3), lum = new Float32Array(film.length), g = own(new T.BufferGeometry())
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('lum', new T.BufferAttribute(lum, 1))
  const stars = new T.Points(g, light.shader({
    blending: T.AdditiveBlending, depthTest: true,
    vertexShader: 'attribute float lum;varying float l;void main(){l=lum;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=(90.+260.*lum)*projectionMatrix[1][1]/-q.z;}',
    fragmentShader: `varying float l;void main(){if(l<.01)discard;vec2 q=gl_PointCoord-.5;float d=length(q);
      float s=exp(-d*d*60.)+.6*exp(-abs(q.x)*60.)*exp(-abs(q.y)*7.)+.6*exp(-abs(q.y)*60.)*exp(-abs(q.x)*7.);gl_FragColor=vec4(vec3(1.,.96,.9)*s*l*2.*smoothstep(.5,.35,d),1.);${finish}}`,
  }))
  stars.frustumCulled = false
  stars.renderOrder = 8
  root.add(stars)
  const face = new T.Object3D(), hand = new T.Vector3(), inv = new T.Matrix4()
  let mood = 'watch', since = 0, flashes = 0, nextFlash = 0, tick = 0
  const phoneUp = (k, high) => ({ ['shoulder' + k]: [-1.75 - high * 0.5, 0, -k * 0.12], ['elbow' + k]: [-0.95 + high * 0.6, 0, 0] })
  return {
    people,
    react(kind, count = 0, t = 0) { mood = kind; since = t; flashes = Math.max(flashes, count) },
    frame({ t, dt, beat, energy, gentle, watchers, tag, eye, gap, seated }) {
      const age = t - since
      if (mood !== 'watch' && age > (mood === 'stun' ? 4 : 1.5)) mood = 'watch'
      tick ^= 1
      people.forEach((p, i) => {
        const { b, seed, hand: k } = p
        // Nobody stands between the lens and the performers. Shots cut, so nobody sees them duck.
        const f = (eye.z - p.z) / eye.z, l = eye.x + (-gap - 1.15 - eye.x) * f, r = eye.x + (gap + 1.15 - eye.x) * f
        p.b.root.visible = !(p.z < eye.z + 0.5 && p.z > 3 && eye.y < 2.4 && ((p.x > l - 0.4 && p.x < r + 0.4) || eye.z - p.z < 0.9)) && !(seated && p.z > 3)
        if (i % 2 === tick || dt > 0.03) {
          const hop = Math.max(0, Math.sin((beat + (i % 3) * 0.04) * Math.PI)) ** 2 * (0.02 + energy * 0.07)
          let pose = { spine: [0.04 + Math.sin(t * 1.3 + seed) * 0.03, Math.sin(t * 0.7 + seed) * 0.12, 0], neck: [-0.24, Math.sin(t * 0.9 + seed) * 0.16, 0] }
          let y = hop
          if (mood === 'hype') {
            const up = Math.min(1, age * 6) * Math.min(1, (1.5 - age) * 4)
            y += Math.abs(Math.sin(age * 9 + seed)) * 0.17 * up
            Object.assign(pose, { ['shoulder' + -k]: [0, 0, -k * (0.4 + 2.2 * up)], ['elbow' + -k]: [-0.3, 0, 0] })
          } else if (mood === 'recoil') {
            const up = Math.min(1, age * 7) * Math.min(1, (1.5 - age) * 3)
            pose.spine = [-0.32 * up, 0.25 * Math.sin(seed) * up, 0]
            // Hand over the mouth
            Object.assign(pose, { ['shoulder' + -k]: [-0.9 * up, 0, k * 0.2 * up], ['elbow' + -k]: [-0.4 - 1.9 * up, 0, 0] })
          } else if (mood === 'stun') {
            const up = Math.min(1, age * 5) * Math.min(1, (4 - age) * 2)
            pose.spine = [0.16 * up, 0, 0]
            pose.neck = [0.12 * up, Math.sin(t * 2 + seed) * 0.2, 0]
            Object.assign(pose, { ['shoulder' + -k]: [-0.1, 0, -k * 2.3 * up], ['elbow' + -k]: [-1.9 * up - 0.1, 0, k * 0.5 * up] })
          }
          if (p.films) Object.assign(pose, phoneUp(k, 0.3 + 0.4 * Math.sin(seed * 3) + (mood === 'hype' ? 0.4 : 0)))
          b.animate(t + seed, { pose })
          b.root.position.y = -DROP + (gentle ? y * 0.4 : y)
        }
      })
      inv.copy(root.matrixWorld).invert()
      film.forEach((p, i) => {
        const bone = p.b.bones['elbow' + p.hand]
        bone.updateWorldMatrix(true, false)
        hand.set(0, -0.44, 0.03).applyMatrix4(bone.matrixWorld).applyMatrix4(inv)
        face.position.copy(hand)
        // Screens face their owners. The lens faces the stage.
        face.rotation.set(0, p.b.root.rotation.y + Math.PI, 0)
        face.rotateX(-0.12)
        if (i % 2) face.rotateZ(Math.PI / 2)
        face.scale.setScalar(p.b.root.visible ? 1 : 0)
        face.updateMatrix()
        phones.setMatrixAt(i, face.matrix)
        pos.set([hand.x, hand.y + 0.05, hand.z], i * 3)
        lum[i] *= Math.exp(-dt * 11)
      })
      if (flashes > 0 && t > nextFlash) {
        // Under three a second across the whole crowd.
        nextFlash = t + 0.36 + Math.random() * 0.12
        flashes--
        lum[(Math.random() * film.length) | 0] = gentle ? 0.15 : 1
      }
      phones.instanceMatrix.needsUpdate = g.attributes.position.needsUpdate = g.attributes.lum.needsUpdate = true
      if (tag) watchers.slice(0, 8).forEach((w, i) => {
        const p = people[[0, 9, 1, 10, 3, 12, 5, 14][i]]
        if (p?.b.root.visible) tag(root.localToWorld(hand.set(p.x, 1.2, p.z)), w.name, '#ffe3a3', '#17101fcc', 12)
      })
    },
  }
}
