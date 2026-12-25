import * as T from 'three'
export function skyDome(scene) {
  const shader = new T.ShaderMaterial({
    uniforms: {
      light: { value: 1 },
      sun: { value: new T.Vector3() },
      time: { value: 0 },
      sunset: { value: 1 },
    },
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.0)).xyww;}`,
    fragmentShader: `varying vec3 ray;uniform float time,light,sunset;uniform vec3 sun;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
  void main(){
   vec3 v=normalize(ray);
   float h=clamp(v.y,0.,1.),g=max(0.,dot(v,normalize(sun)));
   vec3 horizon=mix(vec3(.82,.864,.89),vec3(1.,.477,.245),sunset);
   vec3 col=mix(horizon,mix(vec3(.029,.18,.49),vec3(.094,.143,.29),sunset),pow(smoothstep(.0,.577,h),.54));
   vec2 pos=v.xz/(.12+h)*2.3+vec2(time*.006,0.);
   float cloud=.5*noise(pos)+.24*noise(pos*2.31)+.135*noise(pos*4.59)+.083*noise(pos*9.12)+.042*noise(pos*22.);
   col=mix(col,vec3(1.,.876-.27*sunset,.79-.36*sunset),smoothstep(.585,.766,cloud)*smoothstep(.023,.22,h)*.736);
   col+=vec3(1.,.59,.198)*(.45*pow(g,18.)+3.9*pow(g,230.))+vec3(17.,13.,8.)*smoothstep(.99957,.9998,g);
   vec3 night=mix(vec3(.066,.029,.104),vec3(.006,.011,.04),smoothstep(0.,.5,h));
   night+=step(.9989,hash(floor(v.xz/(h+.25)*420.)))*smoothstep(.05,.65,h)*.77;
   gl_FragColor=vec4(mix(night,col,light),1.);
   #include <colorspace_fragment>
  }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(155, 32, 16), shader)
  sky.renderOrder = 100
  sky.frustumCulled = false
  scene.add(sky)
  return sky
}
