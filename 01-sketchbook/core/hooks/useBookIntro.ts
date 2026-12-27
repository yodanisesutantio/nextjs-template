import { useEffect, useRef, useState } from "react";
import { SPREADS } from "@/data/spreads";
import type { Flip } from "./usePageFlip";

export function useBookIntro() {
  const cover = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"cover" | "pages" | "ready">("cover");
  const [preview, setPreview] = useState<Flip | null>(null);
  const [seed, setSeed] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setSeed(Math.floor(Math.random() * 4));
      // The CSS animation may already have finished before hydration.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setPhase("ready");
      } else if (!cover.current?.getAnimations().length) {
        setPhase((current) =>
          current === "cover" && SPREADS.length > 1
            ? "pages"
            : current === "cover"
              ? "ready"
              : current,
        );
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (phase === "ready") return;
    function skip(event: KeyboardEvent) {
      if (["Escape", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        setPhase("ready");
      }
    }
    window.addEventListener("keydown", skip, true);
    return () => window.removeEventListener("keydown", skip, true);
  }, [phase]);

  useEffect(() => {
    if (phase !== "pages") return;
    let frame: number;
    let from = 0;
    let start = performance.now();
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start - 90) / 435));
      setPreview({
        direction: "next",
        fromIndex: from,
        toIndex: (from + 1) % SPREADS.length,
        mode: "settling",
        progress: t * t * (3 - 2 * t),
      });
      if (t === 1) {
        if (++from === SPREADS.length) return setPhase("ready");
        start = now;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  return {
    cover,
    phase,
    seed,
    preview: phase === "pages" ? preview : null,
    open: () => setPhase(SPREADS.length > 1 ? "pages" : "ready"),
    skip: () => setPhase("ready"),
  };
}
