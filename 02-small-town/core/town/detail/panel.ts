import * as T from "three";
import type { Settings } from "./sky";
import type { library } from "./materials";

export function panel(
  canvas: HTMLCanvasElement,
  scene: T.Scene,
  m: ReturnType<typeof library>,
  params: Settings,
  change: () => void,
) {
  if (
    process.env.NODE_ENV !== "development" ||
    new URLSearchParams(location.search).get("debug") !== "town"
  )
    return;
  const root = document.createElement("details");
  root.style.cssText =
    "position:fixed;left:8px;top:80px;z-index:200;background:#182034ee;color:white;padding:10px;font:12px system-ui;max-height:70vh;overflow:auto";
  root.innerHTML = "<summary>Town lighting</summary>";
  document.body.appendChild(root);
  function row(key: string, field: HTMLElement) {
    const label = document.createElement("label");
    label.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:8px;margin:5px";
    label.append(key, field);
    root.append(label);
  }
  for (const key of ["camera", "preset"] as const) {
    const select = document.createElement("select");
    for (const name of key === "camera"
      ? ["Follow", "Gate", "Plaza", "Chapel", "Samples"]
      : ["Auto", "Day", "Golden", "Dusk"])
      select.add(new Option(name, name));
    select.onchange = () => {
      params[key] = select.value;
      change();
    };
    row(key, select);
  }
  for (const key of [
    "sun",
    "exposure",
    "fog",
    "shafts",
    "ao",
    "bloom",
  ] as const) {
    const field = document.createElement("input");
    Object.assign(field, {
      type: "range",
      min: key === "sun" ? -3.14 : 0,
      max: key === "fog" ? 0.09 : key === "sun" ? 3.14 : 2,
      step: 0.001,
      value: params[key],
    });
    field.oninput = () => {
      params[key] = Number(field.value);
      field.title = field.value;
      change();
    };
    row(key, field);
  }
  for (const key of ["relief", "shadows"] as const) {
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = params[key];
    check.onchange = () => {
      params[key] = check.checked;
      change();
    };
    row(key, check);
  }
  const grey = new T.MeshStandardMaterial({ color: 0xaaaaaa });
  const saved = new Map<T.Mesh, T.Material>();
  const greybox = document.createElement("input");
  greybox.type = "checkbox";
  greybox.onchange = () => {
    if (greybox.checked) {
      scene.traverse((item) => {
        if (
          item instanceof T.Mesh &&
          item.material instanceof T.MeshStandardMaterial
        ) {
          saved.set(item, item.material);
          item.material = grey;
        }
      });
    } else {
      for (const [mesh, material] of saved) mesh.material = material;
      saved.clear();
    }
    change();
  };
  row("greybox", greybox);
  const stats = document.createElement("output");
  root.append(stats);
  const samples = new T.Group(),
    sphere = new T.SphereGeometry(0.45, 32, 20),
    box = new T.BoxGeometry(1, 1, 0.15);
  for (const g of [sphere, box])
    g.setAttribute(
      "color",
      new T.BufferAttribute(
        new Float32Array(g.attributes.position.count * 3).fill(1),
        3,
      ),
    );
  [
    m.cobble,
    m.dirt,
    m.grass,
    m.wood,
    m.tile,
    m.wall,
    m.stone,
    m.brick,
    m.cloth,
    m.water,
  ].forEach((mat, i) => {
    for (const geometry of [sphere, box]) {
      const mesh = new T.Mesh(geometry, mat);
      mesh.position.set(
        1.2 * ((i % 5) - 2),
        10 - Math.floor(i / 5) * 2.4 + (geometry === box ? 1.08 : 0),
        0,
      );
      samples.add(mesh);
    }
  });
  scene.add(samples);
  let last = performance.now(),
    frames = 0;
  return {
    frame(camera: T.PerspectiveCamera, tier: number) {
      samples.visible = params.camera === "Samples";
      switch (params.camera) {
        case "Gate":
          camera.position.set(0, 6, 18);
          camera.lookAt(0, 1, 9);
          break;
        case "Plaza":
          camera.position.set(4, 3, 5);
          camera.lookAt(0, 1, 0);
          break;
        case "Chapel":
          camera.position.set(1.65, 3.2, -1.85);
          camera.lookAt(0, 2, -9);
          break;
        case "Samples":
          camera.position.set(0, 9.3, Math.max(7, 8 / camera.aspect));
          camera.lookAt(0, 9.3, 0);
          break;
      }
      frames++;
      const now = performance.now();
      if (now - last > 1000) {
        stats.textContent = `Tier ${tier} · ${Math.round((frames * 1000) / (now - last))} fps · ${canvas.dataset.calls} calls · ${canvas.dataset.triangles} tris · ${Math.round(m.ms)} ms textures`;
        last = now;
        frames = 0;
      }
    },
    dispose() {
      for (const [mesh, material] of saved) mesh.material = material;
      grey.dispose();
      root.remove();
    },
  };
}
