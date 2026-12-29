import * as T from "three";
export function settings() {
  return {
    ssgi:
      !matchMedia("(pointer:coarse)").matches &&
      innerWidth >= 960 &&
      navigator.hardwareConcurrency >= 8,
    particles: 1,
    sun: 0,
    exposure: 1,
    fog: 0.0155,
    shafts: 1,
    ao: 1.08,
    bloom: 0.22,
    relief: true,
    shadows: true,
    camera: "Follow",
    preset: "Auto",
  };
}
export type Settings = ReturnType<typeof settings>;
export function environment(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  sun: T.DirectionalLight,
  sky: T.HemisphereLight,
  params: Settings,
) {
  const fog = new T.FogExp2(0xffffff, params.fog);
  scene.fog = fog;
  const uniforms = {
    horizon: { value: fog.color },
    top: { value: new T.Color() },
    lightDir: { value: new T.Vector3() },
    tint: { value: new T.Color() },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(56, 32, 16),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;
 uniform vec3 horizon,top,lightDir,tint;
 void main(){
 vec3 d=normalize(dir);
 float s=max(0.,dot(d,lightDir));
 vec3 sky=mix(horizon,top,smoothstep(0.,.84,d.y));
 sky*=.22+.78*smoothstep(-.35,.05,d.y);
 gl_FragColor=vec4(sky+tint*(.55*pow(s,16.)+5.*smoothstep(.998,.9998,s)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(dome);
  const capture = new T.Scene();
  capture.add(dome.clone());
  const generator = renderer.extensions.has("EXT_color_buffer_float")
    ? new T.PMREMGenerator(renderer)
    : undefined;
  const maps = new Map<string, T.WebGLRenderTarget>();
  function apply(night: boolean, day: boolean) {
    const mode = night ? "dusk" : day ? "day" : "golden";
    fog.color.set(night ? "#444b83" : day ? "#d7edff" : "#ffdbb0");
    fog.density = params.fog;
    uniforms.top.value.set(night ? "#101033" : day ? "#589ed7" : "#7d98cd");
    uniforms.tint.value.copy(sun.color);
    sun.position.applyAxisAngle(new T.Vector3(0, 1, 0), params.sun);
    uniforms.lightDir.value.copy(sun.position).normalize();
    sun.shadow.radius = day ? 1.7 : 3;
    sun.shadow.normalBias = day ? 0.024 : 0.038;
    sun.shadow.bias = day ? -0.00016 : -0.00028;
    sun.castShadow = params.shadows;
    sky.intensity = night ? 0.78 : 1.4;
    renderer.toneMappingExposure =
      (night ? 0.94 : day ? 1 : 1.04) * params.exposure;
    if (generator) {
      if (!maps.has(mode))
        maps.set(
          mode,
          generator.fromScene(capture, 0.025, 0.1, 80, { size: 64 }),
        );
      scene.environment = maps.get(mode)!.texture;
      scene.environmentIntensity = night ? 0.48 : 0.37;
    }
  }
  return {
    apply,
    dispose() {
      for (const target of maps.values()) target.dispose();
      generator?.dispose();
    },
  };
}
