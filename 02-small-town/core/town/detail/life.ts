import { fountain } from "./fountain";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Settings } from "./sky";
import type { library } from "./materials";

// Each group has identical geometry and material with rigid transforms.
export function combine(group: T.Group) {
  const pieces = group.children as T.Mesh[];
  const mesh = new T.InstancedMesh(
    pieces[0].geometry,
    pieces[0].material,
    pieces.length,
  );
  pieces.forEach((part, i) => {
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix);
    if (part.geometry !== mesh.geometry) part.geometry.dispose();
  });
  group.clear().add(mesh);
}
export function softSpot() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "white");
  g.addColorStop(0.52, "#ffffff88");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

export function life(
  scene: T.Scene,
  m: ReturnType<typeof library>,
  time: { value: number },
  params: Settings,
) {
  const shadows: T.Matrix4[] = [],
    chimneys: T.Vector3[] = [];
  function contact(x: number, z: number, w: number, d: number) {
    shadows.push(new T.Matrix4().makeScale(w, 1, d).setPosition(x, 0.044, z));
  }
  const spot = softSpot();
  const intensity = { value: 1 };
  const beam = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { intensity, time },
    vertexShader: `varying vec3 eye,n;varying vec2 tex;
 void main(){vec4 point=vec4(position,1.);vec3 norm=normal;
 #ifdef USE_INSTANCING
 point=instanceMatrix*point;norm=mat3(instanceMatrix)*norm;
 #endif
 vec4 p=modelViewMatrix*point;eye=-p.xyz;n=normalMatrix*norm;tex=uv;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 eye,n;varying vec2 tex;uniform float intensity,time;
 void main(){
 float facing=max(0.,dot(normalize(n),normalize(eye)));
 float fade=smoothstep(.0,.26,tex.y)*(1.-smoothstep(.81,1.,tex.y));
 float dust=.87+.13*sin(tex.x*81.+time*.45+tex.y);
 float depthFade=smoothstep(1.,5.,length(eye))*(1.-smoothstep(19.,34.,length(eye)));
 gl_FragColor=vec4(1.,.72,.32,.21*intensity*fade*facing*facing*dust*depthFade);
 }`,
  });
  const dayBeams = new T.Group();
  for (const sign of [-1, 1]) {
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.38, 1.1, 3.8, 24, 1, true),
      beam,
    );
    shaft.position.set(sign * 1.45, 1.72, -7.05);
    shaft.rotation.x = -0.51;
    dayBeams.add(shaft);
  }
  for (const sign of [-1, 1]) {
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.38, 1.1, 3.8, 24, 1, true),
      beam,
    );
    shaft.position.set(sign * 4.1, 1.8, 1.45);
    shaft.rotation.z = 0.41;
    dayBeams.add(shaft);
  }
  combine(dayBeams);
  scene.add(dayBeams);
  const jets = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const points = Array.from({ length: 15 }, (_, j) => {
      const r = j * 0.094;
      return new T.Vector3(
        r * Math.cos(a),
        2.04 + r * 1.5 - r * r * 2,
        r * Math.sin(a),
      );
    });
    jets.push(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 18, 0.054, 6, false),
    );
  }
  const jet = new T.Mesh(
    mergeGeometries(jets),
    new T.MeshStandardMaterial({
      color: 0x98efea,
      roughness: 0.1,
      emissive: 0x24545a,
    }),
  );
  jet.material.transparent = true;
  jet.material.opacity = 0.86;
  jet.material.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader =
      "varying vec2 jetUv;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n jetUv=uv;",
      );
    s.fragmentShader =
      "varying vec2 jetUv;uniform float time;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        "diffuseColor.a*=.74+.23*sin(jetUv.x*76.-time*14.);outgoingLight+=vec3(.55)*pow(.5+.5*sin(jetUv.x*76.-time*14.+jetUv.y*6.283),6.);\n#include <opaque_fragment>",
      );
  };
  scene.add(jet);
  for (const geo of jets) geo.dispose();
  const spray = fountain(scene, m.water, time);
  m.cloth.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader =
      "uniform float time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.z+=.16*(.5-position.y)*sin(time*2.4+instanceMatrix[3].x*1.8);\n#endif",
      );
  };
  const smoke = new T.BufferGeometry();
  const motes = new T.Points(
    smoke,
    new T.PointsMaterial({
      transparent: true,
      map: spot,
      opacity: 0.26,
      color: 0xffefd2,
      depthWrite: false,
      size: 0.58,
    }),
  );
  motes.material.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader =
      "uniform float time;varying float age;\n" +
      s.vertexShader.replace(
        "gl_PointSize = size;",
        "age=fract(time*.23+float(gl_VertexID)*.125);gl_PointSize=size*(.4+age);",
      );
    s.fragmentShader =
      "varying float age;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        "diffuseColor.a*=sin(age*3.14159);\n#include <opaque_fragment>",
      );
  };
  function foam(mat: T.MeshBasicMaterial) {
    mat.depthWrite = false;
    mat.onBeforeCompile = (s) => {
      s.uniforms.time = time;
      s.vertexShader =
        "varying vec2 foamPos;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n foamPos=position.xy;",
        );
      s.fragmentShader =
        "uniform float time;varying vec2 foamPos;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          "diffuseColor.a*=.56+.42*sin(foamPos.x*23.+time)*cos(foamPos.y*12.-time);\n#include <opaque_fragment>",
        );
    };
  }
  motes.frustumCulled = false;
  scene.add(motes);
  function build() {
    const decals = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        map: spot,
        transparent: true,
        depthWrite: false,
        color: 0x361f16,
        opacity: 0.42,
      }),
      shadows.length,
    );
    shadows.forEach((matrix, i) => decals.setMatrixAt(i, matrix));
    scene.add(decals);
    smoke.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(chimneys.length * 24), 3),
    );
  }
  return {
    dispose: spray.dispose,
    beam,
    foam,
    contact,
    chimneys,
    build,
    update(tier: number, night: boolean, reduced: boolean) {
      intensity.value = params.shafts * (night ? 1 : 0.67);
      dayBeams.visible = tier > 0;
      spray.update(tier, night, reduced, params.particles);
      m.enabled.value = tier === 2 && params.relief;
      motes.visible = !reduced && tier > 0;
      if (!motes.visible) return;
      const p = smoke.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const origin = chimneys[i >> 3],
          t = (time.value * 0.23 + i * 0.125) % 1;
        p.setXYZ(
          i,
          origin.x + t * t * 0.92,
          origin.y + t * 1.8,
          origin.z + 0.14 * Math.sin(i + time.value),
        );
      }
      p.needsUpdate = true;
    },
  };
}
