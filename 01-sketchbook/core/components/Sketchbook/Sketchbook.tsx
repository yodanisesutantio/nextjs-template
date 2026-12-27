"use client";

import { SITE } from "@/data/site";
import { useBookIntro } from "@/core/hooks/useBookIntro";
import { PageTour, usePageTour } from "./PageTour";
import { SPREADS } from "@/data/spreads";
import { usePageFlip } from "@/core/hooks/usePageFlip";
import { FoldingLeaf, Page } from "./FoldingLeaf";

export default function Sketchbook() {
  const { index, flip: activeFlip, grab, track, turn } = usePageFlip();
  const { cover, phase, seed, preview, open, skip } = useBookIntro();
  const reading = phase === "ready";
  const tour = usePageTour();
  const flip =
    preview ??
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
  const current = SPREADS[preview?.fromIndex ?? index];
  const destination = SPREADS[flip?.toIndex ?? index];
  const shadowOffset = (next ? 1 : -1) * Math.cos(progress * Math.PI);
  const bend = Math.sin(progress * Math.PI);

  return (
    <div
      data-intro={phase}
      data-layout={seed}
      className={`journal-book mx-auto select-none`}
    >
      <div
        className={`binding relative isolate aspect-[2/1] w-full rounded-xl [container-type:inline-size] [perspective:clamp(700px,145vw,2100px)] dark:ring-1 dark:ring-stone-600`}
      >
        <div className={`page-block`} />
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
        {phase === "cover" && (
          <div
            className={`front-cover`}
            aria-hidden={true}
            ref={cover}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) open();
            }}
          >
            <div className={`cloth`}>
              <span>{SITE.collection}</span>
            </div>
            <div className={`inside-cover`}>
              <Page spread={SPREADS[0]} side={`left`} />
            </div>
          </div>
        )}
        {flip && <FoldingLeaf flip={flip} />}
        {!activeFlip && tour.cursor}
        {reading &&
          multiple &&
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
      {!reading && (
        <button className={`skip-intro`} type={`button`} onClick={skip}>
          Skip intro
        </button>
      )}
      <div
        className={`legend`}
        aria-live={reading ? `polite` : `off`}
        aria-atomic={true}
      >
        <span className={`folio`}>
          {String(index + 1).padStart(2, "0")} /{" "}
          {String(SPREADS.length).padStart(2, "0")}
        </span>
        <p>
          {[current.title, current.location, current.date]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      {multiple && <p className={`hint`}>Drag a page edge or use ← →</p>}
      {reading && multiple && (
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
