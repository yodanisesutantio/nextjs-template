import { places, type Place } from "@/data/chapters";
import type { Look } from "@/core/lib/config";
import { distance, type Point, type streets } from "./routes";
export type WorldView = "2d" | "basic" | "detailed";
export const start = { x: 0, z: 7.8 };
export type Options = {
  view: WorldView;
  night: boolean;
  look: Look;
  preview: boolean;
  paused: boolean;
  id: boolean;
  visited: string[];
  reduced: boolean;
  quality: string;
  celebrate: boolean;
};
export type Controls = {
  resume?: Point & {
    heading: number;
    angle: number;
    zoom: number;
    focusX: number;
    focusZ: number;
  };
  stick: Point;
  walk?: (place: Place) => void;
};
export type Events = {
  near: (place?: Place) => void;
  arrive: (place: Place) => void;
  fail: () => void;
  cue: (type: string) => void;
};

export function navigation(
  canvas: HTMLCanvasElement,
  playerDot: HTMLElement,
  controls: Controls,
  events: Events,
  roads: ReturnType<typeof streets>,
  paused: () => boolean,
  signal: AbortSignal,
) {
  const opts = { signal };
  const pos = {
    x: controls.resume?.x ?? start.x,
    z: controls.resume?.z ?? start.z,
  };
  let heading = controls.resume?.heading ?? Math.PI;
  let path: Point[] = [],
    goal: Place | undefined,
    near: Place | undefined;
  const keys = new Set<string>();
  function stop() {
    keys.clear();

    controls.stick = { x: 0, z: 0 };
    path = [];
    goal = undefined;
  }
  controls.walk = (p) => {
    path = roads.route(pos, p);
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
  const down = (key: string, arrow: string) =>
    Number(keys.has("Key" + key) || keys.has("Arrow" + arrow));
  let stride = 0;
  function move(dt: number, angle = 0) {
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
      heading = Math.atan2(dx, dz);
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
    playerDot.style.left = 50 + pos.x * 3.68 + "%";
    playerDot.style.top = 50 + pos.z * 3.38 + "%";
    playerDot.style.transform =
      "translate(-50%,-50%) rotate(" + (-heading + Math.PI) + "rad)";
    return len > 0;
  }

  return {
    pos,
    move,
    stop,
    get heading() {
      return heading;
    },
    get near() {
      return near;
    },
    get target() {
      return path.at(-1);
    },
    get goal() {
      return goal;
    },
    goTo(point: Point) {
      goal = undefined;
      path = roads.route(pos, point);
    },
  };
}
