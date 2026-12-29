import { places, stops, title } from "@/data/chapters";
import { SITE, world } from "@/data/site";
import { distance, streets } from "./routes";
import {
  navigation,
  type Options,
  type Controls,
  type Events,
} from "./navigation";
import type { Look } from "@/core/lib/config";

const ink = "#593925",
  cream = "#fff4d5",
  pink = "#ff9386",
  gold = "#ffbf49",
  leaf = "#568554";
const autumn = world.season === "autumn";
const roofColor =
  (
    { sage: "#648663", plum: "#975779", "dusty-blue": "#608ca3" } as Record<
      string,
      string
    >
  )[SITE.theme || ""] || "#c95738";

function brushes(c: CanvasRenderingContext2D) {
  function oval(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 0,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function flower(x: number, y: number, size: number, color: string) {
    for (let i = 0; i < 5; i++)
      oval(
        x + size * Math.cos(i * 1.257),
        y + size * Math.sin(i * 1.257),
        size * 0.8,
        size * 0.8,
        color,
      );
    oval(x, y, size * 0.74, size * 0.74, gold);
  }
  return { box, oval, flower };
}

// Paint the fixed streets once, in the same world coordinates as the minimap.
function background(roads: ReturnType<typeof streets>) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 1536;
  const c = tile.getContext("2d")!,
    { box, oval, flower } = brushes(c);
  c.translate(768, 768);
  c.scale(48, 48);
  const grass = autumn ? "#dbb763" : "#b4cd75";
  box(-13, -13.4, 26, 28.8, grass, 2);
  for (let i = -6; i <= 6; i++)
    for (const side of [-1, 1]) {
      oval(
        i * 2,
        side === 1 ? 14.8 : -13.1,
        1.8,
        1.35 + 0.45 * Math.sin(i * 8),
        grass,
      );
      oval(12.5 * side, i * 2, 1.35 + 0.55 * Math.cos(i * 8), 2, grass);
    }
  for (let i = 0; i < 950; i++) {
    const x = Math.sin(i * 62.14) * 15,
      y = Math.cos(i * 83.5) * 15;
    if (i % 7 === 0) flower(x, y, 0.065, i % 2 ? cream : pink);
    else oval(x, y, 0.09, 0.045, "#75944944");
  }
  for (const edge of [true, false]) {
    const pad = edge ? 0.15 : 0,
      col = edge ? "#bf9b61" : "#f9dfaa";
    box(-1.8 - pad, -10, 3.6 + 2 * pad, 24, col, 0.6);
    for (const side of [-1, 1])
      box(side * 7 - 1.42 - pad, -4, 2.84 + 2 * pad, 17, col, 0.9);
    for (const z of [-3, 5, 12])
      box(-9, z - 1.25 - pad, 18, 2.5 + 2 * pad, col, 1);
    oval(0, 0, 4.6 + pad, 4.6 + pad, col);
  }
  for (let i = 0; i < 115; i++)
    box(Math.sin(i * 45) * 1.55, i * 0.18 - 8, 0.26, 0.1, "#cc9b5d33", 0.05);
  function tree(x: number, y: number) {
    roads.block(x, y, 0.44);
    oval(x + 0.16, y + 0.09, 1, 0.39, "#47562d40");
    box(x - 0.14, y - 1.1, 0.28, 1, ink, 0.08);
    oval(x, y - 1, 0.94, 1.07, autumn ? "#b5522a" : "#487945");
    oval(x - 0.09, y - 1.21, 0.87, 0.83, autumn ? "#e47736" : "#75a650");
    oval(x - 0.24, y - 1.52, 0.54, 0.37, autumn ? "#ffaf44" : "#99bf57");
    for (const a of [-1, 0, 1])
      flower(
        x + a * 0.5,
        y - 1 + 0.25 * Math.sin(a * 4),
        0.08,
        a ? pink : cream,
      );
  }
  for (let i = -7; i <= 7; i++)
    for (const s of [-1, 1]) {
      tree(s * 12.3, i * 2);
      tree(i * 1.85, s === 1 ? 15.6 : -12.1);
    }
  for (const s of [-1, 1]) {
    for (const z of [-8, 1, 8]) tree(s * 10, z);
    for (const z of [-7, 1, 8.5]) tree(s * 3.45, z);
    for (let j = 0; j < 10; j++) {
      const x = s * (2.15 + j * 0.33);
      oval(x, 6.98, 0.29, 0.26, leaf);
      flower(x, 6.89, 0.12, j % 2 ? cream : pink);
    }
  }
  stops.forEach((p, i) => {
    const x = p.x,
      y = p.z - 2.95,
      roof = i % 3 === 1 ? "#55877e" : roofColor;
    for (const dx of [-1.4, 0, 1.4])
      for (const dz of [-0.65, 0.65]) roads.block(x + dx, y + dz, 0.98);
    c.save();
    c.translate(x, y);
    oval(0.1, 1.22, 2.42, 0.54, "#67472244");
    box(-2.12, -1, 4.24, 2.47, ink, 0.18);
    box(-2.04, -1, 4.08, 2.35, "#ffebbb", 0.12);
    box(-0.5, -0.07, 1, 1.48, ink, 0.4);
    box(-0.41, 0.02, 0.82, 1.35, "#ab6139", 0.35);
    oval(0.24, 0.82, 0.07, 0.07, gold);
    for (const side of [-1, 1]) {
      const wx = 1.36 * side;
      box(wx - 0.43, 0.07, 0.86, 0.88, ink, 0.1);
      box(wx - 0.36, 0.14, 0.72, 0.74, "#91c3bb");
      box(wx - 0.04, 0.14, 0.08, 0.74, cream);
      box(wx - 0.36, 0.45, 0.72, 0.08, cream);
      box(wx - 0.52, 0.91, 1.04, 0.28, leaf, 0.14);
      for (const k of [-1, 0, 1])
        flower(wx + k * 0.33, 0.91, 0.095, k ? pink : cream);
    }
    for (let j = 0; j < 5; j++) {
      const w = 1.76 + j * 0.16;
      box(-w, -1.84 + j * 0.33, w * 2, 0.5, ink, 0.13);
      box(-w + 0.04, -1.81 + j * 0.33, w * 2 - 0.08, 0.4, roof, 0.1);
      box(-w + 0.08, -1.78 + j * 0.33, w * 2 - 0.16, 0.06, "#ffffff4d");
    }
    if (p.id === "event") {
      box(-0.59, -2.69, 1.18, 1.62, cream, 0.13);
      box(-0.34, -2.46, 0.68, 0.95, ink, 0.32);
      oval(0, -1.92, 0.25, 0.33, gold);
      box(-0.32, -1.78, 0.64, 0.1, gold);
      c.fillStyle = roof;
      c.beginPath();
      c.moveTo(-0.83, -2.6);
      c.lineTo(0, -3.8);
      c.lineTo(0.83, -2.6);
      c.fill();
    } else
      for (let j = 0; j < 11; j++)
        box(-2.2 + j * 0.4, -0.42, 0.405, 0.55, j % 2 ? cream : roof, 0.15);
    c.restore();
  });
  roads.block(0, 0, 1.52);
  for (const [r, color] of [
    [1.62, ink],
    [1.54, cream],
    [1.34, "#51aeb1"],
    [1.18, "#86d8cc"],
    [0.68, cream],
    [0.51, "#51aeb1"],
    [0.24, cream],
  ] as const)
    oval(0, 0, r, r, color);
  return tile;
}

