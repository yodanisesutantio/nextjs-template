import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Look } from "@/core/lib/config";

export function hero(
  look: Look,
  material: T.Material,
  bride = false,
  couple = false,
) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group();
  root.add(body);
  body.add(head);
  head.position.y = 1.27;
  const parts: T.BufferGeometry[] = [];
  // Batch face, hair and clothes independently so expressions need no new textures.
  let region = 0;
  function add(
    g: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    rot = 0,
  ) {
    const tint = new T.Color(color),
      p = g.attributes.position;
    const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let i = 0; i < p.count; i++) {
      const v = 0.94 + 0.06 * g.attributes.normal.getY(i);
      colors.setXYZ(i, v * tint.r, v * tint.g, v * tint.b);
    }
    g.setAttribute(
      "region",
      new T.BufferAttribute(new Float32Array(p.count).fill(region), 1),
    );
    parts.push(g.setAttribute("color", colors).rotateZ(rot).translate(x, y, z));
  }
  function ball(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    r = 0,
  ) {
    add(new T.SphereGeometry(1, 12, 9).scale(w, h, d), c, x, y, z, r);
  }
  function line(c: string, p: number[][], r: number) {
    const curve = new T.CatmullRomCurve3(
      p.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    add(new T.TubeGeometry(curve, 10, r, 5, false), c, 0, 0, 0);
  }
  function finish(parent: T.Group, x = 0, y = 0, z = 0, cast = false) {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    for (const g of parts) g.dispose();
    parts.length = 0;
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const { skin, outfit, accessory, hair } = look,
    scarf = hair === "hijab",
    cap = scarf ? outfit : look.hairColor;
  const dark = "#34212a",
    cream = "#fff4db",
    shoe = "#653124",
    blush =
      "#" + new T.Color(skin).lerp(new T.Color("#ef6555"), 0.46).getHexString();
  function flower(x: number, y: number, z: number, r: number, c = cream) {
    for (let k = 0; k < 5; k++) {
      const a = k * 1.25664;
      ball(
        c,
        x + r * Math.cos(a),
        y + r * Math.sin(a),
        z,
        r * 0.76,
        r * 0.66,
        r * 0.43,
        a,
      );
    }
    ball("#ffc252", x, y, z + 0.02, r * 0.62);
  }
  const face = new T.SphereGeometry(1, 28, 20);
  const p = face.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setX(i, p.getX(i) * (1 + 0.19 * Math.min(p.getY(i) + 0.2, 0)));
  face.computeVertexNormals();
  add(face.scale(0.44, 0.435, 0.416), skin, 0, 0, 0);
  ball(skin, 0, -0.078, 0.414, 0.043, 0.033, 0.034);
  for (const side of [-1, 1]) {
    ball(skin, side * 0.424, -0.045, 0, 0.067, 0.086, 0.06);
    ball(blush, side * 0.448, -0.046, 0.036, 0.039, 0.051, 0.026);
    ball(blush, side * 0.253, -0.112, 0.319, 0.065, 0.032, 0.022);
    if (accessory === "glasses") {
      add(
        new T.TorusGeometry(0.129, 0.012, 6, 28),
        dark,
        side * 0.155,
        -0.009,
        0.458,
      );
      line(
        dark,
        [
          [side * 0.28, 0.005, 0.451],
          [side * 0.36, 0.025, 0.31],
          [side * 0.428, 0, 0.015],
        ],
        0.01,
      );
      line(
        cream,
        [
          [side * 0.2, 0.088, 0.47],
          [side * 0.225, 0.078, 0.47],
          [side * 0.24, 0.058, 0.47],
        ],
        0.007,
      );
    }
  }
  if (accessory === "glasses") ball(dark, 0, 0.008, 0.46, 0.035, 0.012, 0.012);
  finish(head, 0, 0, 0, true);
  for (const s of [-1, 1]) {
    const x = s * 0.157;
    ball("#fffaf1", x, 0, 0.382, 0.101, 0.115, 0.036);
    for (let i = 0; i < 4; i++)
      ball(
        ["#371d20", "#80472d", "#a1633e", "#241921"][i],
        x,
        -0.004,
        0.411 + i * 0.006,
        0.078 - i * 0.01,
        0.097 - i * 0.011,
        0.012,
      );
    ball("#ffffff", x - 0.026, 0.036, 0.445, 0.024);
    ball("#fff3c4", x + 0.025, -0.044, 0.444, 0.011);
    line(
      dark,
      [
        [x - s * 0.087, 0.047, 0.415],
        [x, 0.107, 0.408],
        [x + s * 0.098, 0.068, 0.398],
        [x + s * 0.119, 0.088, 0.385],
      ],
      0.012,
    );
  }
  const eyes = finish(head, 0, -0.012, 0);
  for (const s of [-1, 1]) {
    line(
      scarf ? dark : cap,
      [
        [s * 0.09, 0, 0.383],
        [s * 0.155, 0.022, 0.369],
        [s * 0.236, 0.008, 0.317],
      ],
      0.017,
    );
  }
  const brows = finish(head, 0, 0.139, 0);
  line(
    "#873d35",
    [
      [-0.089, 0.023, 0.373],
      [0, -0.011, 0.381],
      [0.089, 0.023, 0.373],
    ],
    0.014,
  );
  const smile = finish(head, 0, -0.17, 0.005);
  ball("#6b2826", 0, 0, 0, 0.041, 0.051, 0.015);
  const mouth = finish(head, 0, -0.166, 0.385);
  region = 1;
  const sheen =
    "#" + new T.Color(cap).lerp(new T.Color("#edba84"), 0.1).getHexString();
  ball(cap, 0, 0.105, -0.129, 0.474, 0.436, 0.415);
  if (scarf) {
    ball(cream, 0, 0.29, 0.118, 0.353, 0.124, 0.214);
    ball(cap, 0, 0.358, 0.084, 0.42, 0.193, 0.322);
    for (const s of [-1, 1]) {
      ball(cap, s * 0.396, 0.04, 0.086, 0.095, 0.381, 0.181, s * 0.18);
      for (let j = 0; j < 3; j++)
        ball(
          j === 1 ? sheen : cap,
          s * (0.3 + j * 0.036),
          -0.268,
          0.05,
          0.112,
          0.26,
          0.24,
          -s * 0.35,
        );
    }
  } else {
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.084,
        edge = Math.abs(j) / 4;
      ball(
        j % 3 ? cap : sheen,
        x,
        0.343 - 0.12 * edge ** 2,
        0.246 - 0.12 * edge,
        0.119,
        0.178,
        0.134,
        -0.62 + j * 0.115,
      );
    }
    for (let j = 0; j < 13; j++) {
      const a = j * 0.262;
      const len = hair === "long" ? 0.39 : 0.231;
      ball(
        j % 4 === 1 ? sheen : cap,
        0.379 * Math.cos(a),
        hair === "long" ? -0.132 : 0.013,
        -0.369 * Math.sin(a) - 0.051,
        0.108,
        len + 0.05 * Math.sin(j * 2),
        0.128,
        0.13 * Math.cos(a),
      );
    }
    if (hair === "bun") {
      ball(cap, 0, 0.475, -0.218, 0.249, 0.211, 0.231);
      for (let i = -2; i <= 2; i++)
        ball(
          i % 2 ? cap : sheen,
          i * 0.066,
          0.48,
          -0.238,
          0.098,
          0.201,
          0.213,
          i * 0.16,
        );
    }
    for (const s of [-1, 1])
      line(
        cap,
        [
          [s * 0.29, 0.31, 0.18],
          [s * 0.419, 0.15, 0.175],
          [s * 0.41, -0.049, 0.135],
        ],
        0.022,
      );
  }
  region = 0;
  if (accessory === "hat") {
    ball("#f7bd61", 0, 0.421, 0.02, 0.588, 0.061, 0.533);
    ball("#e59949", 0, 0.514, 0, 0.392, 0.185, 0.397);
    ball(shoe, 0, 0.46, 0, 0.407, 0.054, 0.411);
  }
  if (accessory === "flower") flower(0.32, 0.232, 0.314, 0.061);
  const locks = finish(head);
  if (bride) {
    const veil = new T.Mesh(
      new T.SphereGeometry(1, 18, 12, 0, Math.PI)
        .scale(0.48, 0.59, 0.24)
        .rotateY(Math.PI),
      new T.MeshStandardMaterial({
        color: 0xfff7ed,
        transparent: true,
        opacity: 0.38,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    veil.position.set(0, -0.165, -0.33);
    head.add(veil);
  }
  ball(skin, 0, 0.861, 0, 0.132, 0.174, 0.132);
  region = 2;
  add(
    new T.CylinderGeometry(0.252, 0.188, 0.347, 20).scale(1, 1, 0.82),
    outfit,
    0,
    0.702,
    0,
  );
  ball(outfit, 0, 0.818, 0, 0.267, 0.088, 0.192);
  ball(cream, 0, 0.836, 0.028, 0.204, 0.065, 0.183);
  for (const side of [-1, 1]) {
    ball(cream, side * 0.068, 0.808, 0.192, 0.074, 0.034, 0.021, side * 0.47);
    if (couple && !bride) {
      ball(dark, side * 0.042, 0.818, 0.221, 0.049, 0.033, 0.024, side * 0.35);
      ball(
        "#293d39",
        side * 0.102,
        0.702,
        0.151,
        0.048,
        0.131,
        0.035,
        -side * 0.45,
      );
    }
  }
  if (bride) {
    region = 3;
    for (let j = 0; j < 3; j++) {
      const r = 0.441 - j * 0.064;
      add(
        new T.CylinderGeometry(0.183, r, 0.419 - j * 0.096, 28),
        outfit,
        0,
        0.332 + j * 0.048,
        0,
      );
      add(
        new T.TorusGeometry(r, 0.018, 6, 28).rotateX(1.57),
        cream,
        0,
        0.123 + j * 0.096,
        0,
      );
    }
    flower(0, 0.54, 0.208, 0.042, "#ffa294");
  } else {
    ball("#473730", 0, 0.532, 0, 0.215, 0.045, 0.182);
    for (let j = 0; j < 3; j++) ball(cream, 0, 0.595 + 0.063 * j, 0.184, 0.015);
    if (couple) flower(0.14, 0.733, 0.192, 0.029, "#ffc493");
  }
  finish(body, 0, 0, 0, true);
  region = 0;
  const limbs = [-1, 1].map((s) => {
    ball(outfit, 0, -0.112, 0, 0.099, 0.163, 0.105, -s * 0.15);
    ball(cream, s * 0.018, -0.214, 0, 0.084, 0.034, 0.09);
    ball(skin, s * 0.024, -0.27, 0.025, 0.073, 0.103, 0.079);
    ball(skin, s * 0.019, -0.358, 0.049, 0.083, 0.083, 0.09);
    ball(skin, -s * 0.038, -0.337, 0.102, 0.038, 0.054, 0.035);
    if (bride && s === 1)
      for (let j = 0; j < 5; j++)
        flower(
          0.08 * Math.sin(j * 3),
          -0.221 + 0.08 * Math.cos(j * 3),
          0.142,
          0.043,
          j % 2 ? cream : "#ff988a",
        );
    const arm = finish(body, s * 0.256, 0.805, 0);
    ball("#463e39", 0, -0.183, 0, 0.109, 0.249, 0.116);
    ball(shoe, 0, -0.37, 0.044, 0.116, 0.091, 0.162);
    ball("#38232a", 0, -0.426, 0.044, 0.12, 0.035, 0.165);
    return { s, arm, leg: finish(body, s * 0.112, 0.466, 0) };
  });
  let previous = 0,
    turn = 0,
    heading = root.rotation.y,
    blinkAt = 2.7 + Math.random() * 2,
    again = false;
  return {
    root,
    animate(
      t: number,
      walking: boolean,
      wave: boolean,
      hop = 0,
      celebrate = false,
      attention = 0,
    ) {
      const dt = Math.min(0.1, t - previous);
      previous = t;
      const swing = walking ? Math.sin(t * 12) : 0;
      const diff = root.rotation.y - heading;
      heading = root.rotation.y;
      if (dt > 0)
        turn = T.MathUtils.clamp(
          turn * Math.exp(-dt * 6) + Math.sin(diff) * 0.2,
          -0.24,
          0.24,
        );
      body.position.y = 0.061 * Math.abs(swing) + 0.012 * Math.sin(t * 3) + hop;
      body.rotation.z =
        swing * 0.047 + (wave ? -0.072 : 0.017 * Math.sin(t * 1.4));
      body.scale.y = 1 + 0.064 * hop - 0.034 * Math.abs(swing);
      const reach =
        !walking && !wave && Math.cos(t * 0.51) < -0.965
          ? (-Math.cos(t * 0.51) - 0.965) / 0.035
          : 0;
      head.rotation.y =
        attention * 0.33 + (walking ? 0 : 0.17 * Math.sin(t * 1.33));
      head.rotation.x = -0.075 - 0.04 * Math.sin(t * 1.84);
      locks.rotation.y = -turn;
      locks.rotation.z = swing * 0.051;
      if (t > blinkAt + 0.18) {
        again = !again && Math.random() < 0.19;
        blinkAt = t + (again ? 0.11 : 2.4 + Math.random() * 3);
      }
      eyes.scale.y =
        wave && !celebrate
          ? 0.09
          : Math.max(0.055, Math.min(1, Math.abs(t - blinkAt) * 10));
      brows.position.y = 0.137 + (wave || celebrate ? 0.028 : 0);
      smile.visible = !celebrate;
      smile.scale.set(wave ? 1.18 : 1, wave ? 1.65 : 1, 1);
      mouth.visible = celebrate;
      for (const { s, arm, leg } of limbs) {
        leg.rotation.x = -s * swing * 0.69;
        arm.rotation.x =
          s * swing * 0.61 - (bride ? 0.34 : 0) - (s === 1 ? reach * 0.52 : 0);
        arm.rotation.z =
          s === 1 && wave
            ? 2 + 0.31 * Math.sin(t * 12)
            : s *
              (0.19 + 0.03 * Math.cos(t * 2) + (s === 1 ? reach * 2.25 : 0));
      }
    },
  };
}
