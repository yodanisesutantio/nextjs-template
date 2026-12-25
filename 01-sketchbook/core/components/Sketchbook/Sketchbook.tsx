"use client";

import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type PointerEvent,
} from "react";
import { SPREADS, type Spread } from "@/data/spreads";

type Direction = "next" | "prev";
type Flip = {
  direction: Direction;
  fromIndex: number;
  toIndex: number;
  progress: number;
  mode: "dragging" | "settling";
};
type State = { index: number; activeFlip: Flip | null; target: 0 | 1 };
type Action =
  | { type: "turn" | "grab"; direction: Direction }
  | { type: "move" | "frame"; progress: number }
  | { type: "release"; progress: number; velocity: number }
  | { type: "finish" };

function reduce(state: State, action: Action): State {
  const { index, activeFlip: flip } = state;
  switch (action.type) {
    case "turn":
    case "grab": {
      if (flip) return state;
      const step = action.direction === "next" ? 1 : -1;
      return {
        index,
        target: 1,
        activeFlip: {
          direction: action.direction,
          fromIndex: index,
          toIndex: (index + step + SPREADS.length) % SPREADS.length,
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

function Page({
  spread,
  side,
  bend = 0,
}: {
  spread: Spread;
  side: "left" | "right";
  bend?: number;
}) {
  const left = side === "left";
  const image = spread.spreadImage || spread[left ? "leftImage" : "rightImage"];
  return (
    <div
      className={`absolute inset-0 overflow-hidden bg-[#fff9eb] text-stone-800 dark:bg-[#e9dfcb] [backface-visibility:hidden] ${left ? "rounded-l-xl" : "rounded-r-xl"}`}
    >
      {image && (
        <div
          className={`absolute inset-y-0 ${left ? "left-0" : "right-0"} ${spread.spreadImage ? "w-[200%]" : "w-full"}`}
        >
          <Image
            fill
            alt={``}
            src={image}
            draggable={false}
            className={`object-cover`}
            sizes={
              spread.spreadImage ? "min(100vw, 864px)" : "min(50vw, 432px)"
            }
          />
        </div>
      )}
      <div
        className={`absolute inset-0 grid place-items-center text-center text-sm sm:text-base`}
      >
        <span className={`${image ? "rounded bg-[#fff9eb]/90 px-2 py-1" : ""}`}>
          {spread[side]}
        </span>
      </div>
      <div
        className={`pointer-events-none absolute inset-0`}
        style={{
          opacity: bend,
          background: `linear-gradient(to ${left ? "left" : "right"}, #42270980, #60462c35 36%, #fff9 83%, #976b4224 98%, #fff)`,
        }}
      />
    </div>
  );
}

const sections = 16;

function FoldingLeaf({ flip }: { flip: Flip }) {
  const next = flip.direction === "next";
  const sign = next ? 1 : -1;
  const turn = flip.progress * Math.PI;
  const lift = Math.sin(turn);
  // Integrate the tangent along the sheet so each section starts at
  // its neighbour's edge. Coordinates are percentages of the book width.
  const step = 50 / sections;
  const delta = (lift * 1.75) / sections;
  const rootAngle = turn - lift * 0.72;
  return (
    <div
      aria-hidden={true}
      className={`absolute inset-0 pointer-events-none [transform-style:preserve-3d]`}
    >
      {Array.from({ length: sections }, (_, i) => {
        // Sum equal-length steps around a circular arc using its chord.
        const angle = rootAngle + delta * (i + 0.5);
        const chord = delta
          ? (step * Math.sin((i * delta) / 2)) / Math.sin(delta / 2)
          : step * i;
        const heading = rootAngle + (delta * i) / 2;
        const x = sign * chord * Math.cos(heading);
        const z = chord * Math.sin(heading);
        const transform = `translate3d(${x}cqw,0,${z}cqw) rotateY(${-sign * angle}rad)`;
        return (
          <div
            key={i}
            className={`absolute inset-y-0 [transform-style:preserve-3d] ${next ? "left-1/2 origin-left" : "right-1/2 origin-right"}`}
            style={{ width: `${step}%`, transform }}
          >
            {[false, true].map((back) => {
              const left = next === back;
              return (
                <div
                  key={String(back)}
                  className={`absolute inset-y-0 overflow-hidden [backface-visibility:hidden]`}
                  style={{
                    left: next ? 0 : "-1px",
                    right: next ? "-1px" : 0,
                    transform: back ? "rotateY(180deg)" : undefined,
                  }}
                >
                  <div
                    className={`absolute inset-y-0 w-[50cqw]`}
                    style={{ [left ? "right" : "left"]: `${-i * step}cqw` }}
                  >
                    <Page
                      side={left ? "left" : "right"}
                      spread={SPREADS[back ? flip.toIndex : flip.fromIndex]}
                      bend={lift}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

type Drag = {
  id: number;
  sign: number;
  width: number;
  startX: number;
  lastX: number;
  lastTime: number;
  velocity: number;
};

export default function SketchbookFlip() {
  const [{ index, activeFlip: flip, target }, dispatch] = useReducer(reduce, {
    index: 0,
    activeFlip: null,
    target: 1,
  });
  const drag = useRef<Drag | null>(null);
  const settling = flip?.mode === "settling";
  const progress = flip?.progress ?? 0;

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.defaultPrevented ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      if (!event.repeat)
        dispatch({
          type: "turn",
          direction: event.key === "ArrowLeft" ? "prev" : "next",
        });
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);

  useLayoutEffect(() => {
    if (!settling) return;
    const distance = target - progress;
    if (
      !distance ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      dispatch({ type: "finish" });
      return;
    }
    const start = performance.now();
    const duration = 160 + 490 * Math.abs(distance);
    let frame: number;
    function tick(now: number) {
      const t = Math.max(0, (now - start) / duration);
      if (t >= 1) return dispatch({ type: "finish" });
      const eased = t * t * (3 - 2 * t);
      dispatch({ type: "frame", progress: progress + distance * eased });
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settling, target]);

  function grab(event: PointerEvent<HTMLDivElement>, direction: Direction) {
    if (flip || drag.current || !event.isPrimary || event.button !== 0) return;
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
    };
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
    if (x !== d.lastX) {
      d.velocity = (d.sign * (x - d.lastX)) / Math.max(1, dt);
      d.lastX = x;
      d.lastTime = event.timeStamp;
    } else if (dt > 80) d.velocity = 0;
    const value = Math.min(1, Math.max(0, (d.sign * (x - d.startX)) / d.width));
    if (end) {
      drag.current = null;
      dispatch({ type: "release", progress: value, velocity: d.velocity });
    } else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      dispatch({ type: "move", progress: value });
  }

  const next = flip?.direction === "next";
  const current = SPREADS[index];
  const destination = SPREADS[flip?.toIndex ?? index];
  const shadowOffset = (next ? 1 : -1) * Math.cos(progress * Math.PI);
  const bend = Math.sin(progress * Math.PI);

  return (
    <div
      className={`mx-auto flex w-full max-w-4xl flex-col items-center gap-[clamp(2rem,7vw,5rem)] p-2 sm:p-4`}
    >
      <div
        className={`relative isolate aspect-[2/1] w-full rounded-xl shadow-xl [container-type:inline-size] [perspective:clamp(700px,145vw,2100px)] dark:ring-1 dark:ring-stone-600`}
      >
        <div
          className={`absolute -inset-x-1 top-1 bottom-0 rounded-xl bg-stone-400 shadow-[0_2px_#eee4cf,0_3px_#a39883,0_5px_#eee4cf,0_7px_#685746]`}
        />
        {(["left", "right"] as const).map((side) => (
          <div
            key={side}
            className={`absolute inset-y-0 w-1/2 ${side === "left" ? "left-0" : "right-0"}`}
          >
            <Page
              side={side}
              spread={
                side === (next ? "right" : "left") ? destination : current
              }
            />
            <div
              className={`absolute inset-0 rounded-xl`}
              style={{
                background: `linear-gradient(to ${side}, #362007, transparent 85%)`,
                opacity:
                  bend *
                  (0.24 + (side === "right" ? 1 : -1) * shadowOffset * 0.16),
              }}
            />
          </div>
        ))}
        <div
          className={`absolute inset-y-0 left-1/2 w-[9%] -translate-x-1/2 bg-linear-to-r from-transparent via-stone-900 to-transparent`}
          style={{ opacity: 0.15 + bend * 0.32 }}
        />
        {flip && <FoldingLeaf flip={flip} />}
        {(["prev", "next"] as const).map((direction) => (
          <div
            key={direction}
            role={`group`}
            aria-label={`Drag to turn to the ${direction === "prev" ? "previous" : "next"} spread`}
            className={`absolute inset-y-0 z-10 w-1/5 touch-none select-none cursor-grab active:cursor-grabbing ${direction === "prev" ? "left-0" : "right-0"}`}
            onPointerDown={(event) => grab(event, direction)}
            onPointerMove={track}
            onPointerUp={track}
            onPointerCancel={track}
            onLostPointerCapture={track}
          />
        ))}
      </div>
      <div
        className={`flex items-center gap-3 text-zinc-800 sm:gap-6 dark:text-zinc-100`}
      >
        <button
          type={`button`}
          disabled={!!flip}
          onClick={() => dispatch({ type: "turn", direction: "prev" })}
          className={`rounded-lg border border-zinc-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-zinc-700`}
        >
          Prev
        </button>
        <p
          aria-live={`polite`}
          className={`text-center text-xs tracking-widest uppercase`}
        >
          {current.title}
        </p>
        <button
          type={`button`}
          disabled={!!flip}
          onClick={() => dispatch({ type: "turn", direction: "next" })}
          className={`rounded-lg border border-zinc-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-zinc-700`}
        >
          Next
        </button>
      </div>
    </div>
  );
}
