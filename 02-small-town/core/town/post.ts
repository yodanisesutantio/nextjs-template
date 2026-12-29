import * as T from "three";

// One depth-aware pass keeps high quality within the town's draw-call budget.
export function finish(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  });
  const material = new T.ShaderMaterial({
    uniforms: {
      colorMap: { value: target.texture },
      depthMap: { value: target.depthTexture },
      pixel: { value: new T.Vector2() },
      near: { value: camera.near },
      far: { value: camera.far },
    },
    vertexShader: `varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D colorMap, depthMap;
 uniform vec2 pixel;
 uniform float near,far;
 varying vec2 vUv;
 float depth(vec2 at){
   float z=texture2D(depthMap,at).r;
   return near*far/(far-z*(far-near));
 }
 void main(){
   vec3 color=texture2D(colorMap,vUv).rgb;
   float center=depth(vUv);
   float occlusion=0.;
   vec3 light=vec3(0.);
   for(int i=0;i<12;i++){
     float a=float(i)*2.39996;
     vec2 at=vUv+pixel*vec2(cos(a),sin(a))*(2.+float(i));
     float dz=center-depth(at);
     occlusion+=smoothstep(.07,.28,dz)*(1.-smoothstep(.3,1.,dz));
     light+=max(texture2D(colorMap,at).rgb-vec3(1.85),vec3(0.));
   }
   gl_FragColor=vec4(color*(1.-occlusion*.033)+light*.018,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  return {
    render(scene: T.Scene) {
      const { width, height } = renderer.domElement;
      target.setSize(width, height);
      material.uniforms.pixel.value.set(1 / width, 1 / height);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(quad, camera);
    },
    dispose() {
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}
