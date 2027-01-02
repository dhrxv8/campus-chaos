import * as T from 'three'
export { vehicle } from './vehicles.js'
import { perform } from './emotes.js'
import { load, person, ready, bodyOf, standIn } from './people.js'
import { BACK } from './motion.js'
import { box, ball, cyl, group, mesh, rod, bake, metal, white, gold, maroon, seatHeight } from './geometry.js'
export const colors = [0xa4143c, 0xf5ad2e, 0x1a887c, 0x7552b3, 0x305585, 0xea563e, 0x222031, 0xffeacc]
const skinTones = [0xc97646, 0x985433, 0xe5a77a, 0x653822, 0xb97241, 0xf5b088]
const hairTones = [0x271a19, 0x181517, 0x682f20, 0x18121a, 0x2a1c20, 0xbb6430, 0xf0b747, 0x482375]
// Cloth coordinates follow the bind pose, so the weave moves with the rig.
const fabric = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: T.DoubleSide })
fabric.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 cloth;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cloth=position;')
  s.fragmentShader =
    'varying vec3 cloth;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
  #include <color_fragment>
  if(cloth.y<1.54 && cloth.y>.09){
    float shape=sin(dot(cloth,vec3(24.1,75.,15.))+cos(cloth.x*22.)+sin(cloth.z*38.)*.77);
    float fuzz=fract(sin(dot(floor(cloth*440.),vec3(62.98,17.21,74.42)))*1298.9);
    float detail=1.-smoothstep(.003,.011,length(fwidth(cloth)));
    float fold=.35+.65*pow(abs(sin((cloth.y+.02)*3.5)),6.);
    diffuseColor.rgb*=.955+shape*.084*fold+(fuzz-.5)*.34*detail;
  }
 `,
    )
}
// Profile rings [height, half-width, depth, forward offset] form the curved surfaces.
function tailor(root, rings, col, n = 16) {
  const v = [],
    ix = []
  rings.forEach(([y, x, z, d = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n,
        k = j * n + i,
        b = j * n + ((i + 1) % n)
      v.push(x * Math.sin(a), y, d + z * Math.cos(a))
      if (j) ix.push(k - n, b - n, b, b, k, k - n)
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  mesh(root, geo, col, 0, 0, 0)
}
function joint(parent, name, x = 0, y = 0, z = 0) {
  const bone = new T.Bone()
  bone.name = name
  bone.position.set(x, y, z)
  parent.add(bone)
  return bone
}
function head(root, p, skin, shirt) {
  const i = p.look,
    hair = hairTones[p.hair ?? i],
    hat = p.hat ?? [1, 0, 0, 2, 0, 3][i],
    glasses = p.extra ?? [1, 0, 1, 0, 0, 0][i]
  const a = group(root)
  a.scale.set([0.88, 0.95, 0.83, 0.88][p.features || 0], 0.87, 0.9)
  if (p.features === 3)
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++)
        ball(
          a,
          side * (0.04 + j * 0.011),
          0.116 - 0.005 * (j % 2),
          0.128 - j * 0.005,
          0.004,
          0.004,
          0.004,
          0x703a22,
        )
  tailor(
    a,
    [
      [0, 0.05, 0.05, 0.05],
      [0.024, 0.085, 0.09, 0.045],
      [0.1, 0.114, 0.115, 0.019],
      [0.188, 0.12, 0.126, 0.008],
      [0.26, 0.104, 0.109],
      [0.31, 0.047, 0.05],
      [0.316, 0, 0],
    ],
    skin,
  )
  for (const k of [-1, 1]) {
    ball(a, k * 0.115, 0.123, 0, 0.023, 0.043, 0.021, skin)
    ball(a, k * 0.05, 0.15, 0.125, 0.024, 0.011, 0.008, white)
    ball(a, k * 0.05, 0.15, 0.132, 0.01, 0.012, 0.004, 0x261811)
    rod(a, [0.022 * k, 0.176, 0.128], [0.079 * k, 0.18, 0.106], 0.008, hair, 0.005)
    if (glasses === 2) ball(a, k * 0.12, 0.088, 0.009, 0.011, 0.011, 0.011, gold)
  }
  ball(a, 0, 0.119, 0.139, 0.018, 0.026, 0.013, skin)
  ball(a, 0, 0.065, 0.136, 0.035, 0.004, 0.004, 0x783d31)
  ball(a, 0, 0.24, -0.021, 0.13, 0.105, 0.145, hair)
  ball(a, 0, 0.162, -0.078, 0.125, 0.139, 0.08, hair)
  if (glasses === 1 || glasses === 3) {
    for (const k of [-1, 1]) {
      const lens = ball(
        a,
        k * 0.058,
        0.145,
        0.137,
        0.056,
        0.039,
        0.017,
        glasses === 3 ? 0x345470 : 0x101523,
      )
      lens.rotation.y = k * 0.32
      rod(a, [k * 0.103, 0.154, 0.113], [k * 0.124, 0.151, -0.03], 0.006, metal)
      rod(a, [k * 0.073, 0.164, 0.15], [k * 0.048, 0.16, 0.155], 0.0025, 0xb8c1de)
    }
    box(a, 0, 0.155, 0.146, 0.047, 0.009, 0.009, metal)
  }
  const style = p.hair ?? i
  if ([2, 5, 7].includes(style)) {
    ball(a, 0, 0.136, -0.134, 0.148, 0.255, 0.091, hair)
    for (const d of [-1, 1]) ball(a, d * 0.113, 0.09, -0.034, 0.04, 0.186, 0.096, hair)
  } else if (style === 1 || style === 3) {
    for (let j = 0; j < 10; j++)
      ball(
        a,
        Math.cos(j * 2.4) * 0.092,
        0.274 + Math.sin(j * 3) * 0.024,
        Math.sin(j * 2.4) * 0.1,
        0.065,
        0.074,
        0.069,
        hair,
      )
  } else ball(a, -0.01, 0.251, 0.062, 0.121, 0.063, 0.071, hair)
  if (!p.kind && !p.npc) {
    if (i === 0) { // Brass-edged headphones
      for (const k of [-1, 1]) {
        ball(a, k*.137, .137, 0, .053, .074, .069, metal)
        ball(a, k*.174, .137, 0, .021, .055, .051, gold)
        rod(a, [k*.146,.156,-.023], [k*.127,.291,-.034], .015, metal)
      }
    }
    if (i === 3 && !p.extra) {
      for (const k of [-1,1]) {
        const rim = mesh(a, new T.TorusGeometry(.052,.009,5,18), metal, k*.061,.153,.142)
        rim.rotation.y = k*.17
      }
      rod(a, [-.019,.156,.141],[.019,.156,.141], .007, metal)
    }
    if (i === 5 && !hat) {
      ball(a,0,.27,-.012,.176,.155,.184,0xf25728)
      ball(a,0,.281,-.009,.044,.154,.187,white)
      for(const k of [-1,1]){
        rod(a,[k*.132,.229,-.06],[k*.109,.015,.045],.012,metal)
        box(a,k*.14,.25,.081,.045,.03,.042,metal)
      }
    }
  }
  if (hat === 1) {
    ball(a, 0, 0.257, 0, 0.146, 0.107, 0.158, shirt)
    cyl(a, 0, 0.232, 0, 0.146, 0.15, 0.034, shirt, 24)
    ball(a, 0, 0.222, 0.12, 0.146, 0.015, 0.143, shirt)
    ball(a, 0, 0.217, 0.154, 0.135, 0.008, 0.111, 0x341923)
    ball(a, 0, 0.363, 0, 0.017, 0.012, 0.017, gold)
    cyl(a, 0, 0.268, 0.148, 0.028, 0.028, 0.01, gold).rotation.x = Math.PI / 2
  } else if (hat === 2 || hat === 3) {
    ball(a, 0, 0.284, 0, 0.158, 0.131, 0.166, shirt)
    cyl(a, 0, 0.23, 0, 0.167, 0.166, 0.059, hat === 2 ? gold : shirt, 24)
  } else if (hat === 4 || p.kind === 'mascot') {
    ball(a, 0, 0.267, 0, 0.177, 0.169, 0.187, gold)
    for (const k of [-1, 1]) rod(a, [k * 0.1, 0.3, 0], [k * 0.23, 0.5, 0], 0.08, maroon, 0.003)
  }
}
// The scanned person when their body is in, else someone who already is, who changes into it as
// soon as it arrives. The simple figure is for scenes without a page (tests, the server) and for
// bodies that fail to load: a cartoon double must never flash up while a model decodes.
export function student(p) {
  const want = bodyOf(p)
  if (ready(want)) return person(p)
  const page = typeof document !== 'undefined' && typeof Image !== 'undefined'
  if (!page) return standIn(want) === undefined ? simple(p) : person(p)
  const root = group()
  root.userData.animate = () => {}
  let over = false, shown
  const show = (next) => {
    if (shown) {
      shown.userData.free?.()
      shown.traverse((n) => { if (n.isSkinnedMesh) { if (n.userData.gear) n.geometry.dispose(); n.skeleton.dispose() } })
      root.remove(shown)
    }
    root.add((shown = next))
    root.userData.animate = next.userData.animate
    root.userData.bones = next.userData.bones
    delete root.userData.joints // falls look the arms and legs up again
  }
  root.userData.free = () => {
    over = true
    shown?.userData.free?.()
  }
  if (standIn(want) !== undefined) show(person(p))
  load(want).then(() => {
    if (over) return
    if (ready(want)) show(person(p))
    else if (!shown) show(standIn(want) === undefined ? simple(p) : person(p))
  })
  return root
}
function simple(p) {
  const root = group(),
    torso = joint(root, 'spine'),
    neck = joint(torso, 'neck', 0, 1.57, 0),
    i = p.look,
    skin = skinTones[p.skin ?? i],
    shoe = [white, maroon, gold, metal, 0x4274a9][p.shoes || 0],
    bag = [metal, maroon, 0xc28c21, 0x166656][p.pack || 0],
    shirt = p.kind === 'security' ? 0x273a56 : colors[p.outfit ?? i],
    pants = i % 2 ? 0x384663 : 0x272737
  const accent = i === 1 ? maroon : gold
  tailor(
    torso,
    [
      [0.875, 0.155, 0.127],
      [0.92, 0.186, 0.131],
      [1.04, 0.183, 0.123],
      [1.19, 0.178, 0.113],
      [1.36, 0.214, 0.14],
      [1.46, 0.244, 0.119],
      [1.51, 0.181, 0.091],
      [1.55, 0.08, 0.08],
    ],
    shirt,
  )
  cyl(torso, 0, 1.556, 0, 0.07, 0.084, 0.137, skin)
  ball(torso, 0, 1.504, -0.088, 0.201, 0.085, 0.139, shirt)
  for (const k of [-1, 1]) {
    rod(torso, [k * 0.053, 1.492, 0.105], [k * 0.064, 1.307, 0.15], 0.005, white)
    if (p.pack === 4) continue
    rod(torso, [k * 0.185, 1.469, 0.054], [k * 0.145, 1.253, 0.094], 0.027, metal)
    rod(torso, [k * 0.145, 1.253, 0.094], [k * 0.174, 1.073, -0.085], 0.024, metal)
  }
  tailor(
    torso,
    [
      [0.825, 0.163, 0.113],
      [0.91, 0.189, 0.125],
      [0.94, 0.179, 0.12],
    ],
    pants,
  )
  tailor(
    torso,
    [
      [0.904, 0.191, 0.135],
      [0.934, 0.194, 0.134],
      [0.947, 0.192, 0.136],
    ],
    shirt,
  )
  box(torso, 0, 1.089, 0.12, 0.199, 0.101, 0.017, shirt)
  for (let j = 0; j < 12; j++) {
    const a = (Math.PI * 2 * j) / 12
    rod(
      torso,
      [0.051 * Math.sin(a), 1.246 + 0.051 * Math.cos(a), 0.144],
      [0.083 * Math.sin(a), 1.246 + 0.083 * Math.cos(a), 0.144],
      0.006,
      accent,
      0.003,
      5,
    )
  }
  cyl(torso, 0, 1.246, 0.143, 0.035, 0.035, 0.015, accent, 18).rotation.x = Math.PI / 2
  rod(torso, [-0.083, 1.145, 0.126], [0.083, 1.145, 0.126], 0.005, accent)
  if (p.pack !== 4) {
    ball(torso, 0, 1.221, -0.174, 0.199, 0.285, 0.112, bag)
    box(torso, 0, 1.174, -0.225, 0.294, 0.35, 0.125, bag)
    box(torso, 0, 1.124, -0.286, 0.273, 0.17, 0.066, pants)
    box(torso, 0, 1.185, -0.321, 0.27, 0.012, 0.012, accent)
    box(torso, 0, 1.313, -0.291, 0.079, 0.057, 0.014, 0xb98355)
    // Piping, shoulder webbing, top handle and a pair of zipper pulls.
    for (const k of [-1, 1]) {
      rod(torso, [k * 0.056, 1.447, -0.17], [k * 0.044, 1.515, -0.161], 0.011, pants)
      rod(torso, [k * 0.144, 1.339, -0.243], [k * 0.144, 1.075, -0.243], 0.008, pants)
      rod(torso, [k * 0.135, 1.375, -0.205], [k * 0.155, 1.489, 0.038], 0.027, metal)
      box(torso, k * 0.105, 1.168, -0.33, 0.012, 0.043, 0.009, 0xc4c1b8)
      box(torso, k * 0.145, 1.128, -0.212, 0.025, 0.13, 0.089, pants)
    }
    rod(torso, [-0.044, 1.515, -0.161], [0.044, 1.515, -0.161], 0.011, pants)
  }
  if (!p.kind && !p.npc) {
    if (i === 1) {
      for(const k of [-1,1]){
        rod(torso,[k*.122,1.49,.096],[0,1.332,.164],.014,maroon)
        box(torso,k*.135,1.366,.126,.058,.047,.016,white)
      }
      cyl(torso,0,1.309,.177,.043,.043,.019,gold,12).rotation.x=Math.PI/2
    }
    if(i===2){ // Terry towel draped over the shoulders
      for(const k of [-1,1]) {
        rod(torso,[k*.137,1.5,-.108],[k*.138,1.517,.091],.054,white)
        box(torso,k*.139,1.353,.14,.094,.335,.061,white)
        box(torso,k*.139,1.221,.172,.097,.029,.005,shirt)
      }
    }
    if(i===4){
      for(const k of [-1,1])rod(torso,[k*.097,1.517,.097],[0,1.251,.173],.012,0xff9f04)
      box(torso,0,1.193,.168,.122,.148,.014,white)
      box(torso,0,1.24,.179,.125,.044,.009,maroon)
      box(torso,-.022,1.171,.179,.043,.062,.008,shirt)
      for(let j=0;j<3;j++)box(torso,.023,1.186-j*.016,.18,.035,.006,.006,metal)
    }
  }
  head(neck, p, skin, shirt)
  const limbs = []
  for (const k of [-1, 1]) {
    const shoulder = joint(torso, 'shoulder' + k, k * 0.215, 1.411, 0),
      elbow = joint(shoulder, 'elbow' + k, 0, -0.307, 0),
      hip = joint(root, 'hip' + k, k * 0.092, 0.925, 0),
      knee = joint(hip, 'knee' + k, 0, -0.416, 0.008)
    ball(shoulder, 0, 0.004, 0, 0.082, 0.094, 0.089, shirt)
    cyl(shoulder, 0, -0.145, 0, 0.09, 0.067, 0.293, shirt)
    cyl(shoulder, 0, -0.215, 0, 0.079, 0.075, 0.026, accent)
    cyl(shoulder, 0, -0.251, 0, 0.075, 0.074, 0.012, white)
    ball(elbow, 0, 0, 0, 0.068, 0.068, 0.069, shirt)
    cyl(elbow, 0, -0.133, 0, 0.071, 0.047, 0.263, shirt)
    cyl(elbow, 0, -0.255, 0, 0.051, 0.047, 0.042, metal)
    ball(elbow, 0, -0.333, 0.009, 0.048, 0.085, 0.054, skin)
    ball(elbow, -k * 0.032, -0.322, 0.044, 0.022, 0.036, 0.02, skin)
    ball(hip, 0, -0.019, 0, 0.103, 0.104, 0.114, pants)
    cyl(hip, 0, -0.208, 0, 0.105, 0.078, 0.419, pants)
    ball(knee, 0, 0, 0, 0.077, 0.084, 0.078, pants)
    cyl(knee, 0, -0.202, 0, 0.081, 0.055, 0.414, pants)
    cyl(knee, 0, -0.381, 0, 0.062, 0.06, 0.034, shirt)
    ball(knee, 0, -0.441, 0.045, 0.081, 0.071, 0.151, shoe)
    box(knee, 0, -0.484, 0.043, 0.146, 0.046, 0.262, white)
    for (let j = 0; j < 3; j++)
      box(knee, 0, -0.373 - j * 0.008, 0.044 + j * 0.026, 0.086, 0.009, 0.009, metal)
    box(knee, 0, -0.438, -0.054, 0.14, 0.054, 0.064, accent)
    rod(knee, [k * 0.079, -0.451, -0.03], [k * 0.074, -0.425, 0.071], 0.01, shirt)
    for (let f = 0; f < 4; f++) {
      const z = 0.044 - f * 0.022
      rod(
        elbow,
        [k * 0.008, -0.356, z],
        [k * 0.003, -0.417 + Math.abs(f - 1) * 0.009, z + 0.007],
        0.012,
        skin,
        0.01,
        6,
      )
    }
    for (const r of [-0.28, -0.314, -0.342]) {
      cyl(knee, 0, r, 0, 0.072 + (r + 0.28) * 0.13, 0.068 + (r + 0.28) * 0.13, 0.023, pants)
    }
    limbs.push({ k, shoulder, elbow, hip, knee })
  }
  const bones = []
  root.traverse((o) => {
    if (o.isBone) bones.push(o)
  })
  bake(root, fabric, bones)
  const pose = bones.map((b) => b.quaternion.clone())
  let last,
    phase = 0,
    pace = 0
  root.userData.animate = (t, speed, emote, mode, sitting = false, lift = 0, hands = '') => {
    const dt = last === undefined ? 1 / 60 : T.MathUtils.clamp(t - last, 0, 0.08)
    last = t
    const sprint = T.MathUtils.smoothstep(speed, 1.1, 3.45)
    const target = Math.min(1, speed * 1.5) * (0.53 + 0.47 * sprint)
    pace += (target - pace) * (1 - Math.exp(-dt * 15))
    phase = (phase + dt * ((mode ? 3 : 5.7) + pace * (mode ? 4.7 : 5.35))) % (Math.PI * 2)
    const riding = mode > 0,
      run = riding || sitting ? 0 : pace,
      swing = Math.sin(phase),
      dance = emote === 2
    torso.position.y = riding ? 0 : Math.abs(swing) * 0.044 * run + 0.008 * Math.sin(t * 3)
    const grass = sitting === 'grass'
    const drop = sitting ? (grass ? 0 : seatHeight) + 0.104 - 0.925 : 0
    if (sitting) torso.position.y = drop
    torso.rotation.z = dance ? Math.sin(t * 6) * 0.22 : swing * 0.025 * run
    torso.rotation.x = riding ? 0.11 : run * 0.115
    torso.rotation.y = riding ? 0 : swing * 0.15 * run
    const special = emote === 7 && !riding && !sitting && !lift
    const beat = Math.sin(t * 7)
    if (special) {
      torso.rotation.z = [.085*beat, .17*beat, 0, -.05, .05, .28*beat][i] || 0
      torso.rotation.y = [beat*.33, .08, .18*beat, 0, -.28, -.37*beat][i] || 0
      torso.rotation.x = i===3 ? .18 : i===5 ? .23 : 0
    }
    if (hands) torso.rotation.x = hands === 'type' ? 0.13 : hands === 'reach' ? 0.42 : 0.16 + 0.04 * Math.sin(t * 9)
    // Rotate about the waist while the feet remain grounded.
    torso.position.z = -0.915 * torso.rotation.x
    torso.position.x = 0.918 * torso.rotation.z
    const back = sitting && !grass ? -BACK : 0
    torso.position.z += back
    neck.rotation.x = -torso.rotation.x * 0.78 + 0.019 * Math.sin(2.7 * t)
    neck.rotation.y = -torso.rotation.y * 0.65 + 0.09 * (1 - run) * Math.sin(t * 1.15)
    neck.rotation.z = -torso.rotation.z * 0.5
    for (const { k, shoulder, elbow, hip, knee } of limbs) {
      const step = swing * run * k
      shoulder.rotation.set(step * 0.76 - 0.1, 0, k * (0.105 + 0.019 * Math.sin(3 * t)))
      elbow.rotation.x = -0.3 - run * 0.83
      hip.position.y = 0.925 + drop
      hip.position.z = back
      hip.rotation.z = k * 0.058 * (1 - run)
      hip.rotation.x = -step * 0.88 - 0.11 * run
      knee.rotation.x = 0.05 + Math.max(0, k * Math.cos(phase)) * run * (1 + run * 0.56)
      if (riding) {
        shoulder.rotation.x = -1.02
        elbow.rotation.x = -0.36
        hip.rotation.x =
          mode >= 4 ? -1.5 : mode === 3 ? -1.05 + 0.34 * k * swing : mode === 2 ? -0.48 : -0.14
        knee.rotation.x =
          mode >= 4 ? 1.49 : mode === 3 ? 1.23 - k * swing * 0.55 : mode === 2 ? 0.69 : 0.16
      }
      if (sitting) {
        hip.rotation.x = grass ? -2.1 : -1.31
        knee.rotation.x = grass ? 1.08 : 1.33
        shoulder.rotation.x = -0.4
        elbow.rotation.x = -0.88
      }
      if (lift) {
        hip.rotation.x = -lift * (k === 1 ? 1.35 : 0.52)
        knee.rotation.x = lift * 1.59
        shoulder.rotation.z = k * (0.24 + lift)
      }
      if ((emote === 1 && k === 1) || dance || emote === 3 || emote === 4 || emote === 6) {
        shoulder.rotation.z = k * (emote === 4 ? 1.17 : 2.51 + Math.sin(t * 8) * 0.34)
        elbow.rotation.x = -0.85
      }
      if (hands) {
        const type = hands === 'type'
        shoulder.rotation.set(type ? -0.72 + 0.05 * Math.sin(t * 19 + k) : hands === 'carry' ? -0.62 : -0.9, 0, k * (type ? -0.08 : 0.04))
        elbow.rotation.x = type ? -0.85 + 0.09 * Math.sin(t * 23 + k * 2) : -0.62
        if (hands === 'carry') knee.rotation.x += 0.12
      }
      elbow.rotation.z = 0
      if(special){
        if (i === 0) {
          hip.rotation.x = k*beat*.41 - .18
          knee.rotation.x = .13 + Math.max(0,k*Math.cos(7*t))*.73
          shoulder.rotation.set(-k*beat*.62,0,.42*k)
          elbow.rotation.x = -.75
        } else if (i === 1) {
          shoulder.rotation.set(-.4,0,k*(2.15+.63*k*beat))
          elbow.rotation.x = -.57
        } else if(i === 2){
          shoulder.rotation.set(0,0,k*(1.47+.05*beat))
          elbow.rotation.set(-.3,0,k*1.65)
          hip.rotation.z = .18*k
        } else if(i===3){
          // Both hands on the head while it reboots.
          shoulder.rotation.set(-.24,0,k*(1.72+.05*beat))
          elbow.rotation.set(-.34,0,k*2.2)
          if (k === 1) { neck.rotation.x += .16*beat; neck.rotation.z += .13*Math.sin(t*11) }
        } else if(i===4){
          shoulder.rotation.set(k===1?-1.33:.07,0,k===1?.55:-.58)
          elbow.rotation.x = k===1 ? -.83-.55*beat : -1.25
        } else if(i===5){
          shoulder.rotation.set(-1.18+.23*k*beat,0,k*.18)
          elbow.rotation.x=-.47
          hip.rotation.x -= .4 + k*.32
          knee.rotation.x += .65 + k*.27
        }
      }
      if (emote === 5 && k === 1) {
        shoulder.rotation.x = -1
        shoulder.rotation.z = -0.46
        elbow.rotation.x = -1.56
      }
    }
    // Blend all poses in joint space, including the transition out of emotes.
    const mix = 1 - Math.exp(-dt * (emote ? 16 : 27))
    for (let i = 0; i < bones.length; i++) {
      const q = bones[i].quaternion
      pose[i].slerp(q, mix)
      q.copy(pose[i])
    }
  }
  root.userData.animate = perform(root.userData.animate, bones)
  return root
}
