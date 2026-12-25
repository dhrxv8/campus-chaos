// The set: a raised plaza, a bevelled stage with LED edges, a truss, a video wall, palms and beams.
import * as T from 'three'
import { group, box, ball, cyl, rod, bake, texture, mesh } from '../../geometry.js'
import { noise, finish, GOLD, VIOLET } from './light.js'
import { drawPose } from './glyph.js'
export const DROP = 0.95 // the crowd stands this far below the performers
const W = 5, D = 3, own = (g) => { g.userData.own = true; return g }

function rounded(w, d, r) {
  const s = new T.Shape()
  s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r)
  s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d)
  s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r)
  s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d)
  return s
}
const slab = (shape, depth, bevel) => own(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 }).rotateX(-Math.PI / 2))
function block(o, x, y, z, w, h, d, r, color) {
  const s = rounded(w / 2 - r * 0.5, h / 2 - r * 0.5, r)
  const g = own(new T.ExtrudeGeometry(s, { depth: d - r, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -(d - r) / 2))
  return mesh(o, g, color, x, y, z)
}

export function buildStage(root, light, { names, title }) {
  const metal = light.lit({ metalness: 0.35, roughness: 0.38 }), still = group(root)
  // Crowd plaza, with a well under the stage so the floor has somewhere to reflect into.
  const plaza = new T.Shape()
  plaza.absarc(0, 0, 13.4, 0, Math.PI * 2)
  plaza.holes.push(rounded(W - 0.15, D - 0.15, 0.5))
  const tile = mesh(root, own(new T.ShapeGeometry(plaza, 48).rotateX(-Math.PI / 2)), light.shader({
    transparent: false, depthWrite: true,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec4 uAura[2];uniform vec3 uTint[2];uniform float uBeat;${noise}
    void main(){
      float r=length(p.xz),a=atan(p.z,p.x);
      float ring=floor(r/.9),seg=floor(a/6.28318*(8.+ring*6.)+.5*mod(ring,2.));
      vec2 g=vec2(fract(r/.9),fract(a/6.28318*(8.+ring*6.)+.5*mod(ring,2.)));
      float w=fwidth(r/.9);
      float joint=smoothstep(.0,.02+w,min(g.x,1.-g.x))*smoothstep(0.,.02+w*2.,min(g.y,1.-g.y)*1.4);
      vec3 c=mix(vec3(.05,.035,.075),vec3(.1,.068,.12),hash(vec2(ring,seg)))*(.75+.35*fbm(p.xz*5.));
      c*=mix(.45,1.,joint);
      for(int i=0;i<2;i++){float d=length((p.xz-uAura[i].xz)*vec2(.8,1.)-vec2(0.,1.4));c+=uTint[i]*uAura[i].w*.3*exp(-d*.42);}
      c+=vec3(1.,.55,.25)*.05*smoothstep(9.,13.,r);
      c*=smoothstep(13.5,12.6,r)*.6+.4;
      gl_FragColor=vec4(c,1.);${finish}}`,
  }), 0, -DROP, 0)
  tile.castShadow = tile.receiveShadow = false
  cyl(still, 0, -DROP - 1.72, 0, 13.42, 13.6, 3.4, 0x2a1f33, 64)
  const rim = mesh(root, own(new T.TorusGeometry(13.38, 0.05, 6, 96).rotateX(Math.PI / 2)), light.keep(new T.MeshBasicMaterial({ color: new T.Color(1.5, 0.75, 0.2) })), 0, -DROP + 0.03, 0)
  rim.castShadow = false

  // Stage skirt: bevelled lip, fluted front and two bright edge lines.
  const lip = new T.Shape(rounded(W, D, 0.55).getPoints(10))
  lip.holes.push(new T.Path(rounded(W - 0.2, D - 0.2, 0.4).getPoints(10)))
  mesh(still, slab(lip, 0.08, 0.05), 0x3a3350, 0, -0.14, 0)
  const wall = new T.Shape(rounded(W - 0.06, D - 0.06, 0.5).getPoints(10))
  wall.holes.push(new T.Path(rounded(W - 0.14, D - 0.14, 0.45).getPoints(10)))
  mesh(still, slab(wall, DROP - 0.1, 0), 0x17121f, 0, -DROP, 0)
  for (let i = -15; i <= 15; i++) rod(still, [i * 0.29, -DROP + 0.05, D - 0.04], [i * 0.29, -0.24, D - 0.04], 0.045, 0x241c33, 0.045, 7)
  const edge = (y, r) => {
    const pts = rounded(W + 0.03, D + 0.03, 0.57).getSpacedPoints(120).map((p) => new T.Vector3(p.x, y, p.y))
    const m = new T.Mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 160, r, 6, true)), strip)
    root.add(m)
  }
  const strip = light.shader({
    transparent: false, depthWrite: true,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 uTint[2];uniform float uPush,uTime,uBeat;
    void main(){
      float x=(uPush-.5)*8.;vec3 c=mix(uTint[0],uTint[1],smoothstep(-.12,.12,p.x-x));
      float run=pow(.5+.5*sin(abs(p.x-x)*3.2-uTime*7.),5.);
      c=c*(1.5+uBeat*1.2+run*1.6)+vec3(1.)*(run*.35+2.*exp(-abs(p.x-x)*9.));
      gl_FragColor=vec4(c,1.);${finish}}`,
  })
  edge(-0.16, 0.028); edge(-DROP + 0.05, 0.018)
  // Monitors, cables and steps
  for (const k of [-1, 1]) {
    const m = group(still, k * 3.6, 0.02, D - 0.5)
    m.rotation.y = -k * 0.35
    block(m, 0, 0.16, 0, 0.78, 0.34, 0.46, 0.08, 0x1c1826).rotation.x = -0.5
    block(m, 0, 0.21, 0.2, 0.64, 0.22, 0.05, 0.05, 0x0c0a12).rotation.x = -0.5
    for (let i = 0; i < 4; i++) block(still, k * 4.1, -DROP + 0.1 + i * 0.22, D + 1.02 - i * 0.28, 1.25, 0.2, 0.36, 0.05, i % 2 ? 0x2b2338 : 0x352b46)
  }

  // Truss: two towers and a header, laced like the real thing.
  const steel = 0x8d8aa3
  const lattice = (a, b, w = 0.15, step = 0.42) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), dir = B.clone().sub(A), len = dir.length(), n = Math.round(len / step)
    const side = Math.abs(dir.y) > Math.abs(dir.x) ? [new T.Vector3(w, 0, 0), new T.Vector3(0, 0, w)] : [new T.Vector3(0, w, 0), new T.Vector3(0, 0, w)]
    const corner = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([p, q]) => side[0].clone().multiplyScalar(p).addScaledVector(side[1], q))
    for (const [j, c] of corner.entries()) {
      rod(still, A.clone().add(c).toArray(), B.clone().add(c).toArray(), 0.026, steel, 0.026, 6)
      const next = corner[(j + 1) % 4]
      for (let i = 0; i < n; i++) rod(still, A.clone().lerp(B, i / n).add(i % 2 ? c : next).toArray(), A.clone().lerp(B, (i + 1) / n).add(i % 2 ? next : c).toArray(), 0.012, steel, 0.012, 4)
    }
  }
  for (const k of [-1, 1]) {
    lattice([k * 4.62, -0.1, -2.55], [k * 4.62, 5.5, -2.55])
    block(still, k * 4.62, 0.05, -2.55, 0.72, 0.12, 0.72, 0.05, 0x2b2638)
    block(still, k * 4.62, 5.62, -2.55, 0.5, 0.3, 0.5, 0.08, 0x2b2638)
    // Speaker hangs: five curved boxes a side
    for (let i = 0; i < 6; i++) {
      const s = block(still, k * 5.55, 4.75 - i * 0.37, -2.25 + i * i * 0.012, 0.86, 0.34, 0.5, 0.07, 0x16131f)
      s.rotation.x = 0.05 + i * 0.05
      const f = block(still, k * 5.55, 4.75 - i * 0.37, -1.99 + i * i * 0.012, 0.74, 0.25, 0.03, 0.04, 0x302a40)
      f.rotation.x = 0.05 + i * 0.05
    }
    rod(still, [k * 4.62, 5.42, -2.55], [k * 5.6, 5.42, -2.4], 0.035, steel)
    rod(still, [k * 5.55, 5.42, -2.4], [k * 5.55, 4.9, -2.3], 0.02, steel)
  }
  lattice([-4.62, 5.55, -2.55], [4.62, 5.55, -2.55])
  // Moving heads
  const heads = []
  for (let i = 0; i < 8; i++) heads.push([-3.85 + i * 1.1, 5.18, -2.4, 0])
  for (const x of [-4.35, -3.5, 3.5, 4.35]) heads.push([x, 0.3, -2.5, 1])
  for (const [x, y, z, up] of heads) {
    block(still, x, y + (up ? -0.17 : 0.17), z, 0.24, 0.12, 0.24, 0.04, 0x1a1624)
    for (const k of [-1, 1]) block(still, x + k * 0.125, y, z, 0.035, 0.28, 0.1, 0.015, 0x1a1624)
    ball(still, x, y, z, 0.1, 0.115, 0.1, 0x262033)
  }

  // Video wall frame
  block(still, 0, 2.62, -2.98, 8.5, 4.5, 0.26, 0.16, 0x120f1a)
  for (const k of [-1, 1]) rod(still, [k * 3.2, -0.1, -2.95], [k * 3.2, 0.5, -2.95], 0.06, steel)
  palms(root, light)
  bake(still, metal)
  still.traverse((o) => { if (o.isMesh) { o.geometry.userData.own = true; o.receiveShadow = false } })

  // Text and pose cards for the wall. Repainted only when a seat changes hands.
  let label = ''
  const words = light.keep(texture(1024, 1024, () => {})), cards = light.keep(texture(1024, 512, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 8; i++) drawPose(c, i, 128 + (i % 4) * 256, 128 + (i >> 2) * 256, 205, '#fff')
  }))
  words.wrapS = words.wrapT = cards.wrapS = cards.wrapT = T.ClampToEdgeWrapping
  function write([a, b]) {
    if (label === a + '|' + b) return
    label = a + '|' + b
    const c = words.image.getContext('2d')
    c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024)
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'
    const row = (text, i, size = 118) => { c.font = `italic 900 ${size}px "Arial Black",Impact,sans-serif`; c.fillText(text.toUpperCase(), 512, i * 128 + 66, 980) }
    ;[a, b, title, 'Round one', 'Round two', 'Round three', 'Strike the pose', 'Aura left'].forEach((s, i) => row(s, i))
    words.needsUpdate = true
  }
  write(names)
  const screen = {
    uWords: { value: words }, uCards: { value: cards }, uRow: { value: 2 }, uCard: { value: -1 }, uCardAge: { value: 9 }, uCardTint: { value: new T.Color(1, 1, 1) },
    uWin: { value: -1 }, uShow: { value: 0 },
  }
  // One function paints the wall. The floor calls it again to draw its own reflection.
  const paint = `${noise}
  uniform sampler2D uWords,uCards;uniform float uRow,uCard,uCardAge,uTime,uBeat,uPush,uWin,uShow;uniform vec3 uTint[2],uCardTint;
  float word(vec2 p,float row,float h){vec2 q=vec2(p.x/(h*8.)+.5,p.y/h+.5);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;return texture2D(uWords,vec2(q.x,1.-(row+1.-q.y)/8.)).r;}
  float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return max(d.x,d.y);}
  vec3 wall(vec2 uv){
    vec2 p=(uv-.5)*vec2(8.2,4.2);
    float x=(uPush-.5)*6.4+.16*sin(p.y*3.+uTime*2.)+.1*sin(p.y*7.-uTime*3.);
    float s=smoothstep(-.03,.03,p.x-x);
    vec3 tint=mix(uTint[0],uTint[1],s);
    // Frames inside frames, marching outward on the beat
    vec2 q=p-vec2(mix(-2.05,2.05,s),.1);
    float ring=max(abs(q.x)*.8,abs(q.y));
    float frames=pow(.5+.5*sin(ring*7.5-uTime*3.6),9.);
    float ray=smoothstep(.2,.9,sin(atan(q.y,q.x)*10.+uTime*.6*(s*2.-1.)))*smoothstep(.2,1.8,ring);
    vec3 c=tint*(.07+.3*frames*(.4+.6*uBeat)+.1*ray);
    c+=mix(uTint[0],uTint[1],.5)*.05*fbm(p*2.+uTime*.3);
    c+=vec3(1.,.95,.9)*1.8*exp(-abs(p.x-x)*22.)+tint*.8*exp(-abs(p.x-x)*4.);
    float bars=step(abs(fract(p.x*4.)-.5),.36)*step(uv.y,.035+.13*noise(vec2(floor(p.x*4.),floor(uTime*9.)))*(.35+uBeat));
    c+=tint*bars*.4;
    float a=word(p-vec2(-2.05,1.3),0.,.46),b=word(p-vec2(2.05,1.3),1.,.46);
    float hide=uWin<-.5?0.:1.;
    c=mix(c,vec3(1.25,1.12,.85),a*(uWin==1.?.2:1.));c=mix(c,vec3(1.1,1.08,1.4),b*(uWin==0.?.2:1.));
    if(uCard>=0.&&uCardAge<1.4){
      float pop=1.+.5*exp(-uCardAge*14.),fade=smoothstep(1.4,.9,uCardAge);
      vec2 k=(p-vec2(0.,-.12))/(2.1*pop);
      float f=abs(box(k,vec2(.46)))-.012;
      if(max(abs(k.x),abs(k.y))<.5){
        c=mix(c,uCardTint*.22,fade*.85);
        vec2 cell=vec2(mod(uCard,4.),1.-floor(uCard/4.));
        float g=texture2D(uCards,(cell+k+.5)/vec2(4.,2.)).r;
        c=mix(c,uCardTint*1.5+.25,g*fade);
      }
      c+=uCardTint*1.4*smoothstep(.012,0.,f)*fade;
    } else if(uShow>0.){
      float t=word(p-vec2(0.,.05),uRow,.92);
      float halo=word(p-vec2(.05,-.01),uRow,.92);
      c=mix(c,vec3(0.),halo*.8*uShow);c=mix(c,vec3(1.5,1.3,1.),t*uShow);
    }
    return c*(uWin<-.5?1.:.55);
  }`
  const wallMat = light.shader({
    transparent: false, depthWrite: true, uniforms: screen,
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 st;${paint}
    void main(){
      vec2 grid=vec2(208.,106.),cell=(floor(st*grid)+.5)/grid,d=(fract(st*grid)-.5);
      float w=fwidth(st.x*grid.x),dotted=smoothstep(.62,.16,length(d));
      float lamp=mix(dotted*1.5,.86,smoothstep(.25,.9,w));
      gl_FragColor=vec4(wall(cell)*lamp+.004,1.);${finish}}`,
  })
  const video = new T.Mesh(own(new T.PlaneGeometry(8.2, 4.2)), wallMat)
  video.position.set(0, 2.62, -2.84)
  root.add(video)

  // Black glass floor: it shows the wall, the auras, and the performers mirrored underneath it.
  const floor = new T.Mesh(own(new T.ShapeGeometry(rounded(W - 0.12, D - 0.12, 0.45), 10).rotateX(-Math.PI / 2)), light.shader({
    transparent: true, depthWrite: true, uniforms: { ...screen, uEye: { value: new T.Vector3() }, uFeet: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4(), new T.Vector4()] } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 uEye;uniform vec4 uAura[2];uniform vec4 uFeet[4];${paint}
    void main(){
      vec3 v=normalize(p-uEye);float fres=pow(1.-abs(v.y),3.);
      vec2 tile=abs(fract(p.xz/1.25+.5)-.5);float w=fwidth(p.x/1.25)+fwidth(p.z/1.25);
      float joint=1.-smoothstep(.0,.006+w,min(tile.x,tile.y));
      vec3 c=vec3(.018,.014,.03)*(1.-joint*.6);
      // Follow the mirrored ray to the wall. Rougher further down, like real gloss paint.
      vec3 r=vec3(v.x,-v.y,v.z);float k=(-2.84-p.z)/min(r.z,-.001);vec3 hit=p+r*k;
      vec2 uv=vec2(hit.x/8.2+.5,(hit.y-2.62)/4.2+.5);
      if(r.z<0.&&abs(uv.x-.5)<.5&&uv.y<1.){
        float b=.004+.02*k*.2;vec3 s=vec3(0.);
        for(int i=0;i<4;i++)s+=wall(vec2(uv.x+(float(i)-1.5)*b*.5,max(uv.y,.0)+(hash(p.xz*90.+float(i))-.5)*b*5.));
        c+=s*.25*(.1+.5*fres)*smoothstep(-.08,.03,uv.y)*smoothstep(.5,.4,abs(uv.x-.5))*smoothstep(3.4,-1.5,p.z);
      }
      float x=(uPush-.5)*3.2;
      for(int i=0;i<2;i++){
        vec2 d=(p.xz-uAura[i].xz);float r2=length(d*vec2(1.,1.25)),amt=uAura[i].w;
        float swirl=fbm(vec2(atan(d.y,d.x)*2.2,r2*2.6-uTime*1.6));
        c+=uTint[i]*amt*(.95*exp(-r2*1.5)+.8*smoothstep(.06,0.,abs(r2-.72-.1*uBeat))*(.5+swirl)+.3*swirl*exp(-r2*.75));
      }
      c+=mix(uTint[0],uTint[1],smoothstep(-.05,.05,p.x-x))*1.1*exp(-abs(p.x-x+.08*sin(p.z*9.+uTime*8.))*16.)*smoothstep(3.,.5,abs(p.z))*(uWin<-.5?1.:0.);
      float shade=1.;
      for(int i=0;i<4;i++){float d=length((p.xz-uFeet[i].xy)/max(uFeet[i].z,.01));shade*=1.-uFeet[i].w*exp(-d*d*2.2);}
      c*=shade;
      gl_FragColor=vec4(c,.62+.2*(1.-fres)+joint*.1);${finish}}`,
  }))
  floor.renderOrder = 1
  root.add(floor)
  const well = mesh(root, own(new T.PlaneGeometry(9.6, 5.6).rotateX(-Math.PI / 2)), light.keep(new T.MeshBasicMaterial({ color: 0x030206 })), 0, -DROP - 0.42, 0)
  well.castShadow = well.receiveShadow = false

  // Beams: one draw call for all twelve
  const cone = own(new T.CylinderGeometry(0.05, 0.62, 9, 20, 1, true).translate(0, -4.5, 0))
  const beam = new T.InstancedMesh(cone, light.shader({
    side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: `varying float h;varying vec3 n,e,c;void main(){h=-position.y/9.;c=instanceColor;
      vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying float h;varying vec3 n,e,c;uniform float uTime,uBeat;${noise}
    void main(){float soft=pow(abs(dot(normalize(n),normalize(e))),1.7);
      float dust=.65+.6*noise(vec2(h*9.-uTime*.35,gl_FragCoord.x*.012));
      gl_FragColor=vec4(c*soft*dust*pow(1.-h,1.7)*(.12+.1*uBeat),1.);${finish}}`,
  }), heads.length)
  beam.frustumCulled = false
  beam.renderOrder = 4
  for (let i = 0; i < heads.length; i++) beam.setColorAt(i, new T.Color(1, 1, 1))
  root.add(beam)
  const lamp = new T.InstancedMesh(own(new T.SphereGeometry(0.062, 10, 8)), light.keep(new T.MeshBasicMaterial({ color: 0xffffff })), heads.length + 46)
  const at = new T.Object3D()
  heads.forEach(([x, y, z, up], i) => { at.position.set(x, y + (up ? 0.08 : -0.08), z + 0.03); at.updateMatrix(); lamp.setMatrixAt(i, at.matrix); lamp.setColorAt(i, new T.Color(2.2, 2, 1.8)) })
  // Festoon bulbs from the truss out to the palms
  let bulb = heads.length
  for (const k of [-1, 1]) for (let i = 0; i < 23; i++) {
    const f = i / 22
    at.position.set(k * lerp3(4.62, 6.2, 9.4, f), lerp3(5.5, 3.1, 4.6, f), lerp3(-2.5, 0.6, 5.2, f))
    at.scale.setScalar(0.8)
    at.updateMatrix()
    lamp.setMatrixAt(bulb, at.matrix)
    lamp.setColorAt(bulb++, new T.Color(2.4, 1.35, 0.5))
  }
  lamp.frustumCulled = false
  root.add(lamp)
  const aim = new T.Vector3(), down = new T.Vector3(0, -1, 0), tint = new T.Color()
  return {
    screen, floor, write,
    frame({ t, beat, push, winner, energy, eye, pity }) {
      floor.material.uniforms.uEye.value.copy(eye)
      heads.forEach(([x, y, z, up], i) => {
        const swing = Math.sin(t * (0.5 + energy * 0.5) + i * 0.9), k = up ? 1 : -1
        // One lamp stays on whoever is having the worst evening of their life.
        const sad = pity && (i === 2 || i === 5) && pity.w > 0
        if (sad) aim.set(pity.x - x, pity.y - y, pity.z - z)
        else if (winner >= 0 && !up) aim.set((winner ? 1.4 : -1.4) - x, -5, 0.6 - z)
        else aim.set(swing * (up ? 1.1 : 0.9) + (up ? -Math.sign(x) * 0.5 : 0), k * 2.2, 0.75 + 0.5 * Math.cos(t * 0.6 + i))
        at.position.set(x, y, z)
        at.quaternion.setFromUnitVectors(down, aim.normalize())
        at.scale.set(1, up ? 0.9 : 0.75, 1)
        at.updateMatrix()
        beam.setMatrixAt(i, at.matrix)
        if (sad) { beam.setColorAt(i, tint.setRGB(1.5, 1.6, 2.4).multiplyScalar(0.95 * pity.w)); return }
        const side = winner >= 0 ? winner : x / 4.4 > (push - 0.5) * 2 ? 1 : 0
        beam.setColorAt(i, tint.copy(side ? VIOLET : GOLD).lerp(white, 0.25).multiplyScalar((winner >= 0 ? 2 : 1.3) * (0.7 + energy * 0.7)))
      })
      beam.instanceMatrix.needsUpdate = beam.instanceColor.needsUpdate = true
    },
  }
}
const white = new T.Color(1, 1, 1)
const lerp3 = (a, b, c, f) => (1 - f) * (1 - f) * a + 2 * f * (1 - f) * b + f * f * c

