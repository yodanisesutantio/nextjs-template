import * as T from "three";
import { noise } from "./materials";

export function flowField(n = 256) {
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = j / n,
        x = u - 0.5,
        y = v - 0.5,
        r = Math.max(0.001, Math.hypot(x, y)),
        a = Math.atan2(y, x) + 0.42;
      const warp = noise(u, v, 5) * 0.14;
      const f =
        noise(u + warp, v + warp, 9) * 0.55 +
        noise(u - warp, v, 21) * 0.29 +
        noise(u, v - warp, 48) * 0.16;
      data.set(
        [
          128 + 126 * Math.cos(a),
          128 + 126 * Math.sin(a),
          255 * Math.max(0.06, 1 - 1.92 * r),
          255 * f,
        ],
        (j * n + i) * 4,
      );
    }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
export function fountain(
  scene: T.Scene,
  water: T.MeshStandardMaterial,
  time: { value: number },
) {
  const flow = flowField();
  water.transparent = true;
  water.depthWrite = false;
  water.color.set(0x39bdb7);
  water.metalness = 0.29;
  water.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { time, flow: { value: flow } });
    s.vertexShader =
      "uniform float time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 transformed.y+=.019*sin(length(position.xz)*28.-time*5.);`,
      );
    s.fragmentShader =
      "uniform sampler2D flow;uniform float time;\n" +
      s.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          `
 vec2 p=vMapUv-.5;
 float radius=length(p);
 vec4 current=texture2D(flow,vMapUv);
 float phase=fract(time*.46),alt=fract(phase+.5),weight=abs(phase*2.-1.);
 vec2 velocity=(current.rg-.5)*(.12+.41*current.b);
 vec2 a=vMapUv-velocity*phase,b=vMapUv-velocity*alt;
 float turbulence=mix(texture2D(flow,a*2.).a,texture2D(flow,b*2.).a,weight);
 float angle=floor(atan(p.y,p.x)*1.27324+.5)*.785398;
 float impact=length(p-.434*vec2(cos(angle),sin(angle)));
 float wave=sin(impact*218.-time*9.)*exp(-impact*18.);
 ` +
            T.ShaderChunk.normal_fragment_maps.replace(
              "mapN.xy *= normalScale;",
              `
 mapN.xy=(mix(texture2D(normalMap,a*1.8).rg,texture2D(normalMap,b*1.8).rg,weight)-.5)*(.65+current.b)+velocity*(turbulence-.5)+wave*normalize(p)*.18;`,
            ),
        )
        .replace(
          "#include <opaque_fragment>",
          `
 float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 float foam=smoothstep(.61,.81,turbulence+.26*current.b+.39*exp(-impact*15.)+.035*sin(time*3.)+.08*wave);
 vec2 glint=sin(67.*p+4.*turbulence+time*vec2(.74,-.82));
 float caustic=pow(1.-abs(.5*(glint.x+glint.y)),13.);
 outgoingLight+=vec3(.5,.87,1.)*(rim+.31*caustic+.19*wave)+smoothstep(.77,.84,turbulence)*1.7;
 outgoingLight=mix(outgoingLight,vec3(1.2,1.5,1.55),foam*.92);
 diffuseColor.a=.87+.12*foam-.42*smoothstep(.465,.505,radius);
 #include <opaque_fragment>`,
        );
  };
  const tint = { value: new T.Color() };
  const systems = [128, 224, 44].map((count, kind) => {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(count * 3), 3),
    );
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, tint, kind: { value: kind } },
      vertexShader: `uniform float time;uniform int kind;varying float opacity;
 void main(){
 float i=float(gl_VertexID),seed=fract(sin(i*45.9)*431.19);
 float t=fract(time*(kind==0?1.3:kind==1?2.2:.57)+seed);
 float angle=mod(i,8.)*.785398+(seed-.5)*.116;
 float r=kind==0?1.316*t:1.306+t*(.05+seed*.24);
 float y=kind==0?2.04+r*(1.5+.22*seed)-2.*r*r:.561+(kind==1?(.58+seed)*t*(1.-t):t*.64);
 vec3 p=vec3(r*cos(angle),y,r*sin(angle));
 if(kind==2)p.x+=t*.37;
 if(kind==1&&mod(i,3.)==0.){p.xz*=.53;p.y+=.94;}
 vec4 eye=modelViewMatrix*vec4(p,1.);
 opacity=sin(t*3.14159)*smoothstep(.555,.625,y)*(kind==2?.09:.83);
 gl_PointSize=clamp((kind==2?130.+160.*t:32.+seed*25.)/-eye.z,1.,56.);
 gl_Position=projectionMatrix*eye;
 }`,
      fragmentShader: `uniform vec3 tint;varying float opacity;
 void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,opacity*(1.-smoothstep(.04,.5,d)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    });
    const points = new T.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    return { points, count };
  });
  const mobile = matchMedia("(pointer: coarse)").matches;
  return {
    update(tier: number, night: boolean, reduced: boolean, density: number) {
      tint.value.set(night ? 0xffdbb6 : 0xd6ffff);
      for (const { points, count } of systems) {
        points.visible = !reduced;
        points.geometry.setDrawRange(
          0,
          Math.floor(
            count * density * (mobile ? 0.5 : 1) * [0.25, 0.65, 1][tier],
          ),
        );
      }
    },
    dispose() {
      flow.dispose();
    },
  };
}
