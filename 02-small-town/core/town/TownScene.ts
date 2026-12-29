import { finish } from "./post";
import * as T from "three";
import type { Look } from "@/core/lib/config";
import { world } from "@/data/site";
import { places, type Place } from "@/data/chapters";
import { doll } from "./characters";
import { streets, distance, type Point } from "./routes";
import { scenery } from "./scenery";
export type Options = {
  look: Look;
  preview: boolean;
  paused: boolean;
  id: boolean;
  visited: string[];
  reduced: boolean;
  quality: string;
  celebrate: boolean;
};
export type Controls = { stick: Point; walk?: (place: Place) => void };
type Events = {
  near: (place?: Place) => void;
  arrive: (place: Place) => void;
  fail: () => void;
  cue: (type: string) => void;
};
function release(root: T.Object3D, materials = true) {
  root.traverse((mesh) => {
    if (mesh instanceof T.InstancedMesh) mesh.dispose();
    if (
      mesh instanceof T.Mesh ||
      mesh instanceof T.Sprite ||
      mesh instanceof T.Points
    ) {
      mesh.geometry.dispose();
      if (materials) {
        mesh.material.normalMap?.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
    }
  });
}
export function mount(
  canvas: HTMLCanvasElement,
  playerDot: HTMLElement,
  label: HTMLElement,
  controls: Controls,
  events: Events,
  initial: Options,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const camera = new T.PerspectiveCamera(43, 1, 0.1, 80),
    scene = new T.Scene();
  const roads = streets(),
    town = scenery(scene, roads, renderer.capabilities.getMaxAnisotropy());
  const dusk = world.timeOfDay === "dusk",
    day = world.timeOfDay === "day";
  const horizon = dusk ? "#81799b" : day ? "#cde8ed" : "#ffddaf";
  scene.background = new T.Color(horizon);
  scene.fog = new T.Fog(horizon, 21, 42);
  scene.add(
    new T.HemisphereLight(
      dusk ? "#999bef" : "#fffbf0",
      "#ffc599",
      dusk ? 1.1 : 1.8,
    ),
  );
  const sun = new T.DirectionalLight(
    day ? "#fff8dd" : "#ffd397",
    dusk ? 0.75 : 3.1,
  );
  sun.position.set(-12, day ? 26 : 15, 10);
  scene.add(sun);
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
    near: 0.5,
    far: 55,
  });
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.00035;
  sun.castShadow = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const cloth = new T.MeshStandardMaterial({ vertexColors: true });
  const start = { x: 0, z: 7.8 };
  let player = doll(initial.look, cloth);
  const preview = new T.Scene();
  preview.add(new T.HemisphereLight(0xfffaff, 0xffdcc6, 2.1), sun.clone());
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.47, 20),
    new T.MeshBasicMaterial({
      color: 0x422012,
      transparent: true,
      opacity: 0.24,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.046;
  scene.add(shadow);
  const locals = [
    [-8.35, 5],
    [-5.65, 5],
    [-1.38, -7],
    [1.38, -7],
    [-4, 4],
    [4, -3],
  ].map(([x, z], i) => {
    const bride = i % 2 === 0;
    const npc = doll(
      {
        ...world.guest,
        hair: bride ? "bun" : "short",
        accessory: bride ? "flower" : "none",
        outfit:
          i >= 4
            ? "#ec9464"
            : bride
              ? world.couple.brideOutfit
              : world.couple.groomOutfit,
      },
      cloth,
      bride && i < 4,
    );
    npc.root.position.set(x, 0, z);
    const shade = shadow.clone();
    shade.position.set(x, 0.046, z);
    scene.add(npc.root, shade);
    return { npc, x, z, shade };
  });
  const marker = new T.Mesh(
    new T.RingGeometry(0.22, 0.33, 20),
    new T.MeshBasicMaterial({ color: 0xff6742 }),
  );
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);
  const dust = new T.BufferGeometry(),
    coords = new T.BufferAttribute(new Float32Array(360 * 3), 3);
  dust.setAttribute("position", coords);
  const pollen = new T.Points(
    dust,
    new T.PointsMaterial({ color: 0xfff4b2, size: 0.065 }),
  );
  pollen.frustumCulled = false;
  scene.add(pollen);
  let config = initial,
    tier = 1,
    scale = 1,
    frames = 0,
    elapsed = 0,
    angle = 0,
    zoom = 1,
    hop = 0,
    active = false;
  let path: Point[] = [],
    goal: Place | undefined,
    near: Place | undefined;
  const keys = new Set<string>(),
    pointer = new T.Vector2(),
    ray = new T.Raycaster();
  let drag: { x: number; y: number; a: number; id: number } | undefined;
  function stop() {
    keys.clear();
    drag = undefined;
    controls.stick = { x: 0, z: 0 };
    path = [];
    goal = undefined;
  }
  let dirty = true;
  function resize() {
    dirty = true;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, [1.25, 1.5, 2][tier]) * scale;
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (
      renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  let post: ReturnType<typeof finish> | undefined;
  function quality(level: number) {
    post?.dispose();
    post =
      level === 2 && renderer.extensions.has("EXT_color_buffer_float")
        ? finish(renderer, camera)
        : undefined;
    tier = level;
    frames = elapsed = 0;
    scale = 1;
    renderer.shadowMap.enabled = tier > 0;
    sun.shadow.mapSize.setScalar(512 << tier);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    scene.traverse((o) => {
      if (o instanceof T.Mesh) o.material.needsUpdate = true;
    });
    resize();
  }
  function update(next: Options) {
    if (!active || config.quality !== next.quality) {
      const auto =
        navigator.hardwareConcurrency <= 4
          ? 0
          : matchMedia("(pointer:coarse)").matches || innerWidth < 768
            ? 1
            : 2;
      quality(next.quality === "auto" ? auto : Number(next.quality));
    }
    if (next.look !== config.look) {
      player.root.removeFromParent();
      release(player.root, false);
      player = doll(next.look, cloth);
    }
    if (
      !active ||
      config.preview !== next.preview ||
      next.look !== config.look
    ) {
      if (next.preview) {
        preview.add(player.root);
        player.root.position.set(0, 0, 0);
        player.root.rotation.y = 0.18;
      } else {
        scene.add(player.root);
        player.root.position.set(start.x, 0, start.z);
        player.root.rotation.y = Math.PI;
      }
    }
    if (!active || config.id !== next.id || config.visited !== next.visited)
      town.signs.forEach((draw) => draw(next.id, next.visited));
    if (next.visited.length > config.visited.length) hop = 0.55;
    if (next.paused || next.preview) stop();
    config = next;
    active = true;
    resize();
  }
  update(initial);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const paused = () => config.paused || config.preview;
  const abort = new AbortController(),
    opts = { signal: abort.signal };
  controls.walk = (p) => {
    path = roads.route(player.root.position, p);
    goal = p;
  };
  window.addEventListener("blur", stop, opts);
  window.addEventListener(
    "keydown",
    (e) => {
      if (paused() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (near && (e.key === "Enter" || e.code === "KeyE")) {
        if (
          e.key === "Enter" &&
          e.target instanceof Element &&
          e.target.matches(
            "button:focus-visible, a, input, textarea, select, [contenteditable]",
          )
        )
          return;
        e.preventDefault();
        if (!e.repeat) events.arrive(near);
        return;
      }
      if (/^(Arrow(Up|Left|Right|Down)|Key[WASD])$/.test(e.code)) {
        if (!e.repeat) canvas.focus({ preventScroll: true });
        keys.add(e.code);
        e.preventDefault();
      }
    },
    opts,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (paused()) return;
      drag = { x: e.clientX, y: e.clientY, a: angle, id: e.pointerId };
      canvas.setPointerCapture(e.pointerId);
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (drag?.id === e.pointerId)
        angle = T.MathUtils.clamp(
          drag.a + (drag.x - e.clientX) * 0.005,
          -0.68,
          0.68,
        );
    },
    opts,
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (!drag || paused()) return;
      const tap = Math.hypot(drag.x - e.clientX, drag.y - e.clientY) < 8;
      drag = undefined;
      if (!tap) return;
      pointer.set(
        (2 * e.clientX) / canvas.clientWidth - 1,
        1 - (2 * e.clientY) / canvas.clientHeight,
      );
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(town.targets, false)[0];
      if (hit) {
        controls.walk?.(hit.object.userData.place);
        return;
      }
      const point = ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0)),
        new T.Vector3(),
      );
      if (point) {
        goal = undefined;
        path = roads.route(player.root.position, point);
      }
    },
    opts,
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!paused())
        zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.001, 0.74, 1.5);
    },
    opts,
  );
  canvas.addEventListener("webglcontextlost", events.fail, opts);
  const down = (key: string, arrow: string) =>
    Number(keys.has("Key" + key) || keys.has("Arrow" + arrow));
  let stride = 0;
  function move(dt: number) {
    const pos = player.root.position;
    const x = down("D", "Right") - down("A", "Left") + controls.stick.x,
      z = down("S", "Down") - down("W", "Up") + controls.stick.z;
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    let dx = x * cos + z * sin,
      dz = z * cos - x * sin;
    if (x || z) {
      path = [];
      goal = undefined;
    } else if (path.length) {
      dx = path[0].x - pos.x;
      dz = path[0].z - pos.z;
    }
    const len = Math.hypot(dx, dz),
      step = Math.min(path.length ? len : 1, dt * 4.7);
    if (len) {
      player.root.rotation.y = Math.atan2(dx, dz);
      dx *= step / len;
      dz *= step / len;
      if (path.length || roads.free(pos.x + dx, pos.z + dz)) {
        pos.x += dx;
        pos.z += dz;
      } else if (roads.free(pos.x + dx, pos.z)) pos.x += dx;
      else if (roads.free(pos.x, pos.z + dz)) pos.z += dz;
      stride += step;
      if (stride > 1.5) {
        stride = 0;
        events.cue("step");
      }
    }
    if (path.length && distance(path[0], pos) < 0.02) path.shift();

    const next = places.find((p) => distance(pos, p) < 1.7);
    if (next !== near) {
      near = next;
      events.near(next);
    }
    if (goal && !path.length) {
      if (goal === near) events.arrive(goal);
      goal = undefined;
    }
    marker.visible = !!path.length;
    if (path.length) {
      const target = path[path.length - 1];
      marker.position.set(target.x, 0.06, target.z);
    }
    playerDot.style.left = 50 + pos.x * 3.68 + "%";
    playerDot.style.top = 50 + pos.z * 3.38 + "%";
    playerDot.style.transform =
      "translate(-50%,-50%) rotate(" +
      (-player.root.rotation.y + Math.PI) +
      "rad)";
    return len > 0;
  }
  const focus = new T.Vector3(start.x, 0, start.z - 1.6);
  let frame = 0,
    last = performance.now(),
    t = 0;
  function render(now: number) {
    const delta = (now - last) / 1000,
      dt = Math.min(0.12, delta);
    last = now;
    if (config.paused && !config.celebrate && !dirty) {
      frame = requestAnimationFrame(render);
      return;
    }
    dirty = false;
    const pos = player.root.position;
    if ((!config.paused || config.celebrate) && !config.reduced) t += dt;
    if (config.preview) {
      camera.position.set(0, 1.25, 3.1);
      camera.lookAt(0, 0.91, 0);
      player.animate(t, false, false);
      renderer.render(preview, camera);
    } else {
      const walking = !paused() && move(dt);
      if (!paused()) hop = Math.max(0, hop - dt);
      player.animate(
        t,
        walking,
        !!near && hop > 0,
        config.reduced ? 0 : Math.sin((hop / 0.55) * Math.PI) * 0.45,
      );
      shadow.position.set(pos.x, 0.046, pos.z);
      town.clock.value = t;
      town.detail(
        tier,
        near?.id,
        t,
        config.visited.includes("rsvp"),
        config.reduced,
      );
      locals.forEach(({ npc, x, z, shade }, i) => {
        if (i >= 4) {
          npc.root.position.set(
            x + 1.3 * Math.cos(t),
            0,
            z + 0.67 * Math.sin(t),
          );
          npc.root.rotation.y = -t;
          shade.position.set(npc.root.position.x, 0.046, npc.root.position.z);
        }
        const wave = distance(pos, npc.root.position) < 3;
        if (i < 4)
          npc.root.rotation.y = wave ? Math.atan2(pos.x - x, pos.z - z) : 0;
        npc.animate(t, i >= 4, wave);
      });
      const target = pos.clone();
      target.z -= camera.aspect < 0.8 ? 2.35 : 1.25;
      if (walking && !config.reduced) {
        target.x += 0.64 * Math.sin(player.root.rotation.y);
        target.z += 0.64 * Math.cos(player.root.rotation.y);
      }
      focus.lerp(target, config.reduced ? 1 : 1 - Math.exp(-dt * 7));
      const radius = zoom * (camera.aspect < 0.8 ? 14 : 10);
      camera.position.set(
        focus.x + radius * Math.sin(angle),
        radius * 0.91,
        focus.z + radius * Math.cos(angle),
      );
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      town.guestView.value.copy(pos);
      town.guestView.value.y += 0.94;
      town.guestView.value.applyMatrix4(camera.matrixWorldInverse);
      const projected = pos
        .clone()
        .add(new T.Vector3(0, 2.1, 0))
        .project(camera);
      label.style.left = 50 * (1 + projected.x) + "%";
      label.style.top = 50 * (1 - projected.y) + "%";
      const count = config.reduced ? 0 : config.celebrate ? 360 : 24 << tier;
      dust.setDrawRange(0, count);
      pollen.material.size = config.celebrate ? 0.19 : 0.07;
      pollen.material.color.set(config.celebrate ? "#ffafb5" : "#ffef9b");
      for (let i = 0; i < count; i++)
        coords.setXYZ(
          i,
          Math.sin(i * 91) * 10 + Math.sin(t + i),
          8 - ((i * 4.71 + t * (config.celebrate ? 2 : 0.42)) % 8),
          Math.cos(i * 55) * 11,
        );
      coords.needsUpdate = true;
      renderer.info.reset();
      renderer.info.autoReset = false;
      if (post) post.render(scene);
      else renderer.render(scene, camera);
      if (process.env.NODE_ENV === "development") {
        canvas.dataset.calls = String(renderer.info.render.calls);
        canvas.dataset.triangles = String(renderer.info.render.triangles);
      }
      if (
        !paused() &&
        config.quality === "auto" &&
        delta < 1 &&
        !document.hidden
      ) {
        elapsed += delta;
        frames++;
        if (elapsed > 4) {
          const fps = frames / elapsed;
          frames = elapsed = 0;
          if (fps < 26) {
            if (scale > 0.7) {
              scale *= 0.8;
              resize();
            } else if (tier) quality(tier - 1);
            else if (fps < 8 && !goal) {
              events.fail();
              return;
            }
          }
        }
      }
    }
    frame = requestAnimationFrame(render);
  }
  frame = requestAnimationFrame(render);
  return {
    update,
    dispose() {
      cancelAnimationFrame(frame);
      abort.abort();
      observer.disconnect();
      controls.walk = undefined;
      post?.dispose();
      town.dispose();
      release(scene);
      release(preview);
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
