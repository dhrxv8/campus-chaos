// Aura you can see: a flame that hugs the silhouette, a rim shell, rising sparks, the wall of
// light where two auras push, and the ghost that walks out at the end.
import * as T from 'three'
import { noise, finish, GOLD, VIOLET } from './light.js'
const own = (g) => { g.userData.own = true; return g }
const skin = `
#include <common>
#include <skinning_pars_vertex>
`
const skinned = `
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
`
export const flesh = (body) => { let m; body.person.traverse((o) => { if (o.isSkinnedMesh && !m) m = o }); return m }
// A second skin on the same bones. It follows every pose for the price of one draw.
function shell(body, material, order) {
  const base = flesh(body), m = new T.SkinnedMesh(base.geometry, material)
  m.bind(base.skeleton, base.bindMatrix)
  m.boundingSphere = base.boundingSphere.clone()
  m.boundingSphere.radius = 2.4
  m.frustumCulled = false
  m.renderOrder = order
  body.person.add(m)
  return m
}

export function auraOf(root, light, body, seat) {
  const tint = seat ? VIOLET : GOLD, u = { uSeat: { value: tint.clone() }, uSize: { value: 0.5 }, uHot: { value: 0 }, uJ: { value: Array.from({ length: 12 }, () => new T.Vector2()) }, uSeed: { value: seat * 7.3 }, uFade: { value: 1 } }
  const quad = new T.Mesh(own(new T.PlaneGeometry(4.6, 5)), light.shader({
    blending: T.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform vec2 uJ[12];uniform vec3 uSeat;uniform float uSize,uHot,uTime,uSeed,uBeat,uFade;${noise}
    float seg(vec2 q,vec2 a,vec2 b,float r){vec2 d=b-a,e=q-a;return length(e-d*clamp(dot(e,d)/max(dot(d,d),1e-4),0.,1.))-r;}
    float person(vec2 q){
      float d=seg(q,uJ[0],uJ[1],.15);d=min(d,seg(q,uJ[1],uJ[2],.19));
      d=min(d,seg(q,uJ[3],uJ[4],.07));d=min(d,seg(q,uJ[4],uJ[5],.06));
      d=min(d,seg(q,uJ[6],uJ[7],.07));d=min(d,seg(q,uJ[7],uJ[8],.06));
      d=min(d,seg(q,uJ[2],uJ[9],.1));d=min(d,seg(q,uJ[2],uJ[10],.1));return d;}
    void main(){
      float a=fbm(vec2(p.x*2.6+uSeed,p.y*1.5-uTime*2.4)),b=fbm(vec2(p.x*6.-uSeed,p.y*3.1-uTime*4.6));
      float n=a*.68+b*.32-.5;
      float up=.35+.95*uSize;
      float d=person(p+vec2(n*.16,0.));
      d=min(d,person(p-vec2(n*.62,.34*up))+.05);
      d=min(d,person(p-vec2(n*1.05,.82*up))+.17);
      float reach=.1+.3*uSize+.06*uBeat*uSize;
      float f=smoothstep(reach,-.12,d-n*.42*(.4+uSize));
      float core=smoothstep(.1+.1*uSize,-.02,d-n*.12);
      float halo=exp(-max(d,0.)*(5.4-2.6*uSize))*.3;
      float tongues=.55+.75*smoothstep(-.12,.2,n);
      vec3 c=uSeat*(f*1.05*tongues+halo)+mix(uSeat,vec3(1.),.62)*core*core*(.22+uHot*.6);
      float box=smoothstep(2.3,1.7,abs(p.x))*smoothstep(2.5,1.9,abs(p.y));
      gl_FragColor=vec4(c*box*uFade*(.35+.9*uSize),1.);${finish}}`,
  }))
  quad.renderOrder = 2
  quad.frustumCulled = false
  root.add(quad)
  const rim = shell(body, light.shader({
    blending: T.AdditiveBlending, uniforms: u,
    vertexShader: `${skin}
    varying vec3 n,e,w;void main(){${skinned}
      transformed+=objectNormal*.012;vec4 q=modelViewMatrix*vec4(transformed,1.);w=(modelMatrix*vec4(transformed,1.)).xyz;n=normalize(normalMatrix*objectNormal);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 n,e,w;uniform vec3 uSeat;uniform float uSize,uTime,uHot,uFade;${noise}
    void main(){float r=pow(1.-abs(dot(normalize(n),normalize(e))),2.4);
      float run=.55+.9*noise(vec2(w.x*5.+w.z*5.,w.y*5.-uTime*5.));
      gl_FragColor=vec4(uSeat*r*run*(.25+1.5*uSize+uHot*2.)*uFade,1.);${finish}}`,
  }), 3)
  // Sparks climb and curl. Everything happens in the vertex shader.
  const N = 130, seeds = new Float32Array(N * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = (Math.sin(i * 91.7 + seat * 13) * 43758.5453) % 1
  const geo = own(new T.BufferGeometry())
  geo.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const sparks = new T.Points(geo, light.shader({
    blending: T.AdditiveBlending, uniforms: { ...u, uAt: { value: new T.Vector3() } },
    vertexShader: `uniform float uTime,uSize,uHot,uFade;uniform vec3 uAt;varying float a;void main(){
      vec3 s=abs(position);float life=fract(s.y+uTime*(.22+.4*s.z));float turn=s.x*6.283+life*(2.+3.*s.z)+uTime*.4;
      float r=(.28+.55*s.z)*(1.-.45*life)*(.7+.6*uSize);
      vec3 p=uAt+vec3(cos(turn)*r,life*(1.2+2.5*uSize)*(.6+.6*s.x),sin(turn)*r*.7);
      vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
      a=smoothstep(0.,.1,life)*pow(1.-life,1.3)*step(s.x,.25+uSize)*uFade*(1.+uHot);
      gl_PointSize=(14.+26.*s.x*s.z)*(projectionMatrix[1][1]*2.2)/-q.z;}`,
    fragmentShader: `varying float a;uniform vec3 uSeat;void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4((uSeat*exp(-d*d*26.)+vec3(.8)*exp(-d*d*220.))*a*1.05*smoothstep(.5,.3,d),1.);${finish}}`,
  }))
  sparks.frustumCulled = false
  sparks.renderOrder = 5
  root.add(sparks)
  // The performer again, upside down under the glass floor.
  const mirror = shell(body, light.shader({
    transparent: false, depthWrite: true, uniforms: { ...u, uMap: { value: flesh(body).material.map } },
    vertexShader: `${skin}
    varying vec3 c;varying float h,r;void main(){${skinned}
      vec4 q=modelViewMatrix*vec4(transformed,1.);h=transformed.y;c=vec3(uv,0.);
      vec3 n=normalize(normalMatrix*objectNormal);r=pow(1.-abs(dot(n,normalize(-q.xyz))),2.);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 c;varying float h,r;uniform sampler2D uMap;uniform vec3 uSeat;uniform float uFloor,uSize,uKey;
    void main(){float f=smoothstep(1.25,0.,h-uFloor);gl_FragColor=vec4((texture2D(uMap,c.xy).rgb*.6*uKey+uSeat*r*uSize*2.+uSeat*.15*uSize)*f*f,1.);${finish}}`,
  }), 0)
  mirror.material.uniforms.uFloor = { value: 0 }
  mirror.bindMode = 'detached'
  mirror.bindMatrixInverse.identity()
  mirror.matrixAutoUpdate = mirror.matrixWorldAutoUpdate = false
  body.person.remove(mirror)
  root.add(mirror)
  const J = u.uJ.value, wp = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), mid = new T.Vector3(), look = new T.Vector3(), inv = new T.Quaternion()
  const picks = [['neck', 0.17], ['spine', 1.38], ['spine', 0.95], ['shoulder1', 0], ['elbow1', 0], ['elbow1', -0.38], ['shoulder-1', 0], ['elbow-1', 0], ['elbow-1', -0.38], ['knee1', -0.1], ['knee-1', -0.1]]
  return {
    uniforms: u, rim, mirror, quad, sparks,
    show(on) { quad.visible = rim.visible = sparks.visible = on },
    frame(camera, size, hot, floorY, fade = 1, host = body) {
      u.uSize.value = size
      u.uHot.value = hot
      u.uFade.value = fade
      const { bones } = host
      mid.setFromMatrixPosition(bones['hip1'].matrixWorld).lerp(wp.setFromMatrixPosition(bones['neck'].matrixWorld), 0.5)
      right.set(1, 0, 0).applyQuaternion(camera.quaternion)
      up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      look.subVectors(mid, camera.position).normalize()
      const lift = 0.45
      picks.forEach(([name, y], i) => {
        wp.set(0, y, 0).applyMatrix4(bones[name].matrixWorld).sub(mid)
        J[i].set(wp.dot(right), wp.dot(up) - lift)
      })
      mid.addScaledVector(up, lift).addScaledVector(look, 0.34)
      root.worldToLocal(quad.position.copy(mid))
      quad.quaternion.copy(root.getWorldQuaternion(inv).invert()).multiply(camera.quaternion)
      wp.set(0, 0.9, 0).applyMatrix4(bones.spine.matrixWorld)
      root.worldToLocal(wp)
      sparks.material.uniforms.uAt.value.set(wp.x, Math.max(0.02, wp.y - 0.85), wp.z)
      mirror.matrixWorld.makeScale(1, -1, 1).setPosition(0, 2 * floorY, 0)
      mirror.material.uniforms.uFloor.value = floorY
    },
  }
}

export function ghostOf(light, body, seat) {
  const u = { uSeat: { value: (seat ? VIOLET : GOLD).clone().lerp(new T.Color(0.75, 0.9, 1), 0.16) }, uAlpha: { value: 0 }, uPeel: { value: 0 }, uBack: { value: new T.Vector3() }, uFeetY: { value: 0 } }
  // The head leaves first and the shoes last.
  const place = `vec4 at=modelMatrix*vec4(transformed,1.);float tall=clamp((at.y-uFeetY)/1.9,0.,1.);
    float gone=smoothstep(0.,1.,clamp(uPeel*1.9-(1.-tall)*.9,0.,1.));
    at.xyz+=uBack*(1.-gone);at.x+=sin(at.y*7.+uTime*5.)*.035*(1.-gone)*step(.001,uPeel);`
  const head = `${skin}
    uniform float uPeel,uTime,uFeetY;uniform vec3 uBack;`
  const base = flesh(body)
  base.material = light.shader({
    depthWrite: true, depthFunc: T.LessEqualDepth, uniforms: { ...u, uMap: { value: base.material.map } },
    vertexShader: `${head}
    varying vec3 n,e,c;varying float h;void main(){${skinned}
      ${place}
      vec4 q=viewMatrix*at;h=at.y;c=vec3(uv,0.);n=normalize(normalMatrix*objectNormal);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 n,e,c;varying float h;uniform sampler2D uMap;uniform vec3 uSeat;uniform float uAlpha,uTime;${noise}
    void main(){float r=pow(1.-abs(dot(normalize(n),normalize(e))),1.6);float l=dot(texture2D(uMap,c.xy).rgb,vec3(.3,.6,.1));
      float veil=.75+.35*noise(vec2(gl_FragCoord.x*.02,h*5.-uTime*2.4));
      vec3 col=uSeat*(.2+l*1.05)*veil+mix(uSeat,vec3(1.),.3)*r*2.1;
      gl_FragColor=vec4(col,uAlpha*(.5+.5*r));${finish}}`,
  })
  // Eyelids, brows and hats are separate parts now. All of them turn to light.
  body.person.traverse((o) => {
    if (!o.isMesh) return
    if (!o.isSkinnedMesh) return void (o.visible = false)
    o.material = base.material
    o.castShadow = o.frustumCulled = false
    o.renderOrder = 7
  })
  // Depth first, so the ghost reads as one body and not as a pile of parts.
  const veil = shell(body, light.shader({ colorWrite: false, depthWrite: true, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 6, uniforms: u, vertexShader: `${head}
    void main(){${skinned}
      ${place}
      gl_Position=projectionMatrix*viewMatrix*at;}`, fragmentShader: 'void main(){gl_FragColor=vec4(0.);}' }), 6)
  return { uniforms: u, set visible(v) { body.root.visible = v }, veil }
}

// Where the two auras meet: a sheet of light whose seam moves with the score.
export function clash(root, light) {
  const m = new T.Mesh(own(new T.PlaneGeometry(5.4, 3.4)), light.shader({
    blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uPower: { value: 0 }, uJolt: { value: 0 } },
    vertexShader: 'varying vec2 p;void main(){p=position.xy+vec2(0.,1.7);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float uPush,uTime,uPower,uJolt,uBeat;uniform vec3 uTint[2];${noise}
    void main(){
      float x=(uPush-.5)*2.6;
      float jag=(noise(vec2(p.y*3.,uTime*5.))-.5)*.34+(noise(vec2(p.y*11.,uTime*13.))-.5)*.13;
      float d=p.x-x-jag*(.6+uJolt);float s=step(0.,d);vec3 tint=mix(uTint[0],uTint[1],s);
      float tall=smoothstep(0.,.12,p.y)*smoothstep(2.9,.7,p.y+.4*noise(vec2(p.x*4.,uTime*2.)));
      float flow=fbm(vec2(abs(d)*3.+uTime*2.2,p.y*2.4+s*9.));
      float press=exp(-abs(d)*3.3)*smoothstep(.25,.75,flow)*.85;
      float seam=exp(-abs(d)*42.)*1.9+exp(-abs(d)*10.)*.34;
      float edge=smoothstep(2.7,1.6,abs(p.x));
      vec3 c=tint*press+mix(tint,vec3(1.),.75)*seam*(.6+.5*uBeat+uJolt);
      gl_FragColor=vec4(c*tall*edge*uPower,1.);${finish}}`,
  }))
  m.position.set(0, 1.7, -0.42)
  m.renderOrder = 2
  m.frustumCulled = false
  root.add(m)
  return m.material.uniforms
}

// Short lived specks: floor dust, landing puffs and the ring that follows a bass drop.
export function debris(root, light) {
  const N = 90, a = new Float32Array(N * 3), b = new Float32Array(N * 4)
  const g = own(new T.BufferGeometry())
  g.setAttribute('position', new T.BufferAttribute(a, 3))
  g.setAttribute('speed', new T.BufferAttribute(b, 4))
  const u = { uAge: { value: 99 }, uAt: { value: new T.Vector3() } }
  for (let i = 0; i < N; i++) { const t = i * 2.4, r = Math.sqrt((i % 17) / 17); a.set([Math.cos(t) * r, 0, Math.sin(t) * r], i * 3); b.set([Math.cos(t), 0.4 + ((i * 7) % 10) / 9, Math.sin(t), ((i * 13) % 11) / 11], i * 4) }
  const dust = new T.Points(g, light.shader({
    uniforms: u, blending: T.NormalBlending,
    vertexShader: `attribute vec4 speed;uniform float uAge;uniform vec3 uAt;varying float o;void main(){
      float k=1.-exp(-uAge*2.6);vec3 p=uAt+position*vec3(.95,0.,.4)+vec3(speed.x*k*(.5+.7*speed.w),.06+speed.y*k*.5,speed.z*k*.7);
      vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;o=exp(-uAge*2.1)*step(uAge,3.)*.5;
      gl_PointSize=(60.+190.*k*(.4+speed.w))*projectionMatrix[1][1]/-q.z;}`,
    fragmentShader: `varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.62,.55,.72),o*.36*pow(max(0.,1.-d),1.5));${finish}}`,
  }))
  dust.frustumCulled = false
  dust.renderOrder = 6
  root.add(dust)
  const wave = new T.Mesh(own(new T.PlaneGeometry(9, 5.6).rotateX(-Math.PI / 2)), light.shader({
    blending: T.AdditiveBlending, uniforms: { uAge: { value: 99 }, uAt: { value: new T.Vector3() }, uC: { value: new T.Color(1, 1, 1) } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float uAge;uniform vec3 uAt,uC;void main(){float r=length(p.xz-uAt.xz),w=uAge*7.;
      gl_FragColor=vec4(uC*(exp(-abs(r-w)*7.)*2.+exp(-abs(r-w*.8)*2.)*.4)*exp(-uAge*2.8),1.);${finish}}`,
  }))
  wave.position.y = 0.02
  wave.renderOrder = 3
  root.add(wave)
  return {
    puff(at) { u.uAt.value.copy(at); u.uAge.value = 0 },
    ring(at, color) { wave.material.uniforms.uAt.value.copy(at); wave.material.uniforms.uC.value.copy(color); wave.material.uniforms.uAge.value = 0 },
    frame(dt) { u.uAge.value += dt; wave.material.uniforms.uAge.value += dt; dust.visible = u.uAge.value < 3; wave.visible = wave.material.uniforms.uAge.value < 2 },
  }
}
