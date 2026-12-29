import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { branches, soilLayers } from "../core/town/detail/garden";
import { flowField } from "../core/town/detail/fountain";
import { hero } from "../core/town/detail/hero";
import { probes } from "../core/town/detail/bounce";
import { world } from "../data/site";

test("tree archetypes stay within geometry budgets and repeat from seed", () => {
  for (let species = 0; species < 4; species++)
    for (let variant = 0; variant < 3; variant++) {
      const { geometry, tips } = branches(species, variant);
      assert.ok(geometry.index!.count / 3 < 1500);
      assert.ok(tips.length >= 8 && tips.length * 6 < 800);
      assert.equal(
        geometry.attributes.color.count,
        geometry.attributes.position.count,
      );
      const copy = branches(species, variant);
      assert.deepEqual(tips, copy.tips);
      geometry.dispose();
      copy.geometry.dispose();
    }
});
test("flow slows at the rim and the soil layers carry varied material data", () => {
  const flow = flowField(32),
    soil = soilLayers(32);
  const pixels = flow.image.data!;
  assert.ok(pixels[(16 * 32 + 17) * 4 + 2] > pixels[(16 * 32 + 30) * 4 + 2]);
  assert.equal(soil.image.depth, 4);
  assert.equal(
    new Set(
      Array.from(
        { length: 4 },
        (_, i) => soil.image.data![i * 32 * 32 * 4 + 3],
      ),
    ).size,
    4,
  );
  flow.dispose();
  soil.dispose();
});
test("day and night probe grids have distinct sky and ground contributions", () => {
  const day = probes(false, "#bd5434"),
    night = probes(true, "#bd5434");
  assert.notDeepEqual(day.image.data, night.image.data);
  const mid = 4 * (8 * 17 + 8);
  assert.notEqual(day.image.data![mid], day.image.data![mid + 4 * 17 * 17]);
  day.dispose();
  night.dispose();
});
test("hero customizations animate with finite transforms and share the clothing material", () => {
  const material = new T.MeshStandardMaterial({ vertexColors: true });
  for (const hair of ["short", "long", "bun", "hijab"] as const) {
    const model = hero(
      {
        ...world.guest,
        hair,
        accessory:
          hair === "short" ? "hat" : hair === "long" ? "glasses" : "flower",
      },
      material,
      hair === "bun",
      hair === "bun",
    );
    model.animate(1, true, false);
    model.animate(1.1, false, true, 0.3, true);
    model.root.updateMatrixWorld();
    model.root.traverse((mesh) => {
      assert.ok(mesh.matrixWorld.elements.every(Number.isFinite));
      if (mesh instanceof T.Mesh) {
        mesh.geometry.dispose();
        if (mesh.material !== material) mesh.material.dispose();
      }
    });
  }
  material.dispose();
});