// Four fan palms at the rim of the plaza, on the deck so nothing depends on the campus map.
function palms(root, light) {
  const o = group(root), leaf = []
  const frond = (len) => {
    const p = [], ix = []
    for (let i = 0; i < 13; i++) {
      const f = i / 12, y = Math.sin(f * 2.1) * len * 0.34 - f * f * len * 0.52, z = f * len, w = 0.3 * Math.sin(Math.min(1, f * 1.25 + 0.12) * Math.PI) + 0.012
      p.push(-w, y - w * 0.55, z, 0, y, z, w, y - w * 0.55, z)
      if (i) for (const k of [0, 1]) { const a = (i - 1) * 3 + k, b = i * 3 + k; if (i % 2 || i > 10) ix.push(a, b, a + 1, b, b + 1, a + 1); else ix.push(a, b, a + 1) }
    }
    const g = own(new T.BufferGeometry())
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    return g
  }
  for (const [x, z, h, turn] of [[-7.6, -2.4, 6.6, 0], [7.8, -2.9, 7.2, 1], [-9.6, 4.6, 5.7, 2], [9.6, 4.9, 6.1, 3]]) {
    const tree = group(o, x, -DROP, z), bend = (turn % 2 ? 1 : -1) * 0.35
    let last = [0, 0, 0]
    for (let i = 1; i <= 16; i++) {
      const f = i / 16, next = [bend * f * f, h * f, 0.15 * Math.sin(f * 3)]
      rod(tree, last, next, 0.19 - 0.07 * f, i % 2 ? 0x6e5140 : 0x5c4234, 0.21 - 0.07 * f, 9)
      last = next
    }
    cyl(tree, 0, 0.16, 0, 0.62, 0.74, 0.34, 0x4a3b5c, 28)
    cyl(tree, 0, 0.35, 0, 0.66, 0.66, 0.05, 0xb98a3c, 28)
    ball(tree, last[0], last[1], last[2], 0.24, 0.3, 0.24, 0x4c3b28)
    for (let i = 0; i < 26; i++) {
      const g = leaf[i % 3] ??= frond([2.1, 1.75, 1.45][i % 3])
      const f = mesh(tree, g, [0x3f7d4a, 0x2f6a45, 0x5a9150][i % 3], last[0], last[1] + 0.12, last[2])
      f.rotation.set([-0.1, 0.35, -0.7][i % 3] + Math.sin(i * 7) * 0.14, i * 2.4 + turn, 0, 'YXZ')
    }
  }
  bake(o, light.lit({ roughness: 0.8 }, { key: 0.35 }))
  o.traverse((m) => { if (m.isMesh) { m.geometry.userData.own = true; m.receiveShadow = false } })
}
