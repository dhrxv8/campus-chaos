// Stage light without lights. Real lamps would recompile every campus material, so the key,
// the rim and the two auras are added in the shader of anything that belongs to this stage.
import * as T from 'three'
export const GOLD = new T.Color(1, 0.62, 0.12), VIOLET = new T.Color(0.4, 0.3, 1)
export const noise = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+17.3;a*=.5;}return v;}
`
// The clamp also drops invalid pixels, which would show up as black dots.
export const finish = `
gl_FragColor=clamp(gl_FragColor,0.,64.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
`
export function stageLight() {
  const uniforms = {
    uInv: { value: new T.Matrix4() },
    uAura: { value: [new T.Vector4(-1.4, 1.1, 0, 0.4), new T.Vector4(1.4, 1.1, 0, 0.4)] }, // place, strength
    uTint: { value: [GOLD.clone(), VIOLET.clone()] },
    uKey: { value: 1 }, uBeat: { value: 0 }, uTime: { value: 0 }, uPush: { value: 0.5 },
  }
  const made = []
  function lit(params = {}, { key = 1 } = {}) {
    return staged(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide, ...params }), key)
  }
  function staged(m, key) {
    const before = m.onBeforeCompile, name = m.customProgramCacheKey()
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r)
      Object.assign(s.uniforms, uniforms, { uShare: { value: key } })
      s.vertexShader = 'varying vec3 vStage;varying vec3 vStageN;uniform mat4 uInv;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 atStage=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        atStage=instanceMatrix*atStage;
        #endif
        vStage=(uInv*modelMatrix*atStage).xyz;`)
      s.fragmentShader = 'varying vec3 vStage;uniform mat4 uInv;uniform vec4 uAura[2];uniform vec3 uTint[2];uniform float uKey,uBeat,uShare;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
        vec3 n3=normalize((uInv*vec4(inverseTransformDirection(normal,viewMatrix),0.)).xyz);
        vec3 toKey=normalize(vec3(-1.5,6.5,7.)-vStage);
        float wrap=max(0.,dot(n3,toKey)*.86+.14);
        vec3 stage=vec3(1.,.88,.72)*wrap*wrap*1.62*uKey*uShare;
        stage+=vec3(.3,.42,.78)*(.5+.5*dot(n3,vec3(.62,.1,.78)))*.36*uKey;
        vec3 view3=normalize((uInv*vec4(inverseTransformDirection(normalize(vViewPosition),viewMatrix),0.)).xyz);
        float edge=pow(1.-max(0.,dot(n3,view3)),2.6);
        for(int i=0;i<2;i++){
          vec3 d=uAura[i].xyz-vStage;float r2=dot(d,d);
          float face=max(0.,dot(n3,normalize(d))*.6+.4);
          stage+=uTint[i]*uAura[i].w*(face*1.5/(1.+r2*.8)+edge*3.4/(1.+r2*.55));
        }
        totalEmissiveRadiance+=diffuseColor.rgb*stage;
        }`)
    }
    m.customProgramCacheKey = () => 'mog-lit' + key + name
    made.push(m)
    return m
  }
  // A performer keeps their own skin, eyes and clothes, and the stage light falls on those.
  function dress(body, key = 1) {
    const copies = new Map()
    body.person.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = o.frustumCulled = false
      if (!o.material.isMeshStandardMaterial) return
      if (!copies.has(o.material)) {
        const m = o.material.clone()
        m.onBeforeCompile = o.material.onBeforeCompile
        m.customProgramCacheKey = o.material.customProgramCacheKey
        copies.set(o.material, staged(m, key))
      }
      o.material = copies.get(o.material)
    })
  }
  const shader = (o) => {
    const { uniforms: own, ...rest } = o
    // Low draws straight to the screen, where layers of added light cannot pass white. Dim each one there.
    if (o.blending === T.AdditiveBlending) rest.fragmentShader = rest.fragmentShader.replace(finish, `
#ifdef TONE_MAPPING
gl_FragColor.rgb*=.36;
#endif
${finish}`)
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, ...rest, uniforms: { ...uniforms, ...own } })
    made.push(m)
    return m
  }
  return { uniforms, lit, dress, shader, keep: (x) => (made.push(x), x), dispose: () => { for (const m of made) m.dispose() } }
}
