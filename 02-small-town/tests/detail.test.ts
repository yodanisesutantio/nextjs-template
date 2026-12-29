import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { library, noise, beveled } from "../core/town/detail/materials";
import { streets } from "../core/town/routes";

test("periodic noise and packed paving heights wrap at negative tile boundaries", () => {
  for (const period of [4, 8, 16, 32, 64]) {
    const value = noise(0.125, 0.75, period);
    assert.equal(value, noise(-0.875, 1.75, period));
    assert.ok(value >= 0 && value <= 1);
  }
  const m = library(4);
  try {
    for (const surface of [
      m.wall,
      m.cobble,
      m.wood,
      m.dirt,
      m.stone,
      m.brick,
      m.grass,
      m.water,
      m.cloth,
      m.tile,
    ]) {
      assert.equal(surface.map!.colorSpace, T.SRGBColorSpace);
      assert.equal(surface.normalMap!.colorSpace, T.NoColorSpace);
      assert.equal(surface.aoMap!.colorSpace, T.NoColorSpace);
      assert.equal(surface.roughnessMap, surface.aoMap);
      assert.equal(surface.map!.anisotropy, 4);
    }
    const heights = new Set<number>();
    for (let i = 0; i < 128; i++) {
      const h = m.height("cobble", i / 128, 0.375);
      assert.equal(h, m.height("cobble", i / 128 - 1, 1.375));
      assert.ok(h >= 0 && h <= 1);
      heights.add(h);
    }
    assert.ok(heights.size > 10);
  } finally {
    m.dispose();
  }
});
test("beveled walls have baked vertex shading and the route grid honors terrain", () => {
  const wall = beveled(true);
  const tint = wall.getAttribute("color");
  assert.equal(tint.count, wall.getAttribute("position").count);
  assert.ok(new Set(tint.array).size > 1);
  wall.dispose();
  const roads = streets();
  roads.height = (x, z) => (x === 0 && z === 0 ? 0.25 : 0.02);
  assert.equal(roads.free(0, 0), false);
  const path = roads.route({ x: 0, z: 1 }, { x: 0, z: -1 });
  assert.ok(path.length && path.every((p) => roads.free(p.x, p.z)));
});
