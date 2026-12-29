import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Look } from "@/core/lib/config";

export function doll(look: Look, material: T.Material, dress = false) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const parts: T.BufferGeometry[] = [];
  function ball(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    const geo = new T.SphereGeometry(1, 12, 9)
      .scale(w, h, d)
      .translate(x, y, z);
    const color = new T.Color(c),
      a = geo.attributes.position;
    const colors = new T.BufferAttribute(new Float32Array(a.count * 3), 3);
    for (let i = 0; i < a.count; i++)
      colors.setXYZ(i, color.r, color.g, color.b);
    parts.push(geo.setAttribute("color", colors));
  }
  function attach(x = 0, y = 0) {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    body.add(mesh);
    parts.splice(0).forEach((g) => g.dispose());
    return mesh;
  }
  const { skin, outfit, accessory, hair } = look;
  const scarf = hair === "hijab",
    cap = scarf ? outfit : look.hairColor;
  ball(outfit, 0, 0.58, 0, 0.29, 0.36, 0.23);
  if (dress) ball(outfit, 0, 0.33, 0, 0.44, 0.32, 0.41);
  ball("#fff6de", 0, 0.85, 0.08, 0.22, 0.07, 0.15);
  ball(skin, 0, 1.2, 0, 0.46, 0.44, 0.43);
  ball(cap, 0, 1.4, -0.055, 0.49, 0.34, 0.46);
  ball(cap, 0, 1.22, -0.16, 0.49, 0.46, 0.36);
  if (hair === "bun") ball(cap, 0, 1.71, -0.16, 0.22);
  for (const s of [-1, 1]) {
    ball(
      cap,
      s * 0.395,
      1.23,
      -0.01,
      0.1,
      hair === "long" || scarf ? 0.49 : 0.22,
      0.26,
    );
    if (hair === "long" || scarf)
      ball(cap, s * 0.28, 0.98, -0.18, 0.21, 0.43, 0.26);
    if (!scarf) ball(cap, s * 0.19, 1.49, 0.29, 0.24, 0.14, 0.12);
    ball("#382120", s * 0.17, 1.18, 0.399, 0.036, 0.055, 0.027);
    ball("#ed8e79", s * 0.26, 1.09, 0.34, 0.064, 0.034, 0.03);
    if (accessory === "glasses")
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI) / 10;
        ball(
          "#543729",
          s * 0.16 + Math.cos(a) * 0.126,
          1.18 + 0.126 * Math.sin(a),
          0.429,
          0.024,
        );
      }
  }
  if (accessory === "glasses") ball("#543729", 0, 1.19, 0.43, 0.05, 0.02, 0.02);
  if (accessory === "hat") {
    ball("#ffc66b", 0, 1.57, 0, 0.61, 0.065, 0.57);
    ball("#df9552", 0, 1.66, 0, 0.41, 0.23, 0.4);
  }
  if (accessory === "flower") {
    for (let i = 0; i < 5; i++)
      ball(
        "#fff7de",
        0.32 + 0.092 * Math.sin(i * 1.257),
        1.49 + 0.092 * Math.cos(i * 1.257),
        0.36,
        0.068,
      );
    ball("#ffac32", 0.32, 1.49, 0.406, 0.065);
  }
  attach();
  const limbs = [-1, 1].map((s) => {
    ball(outfit, 0, -0.12, 0, 0.092, 0.2, 0.11);
    ball(skin, 0, -0.29, 0, 0.09);
    const arm = attach(0.29 * s, 0.77);
    ball("#554335", 0, -0.095, 0, 0.102, 0.18, 0.105);
    ball("#723b22", 0, -0.23, 0.036, 0.12, 0.09, 0.15);
    return { s, arm, leg: attach(0.13 * s, 0.33) };
  });
  return {
    root,
    animate(t: number, walking: boolean, wave: boolean, hop = 0) {
      const swing = walking ? Math.sin(t * 12) : 0;
      body.position.y = Math.abs(swing) * 0.07 + 0.012 * Math.sin(t * 3) + hop;
      limbs.forEach(({ s, arm, leg }) => {
        arm.rotation.x = s * swing * 0.68;
        leg.rotation.x = -s * swing * 0.8;
        arm.rotation.z =
          s === 1 && wave ? 2 + 0.35 * Math.sin(t * 13) : s * 0.16;
      });
    },
  };
}
