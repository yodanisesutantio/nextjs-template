import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { stops } from "@/data/chapters";
import { noise } from "./materials";

function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
function foliage(kind: number) {
  const rng = random(921 + kind),
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  if (kind === 6) {
    c.fillStyle = "#a57448";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 190; i++) {
      const x = rng() * 256,
        y = rng() * 256;
      c.strokeStyle = i % 2 ? "#45231088" : "#f7c18480";
      c.lineWidth = 1 + rng() * 4;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 9 * rng(), y + 25, x - 2, y + 80);
      c.stroke();
      if (i % 39 === 0) {
        c.beginPath();
        c.ellipse(x, y, 6, 13, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    const moss = c.createLinearGradient(0, 170, 0, 256);
    moss.addColorStop(0, "#48552600");
    moss.addColorStop(1, "#485526ba");
    c.fillStyle = moss;
    c.fillRect(0, 170, 256, 86);
  } else if (kind === 4) {
    for (let i = 0; i < 32; i++) {
      const x = rng() * 180 + 38,
        y = rng() * 140 + 12,
        bend = (rng() - 0.5) * 76;
      const g = c.createLinearGradient(0, y, 0, 256);
      g.addColorStop(0, "#fffdda");
      g.addColorStop(1, "#687942");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x, 256);
      c.quadraticCurveTo(x, y + 30, x + bend, y);
      c.quadraticCurveTo(x + 9, y + 50, x + 9, 256);
      c.fill();
    }
  } else if (kind === 5) {
    c.translate(128, 128);
    for (let j = 0; j < 5; j++) {
      c.fillStyle = "#fffdf1";
      c.beginPath();
      c.ellipse(0, -63, 43, 60, 0, 0, Math.PI * 2);
      c.fill();
      c.rotate(Math.PI * 0.4);
    }
    c.fillStyle = "#ffbe44";
    c.beginPath();
    c.arc(0, 0, 36, 0, Math.PI * 2);
    c.fill();
  } else {
    for (let i = 0; i < 128; i++) {
      const a = rng() * 6.283,
        r = Math.sqrt(rng()) * 101;
      c.save();
      c.translate(128 + r * Math.cos(a), 128 + r * Math.sin(a));
      c.rotate(a + 1.57 + (rng() - 0.5) * 1.7);
      const w = [12, 15, 4, 9][kind] * (0.6 + rng() * 0.7),
        h = [21, 17, 34, 15][kind];
      c.fillStyle = "hsl(61,24%," + (38 + i * 0.41 + rng() * 10) + "%)";
      c.beginPath();
      c.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#fffbd38c";
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, -h * 0.75);
      c.stroke();
      c.restore();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const pixels = c.getImageData(0, 0, 256, 256).data,
    data = new Uint8Array(pixels.length);
  const height = (i: number) =>
    (pixels[(i & 65535) * 4] * pixels[(i & 65535) * 4 + 3]) / 255;
  for (let i = 0; i < 65536; i++) {
    const j = (i ^ 0xff00) * 4; // Canvas rows run from the top, data textures from the bottom.
    data[j] = 128 + 0.42 * (height(i - 1) - height(i + 1));
    data[j + 1] = 128 + 0.42 * (height(i + 256) - height(i - 256));
    data[j + 2] = 245;
    data[j + 3] = 255;
  }
  const normalMap = new T.DataTexture(data, 256, 256);
  normalMap.needsUpdate = true;
  normalMap.magFilter = T.LinearFilter;
  return { map, normalMap };
}

export function branches(species: number, variant: number) {
  const rng = random(47 + species * 173 + variant * 1031),
    pieces: T.BufferGeometry[] = [],
    tips: T.Vector3[] = [];
  const depth = [4, 4, 5, 3][species],
    pine = species === 2;
  function branch(
    from: T.Vector3,
    dir: T.Vector3,
    len: number,
    r: number,
    level: number,
  ) {
    const end = from.clone().addScaledVector(dir, len);
    const geo = new T.CylinderGeometry(r * 0.62, r, len, 5, 2, true);
    const p = geo.attributes.position,
      tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let i = 0; i < p.count; i++) {
      const w = p.getY(i) / len + 0.5,
        v = 0.62 + (0.36 * (level + w)) / (depth + 1);
      p.setX(i, p.getX(i) + Math.sin(w * Math.PI) * len * 0.046);
      tint.setXYZ(i, v, v, v);
    }
    geo.setAttribute("color", tint);
    geo.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir),
    );
    geo.translate(
      (from.x + end.x) / 2,
      (from.y + end.y) / 2,
      (from.z + end.z) / 2,
    );
    pieces.push(geo);
    if (level === depth) {
      tips.push(end);
      return;
    }
    const start = rng() * 6.28;
    for (let j = 0; j < (level === 0 && !pine ? 3 : 2); j++) {
      const angle = start + j * 2.56;
      const n = new T.Vector3(Math.cos(angle), 0.18, Math.sin(angle));
      n.multiplyScalar(
        [0.74, 1.02, 0.94, 0.54][species] * (0.86 + rng() * 0.35),
      )
        .add(dir)
        .normalize();
      if (pine && j === 0 && dir.y > 0.9) n.set(0, 1, 0);
      if (species === 1 && level > 1) n.y -= 0.32;
      branch(
        end,
        n,
        len * (pine && n.y > 0.99 ? 0.86 : 0.72),
        r * 0.65,
        level + 1,
      );
    }
  }
  branch(
    new T.Vector3(),
    new T.Vector3(0, 1, 0),
    species === 3 ? 0.95 : 1.29,
    0.17,
    0,
  );
  const geometry = mergeGeometries(pieces);
  for (const g of pieces) g.dispose();
  return { geometry, tips };
}

