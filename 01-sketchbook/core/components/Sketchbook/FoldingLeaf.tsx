import { useLanguage } from "@/core/components/Invitation/Language";
import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { SPREADS, type Spread } from "@/data/spreads";
import type { Flip } from "@/core/hooks/usePageFlip";

export function Page({
  spread,
  side,
  bend = 0,
}: {
  spread: Spread;
  side: "left" | "right";
  bend?: number;
}) {
  const { copy } = useLanguage();
  const left = side === "left";
  const art = spread.image || spread.spreadImage;
  const image = art || spread[left ? "leftImage" : "rightImage"];
  const story = !art && image && spread[side];
  return (
    <div
      data-story={story ? side : undefined}
      className={`paper-sheet absolute inset-0 overflow-hidden bg-[var(--sheet)] text-stone-800 [backface-visibility:hidden] ${left ? "rounded-l-xl" : "rounded-r-xl"}`}
    >
      {story && (
        <>
          <div className={`story-frame`} aria-hidden={true} />
          {left && <h3 className={`story-title`}>{copy(spread.title)}</h3>}
        </>
      )}
      <small className={`page-no ${side}`}>
        {SPREADS.indexOf(spread) * 2 + (left ? 1 : 2)}
      </small>
      {image && (
        <div
          className={
            story
              ? `story-art mix-blend-multiply`
              : `absolute inset-y-0 ${left ? "left-0" : "right-0"} ${art ? "w-[200%]" : "w-full"}`
          }
        >
          <Image
            loading={`eager`}
            fill
            alt={copy(spread[left ? "leftAlt" : "rightAlt"] ?? spread.title)}
            src={image}
            draggable={false}
            className={story ? `object-contain` : `object-cover`}
            sizes={
              art
                ? "min(100vw, 1080px)"
                : "(max-width: 767px) 90vw, min(50vw, 540px)"
            }
          />
        </div>
      )}
      {spread[side] && (
        <div
          className={
            story
              ? `story-lines`
              : `absolute inset-0 grid place-items-center text-center text-sm sm:text-base`
          }
        >
          <span
            className={`${image && !story ? "rounded bg-[#fff9eb]/90 px-2 py-1" : ""}`}
          >
            {copy(spread[side])
              .split(/(Eleven|twelfth|Sebelas|kedua belas)/)
              .map((word, i) => (i % 2 ? <u key={i}>{word}</u> : word))}
          </span>
        </div>
      )}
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

// Copy each chapter face once per turn without mounting extra live forms.
function ChapterSlice({ back, left }: { back: boolean; left: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = ref.current!;
    const source = host
      .closest(".spread")
      ?.querySelector(
        `.pair[data-face="${back ? "back" : "front"}"] > section:${left ? "first" : "last"}-of-type`,
      );
    if (!source || !host.offsetWidth) return;
    const copy = source.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    host.replaceChildren(copy);
    copy.scrollTop = source.scrollTop;
    const selects = source.querySelectorAll("select");
    copy.querySelectorAll("select").forEach((select, i) => {
      select.selectedIndex = selects[i].selectedIndex;
    });
    return () => host.replaceChildren();
  }, [back, left]);
  return (
    <div
      ref={ref}
      inert
      className={`chapter-slice ${left ? "left" : "right"}`}
    />
  );
}

const sections = 16;

export function FoldingLeaf({ flip }: { flip: Flip }) {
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
              const spread = SPREADS[back ? flip.toIndex : flip.fromIndex];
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
                    {spread ? (
                      <Page
                        side={left ? "left" : "right"}
                        spread={spread}
                        bend={lift}
                      />
                    ) : (
                      <ChapterSlice back={back} left={left} />
                    )}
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
