import * as T from 'three'
import { unit } from './geometry.js'

// A single, shared reflection probe for exterior glass. Capture the empty
// campus once at startup. Sample by view direction for continuous facades.
export function reflections(renderer, scene, campus, windows) {
  if (!renderer.isWebGLRenderer) return () => {}
  const water = campus.getObjectByName('Lake surface')
  const cube = new T.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const probe = new T.CubeCamera(0.1, 350, cube)
  probe.position.set(52 * unit, 2.76, 60 * unit)
  const sun = { value: 1 },
    clock = { value: 0 }
  let ready = false
  const mirror = new T.PerspectiveCamera(),
    mvp = new T.Matrix4()
  const lakeView = new T.WebGLRenderTarget(768, 448)
  const dir = new T.Vector3()
  const waterLine = new T.Plane(new T.Vector3(0, 1, 0), -water.position.y * unit)
  const cameraPlane = new T.Plane(),
    clip = new T.Vector4(),
    farCorner = new T.Vector4()
  const projector = { value: mvp }
  const enabled = { value: 0 }
  water.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { projector, clock, lake: { value: lakeView.texture }, enabled })
    s.vertexShader =
      'uniform mat4 projector;varying vec4 reflection; varying vec2 pos;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
     #include <project_vertex>
     vec4 pixelWorld=modelMatrix*vec4(transformed,1.);
     reflection=projector*pixelWorld;
     pos=pixelWorld.xz;`,
      )
    s.fragmentShader =
      'uniform sampler2D lake;uniform float clock,enabled;varying vec4 reflection;varying vec2 pos;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     if(enabled>.5 && reflection.w>0.0){
       vec2 uv=.5+.5*(reflection.xy/reflection.w);
       float rip=sin(pos.y*19.+sin(pos.x*3.7+clock*1.6)*1.88+clock*3.44);
       float rip2=sin(pos.x*2.4+pos.y*37.-clock*2.7+sin(pos.x*9.1+clock));
       float wave=(rip+.56*rip2+.32*sin(pos.y*62.3+clock*4.6+pos.x*4.7));
       uv+=vec2(.0014*rip,.009*wave);
       vec3 refColor=texture2D(lake,clamp(uv,.002,.998)).rgb;
       float facing=abs(dot(normal,normalize(vViewPosition)));
       float strength=.21+.62*pow(1.-clamp(facing,0.,1.),2.24);
       outgoingLight=mix(outgoingLight*(.85+.129*wave),refColor*vec3(.75,.92,.99),strength);
     }
     #include <opaque_fragment>`,
      )
  }
  water.material.customProgramCacheKey = () => 'tempe-water'
  function capture() {
    windows.visible = false
    water.visible = false
    const staticScene = new T.Scene()
    staticScene.background = new T.Color(0xa6cce2)
    staticScene.fog = new T.FogExp2(0xe3e2da, 0.017)
    const key = new T.DirectionalLight(0xffeacf, 2.64)
    key.position.set(-14, 19, 12)
    staticScene.add(new T.HemisphereLight(0xf1f7ff, 0xad9a85, 1.95), key, campus)
    try {
      probe.update(renderer, staticScene)
    } finally {
      scene.add(campus)
      windows.visible = true
      water.visible = true
    }
    windows.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { panorama: { value: cube.texture }, sun })
      s.fragmentShader =
        'uniform samplerCube panorama;uniform float sun;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 V=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      vec3 reflected=textureCube(panorama,ray).rgb*vec3(.62,.78,.87);
      float glancing=pow(1.-max(0.,dot(V,normal)),3.);
      outgoingLight=mix(outgoingLight,reflected*(.115+.76*sun),.45+.36*glancing);
      #include <opaque_fragment>`,
        )
    }
    windows.customProgramCacheKey = () => 'tempe-glass'
    windows.needsUpdate = true
    ready = true
  }
  return (camera, t, day, indoor) => {
    if (!ready) capture()
    sun.value = day
    clock.value = t
    camera.getWorldDirection(dir)
    enabled.value = 0
    if (indoor || camera.position.z > unit * 23 || dir.z > 0.74) return
    mirror.copy(camera)
    mirror.position.y = 2 * water.position.y * unit - camera.position.y
    dir.y *= -1
    mirror.lookAt(dir.add(mirror.position))
    mirror.updateMatrixWorld()
    // Use the lake as the near plane. Otherwise the ground underneath the
    // lake masks the bridge and sky when viewed by the reflected camera.
    cameraPlane.copy(waterLine).applyMatrix4(mirror.matrixWorldInverse)
    const { normal, constant } = cameraPlane
    clip.set(normal.x, normal.y, normal.z, constant)
    farCorner
      .set(Math.sign(clip.x), Math.sign(clip.y), 1, 1)
      .applyMatrix4(mirror.projectionMatrixInverse)
    if (clip.dot(farCorner) < 0.001) return
    clip.multiplyScalar(2 / clip.dot(farCorner))
    const proj = mirror.projectionMatrix.elements
    proj[2] = clip.x
    proj[6] = clip.y
    proj[10] = clip.z + 1
    proj[14] = clip.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    mvp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    const old = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate
    water.visible = false
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(lakeView)
    try {
      renderer.render(scene, mirror)
    } finally {
      renderer.setRenderTarget(old)
      renderer.shadowMap.autoUpdate = auto
      water.visible = true
    }
    enabled.value = 1
  }
}