// RG encode the slope, B stores relief and brightness, A stores roughness.
// Array layers can tile independently without atlas seams or extra samplers.
export function soilLayers(n = 256) {
  const data = new Uint8Array(n * n * 16),
    rng = random(771);
  for (let layer = 0; layer < 4; layer++) {
    const at = (x: number, y: number) =>
      4 * (layer * n * n + ((y + n) % n) * n + ((x + n) % n));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = at(x, y),
          f = noise(x / n, y / n, 6 + layer * 4),
          grain = rng();
        const v = [
          0.45 + f * 0.32 + grain * 0.17,
          0.32 + f * 0.34 + grain * 0.18,
          0.36 + f * 0.45 + grain * 0.09,
          0.49 + f * 0.33 + (grain > 0.94 ? 0.17 : 0),
        ][layer];
        data[k + 2] = Math.min(255, v * 255);
        data[k + 3] = Math.floor(
          255 * ([0.84, 0.93, 0.62, 0.79][layer] - 0.13 * f),
        );
      }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = at(x, y);
        data[k] = 128 + (data[at(x - 1, y) + 2] - data[at(x + 1, y) + 2]) * 0.6;
        data[k + 1] =
          128 + (data[at(x, y - 1) + 2] - data[at(x, y + 1) + 2]) * 0.6;
      }
  }
  const texture = new T.DataArrayTexture(data, n, n, 4);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
