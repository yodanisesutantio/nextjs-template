import type { Detailed } from "./detail";
import * as T from "three";
import { SITE, world } from "@/data/site";
import { places, stops, type Place, title } from "@/data/chapters";
import type { streets } from "./routes";

export const accent =
  (
    { sage: "#699779", plum: "#a0688c", "dusty-blue": "#6389a1" } as Record<
      string,
      string
    >
  )[SITE.theme || "terracotta"] || "#cd5736";
const autumn = world.season === "autumn";
const cream = "#fff1cd",
  wood = "#915332",
  green = "#71943e",
  gold = "#ffbb44",
  pink = "#fa9d95";

export function scenery(
  scene: T.Scene,
  roads: ReturnType<typeof streets>,
  anisotropy: number,
  kit?: Detailed,
) {
  const extraScenery = !!kit;
  const surfaces = kit?.library(anisotropy);
  let seed = 32;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clock = { value: 0 };
  if (surfaces)
    roads.height = (x, z) => {
      const edge = 5.5 - Math.max(Math.abs(x), Math.abs(z));
      if (edge >= 0)
        return (
          0.024 *
          Math.min(1, edge * 6) *
          surfaces.height("cobble", x / 11 + 0.5, 0.5 - z / 11)
        );
      return (
        Math.max(Math.abs(x) - 11, Math.abs(z) - 14, 0) *
        (0.45 + 0.12 * Math.cos(x * 1.2) * Math.sin(z))
      );
    };
  const life =
    kit && surfaces ? kit.life(scene, surfaces, clock, kit.params) : undefined;
  function surface(kind: string, n: number) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#eee";
    c.fillRect(0, 0, 256, 256);
    if (n) {
      c.fillStyle = "#aaa";
      c.fillRect(0, 0, 256, 256);
      const size = 256 / n;
      for (let j = 0; j < n; j++)
        for (let i = -1; i < n; i++) {
          const v = 78 + rand() * 22;
          c.fillStyle = "hsl(36 12% " + v + "%)";
          c.beginPath();
          c.roundRect(
            (i + (j % 2) * 0.5) * size,
            j * size,
            size - 1,
            size - 1,
            kind === "stone" ? 4 : 1,
          );
          c.fill();
        }
    }
    for (let i = 0; i < 7500; i++) {
      c.fillStyle = rand() > 0.5 ? "#51380915" : "#ffffff42";
      c.fillRect(
        rand() * 256,
        rand() * 256,
        kind === "wood" ? 20 : 1,
        kind === "grass" ? 4 : 1,
      );
    }
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = Math.min(4, anisotropy);
    if (kind === "stone" || kind === "grass") map.repeat.set(6, 6);
    const pixels = c.getImageData(0, 0, 256, 256).data;
    const normals = new Uint8Array(256 * 256 * 4);
    const sample = (x: number, y: number) =>
      pixels[((y & 255) * 256 + (x & 255)) * 4];
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const v = new T.Vector3(
          sample(x - 1, y) - sample(x + 1, y),
          sample(x, y + 1) - sample(x, y - 1),
          145,
        ).normalize();
        normals.set(
          [127 + v.x * 127, 127 + v.y * 127, 127 + v.z * 127, 255],
          i,
        );
      }
    const normalMap = new T.DataTexture(normals, 256, 256);
    normalMap.flipY = true;
    normalMap.generateMipmaps = true;
    normalMap.minFilter = T.LinearMipMapLinearFilter;
    normalMap.magFilter = T.LinearFilter;
    normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping;
    normalMap.repeat.copy(map.repeat);
    normalMap.needsUpdate = true;
    return new T.MeshStandardMaterial({ map, normalMap, roughnessMap: map });
  }
  const matte = new T.MeshStandardMaterial(),
    leaves = matte.clone();
  leaves.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    s.vertexShader =
      "uniform float time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.x+=0.035*sin(time*1.7+instanceMatrix[3].x)*position.y;",
      );
  };
  if (kit) {
    leaves.side = T.DoubleSide;
    const sway = leaves.onBeforeCompile;
    leaves.onBeforeCompile = (s, renderer) => {
      sway(s, renderer);
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        "outgoingLight+=diffuseColor.rgb*.18*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);\n#include <opaque_fragment>",
      );
    };
  }
  const plaster = surfaces?.wall ?? surface("wall", 0),
    shingle = surfaces?.tile ?? surface("tile", 8),
    timber = surfaces?.wood ?? surface("wood", 0);
  const glow = new T.MeshStandardMaterial({
    roughness: kit ? 0.28 : 1,
    emissive: 0xffbd56,
    emissiveIntensity: 0.22,
  });
  // Cut a sight line through scenery when the camera crosses a roof or tree.
  const guestView = { value: new T.Vector3() };
  for (const material of [
    matte,
    plaster,
    timber,
    leaves,
    shingle,
    glow,
    ...(surfaces ? [surfaces.stone, surfaces.brick, surfaces.cloth] : []),
  ]) {
    const prepare = material.onBeforeCompile.bind(material);
    material.customProgramCacheKey = () =>
      material === leaves ? "wind" : material.name || "fixed";
    material.onBeforeCompile = (shader, renderer) => {
      prepare(shader, renderer);
      shader.uniforms.guestView = guestView;
      shader.fragmentShader =
        "uniform vec3 guestView;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
        vec3 toward = normalize(guestView);
        float along = dot(-vViewPosition, toward);
        if (along < length(guestView) - 0.35 &&
            length(-vViewPosition - toward * along) < 1.04) discard;`,
        );
    };
  }
  const cube = new T.BoxGeometry(),
    round = new T.DodecahedronGeometry(0.5, 0),
    pole = new T.CylinderGeometry(0.5, 0.5, 1, 16),
    cone = new T.ConeGeometry(0.71, 1, 4).rotateY(Math.PI / 4);
  const wall = kit?.beveled(true) ?? cube,
    trim = kit?.beveled() ?? cube;
  if (surfaces)
    for (const mat of [plaster, surfaces.stone, surfaces.brick])
      mat.vertexColors = true;
  // Batch fixed props by geometry and material, including their individual tints.
  const batches = new Map<
    string,
    {
      geometry: T.BufferGeometry;
      material: T.Material;
      items: { matrix: T.Matrix4; color: T.Color }[];
    }
  >();
  function put(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geometry: T.BufferGeometry = cube,
    material: T.Material = matte,
    angle = 0,
  ) {
    if (surfaces && geometry === cube && material === plaster) geometry = trim;
    const key = geometry.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key, { geometry, material, items: [] });
    const matrix = new T.Matrix4()
      .makeRotationZ(angle)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    batches.get(key)!.items.push({ matrix, color: new T.Color(color) });
  }
  const grass = surfaces?.grass ?? surface("grass", 0),
    stone = surfaces?.dirt ?? surface("stone", 12);
  if (!kit)
    put(autumn ? "#dac26b" : "#a5bd59", 0, -0.15, 0, 32, 0.28, 34, cube, grass);
  put("#ffe1af", 0, -0.094, 0, 4, 0.2, 27, cube, stone);
  for (const z of [-3, 5, 12])
    put("#ffe1af", 0, -0.09, z, 18, 0.2, 3.2, cube, stone);
  for (const s of [-1, 1])
    put("#ffe1af", 7 * s, -0.088, 0, 3, 0.2, 11, cube, stone);
  const plazaMaterial = surfaces?.cobble ?? stone.clone();
  if (!kit) plazaMaterial.displacementMap = stone.map;
  const detailed = new T.PlaneGeometry(11, 11, 144, 144).rotateX(-Math.PI / 2),
    flat = new T.PlaneGeometry(11, 11).rotateX(-Math.PI / 2);
  if (surfaces) {
    plazaMaterial.color.set("#ffe3ba");
    const { position } = detailed.attributes;
    for (let i = 0; i < position.count; i++)
      position.setY(i, roads.height(position.getX(i), position.getZ(i)));
    detailed.computeVertexNormals();
  }
  const plaza = new T.Mesh(detailed, plazaMaterial);
  plaza.position.y = 0.018;
  plaza.receiveShadow = true;
  scene.add(plaza);
  const terrain = new T.PlaneGeometry(
    48,
    48,
    kit ? 128 : 64,
    kit ? 128 : 64,
  ).rotateX(-Math.PI / 2);
  const vertices = terrain.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const edge = Math.max(
      Math.abs(vertices.getX(i)) - 11,
      Math.abs(vertices.getZ(i)) - 14,
      0,
    );
    vertices.setY(
      i,
      kit
        ? (edge ? roads.height(vertices.getX(i), vertices.getZ(i)) : 0) - 0.015
        : edge * (0.35 + rand() * 0.22) - 0.1,
    );
  }
  if (kit) {
    const tint = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3);
    for (let i = 0; i < vertices.count; i++) {
      const x = Math.abs(vertices.getX(i)),
        z = vertices.getZ(i);
      const verge = Math.min(
        Math.abs(x - 2),
        Math.abs(z - 6.6),
        Math.abs(z + 4.6),
      );
      const light = 0.92 + 0.08 * Math.cos(x * 2 + z) + 0.04 * Math.sin(z * 4);
      tint.setXYZ(
        i,
        light,
        light * (0.77 + 0.23 * Math.min(1, verge * 2)),
        light * 0.88,
      );
    }
    terrain.setAttribute("color", tint);
    grass.vertexColors = true;
  }
  terrain.computeVertexNormals();
  const hills = new T.Mesh(terrain, kit ? grass : grass.clone());
  hills.material.color.set(autumn ? "#c9ac66" : "#9fb95d");
  hills.receiveShadow = !!kit;
  scene.add(hills);
  const garden = kit?.garden(scene, clock, autumn, guestView);
  function flowers(x: number, z: number, y = 0) {
    if (garden) {
      garden.hedge(x, y + 0.22, z, 1.35, 0.5, 0.67, true);
      put("#436631", x, y + 0.2, z, 1.12, 0.43, 0.55, round, leaves);
      return;
    }
    put(green, x, y + 0.22, z, 1.35, 0.5, 0.67, round, leaves);
    for (let i = 0; i < 9; i++)
      put(
        [cream, gold, pink, "#ee665b"][i % 4],
        x + rand() - 0.5,
        y + 0.4 + rand() * 0.2,
        z + rand() * 0.36 - 0.18,
        0.19,
        0.19,
        0.19,
        round,
        leaves,
      );
  }
  function tree(x: number, z: number) {
    roads.block(x, z, 0.4);
    life?.contact(x, z, 2.1, 1.6);
    if (garden) {
      garden.tree(x, z);
      return;
    }
    put(wood, x, 1, z, 0.38, 2, 0.38, pole, timber);
    const palette = autumn
      ? ["#e78034", "#db512b", "#ffa83c"]
      : ["#a7bf48", "#709943", "#ffb2ae"];
    const col = palette[Math.floor(rand() * 3)];
    for (let j = 0; j < 5; j++)
      put(
        col,
        x + rand() - 0.5,
        2 + rand() * 1.6,
        z + rand() - 0.5,
        2.1,
        2.1,
        2.1,
        round,
        leaves,
      );
  }
  for (let i = -6; i <= 6; i++)
    for (const s of [-1, 1]) {
      tree(s * 13, i * 2.4);
      if (s < 0 || Math.abs(i) >= 5) tree(i * 2, s * 15);
      garden?.hedge(s * 12, 0.44, i * 2.3, 1.5, 1.5, 3.5);
      garden?.hedge(i * 2, 0.44, s === 1 ? 14 : -12, 3.5, 1.5, 1.5);
      put(green, s * 12, 0.44, i * 2.3, 1.5, 1.5, 3.5, round, leaves);
      put(green, i * 2, 0.44, s === 1 ? 14 : -12, 3.5, 1.5, 1.5, round, leaves);
      put("#aac16b", s * 19, 0, i * 4, 13, 6 + rand() * 9, 12, round);
      put("#9bbb68", i * 4, 0, s * 21, 12, 6 + rand() * 8, 14, round);
    }
  for (const s of [-1, 1]) {
    for (const z of [-8, 1, 8]) {
      tree(s * 10, z);
      flowers(s * 9, z + 1);
      const x = s * 3.5;
      roads.block(x, z, 0.2);
      put("#584134", x, 1.1, z, 0.12, 2.2, 0.12, pole);
      put("#584134", x, 0.23, z, 0.35, 0.46, 0.35, pole);
      put(cream, x, 2.23, z, 0.39, 0.56, 0.39, cube, glow);
      put("#584134", x, 2.66, z, 0.66, 0.36, 0.66, cone);
      flowers(x, z);
    }
    for (let i = 0; i < 5; i++) {
      const x = s * (2.3 + i * 0.52);
      put(cream, x, 0.51, 7.2, 0.17, 1, 0.15);
      roads.block(x, 7.2, 0.14);
    }
    put(cream, s * 3.35, 0.58, 7.2, 2.3, 0.18, 0.14);
    put(wood, s * 3.45, 0.54, -5.65, 2, 0.17, 0.7, cube, timber);
    put(wood, s * 3.45, 0.98, -6, 2, 0.5, 0.13, cube, timber);
    for (const dx of [-0.75, 0, 0.75]) {
      put(wood, s * 3.45 + dx, 0.29, -5.65, 0.14, 0.55, 0.55);
      roads.block(s * 3.45 + dx, -5.65, 0.4);
    }
    put(wood, s * 1.95, 1.65, 12.1, 0.25, 3.3, 0.25, cube, timber);
    roads.block(s * 1.95, 12.1, 0.2);
    flowers(s * 1.95, 12.1);
  }
  put(wood, 0, 3.3, 12.1, 4.5, 0.28, 0.32, cube, timber);
  for (let i = -6; i <= 6; i++)
    put(
      i % 2 ? pink : cream,
      i * 0.32,
      3.51,
      12.1,
      0.52,
      0.48,
      0.5,
      round,
      leaves,
    );
  const targets: T.Object3D[] = [];
  function house(p: Place, i: number) {
    const { x } = p,
      z = p.z - 2.95,
      church = p.id === "event",
      roof = i % 3 === 1 ? "#719487" : accent;
    for (const dx of [-1.42, 0, 1.42])
      for (const dz of [-0.65, 0.65]) roads.block(x + dx, z + dz, 0.98);
    put(
      [cream, "#ffca94", cream, "#ffc4af", "#fed781"][i % 5],
      x,
      1.43,
      z,
      4.45,
      2.85,
      3,
      wall,
      church && surfaces ? surfaces.stone : plaster,
    );
    put(cream, x, 2.8, z, 4.6, 0.22, 3.18, trim);
    if (kit) put(roof, x, 4.59, z, 0.28, 0.18, 0.26, trim);
    put(roof, x, 3.68, z, 5, 1.85, 3.8, cone, shingle);
    put(wood, x, 1, z + 1.53, 1.15, 2, 0.14, trim, timber);
    if (!kit || !church)
      put(gold, x + 0.37, 0.93, z + 1.67, 0.13, 0.13, 0.13, round);
    for (const s of [-1, 1]) {
      const a = x + 1.47 * s;
      put(wood, a, 1.48, z + 1.54, 1, 1.28, 0.16);
      put(
        kit ? ["#9ac6bd", "#abb9d1", "#efae90"][i % 3] : "#91b6ad",
        a,
        1.48,
        z + 1.64,
        0.84,
        1.12,
        0.07,
        cube,
        glow,
      );
      put(cream, a, 1.48, z + 1.7, 0.07, 1.13, 0.06);
      put(cream, a, 1.48, z + 1.7, 0.84, 0.07, 0.06);
      put(wood, a, 0.75, z + 1.72, 1.16, 0.29, 0.46, cube, timber);
      flowers(a, z + 1.83, 0.76);
      if (p.id === "story") flowers(a, z + 2.3);
    }
    if (church) {
      put(cream, x, 4.12, z, 1.6, 2.7, 1.58, wall, surfaces?.stone ?? plaster);
      put(wood, x, 4.84, z + 0.81, 0.92, 1, 0.08);
      put(gold, x, 4.86, z + 0.95, 0.67, 0.7, 0.67, pole);
      put(roof, x, 6.55, z, 2, 2.4, 2, cone, shingle);
      put(gold, x, 7.8, z, 0.29, 0.29, 0.29, round);
    } else {
      put(
        cream,
        x + 1.5,
        3.81,
        z - 0.38,
        0.52,
        1.4,
        0.57,
        wall,
        surfaces?.brick ?? plaster,
      );
      life?.chimneys.push(new T.Vector3(x + 1.5, 4.51, z - 0.38));
      for (let k = -5; k <= 5; k++) {
        put(
          k % 2 ? cream : roof,
          x + k * 0.41,
          2.39,
          z + 1.91,
          0.416,
          0.2,
          1.14,
          cube,
          surfaces?.cloth ?? matte,
        );
        put(
          k % 2 ? cream : roof,
          x + k * 0.41,
          2.24,
          z + 2.43,
          0.415,
          0.34,
          0.14,
          cube,
          surfaces?.cloth ?? matte,
        );
      }
    }
    if (extraScenery) {
      life?.contact(x, z, 7.7, 5.9);
      put("#b65c41", x - 1.87, 0.28, z + 1.92, 0.52, 0.56, 0.52, pole);
      put(cream, x - 1.87, 0.53, z + 1.92, 0.58, 0.12, 0.58, pole);
      life?.contact(x - 1.87, z + 1.92, 0.98, 0.82);
      put(wood, x + 1.86, 0.29, z + 1.98, 0.61, 0.58, 0.6, trim, timber);
      for (const h of [0.09, 0.5])
        put("#674332", x + 1.86, h, z + 1.98, 0.63, 0.056, 0.62);
      life?.contact(x + 1.86, z + 1.98, 1.24, 1.15);
      life?.contact(x, z + 1.91, 2.5, 1.25);
      put("#b48568", x, 0.15, z, 4.55, 0.28, 3.08, trim, surfaces?.brick);
      put(cream, x, 0.065, z + 1.76, 1.48, 0.13, 0.46, trim, surfaces?.stone);
      put(wood, x, 2.09, z + 1.61, 1.49, 0.16, 0.21, trim, timber);
      for (const side of [-1, 1]) {
        put(wood, x + side * 0.63, 1, z + 1.61, 0.12, 2, 0.21, trim, timber);
        put(cream, x + side * 1.47, 2.18, z + 1.64, 1.25, 0.13, 0.32, trim);
        put(
          wood,
          x + side * 2.22,
          1.41,
          z + 1.45,
          0.1,
          2.76,
          0.12,
          pole,
          timber,
        );
      }
      for (const side of [-1, 1]) {
        for (const offset of [-0.56, 0.56])
          put(
            roof,
            x + side * 1.47 + offset,
            1.49,
            z + 1.67,
            0.18,
            1.29,
            0.11,
            cube,
            timber,
          );
        for (let j = 0; j < 4; j++)
          put(
            cream,
            x + side * 2.17,
            0.32 + j * 0.67,
            z + 1.52,
            0.24,
            0.46,
            0.22,
            cube,
            plaster,
          );
        if (church)
          put(gold, x + side * 0.24, 1.1, z + 1.69, 0.12, 0.12, 0.12, round);
        put(
          wood,
          x + side * 1.46,
          3.46,
          z + 0.78,
          0.75,
          0.72,
          0.8,
          cube,
          timber,
        );
        put(cream, x + side * 1.46, 3.5, z + 1.2, 0.49, 0.45, 0.09, cube, glow);
        put(roof, x + side * 1.46, 4, z + 0.84, 1, 0.63, 1, cone, shingle);
      }
      for (let j = -8; j <= 8; j++) {
        const y = 2.61 + 0.32 * (j / 8) ** 2;
        put(wood, x + j * 0.255, y, z + 2.55, 0.27, 0.035, 0.035);
        put(
          [cream, gold, pink][(j + 8) % 3],
          x + j * 0.255,
          y - 0.12,
          z + 2.55,
          0.16,
          0.2,
          0.16,
          round,
          glow,
        );
      }
    }
    const hit = new T.Mesh(cube, new T.MeshBasicMaterial({ visible: false }));
    hit.scale.set(4.6, 4, 3.1);
    hit.position.set(x, 2, z);
    hit.userData.place = p;
    scene.add(hit);
    targets.push(hit);
  }
  stops.forEach(house);
  if (surfaces) {
    // Suspended pennants between the two plaza lamps.
    for (let i = -10; i <= 10; i++) {
      const y = 2.46 + 0.27 * (i / 10) ** 2;
      put(wood, i * 0.33, y, 1, 0.36, 0.022, 0.024, cube, matte, i * 0.025);
      put(
        [accent, gold, cream][(i + 10) % 3],
        i * 0.33,
        y - 0.15,
        1,
        0.23,
        0.32,
        0.032,
        cube,
        surfaces.cloth,
      );
    }
  }
  if (extraScenery) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++) flowers(side * (2.1 + j * 0.48), 6.88);
      for (let j = -3; j <= 3; j++) flowers(side * 2.62, j * 0.65);
    }
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12;
      put(
        cream,
        1.57 * Math.sin(a),
        0.55,
        1.57 * Math.cos(a),
        0.36,
        0.19,
        0.36,
        round,
        plaster,
      );
    }
  }
  if (garden) {
    tree(stops.some((p) => p.id === "cafe") ? -3.02 : -5.1, 9.7);
    tree(3.02, 9.7);
  }
  const vegetation = garden?.terrain(grass);
  // Tiered fountain and rippling basin
  roads.block(0, 0, 1.52);
  for (const [y, w, h] of [
    [0.26, 3.3, 0.52],
    [0.94, 0.54, 1.25],
    [1.36, 1.58, 0.23],
    [1.69, 0.3, 0.64],
  ])
    if (surfaces && w === 3.3)
      put("#eec69e", 0, y, 0, w, h, w, surfaces.basin(), surfaces.stone);
    else put("#eec69e", 0, y, 0, w, h, w, pole, plaster);
  life?.contact(0, 0, 4.65, 4.65);
  life?.build();
  const water =
    surfaces?.water ??
    new T.MeshStandardMaterial({
      color: "#5dd5ce",
      roughness: 0.15,
      metalness: 0.18,
    });
  if (!kit)
    water.onBeforeCompile = (s) => {
      s.uniforms.time = clock;
      s.vertexShader =
        "uniform float time;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.y+=.026*sin(length(position.xz)*21.-time*4.);",
        );
    };
  const foam = new T.Mesh(
    new T.RingGeometry(1.22, 1.27, 56),
    new T.MeshBasicMaterial({
      color: 0xeaffff,
      transparent: true,
      opacity: 0.76,
    }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = 0.595;
  life?.foam(foam.material);
  scene.add(foam);
  const basin = new T.Mesh(
    new T.RingGeometry(0.22, 1.5, 48, 18).rotateX(-Math.PI / 2),
    water,
  );
  basin.position.y = 0.56;
  scene.add(basin);
  if (!kit)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      for (let j = 0; j <= 10; j++) {
        const r = j * 0.13;
        put(
          "#99f5ed",
          r * Math.cos(a),
          2.04 + r * 1.5 - r * r * 2,
          r * Math.sin(a),
          0.14,
          0.24,
          0.14,
          round,
        );
      }
    }
  for (const { geometry, material, items } of batches.values()) {
    if (
      material instanceof T.MeshStandardMaterial &&
      material.vertexColors &&
      !geometry.hasAttribute("color")
    ) {
      const a = geometry.attributes.position,
        tint = new T.BufferAttribute(new Float32Array(a.count * 3), 3);
      for (let i = 0; i < a.count; i++) {
        const v = 0.91 + 0.17 * a.getY(i);
        tint.setXYZ(i, v, v, v);
      }
      geometry.setAttribute("color", tint);
    }
    const mesh = new T.InstancedMesh(geometry, material, items.length);
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.receiveShadow = true;
    mesh.castShadow =
      material !== grass &&
      material !== stone &&
      (!kit ||
        (geometry !== trim &&
          material !== glow &&
          material !== surfaces?.brick &&
          geometry !== round) ||
        material === leaves);
    scene.add(mesh);
  }
  const signs = places.map((p) => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map, depthTest: false, fog: !kit }),
    );
    sprite.position.set(
      p.id === "thanks" ? -0.7 : p.x,
      p.id === "thanks" ? 2.8 : 3.4,
      p.id === "thanks" ? 1.1 : p.z - 0.6,
    );
    sprite.scale.set(3.5, 0.875, 1);
    sprite.renderOrder = 4;
    const ring = new T.Mesh(
      new T.RingGeometry(0.84, 1, 32),
      new T.MeshBasicMaterial({ color: 0xfff2bf }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p.x, 0.052, p.z);
    for (const item of [sprite, ring]) {
      item.userData.place = p;
      targets.push(item);
      scene.add(item);
    }
    return (id: boolean, visited: string[]) => {
      const done = visited.includes(p.id);
      ring.material.color.set(done ? "#79cd96" : cream);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = done ? "#326146" : "#794529";
      ctx.beginPath();
      ctx.roundRect(5, 5, 502, 118, 54);
      ctx.fill();
      ctx.strokeStyle = cream;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = cream;
      ctx.font = "bold 60px Nunito";
      ctx.textAlign = "center";
      ctx.fillText(
        (done
          ? "✓ "
          : p.id === "thanks"
            ? ""
            : stops.findIndex((s) => s.id === p.id) + 1 + " · ") +
          title(p, id)[0],
        256,
        84,
        450,
      );
      map.needsUpdate = true;
    };
  });
  const lantern = document.createElement("canvas");
  lantern.width = lantern.height = 128;
  const ctx = lantern.getContext("2d")!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#ffdf97cc");
  gradient.addColorStop(1, "#ffb94400");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const haloOptions = {
    map: new T.CanvasTexture(lantern),
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.35,
    transparent: true,
  } as const;
  const halo = kit
    ? new T.PointsMaterial({ ...haloOptions, size: 2.4 })
    : new T.SpriteMaterial(haloOptions);
  const lamps: T.Vector3[] = [];
  const beam =
    life?.beam ??
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv;void main(){gl_FragColor=vec4(1.,.76,.35,.11*pow(vUv.y,2.)*sin(vUv.x*3.14159));}`,
    });
  // Soft pools of lamplight share one texture and introduce no shadow passes.
  const pools = new T.Group();
  const poolShape = new T.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2);
  const poolMaterial = new T.MeshBasicMaterial({
    map: halo.map,
    color: 0xff8628,
    transparent: true,
    opacity: 0.55,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(pools);
  let dark = false;
  function setNight(night: boolean) {
    dark = night;
    if (surfaces) surfaces.mist.value = night ? 0.085 : 0;
    glow.emissiveIntensity = night ? 2.8 : 0.22;
    halo.color.set(night ? 0xff9232 : 0xffffff);
    halo.opacity = night ? 0.82 : 0.35;
    pools.visible = night;
  }
  const shafts = new T.Group();
  scene.add(shafts);
  for (const x of [-3.5, 3.5])
    for (const z of [-8, 1, 8]) {
      const pool = new T.Mesh(poolShape, poolMaterial);
      pool.position.set(x, 0.045, z);
      pools.add(pool);
      if (halo instanceof T.SpriteMaterial) {
        const light = new T.Sprite(halo);
        light.position.set(x, 2.24, z);
        light.scale.setScalar(2.4);
        scene.add(light);
      } else lamps.push(new T.Vector3(x, 2.24, z));
      const shaft = new T.Mesh(
        new T.CylinderGeometry(0.17, 1.25, 2.28, 16, 1, true),
        beam,
      );
      shaft.position.set(x, 1.14, z);
      shafts.add(shaft);
    }
  if (kit) {
    scene.add(new T.Points(new T.BufferGeometry().setFromPoints(lamps), halo));
    kit.combine(pools);
    kit.combine(shafts);
  }
  const post = stops.find((p) => p.id === "rsvp")!;
  const flag = new T.Mesh(
    new T.BoxGeometry(0.16, 0.6, 0.1).translate(0, 0.3, 0),
    new T.MeshStandardMaterial({ color: "#ff4532" }),
  );
  flag.position.set(post.x + 1.46, 1.06, post.z);
  scene.add(flag);
  {
    const box = new T.Mesh(
      kit
        ? kit.beveled().scale(0.61, 0.78, 0.57)
        : new T.BoxGeometry(0.61, 0.78, 0.57),
      new T.MeshStandardMaterial({ color: "#528878" }),
    );
    box.position.set(post.x + 1.46, 0.6, post.z);
    box.castShadow = true;
    scene.add(box);
    roads.block(post.x + 1.46, post.z, 0.36);
  }
  const door = new T.PointLight(0xffb34d, 0, 4);
  door.position.set(0, 1.35, -7.85);
  scene.add(door);
  const flash = new T.PointLight(0xfffaff, 0, 5);
  flash.position.set(7, 2, -3);
  scene.add(flash);
  let last = "",
    flashTime = -5;
  function detail(
    tier: number,
    near: string | undefined,
    time: number,
    sent: boolean,
    reduced: boolean,
  ) {
    plaza.geometry = tier ? detailed : flat;
    plazaMaterial.displacementScale = tier ? 0.018 : 0;
    shafts.visible = tier > 0 && (!kit || dark);
    life?.update(tier, dark, reduced);
    if (kit) halo.visible = tier !== 2 || !kit.params.bloom;
    if (kit)
      for (const target of targets)
        if (target instanceof T.Sprite)
          target.visible = kit.params.camera === "Follow";
    foam.scale.setScalar(1 + 0.055 * Math.sin(time * 4));
    flag.rotation.z = near === "rsvp" || sent ? 0 : -1.5;
    door.intensity = near === "event" ? 7 : 0;
    if (near === "gallery" && last !== near) flashTime = time;
    flash.intensity = reduced
      ? 0
      : 30 * Math.max(0, 1 - (time - flashTime) * 5);
    last = near || "";
  }
  return {
    clock,
    vegetation,
    surfaces,
    setNight,
    guestView,
    targets,
    signs,
    detail,
    dispose() {
      vegetation?.dispose();
      life?.dispose();
      surfaces?.dispose();
      flat.dispose();
      detailed.dispose();
    },
  };
}
