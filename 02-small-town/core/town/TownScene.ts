import type { Detailed } from "./detail";
import { finish } from "./post";
import * as T from "three";

import { world } from "@/data/site";

import { doll } from "./characters";
import { streets, distance } from "./routes";
import { scenery, accent } from "./scenery";
import {
  navigation,
  start,
  type Options,
  type Events,
  type Controls,
} from "./navigation";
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
  kit?: Detailed,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  if (kit)
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      if (process.env.NODE_ENV === "development")
        console.error(
          gl.getProgramInfoLog(program),
          gl.getShaderInfoLog(vertex),
          gl.getShaderInfoLog(fragment),
        );
      queueMicrotask(events.fail);
    };
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const camera = new T.PerspectiveCamera(43, 1, 0.1, 80),
    scene = new T.Scene();
  const roads = streets(),
    town = scenery(scene, roads, renderer.capabilities.getMaxAnisotropy(), kit);
  const horizon = new T.Color();
  const haze = new T.Fog(0xffffff, 21, 42);
  scene.background = horizon;
  scene.fog = haze;
  const sky = new T.HemisphereLight();
  const sun = new T.DirectionalLight();
  const lantern = new T.PointLight(0xffc37a, 0, 4.2);
  scene.add(sky, sun, lantern);

  const env = kit?.environment(renderer, scene, sun, sky, kit.params);
  let dark = false;
  function lighting(night: boolean) {
    const preset = kit?.params.preset ?? "Auto";
    if (preset !== "Auto") night = preset === "Dusk";
    dark = night;
    const day =
      preset === "Day" || (preset === "Auto" && world.timeOfDay === "day");
    horizon.set(night ? "#1c2855" : day ? "#cde8ed" : "#ffddaf");
    haze.color.copy(horizon);
    sky.color.set(night ? "#849fff" : "#fffbf0");
    sky.groundColor.set(night ? "#635691" : "#ffc599");
    sky.intensity = night ? 0.84 : 1.8;
    sun.color.set(night ? "#9cbfff" : day ? "#fff8dd" : "#ffd397");
    sun.intensity = night ? 0.94 : 3.1;
    sun.position.set(night ? 12 : -12, night ? 19 : day ? 26 : 15, 10);
    renderer.toneMappingExposure = night ? 0.88 : 1;
    lantern.intensity = night ? 5 : 0;
    env?.apply(night, day);
    indirect?.set(night);
    town.setNight(night);
  }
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
  const cloth = kit
    ? new T.MeshPhysicalMaterial({
        vertexColors: true,
        sheen: 0.18,
        sheenColor: 0xffe2d6,
      })
    : new T.MeshStandardMaterial({ vertexColors: true });

  const guestModel = kit?.hero ?? doll;
  let player = guestModel(initial.look, cloth);
  const preview = new T.Scene();
  const portraitLight = new T.DirectionalLight(0xffd397, 3.1);
  portraitLight.position.set(-12, 15, 10);
  preview.add(new T.HemisphereLight(0xfffaff, 0xffdcc6, 2.1), portraitLight);
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.47, 20),
    new T.MeshBasicMaterial({
      map: kit?.softSpot() ?? null,
      color: 0x422012,
      transparent: true,
      opacity: 0.24,
    }),
  );
  if (kit) {
    shadow.scale.setScalar(1.45);
    shadow.material.opacity = 0.55;
  }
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
    const npc = (i < 4 && kit ? kit.hero : doll)(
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
      true,
    );
    npc.root.position.set(x, 0, z);
    const shade = shadow.clone();
    shade.position.set(x, 0.046, z);
    if (kit && i >= 4)
      npc.root.traverse((o) => {
        if (o instanceof T.Mesh)
          o.geometry.setAttribute(
            "region",
            new T.BufferAttribute(
              new Float32Array(o.geometry.attributes.position.count),
              1,
            ),
          );
      });
    if (kit && i >= 4)
      npc.root.children[0].children.forEach((part, i) => {
        if (i > 0) part.castShadow = false;
      });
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
  if (kit) {
    pollen.material.map = kit.softSpot();
    pollen.material.transparent = true;
    pollen.material.depthWrite = false;
    pollen.material.blending = T.AdditiveBlending;
    pollen.material.onBeforeCompile = (s) => {
      s.uniforms.time = town.clock;
      s.vertexShader =
        "uniform float time;varying float blink;\n" +
        s.vertexShader.replace(
          "gl_PointSize = size;",
          `blink=.65+.35*sin(time*2.+float(gl_VertexID)*4.1);
 gl_PointSize=size*(1.2+blink);`,
        );
      s.fragmentShader =
        "varying float blink;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          "outgoingLight*=blink*2.6;\n#include <opaque_fragment>",
        );
    };
  }
  pollen.frustumCulled = false;
  scene.add(pollen);
  let config = initial,
    tier = 1,
    scale = 1,
    frames = 0,
    elapsed = 0,
    angle = controls.resume?.angle ?? 0,
    zoom = controls.resume?.zoom ?? 1,
    hop = 0,
    active = false;
  const pointer = new T.Vector2(),
    ray = new T.Raycaster();
  let drag: { x: number; y: number; a: number; id: number } | undefined;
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
  function quality(level: number, adaptive = false) {
    post?.dispose();
    post =
      level === 2 && renderer.extensions.has("EXT_color_buffer_float")
        ? kit
          ? kit.finish(renderer, camera, kit.params)
          : finish(renderer, camera)
        : undefined;
    tier = kit && level === 2 && !post ? 1 : level;
    frames = elapsed = 0;
    if (!adaptive) scale = 1;
    renderer.shadowMap.enabled = !!kit || tier > 0;
    sun.shadow.mapSize.setScalar(512 << tier);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    scene.traverse((o) => {
      if (o instanceof T.Mesh) o.material.needsUpdate = true;
    });
    resize();
  }
  function update(next: Options) {
    if (!active || config.night !== next.night) lighting(next.night);
    if (!active || config.quality !== next.quality) {
      if (active && kit) {
        kit.params.bloom = 0.22;
        kit.params.particles = 1;
        kit.params.ssgi = kit.desktopGI;
      }
      const auto =
        navigator.hardwareConcurrency <= 4 ||
        (kit &&
          ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ??
            8) < 4) ||
        (kit && renderer.capabilities.maxTextureSize < 4096)
          ? 0
          : matchMedia("(pointer:coarse)").matches ||
              innerWidth < 768 ||
              (kit && devicePixelRatio > 2)
            ? 1
            : 2;
      quality(next.quality === "auto" ? auto : Number(next.quality));
    }
    if (next.look !== config.look) {
      player.root.removeFromParent();
      release(player.root, false);
      player = guestModel(next.look, cloth);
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
    if (next.paused || next.preview) {
      drag = undefined;
      nav.stop();
    }
    config = next;
    active = true;
    resize();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const paused = () => config.paused || config.preview;
  const abort = new AbortController(),
    opts = { signal: abort.signal };
  const nav = navigation(
    canvas,
    playerDot,
    controls,
    events,
    roads,
    paused,
    abort.signal,
  );
  const panel =
    kit && town.surfaces
      ? kit.panel(canvas, scene, town.surfaces, kit.params, () => {
          lighting(config.night);
          dirty = true;
        })
      : undefined;
  const target = new T.Vector3(),
    projected = new T.Vector3(),
    offset = new T.Vector3(0, 2.1, 0);
  function floor(x: number, z: number) {
    if (!kit) return 0;
    if (Math.max(Math.abs(x), Math.abs(z)) <= 5.5)
      return 0.018 + (tier ? roads.height(x, z) : 0);
    return 0.01;
  }
  const indirect = kit?.bounce(scene, cloth, accent, town.clock);
  update(initial);
  window.addEventListener(
    "blur",
    () => {
      drag = undefined;
    },
    opts,
  );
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
        nav.goTo(point);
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
  const focus = new T.Vector3(
    controls.resume?.focusX ?? start.x,
    0,
    controls.resume?.focusZ ?? start.z - 1.6,
  );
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
      const walking = !paused() && nav.move(dt, angle);
      const { near, target: destination } = nav;
      pos.set(nav.pos.x, floor(nav.pos.x, nav.pos.z), nav.pos.z);
      player.root.rotation.y = nav.heading;
      lantern.position.set(pos.x - 0.5, 2.3, pos.z + 1.1);
      marker.visible = !!destination;
      if (destination) marker.position.set(destination.x, 0.06, destination.z);
      if (!paused()) hop = Math.max(0, hop - dt);
      player.animate(
        t,
        walking,
        !!near && hop > 0,
        config.reduced ? 0 : Math.sin((hop / 0.55) * Math.PI) * 0.45,
        config.celebrate,
        near && !walking
          ? Math.sin(Math.atan2(near.x - pos.x, near.z - pos.z) - nav.heading)
          : 0,
      );
      shadow.position.set(pos.x, 0.046, pos.z);
      town.clock.value = t;
      town.vegetation?.update(pos, sun.position, tier, config.reduced, walking);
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
        if (kit)
          npc.root.position.y = floor(npc.root.position.x, npc.root.position.z);
        const wave = distance(pos, npc.root.position) < 3;
        if (i < 4)
          npc.root.rotation.y = wave ? Math.atan2(pos.x - x, pos.z - z) : 0;
        npc.animate(t, i >= 4, wave);
      });
      target.copy(pos);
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
      panel?.frame(camera, tier);
      camera.updateMatrixWorld();
      town.guestView.value.copy(pos);
      town.guestView.value.y += 0.94;
      town.guestView.value.applyMatrix4(camera.matrixWorldInverse);
      projected.copy(pos).add(offset).project(camera);
      label.style.left = 50 * (1 + projected.x) + "%";
      label.style.top = 50 * (1 - projected.y) + "%";
      const count = config.reduced
        ? 0
        : (config.celebrate ? 360 : 24 << tier) * (kit?.params.particles ?? 1);
      dust.setDrawRange(0, count);
      pollen.material.size = config.celebrate ? 0.19 : dark ? 0.11 : 0.07;
      pollen.material.color.set(
        config.celebrate ? "#ffafb5" : dark ? "#ffe867" : "#ffef9b",
      );
      for (let i = 0; i < count; i++)
        coords.setXYZ(
          i,
          Math.sin(i * 91) * 10 + Math.sin(t + i),
          dark && !config.celebrate
            ? 1.4 + Math.sin(i * 2.7 + t * 0.7)
            : 8 - ((i * 4.71 + t * (config.celebrate ? 2 : 0.42)) % 8),
          Math.cos(i * 55) * 11,
        );
      coords.needsUpdate = true;
      renderer.info.reset();
      renderer.info.autoReset = false;
      if (post) post.render(scene);
      else renderer.render(scene, camera);
      if (process.env.NODE_ENV === "development") {
        if (town.surfaces)
          canvas.dataset.bake = String(Math.round(town.surfaces.ms));
        canvas.dataset.tier = String(tier);
        canvas.dataset.calls = String(renderer.info.render.calls);
        canvas.dataset.triangles = String(renderer.info.render.triangles);
      }
      if (
        !paused() &&
        config.quality === "auto" &&
        delta < (kit ? 4 : 1) &&
        !document.hidden
      ) {
        elapsed += delta;
        frames++;
        if (elapsed > 4) {
          const fps = frames / elapsed;
          frames = elapsed = 0;
          if (fps < (kit ? 29 : 26)) {
            if (kit && tier === 2 && kit.params.ssgi) kit.params.ssgi = false;
            else if (kit && tier === 2 && kit.params.bloom)
              kit.params.bloom = 0;
            else if (kit && kit.params.particles === 1)
              kit.params.particles = 0.5;
            else if (scale > 0.7) {
              scale *= 0.8;
              resize();
            } else if (tier) quality(tier - 1, true);
            else if (fps < 8 && !nav.goal) {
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
    ...(kit
      ? {
          warm: () =>
            renderer.extensions.has("KHR_parallel_shader_compile")
              ? renderer.compileAsync(scene, camera)
              : renderer.compile(scene, camera),
        }
      : {}),
    update,
    dispose() {
      cancelAnimationFrame(frame);
      abort.abort();
      observer.disconnect();
      if (!config.preview)
        controls.resume = {
          ...nav.pos,
          heading: nav.heading,
          angle,
          zoom,
          focusX: focus.x,
          focusZ: focus.z,
        };
      controls.walk = undefined;
      post?.dispose();
      panel?.dispose();
      indirect?.dispose();
      env?.dispose();
      town.dispose();
      release(scene);
      release(preview);
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
