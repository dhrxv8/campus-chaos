// Open water: small wind waves that mirror the painted sky, a lane of sun sparkle and dark
// depth below. The sky comes from the same functions as the dome, so it always matches.
import * as T from 'three'
import { skySample } from './sky.js'

const clock = { value: 0 }
export const flow = (t) => { clock.value = t % 3600 }
// swell: 1 for the lake, about .12 for a pool. Any flat horizontal mesh can wear it.
export function water({ color = 0x2c6673, swell = 1 } = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0, side: T.DoubleSide, envMapIntensity: 0.4 })
  m.name = 'open water'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, skySample.uniforms, { clock })
    s.vertexShader = 'varying vec3 waterAt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nwaterAt=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      // After the shared haze code, which already holds airSun and the horizon colours.
      .replace('void main() {', `varying vec3 waterAt;uniform float clock;
#ifdef USE_FOG
${skySample.pars}
vec2 slope(vec2 p,vec2 d,float l,float a,float w){float k=6.2832/l;return d*a*k*cos(dot(d,p)*k+clock*w);}
#endif
void main() {`)
      .replace('#include <opaque_fragment>', `
#ifdef USE_FOG
{
  vec3 way=waterAt-cameraPosition;float far=length(way);way/=far;
  vec2 p=waterAt.xz;
  // Wind comes in patches, so some water is glassy and some is ruffled.
  float gust=wetNoise(p*.021+clock*.02)*.65+wetNoise(p*.07-clock*.03)*.35;
  p+=5.*vec2(wetNoise(p*.09+clock*.04),wetNoise(p*.09+9.-clock*.03))+1.1*vec2(wetNoise(p*.4-clock*.1),wetNoise(p*.4+5.+clock*.08));
  vec2 n=slope(p,vec2(.86,.51),7.3,.030,1.1)+slope(p,vec2(-.42,.91),4.1,.018,1.6)+slope(p,vec2(.99,-.14),2.3,.010,2.2);
  float close=1.-smoothstep(14.,90.,far);
  n+=close*(slope(p,vec2(.31,.95),1.13,.0045,3.1)+slope(p,vec2(-.88,.47),.71,.0026,3.9));
  vec2 q=p*3.1+clock*vec2(.5,.36);
  vec2 chop=vec2(wetNoise(q)-wetNoise(q+vec2(.35,0.)),wetNoise(q)-wetNoise(q+vec2(0.,.35)));
  n=(n*${swell.toFixed(3)}+chop*${(0.16 * Math.sqrt(swell)).toFixed(3)}*close)*(.35+1.1*gust);
  // Far away the waves are smaller than a pixel: keep the average tilt towards the eye.
  float calm=smoothstep(30.,260.,far);
  vec3 up=normalize(vec3(-n.x,1.,-n.y)*vec3(1.-.7*calm,1.,1.-.7*calm));
  float facing=clamp(dot(-way,up),0.,1.);
  vec3 ray=reflect(way,up);ray.y=abs(ray.y)+.05*calm;ray=normalize(ray);
  vec3 sky=ceiling(evening(min(skyLight(ray),vec3(2.2)),ray))+nightSky(ray)*sunMass.w;
  // Soft white clouds in the mirror, as in the sky above.
  float puff=smoothstep(.45,.75,wetNoise(ray.xz/(ray.y+.25)*2.1+3.))*smoothstep(.05,.3,ray.y)*(1.-sunMass.w);
  sky=mix(sky,vec3(dot(sky,vec3(.33)))*1.7+.12*key,puff*.3);
  float mirror=.03+.97*pow(1.-facing,4.2);
  // Green-blue depth, brighter in the backs of the waves.
  vec3 deep=outgoingLight*.55*vec3(.62,1.,1.05)*(.82+1.6*max(0.,n.x+n.y));
  outgoingLight=mix(deep,sky,mirror*.92);
  // Sparkle: every wave tip that happens to face the sun.
  float hit=max(dot(ray,airSun),0.),glint=wetNoise(waterAt.xz*2.3+clock*1.3)*wetNoise(waterAt.xz*3.7-clock*1.7);
  outgoingLight+=key*(pow(hit,900.)*2.6+pow(hit,90.)*.55*smoothstep(.34,.62,glint)+pow(hit,14.)*.05)*(1.-sunMass.w)*(1.-clouds.y*.9);
  // Town lights shiver in it at night.
  outgoingLight+=vec3(1.,.72,.4)*sunMass.w*.05*smoothstep(.3,.6,glint)*mirror;
}
#endif
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'open water ' + swell
  return m
}
