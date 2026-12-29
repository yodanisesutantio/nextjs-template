"use client";

import {
  useCallback,
  useState,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type PointerEvent,
} from "react";
import { pages } from "@/data/chapters";

type Direction = "next" | "prev";
export type Flip = {
  direction: Direction;
  fromIndex: number;
  toIndex: number;
  progress: number;
  mode: "dragging" | "settling";
};
type State = { index: number; activeFlip: Flip | null; target: 0 | 1 };
type Action =
  | { type: "turn" | "grab"; direction: Direction; to?: number }
  | { type: "move" | "frame"; progress: number }
  | { type: "release"; progress: number; velocity: number }
  | { type: "jump"; index: number }
  | { type: "finish" };

function reduce(state: State, action: Action): State {
  const { index, activeFlip: flip } = state;
  switch (action.type) {
    case "jump":
      return { index: action.index, activeFlip: null, target: 1 };
    case "turn":
    case "grab": {
      if (flip || pages.length < 2) return state;
      const step = action.direction === "next" ? 1 : -1;
      return {
        index,
        target: 1,
        activeFlip: {
          direction: action.direction,
          fromIndex: index,
          toIndex: action.to ?? (index + step + pages.length) % pages.length,
          mode: action.type === "grab" ? "dragging" : "settling",
          progress: 0,
        },
      };
    }
    case "move":
    case "frame":
      if (flip?.mode !== (action.type === "move" ? "dragging" : "settling"))
        return state;
      return { ...state, activeFlip: { ...flip, progress: action.progress } };
    case "release":
      if (flip?.mode !== "dragging") return state;
      return {
        index,
        target: action.progress >= 0.45 || action.velocity > 0.6 ? 1 : 0,
        activeFlip: { ...flip, progress: action.progress, mode: "settling" },
      };
    case "finish":
      if (flip?.mode !== "settling") return state;
      return {
        index: state.target ? flip.toIndex : index,
        activeFlip: null,
        target: 1,
      };
  }
}

type Drag = {
  id: number;
  sign: number;
  width: number;
  startX: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  moved: boolean;
};

export function usePageFlip(
  enabled: boolean,
  preview: boolean,
  onComplete: () => void,
) {
  const [{ index, activeFlip: flip, target }, dispatch] = useReducer(reduce, {
    index: 0,
    activeFlip: null,
    target: 1,
  });
  const drag = useRef<Drag | null>(null);
  const settling = flip?.mode === "settling";
  const progress = flip?.progress ?? 0;
  const [right, setRight] = useState(false);
  const jump = useCallback((index: number) => {
    drag.current = null;
    setRight(false);
    dispatch({ type: "jump", index });
  }, []);
  const turn = useCallback(
    (direction: Direction, to?: number) => {
      if (flip) return;
      if (enabled && matchMedia("(max-width:767px)").matches) {
        const forward = direction === "next";
        if (to !== undefined) jump(to);
        else {
          if (forward === right)
            dispatch({
              type: "jump",
              index: (index + (forward ? 1 : -1) + pages.length) % pages.length,
            });
          setRight(!right);
        }
        window.scrollTo(0, 0);
        return;
      }
      setRight(false);
      dispatch({ type: "turn", direction, to });
    },
    [enabled, index, right, flip, jump],
  );

  useEffect(() => {
    if (!enabled) return;
    function keydown(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.defaultPrevented ||
        document.querySelector("dialog[open]") ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      if (pages.length < 2) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      if (!event.repeat) turn(event.key === "ArrowLeft" ? "prev" : "next");
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [enabled, turn]);

  useLayoutEffect(() => {
    if (!settling) return;
    function finish() {
      dispatch({ type: "finish" });
      if (preview && flip?.toIndex === 0) onComplete();
    }
    const distance = target - progress;
    if (
      !distance ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      finish();
      return;
    }
    const start = performance.now();
    // A thumb releases the middle pages faster, then slows at the end.
    const position = index / Math.max(1, pages.length - 1);
    const duration = preview
      ? 215 - 90 * Math.sin(Math.PI * position) + 10 * Math.sin(index * 2)
      : 160 + 490 * Math.abs(distance);
    let frame: number;
    function tick(now: number) {
      const t = Math.max(0, (now - start) / duration);
      if (t >= 1) return finish();
      const eased = preview
        ? t * (1 + 0.45 * t * (1 - t))
        : t * t * (3 - 2 * t);
      dispatch({ type: "frame", progress: progress + distance * eased });
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settling, target]);

  function grab(event: PointerEvent<HTMLDivElement>, direction: Direction) {
    if (
      !enabled ||
      flip ||
      drag.current ||
      !event.isPrimary ||
      event.button !== 0
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      sign: direction === "next" ? -1 : 1,
      width:
        event.currentTarget.parentElement!.getBoundingClientRect().width / 2,
      startX: event.clientX,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      moved: false,
    };
    if (!matchMedia("(max-width:767px)").matches)
      dispatch({ type: "grab", direction });
  }

  function track(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || event.pointerId !== d.id) return;
    const end = event.type !== "pointermove";
    const x =
      event.type === "pointercancel" || event.type === "lostpointercapture"
        ? d.lastX
        : event.clientX;
    const dt = event.timeStamp - d.lastTime;
    if (Math.abs(x - d.startX) > 5) d.moved = true;
    if (x !== d.lastX) {
      d.velocity = (d.sign * (x - d.lastX)) / Math.max(1, dt);
      d.lastX = x;
      d.lastTime = event.timeStamp;
    } else if (dt > 80) d.velocity = 0;
    if (matchMedia("(max-width:767px)").matches) {
      if (end) {
        drag.current = null;
        if (
          event.type === "pointerup" &&
          (!d.moved || (x - d.startX) * d.sign > 30)
        )
          turn(d.sign < 0 ? "next" : "prev");
      }
      return;
    }
    const value = Math.min(1, Math.max(0, (d.sign * (x - d.startX)) / d.width));
    if (end) {
      drag.current = null;
      dispatch({
        type: "release",
        progress: value,
        velocity: event.type === "pointerup" && !d.moved ? 1 : d.velocity,
      });
    } else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      dispatch({ type: "move", progress: value });
  }

  return { index, right, flip, grab, track, turn, jump };
}
