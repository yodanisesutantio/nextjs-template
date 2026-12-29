import * as T from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import type { Settings } from "./sky";

export function finish(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  settings: Settings,
) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const supported = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    gl.RGBA16F,
    gl.SAMPLES,
  ) as Int32Array;
  const msaa = supported.some((n) => n >= 2);
  const smaa = msaa ? undefined : new SMAAPass();
  const antialiased = smaa
    ? new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthBuffer: false,
      })
    : undefined;
  const hdr = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: msaa ? 2 : 0,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const ao = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
  });
  const blur = ao.clone();
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.22, 0.38, 1.65);
  const uniforms = {
    gather: { value: settings.ssgi },
    lit: { value: hdr.texture },
    depthMap: { value: hdr.depthTexture },
    colorMap: { value: antialiased?.texture ?? hdr.texture },
    ambient: { value: ao.texture },
    pixel: { value: new T.Vector2() },
    inverseP: { value: camera.projectionMatrixInverse },
    strength: { value: 0 },
  };
  function pass(body: string) {
    return new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec2 at;
 void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 at;
 uniform mat4 inverseP;
 uniform sampler2D depthMap,colorMap,ambient,lit;uniform bool gather;
 uniform float strength;
 uniform vec2 pixel;
 vec3 viewAt(vec2 uv){
 vec4 p=inverseP*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
 return p.xyz/p.w;
 }
 void main(){${body}}`,
    });
  }
  // Half resolution view-space obscurance. Store view depth for bilateral filtering.
  const sample = pass(`
 vec3 p=viewAt(at);
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 float angle=6.283*fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)));
 float sum=0.;vec3 bounced=vec3(0.);
 for(int i=0;i<12;i++){
 float r=(float(i)+1.)/12.;
 vec2 sampleUv=at+vec2(cos(angle),sin(angle))*r*.21/(-p.z*vec2(inverseP[0][0],inverseP[1][1]));
 vec3 d=viewAt(sampleUv)-p;
 float len=max(.001,length(d));
 float h=max(0.,dot(n,d)/len-.09)*(1.-smoothstep(.08,.52,len));
 sum+=h;
 if(gather)bounced+=min(texture2D(lit,sampleUv).rgb,vec3(2.))*h;
 angle+=2.39996;
 }
 gl_FragColor=vec4(sum/12.,p.z,bounced.rb/12.);`);
  const denoise = pass(`
 float z=texture2D(ambient,at).g,weight=0.;vec4 total=vec4(0.);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
 vec4 a=texture2D(ambient,at+vec2(float(x),float(y))*pixel);
 float w=exp(-abs(a.g-z)*14.);
 total+=a*w;weight+=w;
 }
 gl_FragColor=total/max(weight,.001);`);
  const output = pass(`
 vec4 a=texture2D(ambient,at);
 float shade=min(.36,a.r*strength)*exp(-abs(a.g-viewAt(at).z)*3.);
 gl_FragColor=vec4(texture2D(colorMap,at).rgb*(1.-shade)+(gather?vec3(a.b,(a.b+a.a)*.5,a.a)*.18:vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 `);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), sample);
  quad.frustumCulled = false;
  let w = 0,
    h = 0;
  return {
    render(scene: T.Scene) {
      const { width, height } = renderer.domElement;
      if (w !== width || h !== height) {
        w = width;
        h = height;
        hdr.setSize(w, h);
        smaa?.setSize(w, h);
        antialiased?.setSize(w, h);
        const a = Math.ceil(w / 2),
          b = Math.ceil(h / 2);
        ao.setSize(a, b);
        blur.setSize(a, b);
        uniforms.pixel.value.set(1 / a, 1 / b);
        bloom.setSize(w, h);
      }
      renderer.setRenderTarget(hdr);
      renderer.render(scene, camera);
      uniforms.gather.value = settings.ssgi;
      if (settings.ao || settings.ssgi) {
        quad.material = sample;
        renderer.setRenderTarget(ao);
        renderer.render(quad, camera);
        uniforms.ambient.value = ao.texture;
        quad.material = denoise;
        renderer.setRenderTarget(blur);
        renderer.render(quad, camera);
      }
      // UnrealBloomPass blends its mip chain back into the supplied HDR input.
      if (settings.bloom) {
        bloom.strength = settings.bloom;
        bloom.render(renderer, hdr, hdr, 0, false);
      }
      if (smaa && antialiased)
        smaa.render(renderer, antialiased, hdr, 0, false);
      uniforms.strength.value = settings.ao;
      uniforms.ambient.value = blur.texture;
      renderer.setRenderTarget(null);
      quad.material = output;
      renderer.render(quad, camera);
    },
    dispose() {
      smaa?.dispose();
      antialiased?.dispose();
      for (const resource of [
        bloom,
        hdr,
        ao,
        blur,
        sample,
        denoise,
        output,
        quad.geometry,
      ])
        resource.dispose();
    },
  };
}
