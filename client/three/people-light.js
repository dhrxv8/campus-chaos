import * as T from 'three'

// Light that only people get, on top of what the campus gets. Without it a face turned from the sun
// is a dark patch, and after dark it is nearly black, because the lamp pools on the paving are
// painted and light nothing. Two parts, shared by every person's material and set once a frame:
//
//  - a fill: the least light anyone is left in. It comes from above the viewer's shoulder, so noses,
//    cheeks and chins keep their shape, it leaves alone what the sun already lights, and it is
//    weaker across a lawn than up close.
//  - the nearest campus lamps, warm, from where they stand.

const LAMPS = 6
export const light = {
  faceFill: { value: new T.Vector3() },
  faceLamps: { value: Array.from({ length: LAMPS }, () => new T.Vector4()) },
}
// How much of the fill each hour gets, and its colour. Values are what should reach the eye, so the
// exposure is divided out.
const noon = new T.Vector3(1, 0.96, 0.92), dusk = new T.Vector3(1, 0.8, 0.66), night = new T.Vector3(0.78, 0.86, 1)
export function lightPeople(exposure, sky) {
  const out = light.faceFill.value
  // Rooms bring their own light.
  if (!sky) return out.set(0, 0, 0)
  const dark = sky.night * (1 - sky.glow)
  out.copy(noon).lerp(dusk, sky.glow).lerp(night, dark)
  return out.multiplyScalar((2.6 + 0.6 * sky.glow - 0.2 * dark) / exposure)
}
// The lamps that matter to whoever is on screen: the closest few to the player.
// `posts` are lamp heads in scene metres, `day` runs from 0 at night to 1.
const order = []
export function lampsNear(posts, at, day, exposure) {
  const strength = (1 - T.MathUtils.smoothstep(day, 0.03, 0.9)) * (6.5 / exposure)
  order.length = 0
  if (strength > 0.001) for (const p of posts) {
    const d = (p[0] - at.x) ** 2 + (p[2] - at.z) ** 2
    if (d > 900) continue
    let i = order.length
    while (i && order[i - 1].d > d) i--
    if (i >= LAMPS) continue
    order.splice(i, 0, { d, p })
    if (order.length > LAMPS) order.pop()
  }
  light.faceLamps.value.forEach((v, i) => (order[i] ? v.set(...order[i].p, strength) : v.set(0, 0, 0, 0)))
}

export const pars = `
uniform vec3 faceFill;uniform vec4 faceLamps[${LAMPS}];
`
// `flesh` is 1 on skin, `eye` 1 on eyeballs. Runs just before the colour is written.
export const glow = (flesh = '0.', eye = '0.') => `
  {
    vec3 albedo=diffuseColor.rgb*RECIPROCAL_PI;
    if(faceLamps[0].w>0.){
      vec3 lamp=vec3(0.);
      for(int i=0;i<${LAMPS};i++){
        if(faceLamps[i].w<=0.)break;
        vec3 to=(viewMatrix*vec4(faceLamps[i].xyz,1.)).xyz+vViewPosition;
        float d2=dot(to,to),reach=saturate(1.-d2/144.);
        lamp+=faceLamps[i].w*reach*reach*saturate((dot(normal,to)*inversesqrt(d2+.01)+.3)/1.3);
      }
      outgoingLight+=albedo*lamp*vec3(1.,.72,.44);
    }
    vec3 key=vec3(-.36,.46,.81);
    // Full up close. Across the lawn a person sits back into the hour like everything else.
    float form=(.3+.7*saturate(dot(normal,key)))*(1.-.55*smoothstep(7.,28.,length(vViewPosition)));
    // Dark skin and cloth get a little more, or they would fill to nothing.
    float tone=clamp(pow(max(dot(diffuseColor.rgb,vec3(.21,.72,.07)),.01)/.2,-.25),.8,1.8);
    vec3 least=albedo*faceFill*tone*form*(.75+.55*${flesh})*(1.-.55*${eye});
    // A low highlight off the same side, which is what gives shape to dark skin.
    least+=form*faceFill*.012*${flesh}*pow(saturate(dot(normal,normalize(key+normalize(vViewPosition)))),10.);
    float want=dot(least,vec3(.21,.72,.07)),have=dot(outgoingLight,vec3(.21,.72,.07));
    // What the sun or a lamp already lights well is left alone.
    outgoingLight+=least*want*want/(want*want+have*have+1e-7);
  }
`