function avatar(
  c: CanvasRenderingContext2D,
  look: Look,
  step: number,
  heading: number,
) {
  const { box, oval, flower } = brushes(c);
  const { skin, hair, outfit, accessory } = look;
  const cap = hair === "hijab" ? outfit : look.hairColor;
  oval(0, 0, 0.58, 0.16, "#43220f44");
  c.save();
  c.translate(0, -Math.abs(step) * 0.07);
  for (const s of [-1, 1]) {
    box(s * 0.17 - 0.09, -0.43, 0.18, 0.29 + step * s * 0.1, "#604437", 0.06);
    oval(s * 0.17, -0.14 + step * s * 0.1, 0.15, 0.13, ink);
    oval(s * 0.35, -0.58 - step * s * 0.09, 0.11, 0.22, skin);
  }
  box(-0.34, -0.97, 0.68, 0.69, outfit, 0.19);
  oval(0, -0.84, 0.23, 0.12, cream);
  if (hair === "bun") oval(0.12, -1.94, 0.26, 0.24, cap);
  oval(0, -1.38, 0.64, 0.65, cap);
  if (hair === "long" || hair === "hijab")
    box(-0.64, -1.5, 1.28, 0.86, cap, 0.25);
  if (Math.cos(heading) > -0.65) {
    c.translate(0.09 * Math.sin(heading), 0);
    oval(0, -1.28, 0.53, 0.49, skin);
    oval(-0.16, -1.7, 0.37, 0.14, cap);
    for (const s of [-1, 1]) {
      oval(s * 0.21, -1.28, 0.044, 0.069, ink);
      oval(s * 0.32, -1.13, 0.089, 0.045, "#f78375aa");
      if (accessory === "glasses") {
        c.strokeStyle = ink;
        c.lineWidth = 0.035;
        c.beginPath();
        c.arc(s * 0.21, -1.26, 0.17, 0, Math.PI * 2);
        c.stroke();
      }
    }
    if (accessory === "glasses") box(-0.05, -1.28, 0.1, 0.04, ink);
    else box(-0.06, -1.1, 0.12, 0.038, ink, 0.02);
  }
  if (accessory === "flower") flower(0.39, -1.69, 0.123, cream);
  if (accessory === "hat") {
    box(-0.46, -2.1, 0.92, 0.44, gold, 0.2);
    oval(0, -1.76, 0.76, 0.11, "#eaa346");
  }
  c.restore();
}

