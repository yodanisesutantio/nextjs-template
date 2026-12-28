import Image from "next/image";
import { useRef, useState } from "react";
import { wedding } from "@/data/site";

export default function Gallery() {
  const photos = wedding.gallery;
  const modal = useRef<HTMLDialogElement>(null);
  const start = useRef(0);
  const [index, set] = useState(0);
  function move(n: number) {
    set((i) => (i + n + photos.length) % photos.length);
  }
  const [photo, caption] = photos[index];
  const split = Math.ceil(photos.length / 2);
  return (
    <>
      {[0, split].map((offset) => (
        <section key={offset}>
          <div className={`prints`}>
            {photos.slice(offset, offset + split).map(([image, label], i) => (
              <button
                key={image}
                onClick={() => {
                  set(i + offset);
                  modal.current?.showModal();
                }}
              >
                <Image
                  src={`/images/${image}.webp`}
                  width={480}
                  height={320}
                  alt={label}
                />
                {label}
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
        <button onClick={() => modal.current?.close()}>Close ×</button>
        <Image
          src={`/images/${photo}.webp`}
          width={1200}
          height={800}
          alt={caption}
        />
        <div className={`actions`}>
          <button onClick={() => move(-1)} aria-label={`Previous photo`}>
            ←
          </button>
          {caption}
          <button onClick={() => move(1)} aria-label={`Next photo`}>
            →
          </button>
        </div>
      </dialog>
    </>
  );
}
