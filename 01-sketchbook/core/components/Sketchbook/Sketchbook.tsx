"use client";
import { useLanguage } from "@/core/components/Invitation/Language";

import { useRef, type ReactNode, type CSSProperties } from "react";
import { PageTour, usePageTour } from "./PageTour";
import { SPREADS } from "@/data/spreads";
import { pages, type Chapter } from "@/data/chapters";
import type { usePageFlip, Flip } from "@/core/hooks/usePageFlip";
import { FoldingLeaf, Page } from "./FoldingLeaf";

type Props = {
  book: ReturnType<typeof usePageFlip>;
  preview: boolean;
  renderChapter: (chapter: Chapter, part: number) => ReactNode;
};

export default function Sketchbook({ book, preview, renderChapter }: Props) {
  const { text, copy } = useLanguage();
  const { index, flip: activeFlip, turn, grab, track } = book;
  const tour = usePageTour();
  const start = useRef<{ x: number; y: number } | null>(null);
  const current = pages[index];
  const flip: Flip | null =
    activeFlip ??
    (tour.progress > 0
      ? {
          direction: "next",
          fromIndex: index,
          toIndex: (index + 1) % pages.length,
          progress: tour.progress,
          mode: "dragging",
        }
      : null);
  const target = pages[flip?.toIndex ?? index];
  const progress = flip?.progress ?? 0;
  const next = flip?.direction !== "prev";
  const bend = Math.sin(Math.PI * progress);
  const story = SPREADS[current.story];
  const titleOnPage =
    story?.leftImage && story.left && !story.image && !story.spreadImage;
  const caption = [
    titleOnPage || !story ? null : copy(story.title),
    story?.location,
    story?.date,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <div
        className={`spread binding journal-book`}
        data-side={book.right ? "right" : "left"}
        data-turn={flip?.direction}
        style={
          {
            "--lift": bend,
            "--front": (next ? -180 : 180) * progress + "deg",
            "--back": (next ? 180 : -180) * (1 - progress) + "deg",
          } as CSSProperties
        }
        onTouchStart={(e) => {
          start.current = null;
          if (
            preview ||
            e.touches.length !== 1 ||
            (e.target as HTMLElement).closest(
              "button,a,input,select,textarea,label,dialog,.edge,.wishes,canvas,audio",
            )
          )
            return;
          start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          if (!start.current) return;
          const dx = e.changedTouches[0].clientX - start.current.x;
          const dy = e.changedTouches[0].clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5)
            turn(dx > 0 ? "prev" : "next");
        }}
      >
        <div className={`page-block`} />
        {(flip ? [index, flip.toIndex] : [index]).map((i) => {
          const page = pages[i];
          return (
            <div
              key={i}
              className={`pair`}
              data-face={i === index ? "front" : "back"}
              inert={preview || i !== index}
            >
              {page.story < 0
                ? renderChapter(page.chapter, page.part)
                : (["left", "right"] as const).map((side) => (
                    <section key={side} className={`story-page`}>
                      <Page side={side} spread={SPREADS[page.story]} />
                    </section>
                  ))}
            </div>
          );
        })}
        {flip && (
          <div className={`curl`}>
            <FoldingLeaf
              flip={{
                ...flip,
                fromIndex: current.story,
                toIndex: target.story,
              }}
            />
          </div>
        )}
        {!activeFlip && tour.cursor}
        {!preview &&
          (["prev", "next"] as const).map((direction) => (
            <div
              key={direction}
              role={`group`}
              aria-label={
                direction === "prev"
                  ? text("Previous spread")
                  : text("Next spread")
              }
              className={`edge absolute inset-y-0 z-10 touch-none select-none cursor-grab active:cursor-grabbing ${direction === "prev" ? "left-0" : "right-0"}`}
              onPointerDown={(event) => grab(event, direction)}
              onPointerMove={track}
              onPointerUp={track}
              onPointerCancel={track}
              onLostPointerCapture={track}
            />
          ))}
        {!preview && (
          <a
            className={`bookmark`}
            aria-label={
              current.chapter === "rsvp"
                ? text("Contents")
                : text("Jump to RSVP")
            }
            href={current.chapter === "rsvp" ? "#contents" : "#rsvp"}
          />
        )}
      </div>
      {!preview && story && (
        <>
          <div className={`legend`} aria-live={`polite`} aria-atomic={true}>
            <span className={`folio`}>
              {String(current.story + 1).padStart(2, "0")} /{" "}
              {String(SPREADS.length).padStart(2, "0")}
            </span>
            {caption && <p>{caption}</p>}
          </div>
          <p className={`hint`}>{text("Drag a page edge or use ← →")}</p>
        </>
      )}
      {!preview && (
        <PageTour
          run={tour.run}
          flipping={!!activeFlip}
          turn={turn}
          step={tour.step}
          show={tour.show}
        />
      )}
    </>
  );
}
