// The table, the cups, what is in the cups, and the ball. Sizes come from the rules.
import * as T from 'three'
import { texture, mesh, group, rod, box, bake } from '../../geometry.js'
import { TABLE, CUP, BALL, at as flightAt, G } from './shared.js'
import { rng } from '../../../core/config.js'
const own = (g) => ((g.userData.own = true), g)
export const TEAMS = [0x14a596, 0xf08a1f] // agave and marigold
export const LIQUID = [
  [[0.1, 1.0, 0.86], [1.0, 0.25, 0.78], [0.62, 1.0, 0.16]], // energy
  [[0.86, 0.33, 0.08], [0.58, 0.5, 0.12], [0.78, 0.55, 0.2]], // soup
  [[0.86, 0.33, 0.08]],
]
export function rounded(w, d, r) {
  const s = new T.Shape(), x = w / 2, y = d / 2
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  return s
}
// A slab with rounded corners and a soft edge, lying flat with its top at y = 0.
export function slab(w, h, d, r = 0.04, edge = 0.008) {
  const g = new T.ExtrudeGeometry(rounded(w - edge * 2, d - edge * 2, r), { depth: h - edge * 2, bevelSize: edge, bevelThickness: edge, bevelSegments: 3, curveSegments: 6 })
  return own(g.rotateX(-Math.PI / 2).translate(0, -h + edge, 0))
}
function paint() {
  return texture(1024, 2912, (c, W, H) => {
    const r = rng(77), g = c.createLinearGradient(0, 0, 0, H)
    for (const [p, k] of [[0, '#1b2358'], [0.2, '#5b2f7d'], [0.38, '#c2456f'], [0.5, '#f79a4b'], [0.62, '#c2456f'], [0.8, '#5b2f7d'], [1, '#1b2358']]) g.addColorStop(p, k)
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
    // A sunset seen from both ends: mirrored suns, ridge lines and saguaros.
    for (const f of [0, 1]) {
      c.save()
      if (f) { c.translate(W, H); c.rotate(Math.PI) }
      c.beginPath(); c.rect(0, H / 2, W, H / 2); c.clip()
      c.fillStyle = '#ffd36b'
      c.beginPath(); c.arc(W / 2, H / 2, 250, 0, Math.PI); c.fill()
      c.fillStyle = '#e2614f'
      for (let i = 0; i < 6; i++) c.fillRect(W / 2 - 270, H / 2 + 60 + i * 34, 540, 6 + i * 3.4)
      for (const [col, base, amp, k] of [['#8d3a76', 330, 60, 3], ['#5a2a6e', 430, 80, 5], ['#2f1f58', 540, 60, 8]]) {
        c.fillStyle = col
        c.beginPath(); c.moveTo(0, H)
        for (let x = 0; x <= W; x += 8) c.lineTo(x, H / 2 + base - amp * Math.abs(Math.sin(x * 0.0021 * k + k)) - 18 * Math.sin(x * 0.02 + k))
        c.lineTo(W, H); c.fill()
      }
      c.strokeStyle = c.fillStyle = '#1c1540'
      c.lineCap = c.lineJoin = 'round'
      for (const [x, s] of [[130, 1], [900, 0.8], [770, 0.5]]) {
        c.lineWidth = 34 * s
        const y = H / 2 + 580
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 230 * s)
        c.moveTo(x, y - 90 * s); c.lineTo(x - 66 * s, y - 90 * s); c.lineTo(x - 66 * s, y - 160 * s)
        c.moveTo(x, y - 60 * s); c.lineTo(x + 62 * s, y - 60 * s); c.lineTo(x + 62 * s, y - 140 * s); c.stroke()
      }
      // Rack mat with a ring for every cup of a full rack.
      c.strokeStyle = '#ffeccb'
      c.lineWidth = 7
      const m = W / TABLE.width, cy = (z) => H / 2 + z * m
      c.beginPath(); c.moveTo(W / 2 - 0.345 * m, cy(1.215)); c.lineTo(W / 2 + 0.345 * m, cy(1.215)); c.lineTo(W / 2, cy(0.62)); c.closePath(); c.stroke()
      c.globalAlpha = 0.5
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) {
        c.lineWidth = 3
        c.beginPath(); c.arc(W / 2 + (i - (3 - j) / 2) * CUP.gap * m, cy(1.135 - j * CUP.gap * 0.866), 0.047 * m, 0, 7); c.stroke()
      }
      c.globalAlpha = 1
      c.fillStyle = '#ffeccb'
      c.textAlign = 'center'
      c.font = '900 50px Arial Black,Arial,sans-serif'
      c.save(); c.translate(70, H * 0.8); c.rotate(-Math.PI / 2); c.fillText('NO LEANING', 0, 0); c.restore()
      c.save(); c.translate(W - 70, H * 0.8); c.rotate(Math.PI / 2); c.fillText('SOUP IS A LIQUID', 0, 0); c.restore()
      c.restore()
    }
    c.fillStyle = '#ffeccb'
    c.fillRect(0, H / 2 - 5, W, 10)
    // Wear: board seams, rubbed paint, scratches, cup rings.
    for (let i = 1; i < 6; i++) { c.fillStyle = '#120b20aa'; c.fillRect((i * W) / 6 - 2, 0, 4, H); c.fillStyle = '#ffffff1c'; c.fillRect((i * W) / 6 + 2, 0, 2, H) }
    for (let i = 0; i < 1500; i++) {
      const x = r() * W, y = r() * H, near = Math.min(x, W - x, y, H - y), wear = near < 60 ? 1 : 0.25
      if (r() > wear) continue
      c.fillStyle = ['#c08a56', '#a8713f', '#d9a873'][i % 3] + (near < 60 ? 'cc' : '66')
      c.beginPath(); c.ellipse(x, y, 1 + r() * (near < 60 ? 9 : 5), 4 + r() * 26, 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = r() > 0.5 ? '#fff4d83a' : '#1007203a'
      c.lineWidth = 0.8 + r() * 1.6
      const x = r() * W, y = r() * H
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 130, y + (r() - 0.5) * 260); c.stroke()
    }
    for (let i = 0; i < 13; i++) {
      c.strokeStyle = '#2a143855'
      c.lineWidth = 5
      c.beginPath(); c.arc(80 + r() * (W - 160), H * 0.3 + r() * H * 0.4, 52, r() * 6, 3.4 + r() * 5); c.stroke()
    }
  })
}
export function buildTable(field) {
  const wood = group(field), dark = 0x5a3522, lite = 0x8a5630, steel = 0x2b2c38
  mesh(wood, slab(TABLE.width, TABLE.thick, TABLE.length, 0.07, 0.012), 0x9a6336, 0, TABLE.top - 0.001, 0)
  for (const k of [-1, 1]) {
    box(wood, k * (TABLE.width / 2 - 0.07), TABLE.top - 0.095, 0, 0.032, 0.09, TABLE.length - 0.24, dark)
    box(wood, 0, TABLE.top - 0.095, k * (TABLE.length / 2 - 0.12), TABLE.width - 0.17, 0.09, 0.032, dark)
    const z = k * (TABLE.length / 2 - 0.38)
    for (const x of [-1, 1]) {
      rod(wood, [x * 0.33, TABLE.top - 0.07, z - 0.16], [x * 0.35, 0, z + 0.17], 0.028, lite, 0.028, 10)
      rod(wood, [x * 0.33, TABLE.top - 0.07, z + 0.16], [x * 0.35, 0, z - 0.17], 0.028, lite, 0.028, 10)
      rod(wood, [x * 0.36, TABLE.top - 0.36, z], [x * 0.3, TABLE.top - 0.36, z], 0.018, steel, 0.018, 8)
    }
    rod(wood, [-0.35, TABLE.top - 0.36, z], [0.35, TABLE.top - 0.36, z], 0.017, steel, 0.017, 8)
  }
  rod(wood, [0, TABLE.top - 0.36, -0.87], [0, TABLE.top - 0.36, 0.87], 0.02, lite, 0.02, 8)
  const frame = bake(wood, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }))
  own(frame.geometry)
  const face = own(new T.ShapeGeometry(rounded(TABLE.width - 0.026, TABLE.length - 0.026, 0.06), 8)), p = face.attributes.position, uv = face.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / TABLE.width + 0.5, p.getY(i) / TABLE.length + 0.5)
  const map = paint()
  map.anisotropy = 8
  const top = mesh(field, face, new T.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.22, envMapIntensity: 1.6 }), 0, TABLE.top + 0.0004, 0)
  top.rotation.x = -Math.PI / 2
  top.castShadow = false
  return [frame, top]
}
function profile() {
  const pts = [], w = 0.0024, h = CUP.height, lip = 0.0052, R = CUP.rim
  const put = (x, y) => pts.push(new T.Vector2(x, y)), out = (y) => CUP.base + ((R - CUP.base) * y) / h + w
  put(0.0001, 0.004); put(CUP.base - 0.007, 0.004); put(CUP.base - 0.004, 0); put(CUP.base + w - 0.001, 0); put(out(0.004), 0.004)
  // Two pressed grip rings and a shoulder under the lip.
  for (const y of [0.012, 0.03]) put(out(y), y)
  for (const [y, d] of [[0.034, -0.0012], [0.038, -0.0012], [0.042, 0], [0.046, -0.0012], [0.05, -0.0012], [0.054, 0], [0.08, 0], [0.108, 0], [0.114, 0.001], [0.12, 0.001], [h - lip * 1.6, 0]]) put(out(y) + d, y)
  for (let i = 0; i <= 10; i++) { const a = -0.9 + (i / 10) * (Math.PI + 1.1); put(R + Math.cos(a) * lip * 0.9 + 0.0008, h - lip * 0.2 + Math.sin(a) * lip) }
  for (const y of [h - lip * 2, 0.09, 0.05, 0.012]) put(out(y) - w * 2, y)
  put(CUP.base - 0.008, 0.008); put(0.0001, 0.008)
  return pts
}
export function buildCups(field) {
  const n = 20, geo = own(new T.LatheGeometry(profile(), 48)), fill = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
  geo.setAttribute('fill', fill)
  const mat = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.9, side: T.DoubleSide })
  // Glaze and pattern are drawn in the shader, so they stay crisp in a close-up.
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec4 fill;varying vec4 vFill;varying vec3 vCup;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFill=fill;vCup=position;')
    s.fragmentShader = 'varying vec4 vFill;varying vec3 vCup;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `
      #include <color_fragment>
      float H=${CUP.height.toFixed(4)},y=vCup.y/H,ang=atan(vCup.z,vCup.x),rad=length(vCup.xz);
      float shell=mix(${CUP.base.toFixed(4)},${CUP.rim.toFixed(4)},y);
      float inner=1.-smoothstep(-.0008,.0004,rad-shell);
      if(y>.955)inner=0.;
      float aa=fwidth(y)*1.2+.002;
      float wave=.55+.075*sin(ang*5.)+.02*sin(ang*10.+1.);
      float band=smoothstep(wave-.13-aa,wave-.13+aa,y)*(1.-smoothstep(wave+.05-aa,wave+.05+aa,y));
      float pin=smoothstep(wave+.09-aa,wave+.09+aa,y)*(1.-smoothstep(wave+.115-aa,wave+.115+aa,y));
      vec3 cream=vec3(.97,.9,.76),team=diffuseColor.rgb;
      vec3 glaze=mix(team*.55,team*1.08,smoothstep(.0,.75,y));
      glaze=mix(glaze,cream,max(band,pin));
      vec2 cell=vec2(ang*3.183,(y-wave)*34.);vec2 f=fract(cell)-.5;
      float dots=band*(1.-smoothstep(.22,.3,length(f*vec2(1.,.55))))*step(.0,sin(floor(cell.x)*2.+floor(cell.y)*3.1));
      glaze=mix(glaze,team*.7,dots);
      glaze=mix(glaze,cream,smoothstep(.945,.955,y));
      diffuseColor.rgb=mix(glaze,cream*mix(.62,1.,smoothstep(.5,1.,y)),inner);`)
      .replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float below=smoothstep(.0,.12,y)*(1.-smoothstep(.6,.74,y));
      totalEmissiveRadiance+=vFill.rgb*vFill.a*(inner>.5?(.16+.75*exp(-abs(y-.66)*9.)):below*.36);`)
  }
  const cups = new T.InstancedMesh(geo, mat, n)
  cups.name = 'Pong cups'
  cups.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cups.castShadow = cups.receiveShadow = true
  cups.frustumCulled = false
  const tint = new T.Color()
  for (let i = 0; i < n; i++) cups.setColorAt(i, tint.setHex(TEAMS[i < 10 ? 0 : 1]))
  field.add(cups)

  const at = CUP.level / CUP.height, wide = CUP.base + (CUP.rim - CUP.base) * at - 0.0022
  const pool = own(new T.RingGeometry(0.0001, wide, 40, 6).rotateX(-Math.PI / 2)), kind = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), look = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
  pool.setAttribute('tint', kind)
  pool.setAttribute('look', look) // kind, seed, seconds since a splash, fill height
  const wet = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, wide: { value: wide }, sun: { value: new T.Vector3(-0.8, 0.35, 0.45).normalize() } },
    vertexShader: `attribute vec4 tint,look;uniform float t,wide;varying vec4 vTint,vLook;varying vec3 vWorld;varying vec2 vAt;
    void main(){vTint=tint;vLook=look;vec3 p=position;float r=length(p.xz)/wide;vAt=p.xz/wide;
      float hit=exp(-look.z*2.6);
      p.y+=look.w+sin(r*13.-look.z*22.)*.0075*hit*(1.-r*.5)+.0008*sin(t*2.+p.x*90.+look.y*9.)+.0022*pow(r,8.);
      if(look.x>.5)p.y+=.0014*sin(t*3.1+p.z*120.+look.y*5.);
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float t;uniform vec3 sun;varying vec4 vTint,vLook;varying vec3 vWorld;varying vec2 vAt;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    vec2 h2(vec2 p){return vec2(hash(p),hash(p+7.7));}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    vec3 cells(vec2 p){vec2 g=floor(p),f=fract(p);float d=9.;vec2 id=vec2(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(float(i),float(j));vec2 q=o+.15+.7*h2(g+o)-f;float e=dot(q,q);if(e<d){d=e;id=g+o;}}return vec3(sqrt(d),h2(id));}
    void main(){
      float r=length(vAt),seed=vLook.y,hit=exp(-vLook.z*2.2);
      vec3 V=normalize(cameraPosition-vWorld);
      vec2 q=vAt*3.+seed*17.;
      vec2 grad=vec2(noise(q+vec2(t*.5,0.))-.5,noise(q+vec2(3.,t*.45))-.5)*.3+vAt*cos(r*13.-vLook.z*22.)*hit*1.1;
      vec3 N=normalize(vec3(-grad.x,1.,-grad.y)-vec3(vAt.x,0.,vAt.y)*pow(r,9.)*.9);
      float fres=.04+.96*pow(1.-max(dot(N,V),0.),4.);
      vec3 R=reflect(-V,N);
      vec3 sky=mix(vec3(.95,.45,.24),vec3(.16,.2,.42),smoothstep(0.,.75,R.y))*.75;
      float glint=pow(max(dot(R,sun),0.),60.)*2.2+pow(max(dot(R,normalize(vec3(.15,1.,-.1))),0.),220.)*5.;
      vec3 col;
      if(vLook.x<.5){
        float a=atan(vAt.y,vAt.x),swirl=noise(vec2(r*5.-t*.7,a*1.6+r*3.+t*.6+seed*9.));
        vec3 c=cells(vAt*6.+vec2(sin(t*.7+seed),t*.35));
        float fizz=smoothstep(.17,.11,c.x)*smoothstep(.05,.1,c.x)*step(.45,c.y);
        col=vTint.rgb*(.55+1.05*swirl+.7*r*r*r)+fizz*mix(vTint.rgb,vec3(1.),.7)*1.4;
        col+=vTint.rgb*hit*1.6;
        col=mix(col,sky,fres*.6)+glint;
      }else{
        float n=noise(q*2.+t*.12)*.6+noise(q*5.)*.4;
        col=vTint.rgb*(.42+.5*n);
        vec3 c=cells(vAt*3.4+seed*5.+vec2(sin(t*.3+seed),cos(t*.27))*.12);
        vec3 bit=c.y<.35?vec3(.95,.38,.05):c.y<.6?vec3(.32,.5,.1):vec3(.93,.76,.42);
        float chunk=smoothstep(.3,.24,c.x*(1.+.3*sin(c.z*40.)));
        col=mix(col,bit*(.6+.45*smoothstep(.3,.0,c.x)),chunk*.9);
        float nood=abs(sin(noise(q*1.3+4.)*13.));
        col=mix(col,vec3(.95,.8,.46)*.8,smoothstep(.13,.05,nood)*(1.-chunk)*.75);
        vec3 b=cells(vAt*4.+floor(t*.9+seed)*3.);float grow=fract(t*.9+seed);
        float bub=smoothstep(.24*grow+.02,.24*grow,b.x)*step(.72,b.y);
        col=mix(col,vTint.rgb*1.35+.1,bub*.55);
        col=mix(col,sky,fres*.55)+glint*.8;
      }
      col*=mix(1.,.55,smoothstep(.86,1.,r));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const pools = new T.InstancedMesh(pool, wet, n)
  pools.instanceMatrix.setUsage(T.DynamicDrawUsage)
  pools.frustumCulled = false
  field.add(pools)
  // One soft contact shadow per cup, so they sit on the paint instead of floating over it.
  const smudge = texture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 9, 32, 32, 32); g.addColorStop(0, '#000000b8'); g.addColorStop(0.55, '#00000055'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
  const blots = new T.InstancedMesh(own(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new T.MeshBasicMaterial({ map: smudge, transparent: true, depthWrite: false, color: 0x120a1c }), n + 1)
  blots.frustumCulled = false
  blots.renderOrder = 1
  field.add(blots)
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), pos = new T.Vector3(), scale = new T.Vector3(), none = new T.Matrix4().makeScale(0, 0, 0)
  return {
    wide, parts: [cups, pools, blots],
    // c: { x, y, z, rx, rz, ry, s, tint, kind, seed, splash, glow, full }
    place(i, c, t) {
      if (!c || c.s <= 0.001) { cups.setMatrixAt(i, none); pools.setMatrixAt(i, none); blots.setMatrixAt(i, none); return }
      q.setFromEuler(e.set(c.rx, c.ry, c.rz))
      m.compose(pos.set(c.x, TABLE.top + 0.0008 + c.y, c.z), q, scale.setScalar(c.s))
      cups.setMatrixAt(i, m)
      if (c.full > 0.02) pools.setMatrixAt(i, m)
      else pools.setMatrixAt(i, none)
      const [r, g, b] = c.tint
      fill.setXYZW(i, r, g, b, c.glow * c.full)
      kind.setXYZW(i, r, g, b, 1)
      look.setXYZW(i, c.kind ? 1 : 0, c.seed, c.splash, CUP.level * (0.35 + 0.65 * c.full))
      const lift = 1 / (1 + c.y * 14)
      m.compose(pos.set(c.x + 0.004, TABLE.top + 0.0014, c.z - 0.004), q.identity(), scale.setScalar(CUP.base * 3.5 * lift * c.s))
      blots.setMatrixAt(i, m)
      void t
    },
    ball(p, r = 1) {
      const over = p && Math.abs(p[0]) < TABLE.width / 2 && Math.abs(p[2]) < TABLE.length / 2 && p[1] > TABLE.top, floor = over ? TABLE.top + 0.0018 : 0.012
      if (!p) return blots.setMatrixAt(n, none)
      const h = Math.max(0, p[1] - floor)
      m.compose(pos.set(p[0], floor, p[2]), q.identity(), scale.setScalar(r * BALL * (2.7 + h * 2.4) * Math.max(0, 1 - h * 0.62)))
      blots.setMatrixAt(n, m)
    },
    done(t) {
      wet.uniforms.t.value = t
      for (const o of [cups, pools, blots]) o.instanceMatrix.needsUpdate = true
      fill.needsUpdate = kind.needsUpdate = look.needsUpdate = true
    },
  }
}
export function buildBall(field) {
  const map = texture(256, 128, (c, w, h) => {
    c.fillStyle = '#fff3e2'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#ff6a3d'
    c.lineWidth = 9
    c.beginPath()
    for (let x = 0; x <= w; x += 4) c.lineTo(x, h / 2 + Math.sin((x / w) * Math.PI * 4) * 20)
    c.stroke()
  })
  const ball = mesh(field, own(new T.SphereGeometry(BALL, 28, 20)), new T.MeshPhysicalMaterial({ map, roughness: 0.36, clearcoat: 0.6, emissive: 0xffe2c2, emissiveIntensity: 0.16 }), 0, 0, 0)
  // A short comet tail keeps a small ball easy to follow.
  const n = 22, geo = own(new T.BufferGeometry()), pos = new T.BufferAttribute(new Float32Array(n * 6), 3), fade = new Float32Array(n * 2), ix = []
  for (let i = 0; i < n; i++) { fade[i * 2] = fade[i * 2 + 1] = 1 - i / (n - 1); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1) }
  geo.setAttribute('position', pos)
  geo.setAttribute('fade', new T.BufferAttribute(fade, 1))
  geo.setIndex(ix)
  const tail = new T.Mesh(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { tint: { value: new T.Color(1, 0.72, 0.36) }, power: { value: 1 } },
    vertexShader: 'attribute float fade;varying float f;void main(){f=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 tint;uniform float power;varying float f;void main(){gl_FragColor=vec4(tint*1.5,f*f*.5*power);}',
  }))
  tail.frustumCulled = false
  tail.visible = false
  field.add(tail)
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), eye = new T.Vector3()
  return {
    ball, tail,
    trail(path, t, camera) {
      tail.visible = !!path && t > 0.02
      if (!tail.visible) return
      field.worldToLocal(eye.copy(camera.position))
      for (let i = 0; i < n; i++) {
        const s = Math.max(0, t - i * 0.0125), p = flightAt(path, s), q = flightAt(path, Math.max(0, s - 0.01))
        A.set(p[0], p[1], p[2]); B.set(q[0], q[1], q[2]).sub(A); C.copy(eye).sub(A).cross(B)
        C.lengthSq() > 1e-12 ? C.normalize() : C.set(1, 0, 0)
        C.multiplyScalar(BALL * 0.85 * (1 - i / n))
        pos.setXYZ(i * 2, A.x + C.x, A.y + C.y, A.z + C.z)
        pos.setXYZ(i * 2 + 1, A.x - C.x, A.y - C.y, A.z - C.z)
      }
      pos.needsUpdate = true
    },
  }
}
// Only the first part of the flight. The rest is judgement.
export function buildArc(field) {
  const n = 15, arc = new T.InstancedMesh(own(new T.SphereGeometry(1, 10, 8)), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }), n)
  arc.frustumCulled = false
  const m = new T.Matrix4(), c = new T.Color()
  for (let i = 0; i < n; i++) arc.setColorAt(i, c.setRGB(2.2, 1.7, 0.8))
  field.add(arc)
  return {
    arc,
    show(from, v, flight, t, hot) {
      arc.visible = !!v
      if (!v) return
      for (let i = 0; i < n; i++) {
        const k = (i + ((t * 2.4) % 1)) / n, u = 0.05 + k * flight * 0.5, s = 0.0125 * (1 - k * 0.72)
        m.makeScale(s, s, s).setPosition(from.x + v[0] * u, from.y + v[1] * u - (G * u * u) / 2, from.z + v[2] * u)
        arc.setMatrixAt(i, m)
        const f = 1 - k * 0.6
        arc.setColorAt(i, hot ? c.setRGB(0.5 * f, 2.4 * f, 2.2 * f) : c.setRGB(2.4 * f, 1.7 * f, 0.7 * f))
      }
      arc.instanceMatrix.needsUpdate = arc.instanceColor.needsUpdate = true
    },
  }
}
