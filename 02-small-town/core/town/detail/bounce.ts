import * as T from "three";
import { stops } from "@/data/chapters";

// Two hemispheres per probe. The lower lobe carries reflected surface color.
export function probes(night: boolean, accent: string) {
  const n = 17,
    data = new Uint8Array(n * n * 8),
    awning = new T.Color(accent);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i - 8) * 2,
        z = (j - 8) * 2,
        d = Math.hypot(x, z);
      const plaza =
        1 - T.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), 4, 7);
      const edge = T.MathUtils.smoothstep(
        Math.max(Math.abs(x), Math.abs(z)),
        8,
        14,
      );
      const floor = new T.Color(0.21, 0.35, 0.108).lerp(
        new T.Color(0.49, 0.356, 0.219),
        plaza,
      );
      floor.lerp(new T.Color(0.07, 0.51, 0.51), Math.exp(-d * d * 0.16));
      const top = new T.Color(night ? "#899eda" : "#fff0cc").multiplyScalar(
        night ? 0.21 : 0.28 - 0.14 * edge,
      );
      if (night) floor.multiplyScalar(0.13);
      for (const p of stops) {
        const weight = Math.exp(
          -0.22 * ((p.x - x) ** 2 + (p.z - 1.25 - z) ** 2),
        );
        floor.add(awning.clone().multiplyScalar(weight * 0.18));
        top.add(
          (night
            ? new T.Color(0.64, 0.255, 0.07)
            : awning.clone()
          ).multiplyScalar(weight * 0.28),
        );
      }
      for (let k = 0; k < 2; k++) {
        const color = k ? top : floor,
          idx = 4 * (i + j * n + k * n * n);
        data[idx] = 255 * Math.min(1, color.r);
        data[idx + 1] = 255 * Math.min(1, color.g);
        data[idx + 2] = 255 * Math.min(1, color.b);
        data[idx + 3] = 255;
      }
    }
  const grid = new T.DataTexture(data, n, n * 2);
  grid.magFilter = grid.minFilter = T.LinearFilter;
  grid.needsUpdate = true;
  return grid;
}
export function bounce(
  scene: T.Scene,
  cloth: T.Material,
  accent: string,
  clock: { value: number },
) {
  const day = probes(false, accent),
    dusk = probes(true, accent),
    grid = { value: day };
  const materials = new Set<T.Material>([cloth]);
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial)
      materials.add(o.material);
  });
  for (const m of materials) {
    const compile = m.onBeforeCompile.bind(m),
      key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "-bounce";
    m.onBeforeCompile = (s, r) => {
      compile(s, r);
      s.uniforms.probeGrid = grid;
      s.vertexShader =
        "uniform sampler2D probeGrid;varying vec3 bounceLight;varying vec3 townPoint;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
 townPoint=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;
 vec2 atProbe=(clamp(townPoint.xz*.5,-8.,8.)+8.5)/vec2(17.,34.);
 vec3 groundBounce=texture2D(probeGrid,atProbe).rgb;
 vec3 skyBounce=texture2D(probeGrid,atProbe+vec2(0.,.5)).rgb;
 float up=(vec4(normalize(transformedNormal),0.)*viewMatrix).y;
 bounceLight=mix(groundBounce,skyBounce,clamp(.43+.5*up+.06*townPoint.y,0.,1.));`,
        );
      s.fragmentShader =
        "varying vec3 bounceLight;varying vec3 townPoint;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `outgoingLight+=diffuseColor.rgb*bounceLight*.56;
 #include <opaque_fragment>`,
        );
      if (m.name === "stone")
        s.fragmentShader = s.fragmentShader.replace(
          "#include <metalnessmap_fragment>",
          `float wet=(1.-smoothstep(.37,.54,townPoint.y))*(1.-smoothstep(1.68,1.8,length(townPoint.xz)));
 diffuseColor.rgb*=1.-.32*wet;roughnessFactor*=1.-.72*wet;
 #include <metalnessmap_fragment>`,
        );
      if (m === cloth) {
        s.uniforms.clock = clock;
        s.vertexShader =
          "attribute float region; varying float surfaceKind; varying vec2 tailorUv; uniform float clock;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
 surfaceKind=region;tailorUv=uv;
 if(region>2.5)transformed.x+=.019*sin(clock*2.7+position.z*3.)*(1.-smoothstep(.12,.5,position.y));`,
          );
        s.fragmentShader =
          "varying float surfaceKind;varying vec2 tailorUv;\n" +
          s.fragmentShader.replace(
            "#include <opaque_fragment>",
            `float facing=abs(dot(normalize(vViewPosition),normal));
 if(surfaceKind>.5&&surfaceKind<1.5){
 float strand=sin(tailorUv.x*230.+sin(tailorUv.y*14.)*1.8);
 outgoingLight*=1.+.065*strand;
 outgoingLight+=vec3(.086,.061,.043)*pow(max(0.,1.-abs(normal.y-.42)),9.);
 }else if(surfaceKind>1.5){
 outgoingLight*=.98+.025*sin(tailorUv.x*170.)*sin(tailorUv.y*200.);
 }
 outgoingLight+=diffuseColor.rgb*(.11*pow(1.-facing,2.)+.08*pow(max(0.,normal.y),12.));
 #include <opaque_fragment>`,
          );
      }
    };
  }
  return {
    set(night: boolean) {
      grid.value = night ? dusk : day;
    },
    dispose() {
      day.dispose();
      dusk.dispose();
    },
  };
}