export function garden(
  scene: T.Scene,
  time: { value: number },
  autumn: boolean,
  guestView: { value: T.Vector3 },
) {
  const rng = random(729),
    guest = { value: new T.Vector3() },
    sun = { value: new T.Vector3() };
  const cards = Array.from(
    { length: 6 },
    () => [] as { matrix: T.Matrix4; color: T.Color }[],
  );
  const groups = new Map<number, T.Matrix4[]>(),
    trees: T.Vector3[] = [],
    petals: number[] = [];
  const temp = new T.Object3D();
  function card(
    kind: number,
    x: number,
    y: number,
    z: number,
    size: number,
    color: string,
    yaw = rng() * 6.28,
    pitch = -rng() * 1.1,
  ) {
    temp.position.set(x, y, z);
    temp.rotation.set(
      pitch,
      yaw,
      (rng() - 0.5) * (kind === 4 ? 0.1 : 0.44),
      "YXZ",
    );
    temp.scale.setScalar(size);
    temp.updateMatrix();
    cards[kind].push({
      matrix: temp.matrix.clone(),
      color: new T.Color(color).multiplyScalar(0.76 + rng() * 0.39),
    });
  }
  const archetypes = new Map<number, ReturnType<typeof branches>>();
  function tree(x: number, z: number) {
    const far = Math.abs(x) > 11 || Math.abs(z) > 13;
    const species = far
        ? Math.floor(rng() * 3)
        : Math.abs(x) < 6
          ? x < 0
            ? 1
            : 3
          : [1, 0, 3][trees.length % 3],
      key = species * 3 + Math.floor(rng() * 3);
    if (!archetypes.has(key)) {
      archetypes.set(key, branches(species, key % 3));
      groups.set(key, []);
    }
    const scale = Math.abs(x) < 6 ? 0.64 : 0.86 + rng() * 0.22;
    const mat = new T.Matrix4()
      .makeRotationY(rng() * 6.28)
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, 0, z);
    groups.get(key)!.push(mat);
    trees.push(new T.Vector3(x, 0, z));
    const tint = (
      autumn
        ? ["#ee9233", "#ed6e39", "#8a973c", "#dcbb49"]
        : ["#9dcc48", "#ffb0ce", "#529761", "#a5bc46"]
    )[species];
    for (const tip of archetypes.get(key)!.tips) {
      const a = tip.clone().applyMatrix4(mat);
      for (let j = 0; j < (far ? 1 : 3); j++)
        card(
          species,
          a.x,
          a.y,
          a.z,
          (far ? 1.48 : 1.12) * scale,
          tint,
          j * 1.05 + rng() * 0.4,
          -rng() * 1.4,
        );
    }
    if (species === 1)
      for (let i = 0; i < 16; i++) {
        const px = x + rng() * 3 - 1.5,
          pz = z + rng() * 3 - 1.5;
        petals.push(px, rng() * 3, pz);
        if (!far) card(5, px, 0.022, pz, 0.1, "#ffacbe", rng() * 6.28, -1.57);
      }
  }
  function hedge(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    bloom = false,
  ) {
    for (let i = 0; i < (bloom ? 15 : 24); i++) {
      const a = rng() * 6.28,
        b = rng() * 1.45;
      const px = x + 0.46 * w * Math.sin(a) * Math.cos(b),
        py = y + 0.45 * h * Math.sin(b),
        pz = z + 0.46 * d * Math.cos(a) * Math.cos(b);
      card(
        3,
        px,
        py,
        pz,
        bloom ? 0.43 : 0.88,
        autumn ? "#da9a43" : "#71a542",
        a,
        -b,
      );
      if (bloom && i % 2 === 0)
        card(
          5,
          px,
          py + 0.135,
          pz + 0.11,
          0.2,
          ["#fff6ca", "#ff8485", "#ffc235", "#f86e54"][(i % 7) % 4],
          a * 0.23,
          -0.7,
        );
    }
  }
  const depthMaterials: T.MeshDepthMaterial[] = [];
  function material(kind: number) {
    const textures = foliage(kind);
    const mat = new T.MeshStandardMaterial({
      ...textures,
      vertexColors: kind === 6,
      side: T.DoubleSide,
      alphaTest: kind === 6 ? 0 : 0.45,
      alphaToCoverage: kind !== 6,
    });
    const depth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: textures.map,
      alphaTest: mat.alphaTest,
      side: T.DoubleSide,
    });
    depthMaterials.push(depth);
    for (const m of [mat, depth]) {
      m.customProgramCacheKey = () => "garden" + kind;
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { time, guest, sun, guestView });
        s.vertexShader =
          "uniform float time;uniform vec3 guest;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
 vec3 gardenPos=(instanceMatrix*vec4(position,1.)).xyz;
 float weight=${kind === 6 ? "smoothstep(1.,4.,position.y)*.09" : kind === 4 ? "uv.y*.23" : ".045*(.4+uv.y)"};
 transformed.x+=weight*(sin(gardenPos.z+time*1.65)+.3*sin(time*3.+gardenPos.x*2.));
 ${
   kind === 4
     ? `vec3 delta=vec3(gardenPos.x-guest.x,0.,gardenPos.z-guest.z);
 transformed+=delta*mat3(instanceMatrix)*uv.y*5.*(1.-smoothstep(.1,.88,length(delta)));`
     : ""
 }`,
          );
        if (m === mat)
          s.fragmentShader =
            "uniform vec3 sun,guestView;\n" +
            s.fragmentShader.replace(
              "#include <opaque_fragment>",
              `
 vec3 toward=normalize(guestView);
 float along=dot(-vViewPosition,toward);
 if(along<length(guestView)-.35&&length(-vViewPosition-toward*along)<1.04)discard;
 outgoingLight+=diffuseColor.rgb*(.11+.38*max(0.,dot(normalize(-vViewPosition),mat3(viewMatrix)*sun)));
 #include <opaque_fragment>`,
            );
      };
    }
    return { mat, depth };
  }
  const scatter: T.InstancedMesh[] = [];
  function build() {
    const bark = material(6);
    for (const [key, items] of groups) {
      const mesh = new T.InstancedMesh(
        archetypes.get(key)!.geometry,
        bark.mat,
        items.length,
      );
      items.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.customDepthMaterial = bark.depth;
      scene.add(mesh);
    }
    cards.forEach((items, k) => {
      if (!items.length) return;
      const { mat, depth } = material(k);
      const mesh = new T.InstancedMesh(
        new T.PlaneGeometry(),
        mat,
        items.length,
      );
      items.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      mesh.castShadow = k < 4;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = depth;
      scene.add(mesh);
      if (k === 4) scatter.push(mesh);
      items.length = 0;
    });
  }
  const fall = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({ size: 0.085, color: 0xffc2d4 }),
  );
  fall.material.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader =
      "uniform float time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.y=mod(position.y-time*.43,3.);transformed.x+=.38*sin(time+position.z);",
      );
  };
  function terrain(mat: T.MeshStandardMaterial) {
    const mask = new Uint8Array(256 * 256 * 4);
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const x = (i / 256 - 0.5) * 48,
          z = (0.5 - j / 256) * 48,
          ax = Math.abs(x),
          az = Math.abs(z);
        const gap = Math.min(
          ax - 2,
          Math.max(
            ax - 9,
            Math.min(Math.abs(z + 3), Math.abs(z - 5), Math.abs(z - 12)) - 1.6,
          ),
          Math.max(Math.abs(ax - 7) - 1.5, az - 5.5),
          Math.max(ax, az) - 5.5,
        );
        const bed = stops.some(
          (p) => Math.abs(x - p.x) < 2.4 && Math.abs(z - p.z + 2.95) < 1.75,
        );
        const shade = trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 2.8);
        const flowers = noise(i / 256, j / 256, 16);
        const dirt = T.MathUtils.clamp(1 - gap * 1.3, 0, 1);
        mask.set(
          [255 * (1 - dirt), 255 * dirt, shade ? 220 : 0, 255 * flowers],
          (j * 256 + i) * 4,
        );
        if (gap < 0.2 || bed || ax > 11 || az > 13 || rng() > flowers * 0.93)
          continue;
        const y = 0.085 + rng() * 0.07;
        card(
          4,
          x,
          y - 0.018,
          z,
          2 * y,
          autumn ? "#dac259" : "#a3c45a",
          rng() * 3,
          -0.12,
        );
        if (flowers > 0.62 && rng() < 0.25)
          card(5, x, y, z, 0.14, ["#fff8be", "#ff8697", "#fdb33f"][i % 3]);
      }
    const splat = new T.DataTexture(mask, 256, 256);
    splat.magFilter = splat.minFilter = T.LinearFilter;
    splat.needsUpdate = true;
    const before = mat.onBeforeCompile.bind(mat);
    mat.onBeforeCompile = (s, r) => {
      before(s, r);
      s.uniforms.cover = { value: splat };
      s.vertexShader =
        "varying vec3 ground;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n ground=position;",
        );
      s.fragmentShader =
        "uniform sampler2D cover;varying vec3 ground;\n" +
        s.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
 vec4 patchWeights=texture2D(cover,vec2(ground.x,-ground.z)/48.+.5);
 float farMix=smoothstep(10.,30.,length(vViewPosition));
 vec3 slope=abs(normalize(cross(dFdx(ground),dFdy(ground))));
 float rock=1.-slope.y;
 vec3 blend=vec3(0.);
 float rough=0.;
 vec2 grain=vec2(0.);
 float total=0.;
 for(int i=0;i<4;i++){
 vec2 mainUv=vMapUv*(1.+float(i)*.33);
 vec2 uv2=mainUv*.27;
 vec4 base=mix(texture(soil,vec3(mainUv,float(i))),texture(soil,vec3(uv2,float(i))),farMix*.67);
 float w=pow(patchWeights[i]*(.62+base.b),3.);
 blend+=w*base.b*(i==0?vec3(1.):i==1?vec3(1.47,.91,.62):i==2?vec3(.52,.73,.57):vec3(1.15,1.08,.79));
 grain+=w*(base.rg-.5);rough+=w*base.a;total+=w;
 }
 diffuseColor.rgb*=mix(blend/max(total,.001)*1.6,vec3(1.26,.94,.76)*(texture(soil,vec3(ground.zy*.3,1.)).b*slope.x+texture(soil,vec3(ground.xy*.3,1.)).b*slope.z+texture(soil,vec3(ground.xz*.3,1.)).b*slope.y),rock);
 roughnessFactor=mix(roughnessFactor,rough/max(total,.001),.6);
 `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            T.ShaderChunk.normal_fragment_maps.replace(
              "mapN.xy *= normalScale;",
              "mapN.xy=(mapN.xy+grain/max(total,.001)*.83)*normalScale*(1.-farMix*.86);",
            ),
          );
      s.uniforms.soil = { value: soil };
      s.fragmentShader =
        "uniform highp sampler2DArray soil;\n" + s.fragmentShader;
    };
    const soil = soilLayers();
    fall.geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(petals, 3),
    );
    scene.add(fall);
    build();
    const puff = new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(24), 3),
      ),
      new T.PointsMaterial({
        size: 0.085,
        transparent: true,
        opacity: 0.28,
        color: 0xfce1af,
        depthWrite: false,
      }),
    );
    puff.material.onBeforeCompile = (s) => {
      s.uniforms.time = time;
      s.vertexShader =
        "uniform float time;varying float age;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
 float id=float(gl_VertexID);
 age=fract(time*3.82+id*.046);
 transformed=vec3(.13*sin(id*35.)*age,age*.23,.13*cos(id*51.)*age);`,
        );
      s.fragmentShader =
        "varying float age;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          "diffuseColor.a*=(1.-age)*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)));\n#include <opaque_fragment>",
        );
    };
    puff.frustumCulled = false;
    scene.add(puff);
    let step = -1;
    return {
      update(
        pos: T.Vector3,
        light: T.Vector3,
        tier: number,
        reduced: boolean,
        walking: boolean,
      ) {
        puff.visible =
          walking &&
          !reduced &&
          tier > 0 &&
          Math.abs(pos.x) < 2 &&
          Math.abs(pos.z) > 5.55;
        const beat = Math.floor(time.value * 3.82);
        if (puff.visible && beat !== step) {
          puff.position.copy(pos);
          puff.position.x += beat % 2 ? 0.11 : -0.11;
          step = beat;
        }
        guest.value.copy(pos);
        sun.value.copy(light).normalize();
        fall.visible = !reduced && tier > 0;
        for (const mesh of scatter)
          mesh.count = Math.floor(
            mesh.instanceMatrix.count * [0.23, 0.55, 1][tier],
          );
      },
      dispose() {
        soil.dispose();
        splat.dispose();
        for (const m of depthMaterials) m.dispose();
      },
    };
  }
  return { tree, hedge, terrain };
}
