import { useLanguage } from "@/core/components/Invitation/Language";
import { useEffect, useRef, useState } from "react";
import { MousePointer2 } from "lucide-react";

type Step = "drag" | "keys" | "closing-keys" | null;

function ease(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function usePageTour() {
  const [step, setStep] = useState<Step>(null);
  const [run, setRun] = useState(0);
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (
      step !== "drag" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const start = performance.now();
    let frame: number;
    function tick(now: number) {
      const elapsed = now - start;
      setTime(elapsed);
      if (elapsed < 3800) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step, run]);

  function show(next: Step) {
    setRun((value) => value + 1);
    setTime(0);
    setStep(next);
  }

  // Release the paper before it lands. The preview never commits an index.
  const pull = ease((time - 950) / 1450);
  const progress = 0.78 * pull * (1 - ease((time - 2750) / 950));
  const press = ease((time - 650) / 130) - ease((time - 2700) / 160);
  const ripple = ease((time - 650) / 520);
  const approach = ease(time / 600);
  const cursor = step === "drag" && time < 3100 && (
    <div
      aria-hidden={true}
      className={`pointer-events-none absolute z-30 motion-reduce:hidden`}
      style={{
        left: `${80 + 14 * approach - 39 * pull}%`,
        top: `${76 - 18 * approach}%`,
        opacity: 1 - ease((time - 2750) / 350),
      }}
    >
      <span
        className={`absolute size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-700 bg-amber-400/40`}
        style={{ transform: `scale(${ripple})`, opacity: 1 - ripple }}
      />
      <MousePointer2
        className={`size-9 -translate-x-1 -translate-y-1 fill-stone-900 text-white drop-shadow-md`}
        style={{
          transformOrigin: "top left",
          transform: `scale(${1 - press * 0.25})`,
        }}
      />
    </div>
  );

  return { step, run, show, progress, cursor };
}

type Turn = (direction: "prev" | "next") => void;

function TourKeys({
  turn,
  closing,
  flipping,
}: {
  turn: Turn;
  closing: boolean;
  flipping: boolean;
}) {
  const [returning, setReturning] = useState(false);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (!returning || flipping || closing) return;
    const timer = window.setTimeout(() => setFinished(true), 300);
    return () => window.clearTimeout(timer);
  }, [returning, flipping, closing]);
  const [pressed, setPressed] = useState<"prev" | "next" | null>(null);
  const manual = useRef(false);

  useEffect(() => {
    if (closing || finished) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      manual.current = true;
      setPressed(
        event.type === "keyup"
          ? null
          : event.key === "ArrowRight"
            ? "next"
            : "prev",
      );
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    const timers: number[] = [];
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      function demonstrate(direction: "prev" | "next", delay: number) {
        timers.push(
          window.setTimeout(() => {
            if (manual.current) return;
            if (direction === "prev") setReturning(true);
            setPressed(direction);
            turn(direction);
          }, delay),
          window.setTimeout(() => {
            if (!manual.current) setPressed(null);
          }, delay + 360),
        );
      }
      demonstrate("next", 700);
      demonstrate("prev", 2350);
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [turn, closing, finished]);

  if (finished) return null;

  return (
    <div
      style={{ opacity: returning && !flipping ? 0 : 1 }}
      className={`motion-safe:transition-opacity duration-300 fixed inset-x-0 top-1/2 mx-auto flex w-fit -translate-y-1/2 gap-3 [@media(max-height:640px)]:top-1/4`}
    >
      {(["prev", "next"] as const).map((direction) => (
        <button
          key={direction}
          type={`button`}
          aria-label={direction === "prev" ? `Previous spread` : `Next spread`}
          onClick={() => {
            manual.current = true;
            setPressed(null);
            turn(direction);
          }}
          data-pressed={pressed === direction}
          className={`h-14 w-16 rounded-xl border border-stone-400 bg-stone-50 text-3xl text-stone-900 shadow-[0_5px_0_#a8a29e,0_9px_16px_#0003] motion-safe:transition-all active:translate-y-1 active:shadow-none data-[pressed=true]:translate-y-1 data-[pressed=true]:bg-amber-200 data-[pressed=true]:shadow-none`}
        >
          {direction === "prev" ? "←" : "→"}
        </button>
      ))}
    </div>
  );
}

export function PageTour({
  run,
  flipping,
  turn,
  step,
  show,
}: {
  run: number;
  flipping: boolean;
  turn: Turn;
  step: Step;
  show: (step: Step) => void;
}) {
  const { text } = useLanguage();
  const drag = step !== "keys" && step !== "closing-keys";
  return (
    <>
      <button
        type={`button`}
        aria-label={text("How to turn pages")}
        popoverTarget={`page-help`}
        className={`fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-20 ink-button`}
      >
        ?
      </button>
      <aside
        id={`page-help`}
        popover={`auto`}
        aria-label={text("Page turning tour")}
        onToggle={(event) =>
          show(
            event.newState === "open" ? "drag" : drag ? null : "closing-keys",
          )
        }
        className={`tour-card fixed inset-auto bottom-[calc(1rem+env(safe-area-inset-bottom))] inset-x-0 mx-auto my-0 max-h-[45dvh] w-[min(28rem,calc(100vw-2rem))] overflow-auto rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-800 shadow-xl max-sm:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100`}
      >
        <div aria-live={`polite`} aria-atomic={true}>
          <h2 className={`mb-1 font-semibold`}>
            {drag
              ? text("1 of 2 · Drag a page")
              : text("2 of 2 · Use your keyboard")}
          </h2>
          {drag ? (
            <p>
              {text(
                "Drag the right edge left to go forward. Drag the left edge right to go back.",
              )}
            </p>
          ) : (
            <p>
              {text(
                "Press → to go forward and ← to go back. Try the arrow keys on your keyboard.",
              )}
            </p>
          )}
        </div>
        {!drag && (
          <TourKeys
            key={run}
            flipping={flipping}
            turn={turn}
            closing={step === "closing-keys"}
          />
        )}
        <div className={`mt-3 flex items-center justify-between`}>
          {drag ? (
            <button
              type={`button`}
              onClick={(event) =>
                event.currentTarget.closest("aside")?.hidePopover()
              }
            >
              {text("Skip tour")}
            </button>
          ) : (
            <button type={`button`} onClick={() => show("drag")}>
              {text("Back")}
            </button>
          )}
          <button
            type={`button`}
            className={`motion-reduce:hidden`}
            onClick={() => show(drag ? "drag" : "keys")}
          >
            {text("Replay")}
          </button>
          <button
            type={`button`}
            className={`rounded-full bg-stone-800 px-5 py-2 text-white dark:bg-stone-100 dark:text-stone-900`}
            onClick={(event) =>
              drag
                ? show("keys")
                : event.currentTarget.closest("aside")?.hidePopover()
            }
          >
            {drag ? text("Next") : text("Done")}
          </button>
        </div>
      </aside>
    </>
  );
}
