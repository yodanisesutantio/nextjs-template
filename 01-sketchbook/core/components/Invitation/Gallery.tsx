import { useLanguage } from "./Language";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { wedding } from "@/data/site";

export default function Gallery({ part }: { part: number }) {
  const { text, copy } = useLanguage();
  const photos = wedding.gallery;
  const prints = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const spread = prints.current?.closest(".spread");
    if (!spread) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("developed");
          observer.unobserve(entry.target);
        }
    });
    spread
      .querySelectorAll(".pair .prints img")
      .forEach((img) => observer.observe(img));
    return () => observer.disconnect();
  }, []);
  const modal = useRef<HTMLDialogElement>(null);
  const start = useRef(0);
  const [index, set] = useState(0);
  const [opened, setOpened] = useState(false);
  function move(n: number) {
    set((i) => (i + n + photos.length) % photos.length);
  }
  const [photo, caption] = photos[index];
  const split = Math.ceil(Math.min(photos.length - part * 6, 6) / 2);
  return (
    <>
      {[part * 6, part * 6 + split].map((offset) => (
        <section key={offset}>
          {offset >= photos.length && (
            <>
              <div className={`sprig`} />
              <h2>{wedding.names}</h2>
            </>
          )}
          <div ref={offset === part * 6 ? prints : null} className={`prints`}>
            {photos.slice(offset, offset + split).map(([image, label], i) => (
              <button
                key={i}
                onClick={() => {
                  setOpened(true);
                  set(i + offset);
                  modal.current?.showModal();
                }}
              >
                <Image
                  src={`/images/${image}.webp`}
                  loading={`lazy`}
                  sizes={`(max-width: 767px) 80vw, 400px`}
                  width={480}
                  height={320}
                  alt={copy(label)}
                />
                {copy(label)}
              </button>
            ))}
          </div>
        </section>
      ))}
      <dialog
        ref={modal}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - start.current;
          if (Math.abs(d) > 40) move(d > 0 ? -1 : 1);
        }}
      >
        <button onClick={() => modal.current?.close()}>
          {text("Close ×")}
        </button>
        {opened && (
          <Image
            src={`/images/${photo}.webp`}
            width={1200}
            height={800}
            alt={copy(caption)}
          />
        )}
        <div className={`actions`}>
          <button onClick={() => move(-1)} aria-label={text("Previous photo")}>
            ←
          </button>
          {copy(caption)}
          <button onClick={() => move(1)} aria-label={text("Next photo")}>
            →
          </button>
        </div>
      </dialog>
    </>
  );
}
