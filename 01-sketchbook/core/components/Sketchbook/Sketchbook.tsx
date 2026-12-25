"use client";

import { PageTour, usePageTour } from "./PageTour";
import { SPREADS } from "@/data/spreads";
import { usePageFlip } from "@/core/hooks/usePageFlip";
import { FoldingLeaf, Page } from "./FoldingLeaf";

export default function Sketchbook() {
  const { index, flip: activeFlip, grab, track, turn } = usePageFlip();
  const tour = usePageTour();
  const flip =
    activeFlip ??
    (tour.progress > 0
      ? {
          direction: "next" as const,
          fromIndex: index,
          toIndex: (index + 1) % SPREADS.length,
          progress: tour.progress,
          mode: "dragging" as const,
        }
      : null);
  const progress = flip?.progress ?? 0;
  const multiple = SPREADS.length > 1;
  const next = flip?.direction === "next";
  const current = SPREADS[index];
  const destination = SPREADS[flip?.toIndex ?? index];
  const shadowOffset = (next ? 1 : -1) * Math.cos(progress * Math.PI);
  const bend = Math.sin(progress * Math.PI);

  return (
    <div className={`mx-auto w-full max-w-4xl p-2 sm:p-4`}>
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
        {!activeFlip && tour.cursor}
        {multiple &&
          (["prev", "next"] as const).map((direction) => (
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
      <p aria-live={`polite`} aria-atomic={true} className={`sr-only`}>
        {[current.title, current.date, current.location]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {multiple && (
        <PageTour
          run={tour.run}
          flipping={!!activeFlip}
          turn={turn}
          step={tour.step}
          show={tour.show}
        />
      )}
    </div>
  );
}
