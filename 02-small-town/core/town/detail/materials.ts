import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Kind =
  | "grass"
  | "dirt"
  | "cobble"
  | "wall"
  | "brick"
  | "stone"
  | "tile"
  | "wood"
  | "cloth"
  | "water";
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const fract = (n: number) => n - Math.floor(n);
const smooth = (x: number) => x * x * (3 - 2 * x);
const lattice = new Float32Array(65536);
let seed = 431;
for (let i = 0; i < lattice.length; i++)
  lattice[i] = (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (x: number, y: number) => lattice[(x * 179 + y * 10741) & 65535];

// Each octave wraps at its own period, including the samples across a tile seam.
export function noise(x: number, y: number, n: number) {
  const a = Math.floor(x * n),
    b = Math.floor(y * n),
    u = smooth(x * n - a),
    v = smooth(y * n - b);
  const i = ((a % n) + n) % n,
    j = ((b % n) + n) % n,
    k = (i + 1) % n,
    l = (j + 1) % n;
  return (
    (1 - v) * ((1 - u) * hash(i, j) + u * hash(k, j)) +
    v * ((1 - u) * hash(i, l) + u * hash(k, l))
  );
}
function field(size: number) {
  const data = new Float32Array(size * size);
  for (let i = 0; i < data.length; i++) {
    const u = (i % size) / size,
      v = Math.floor(i / size) / size;
    data[i] =
      noise(u, v, 4) * 0.5 +
      noise(u, v, 8) * 0.26 +
      noise(u, v, 16) * 0.14 +
      noise(u, v, 32) * 0.07 +
      noise(u, v, 64) * 0.03;
  }
  return data;
}
function texture(
  data: Uint8Array,
  size: number,
  repeat: number,
  aniso: number,
) {
  const t = new T.DataTexture(data, size, size);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipMapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = Math.min(8, aniso);
  t.repeat.setScalar(repeat);
  t.needsUpdate = true;
  return t;
}
function bake(kind: Kind, base: Float32Array, repeat: number, aniso: number) {
  const n = Math.sqrt(base.length),
    pixels = n * n;
  const albedo = new Uint8Array(pixels * 4),
    normal = new Uint8Array(pixels * 4),
    packed = new Uint8Array(pixels * 4);
  const cobble = kind === "cobble",
    wood = kind === "wood",
    tile = kind === "tile",
    stone = kind === "stone";
  const cols = cobble ? 9 : wood ? 5 : tile ? 11 : 6,
    rows = cobble ? 10 : wood ? 1 : tile ? 8 : 10;
  for (let i = 0; i < pixels; i++) {
    const x = i % n,
      y = Math.floor(i / n),
      u = x / n,
      v = y / n,
      f = base[i],
      speck = hash(x, y) - 0.5;
    let height = f,
      value = 0.9 + (f - 0.5) * 0.16 + speck * 0.08,
      ao = 1,
      rough = 0.88,
      moss = 0;
    if (cobble || stone || kind === "brick" || wood || tile) {
      const warp = (f - 0.5) * (cobble ? 0.46 : stone ? 0.16 : 0.015);
      const row = v * rows + warp,
        col = u * cols + 0.5 * (Math.floor(row) & 1) + warp;
      const a = fract(col),
        b = fract(row),
        dx = Math.min(a, 1 - a),
        dy = Math.min(b, 1 - b);
      const tint = hash(
        (Math.floor(col) + cols) % cols,
        (Math.floor(row) + rows) % rows,
      );
      const edge = Math.min(dx, dy, (dx + dy - (cobble ? 0.095 : 0.016)) * 0.7);
      const top = smooth(
        clamp((edge - 0.004) / (cobble ? 0.136 : wood ? 0.027 : 0.054)),
      );
      height =
        top * (0.67 + 0.2 * tint + (tile ? 0.11 * (1 - b) : 0)) + 0.05 * f;
      ao = 0.47 + top * 0.53;
      rough = 0.94 - top * (0.13 + 0.2 * tint);
      value =
        (0.67 + 0.26 * top + (tint - 0.5) * 0.18 + speck * 0.05) *
        (1 - (1 - top) * 0.11);
      if (wood) {
        const grain = Math.sin(140 * a + 19 * f + Math.sin(31 * v) * 0.7);
        value += grain * 0.047;
        height += grain * 0.036;
        if ((dx - 0.046) ** 2 + (dy - 0.15) ** 2 < 0.0011) {
          value = 0.44;
          height = 0.35;
        }
      }
      if (stone || cobble) moss = (1 - top) * clamp(f * 3 - 1.3) * 0.23;
    } else if (kind === "wall") {
      const dirt = (1 - clamp(v * 5)) * (0.15 + 0.18 * f);
      height = 0.35 + 0.25 * f + 0.1 * speck;
      value -= dirt;
      ao = 1 - dirt;
      if (Math.abs(f - 0.42) < 0.003 && hash(x >> 5, y >> 5) > 0.76) {
        height -= 0.17;
        value -= 0.08;
      }
    } else if (kind === "cloth") {
      height = 0.45 + 0.14 * ((x + y) % 2);
      value += speck * 0.06;
      rough = 0.75;
    } else if (kind === "grass" || kind === "dirt") {
      height = 0.72 * f + 0.17 * speck;
      value += (f - 0.55) * 0.25 + speck * 0.11;
      if (kind === "grass" && hash(x, y >> 2) > 0.935) {
        height += 0.12;
        value += 0.085;
      }
      if (kind === "dirt" && speck > 0.47) value -= 0.19;
    } else rough = 0.12;
    const j = i * 4;
    albedo[j] = 255 * clamp(value - moss);
    albedo[j + 1] = 255 * clamp(value - moss * 0.25);
    albedo[j + 2] = 255 * clamp(value - moss * 1.3);
    albedo[j + 3] = 255;
    // R occlusion, G roughness, B elevation. All three are linear data.
    packed[j] = ao * 255;
    packed[j + 1] = rough * 255;
    packed[j + 2] = clamp(height) * 255;
    packed[j + 3] = 255;
  }
  const at = (x: number, y: number) =>
    packed[4 * ((y & (n - 1)) * n + (x & (n - 1))) + 2];
  for (let i = 0; i < pixels; i++) {
    const x = i % n,
      y = Math.floor(i / n),
      a = at(x - 1, y - 1),
      b = at(x + 1, y - 1),
      c = at(x - 1, y + 1),
      d = at(x + 1, y + 1);
    const dx = a + c - b - d + 2 * (at(x - 1, y) - at(x + 1, y));
    const dy = a + b - c - d + 2 * (at(x, y - 1) - at(x, y + 1));
    const scale = 127 / Math.sqrt(dx * dx + dy * dy + 480 * 480);
    normal[i * 4] = 128 + dx * scale;
    normal[i * 4 + 1] = 128 + dy * scale;
    normal[i * 4 + 2] = 128 + 480 * scale;
    normal[i * 4 + 3] = 255;
  }
  const map = texture(albedo, n, repeat, aniso),
    normalMap = texture(normal, n, repeat, aniso),
    aoMap = texture(packed, n, repeat, aniso);
  map.colorSpace = T.SRGBColorSpace;
  return { map, normalMap, aoMap, roughnessMap: aoMap };
}

type Shader = Parameters<T.Material["onBeforeCompile"]>[0];
// Offset all sampled channels together. Fade before the tangent frame becomes singular.
function relief(shader: Shader, enabled: { value: boolean }) {
  shader.uniforms.reliefEnabled = enabled;
  shader.fragmentShader =
    "uniform bool reliefEnabled;\n" +
    shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `
 vec2 raisedUv=vMapUv;
 float reliefShadow=1.;
 if(reliefEnabled){
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);
   vec3 N=normalize(cross(dx,dy));
   vec3 T=normalize(dx*uy.y-dy*ux.y);
   vec3 B=normalize(dy*ux.x-dx*uy.x);
   vec3 V=normalize(vViewPosition);
   float fade=smoothstep(.18,.52,dot(V,N));
   vec2 shift=vec2(dot(T,V),dot(B,V))*.018*fade/max(.25,dot(N,V));
   float layer=0.;
   for(int j=0;j<12;j++){
     if(layer>=1.-textureGrad(aoMap,raisedUv,ux,uy).b)break;
     raisedUv-=shift/12.;
     layer+=1./12.;
   }
   float ridge=textureGrad(aoMap,raisedUv+vec2(-.012,.008),ux,uy).b;
   reliefShadow-=.22*fade*max(0.,ridge+layer-1.);
 }
 diffuseColor*=texture2D(map,raisedUv)*vec4(vec3(reliefShadow),1.);
 `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        T.ShaderChunk.normal_fragment_maps.replaceAll(
          "vNormalMapUv",
          "raisedUv",
        ),
      )
      .replace(
        "#include <aomap_fragment>",
        T.ShaderChunk.aomap_fragment.replaceAll("vAoMapUv", "raisedUv"),
      )
      .replace(
        "#include <roughnessmap_fragment>",
        T.ShaderChunk.roughnessmap_fragment.replaceAll(
          "vRoughnessMapUv",
          "raisedUv",
        ),
      );
}
export function library(anisotropy: number) {
  const begin = performance.now();
  const large = field(512),
    small = field(256);
  const enabled = { value: false };
  const mist = { value: 0 };
  const maps = new Map<Kind, ReturnType<typeof bake>>();
  function make(kind: Kind, repeat = 1) {
    const data = bake(
      kind,
      kind === "cobble" ? large : small,
      repeat,
      anisotropy,
    );
    maps.set(kind, data);
    const material =
      kind === "cloth"
        ? new T.MeshPhysicalMaterial({
            ...data,
            sheen: 0.32,
            sheenColor: 0xffe4d3,
          })
        : new T.MeshStandardMaterial(data);
    material.normalScale.setScalar(
      {
        cobble: 0.94,
        stone: 0.72,
        wood: 0.52,
        dirt: 0.4,
        grass: 0.32,
        wall: 0.25,
        cloth: 0.16,
        water: 0.86,
        brick: 0.64,
        tile: 0.63,
      }[kind],
    );
    material.name = kind;
    material.customProgramCacheKey = () => kind;
    material.onBeforeCompile = (s) => {
      if (kind === "cobble" || kind === "stone") relief(s, enabled);
      if (kind === "grass" || kind === "cobble" || kind === "dirt") {
        s.uniforms.mist = mist;
        s.vertexShader =
          "varying float altitude;\n" +
          s.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
 altitude=(vec4(mvPosition.xyz,1.)*viewMatrix).y+cameraPosition.y;`,
          );
        s.fragmentShader =
          "varying float altitude;uniform float mist;\n" +
          s.fragmentShader.replace(
            "#include <fog_fragment>",
            `#include <fog_fragment>
 #ifdef USE_FOG
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist*(1.-smoothstep(0.,2.,altitude))*smoothstep(7.,25.,length(vViewPosition)));
 #endif`,
          );
      }
      if (kind === "wood" || kind === "stone" || kind === "cobble") {
        const original =
          kind === "wood" ? T.ShaderChunk.normal_fragment_maps : "";
        if (original)
          s.fragmentShader = s.fragmentShader.replace(
            "#include <normal_fragment_maps>",
            original,
          );
        s.fragmentShader = s.fragmentShader.replace(
          "mapN.xy *= normalScale;",
          `mapN.xy += (texture2D(normalMap,vNormalMapUv*5.33).xy-.5)*.18*(1.-smoothstep(5.,18.,length(vViewPosition)));mapN.xy *= normalScale;`,
        );
      }
      if (kind === "grass" || kind === "cobble" || kind === "dirt")
        s.fragmentShader = s.fragmentShader.replace(
          "#include <metalnessmap_fragment>",
          `float macroVariation=texture2D(map,vMapUv*.146).r-.68;
 diffuseColor.rgb*=1.+.28*macroVariation;
 roughnessFactor=clamp(roughnessFactor-.14*macroVariation,.1,1.);
 #include <metalnessmap_fragment>`,
        );
    };
    return material;
  }
  const materials = {
    wall: make("wall"),
    wood: make("wood"),
    tile: make("tile"),
    grass: make("grass", 10),
    dirt: make("dirt", 4),
    brick: make("brick"),
    stone: make("stone"),
    cobble: make("cobble", 3),
    cloth: make("cloth"),
    water: make("water"),
  };
  function height(kind: Kind, u: number, v: number) {
    const map = maps.get(kind)!.aoMap,
      n = map.image.width;
    const x = Math.floor(fract(u * map.repeat.x) * n),
      y = Math.floor(fract(v * map.repeat.y) * n);
    return map.image.data![4 * (y * n + x) + 2] / 255;
  }
  return {
    ...materials,
    height,
    basin() {
      const shape = new T.CylinderGeometry(0.5, 0.5, 1, 96, 12);
      const { position, uv } = shape.attributes;
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i);
        const y = position.getY(i);
        if (i >= 97 * 13) continue;
        uv.setXY(i, u * 3, v * 0.2);
        if (Math.abs(y) > 0.499) continue;
        const scale = 1 + 0.012 * (height("stone", u * 3, v * 0.2) - 0.5);
        position.setXYZ(
          i,
          position.getX(i) * scale,
          y,
          position.getZ(i) * scale,
        );
      }
      shape.computeVertexNormals();
      return shape;
    },
    enabled,
    mist,
    ms: performance.now() - begin,
    dispose() {
      for (const mat of Object.values(materials)) mat.dispose();
      for (const data of maps.values()) {
        data.map.dispose();
        data.aoMap.dispose();
        data.normalMap.dispose();
      }
    },
  };
}

export function beveled(wall = false) {
  const geo = new RoundedBoxGeometry(1, 1, 1, 1, wall ? 0.024 : 0.075);
  const attr = geo.attributes.position;
  const tint = new T.BufferAttribute(new Float32Array(attr.count * 3), 3);
  for (let i = 0; i < attr.count; i++) {
    const y = attr.getY(i),
      edge = Math.max(Math.abs(attr.getX(i)), Math.abs(attr.getZ(i)));
    const v = wall
      ? 0.99 -
        0.23 * Math.pow(2 * Math.abs(y), 10) -
        0.06 * Number(edge > 0.495)
      : 0.94 + 0.12 * y;
    tint.setXYZ(i, v, v, v);
  }
  return geo.setAttribute("color", tint);
}