export function mount(
  canvas: HTMLCanvasElement,
  playerDot: HTMLElement,
  label: HTMLElement,
  controls: Controls,
  events: Events,
  initial: Options,
) {
  const c = canvas.getContext("2d")!;
  const { box, oval } = brushes(c),
    roads = streets(),
    tile = background(roads);
  const abort = new AbortController();
  let config = initial,
    dirty = true;
  const paused = () => config.preview || config.paused;
  const nav = navigation(
    canvas,
    playerDot,
    controls,
    events,
    roads,
    paused,
    abort.signal,
  );
  let width = 0,
    height = 0,
    unit = 1,
    offsetX = 0,
    offsetY = 0;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    unit = Math.min(width / 12, height / 13, 55);
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  canvas.addEventListener(
    "click",
    (e) => {
      if (paused()) return;
      const point = {
        x: (e.offsetX - offsetX) / unit,
        z: (e.offsetY - offsetY) / unit,
      };
      const hit = places.find(
        (p) =>
          distance(point, p) < 1.1 ||
          (Math.abs(point.x - p.x) < 2.25 &&
            point.z < p.z - 1 &&
            point.z > p.z - 5),
      );
      if (hit) controls.walk?.(hit);
      else nav.goTo(point);
    },
    { signal: abort.signal },
  );
  let frame = 0,
    last = performance.now(),
    time = 0;
  // Reuse a single radial glow for the windows, path lanterns and fireflies.
  const glow = document.createElement("canvas");
  glow.width = glow.height = 128;
  const light = glow.getContext("2d")!;
  const gradient = light.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#ffcc6fa8");
  gradient.addColorStop(0.4, "#ffa53254");
  gradient.addColorStop(1, "#ff9e3300");
  light.fillStyle = gradient;
  light.fillRect(0, 0, 128, 128);
  function illuminate(x: number, y: number, r: number) {
    c.drawImage(glow, x - r, y - r, r * 2, r * 2);
  }
  function nightScene() {
    c.save();
    c.globalCompositeOperation = "multiply";
    box(-100, -100, 200, 200, "#505aa0");
    c.globalCompositeOperation = "source-over";
    box(-100, -100, 200, 200, "#13194733");
    for (const p of stops) {
      for (const side of [-1, 1]) {
        const x = p.x + side * 1.36,
          y = p.z - 2.44;
        illuminate(x, y, 1.95);
        box(x - 0.36, y - 0.37, 0.72, 0.74, "#ffdc83");
        box(x - 0.04, y - 0.37, 0.08, 0.74, "#c28147");
        box(x - 0.36, y - 0.06, 0.72, 0.08, "#c28147");
      }
      illuminate(p.x, p.z - 0.93, 1.48);
    }
    for (const x of [-2.1, 2.1])
      for (const y of [-5.6, 2.7, 7.3]) {
        illuminate(x, y, 1.95);
        box(x - 0.06, y - 0.81, 0.12, 0.92, "#24223d");
        box(x - 0.19, y - 1.1, 0.38, 0.46, "#ffdc8c", 0.08);
        box(x - 0.24, y - 1.18, 0.48, 0.12, "#382036", 0.05);
        illuminate(x, y - 0.9, 1);
      }
    for (let i = 0; i < 48; i++) {
      const x = Math.sin(i * 87) * 10 + Math.cos(i + time * 0.6) * 0.45;
      const y = Math.cos(i * 17) * 12 + Math.sin(i + time * 0.9) * 0.33;
      c.globalAlpha = 0.6 + 0.4 * Math.cos(time * 1.5 + i);
      illuminate(x, y, 0.24);
      oval(x, y, 0.044, 0.044, "#fff793");
    }
    c.restore();
  }
  function render(now: number) {
    frame = requestAnimationFrame(render);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!dirty && paused()) return;
    dirty = false;
    c.clearRect(0, 0, width, height);
    c.save();
    if (config.preview) {
      c.translate(width / 2, height * 0.94);
      c.scale(height * 0.39, height * 0.39);
      avatar(c, config.look, 0, 0);
    } else {
      const walking = !paused() && nav.move(dt);
      if (!config.reduced && !paused()) time += dt;
      const pos = nav.pos;
      offsetX = width / 2 - pos.x * unit;
      offsetY = height * 0.59 - pos.z * unit;
      c.translate(offsetX, offsetY);
      c.scale(unit, unit);
      box(-100, -100, 200, 200, autumn ? "#bb783a" : "#679358");
      for (let row = -10; row <= 10; row++)
        for (let col = -10; col <= 10; col++) {
          if (Math.abs(row) < 5 && Math.abs(col) < 5) continue;
          const x = col * 2.85 + Math.sin(row * 14),
            y = row * 2.85 + Math.cos(col * 14);
          if (
            Math.abs(x * unit + offsetX - width / 2) > width / 2 + unit * 2 ||
            Math.abs(y * unit + offsetY - height / 2) > height / 2 + unit * 2
          )
            continue;
          oval(x, y, 2, 2, autumn ? "#d98a3c" : "#77a657");
          oval(x - 0.3, y - 0.3, 1.6, 1.5, autumn ? "#e99e45" : "#88b359");
        }
      c.drawImage(tile, -16, -16, 32, 32);
      if (config.night) nightScene();
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698,
          r = 0.8 + 0.32 * Math.sin(time * 3 + i);
        oval(Math.sin(a) * r, Math.cos(a) * r, 0.065, 0.065, cream);
      }
      places.forEach((p, i) => {
        const done = config.visited.includes(p.id);
        c.strokeStyle = done
          ? config.night
            ? "#8dffbe"
            : "#427955"
          : "#fff9d8";
        c.lineWidth = 0.1;
        c.beginPath();
        c.arc(p.x, p.z, 0.92 + 0.05 * Math.sin(time * 3), 0, Math.PI * 2);
        c.stroke();
        const y = p.z - (p.id === "thanks" ? 3.9 : 4.04);
        box(p.x - 2, y - 0.41, 4, 0.82, done ? "#356447" : ink, 0.36);
        c.fillStyle = cream;
        c.font = "800 .48px Nunito";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(
          (done ? "✓ " : p.id === "thanks" ? "" : i + 1 + " · ") +
            title(p, config.id)[0],
          p.x,
          y,
          3.7,
        );
      });
      if (nav.target) oval(nav.target.x, nav.target.z, 0.23, 0.23, roofColor);
      c.translate(pos.x, pos.z);
      avatar(c, config.look, walking ? Math.sin(time * 13) : 0, nav.heading);
      label.style.left = "50%";
      label.style.top = height * 0.59 - 2.32 * unit + "px";
    }
    c.restore();
  }
  frame = requestAnimationFrame(render);
  return {
    update(next: Options) {
      if (next.preview !== config.preview) resize();
      config = next;
      dirty = true;
      if (paused()) nav.stop();
    },
    dispose() {
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      if (!config.preview)
        controls.resume = {
          ...nav.pos,
          heading: nav.heading,
          angle: 0,
          zoom: 1,
          focusX: nav.pos.x,
          focusZ: nav.pos.z - 1.6,
        };
      controls.walk = undefined;
    },
  };
}
