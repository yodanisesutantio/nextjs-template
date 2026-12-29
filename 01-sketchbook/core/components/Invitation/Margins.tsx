import { useEffect, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { useLanguage } from "./Language";

export default function Margins() {
  const { text } = useLanguage();
  const [large, setLarge] = useState(false);
  const [note, show] = useState(false);
  useEffect(() => {
    const hour = new Date().getHours();
    const book = document.querySelector<HTMLElement>(".invitation")!;
    book.dataset.light =
      hour < 6 || hour >= 19 ? "lamp" : hour >= 16 ? "golden" : "day";
    const media = matchMedia(
      "(pointer:fine) and (min-width:1120px) and (prefers-reduced-motion:no-preference)",
    );
    let x = 0,
      y = 0;
    function draw(event: PointerEvent) {
      if (
        !media.matches ||
        event.buttons ||
        !(event.target instanceof HTMLElement) ||
        event.target.closest("nav,button,a,.spread,.scene,header")
      )
        return;
      const distance = Math.hypot(event.clientX - x, event.clientY - y);
      if (distance < 12) return;
      const angle = Math.atan2(event.clientY - y, event.clientX - x);
      x = event.clientX;
      y = event.clientY;
      if (distance > 55) return;
      const mark = document.createElement("i");
      mark.className = "pencil-mark";
      Object.assign(mark.style, {
        left: x + "px",
        top: y + "px",
        rotate: angle + "rad",
        width: distance + "px",
      });
      book.append(mark);
      mark
        .animate([{ opacity: 0.28 }, { opacity: 0 }], 350)
        .finished.then(() => mark.remove());
    }
    window.addEventListener("pointermove", draw);
    return () => window.removeEventListener("pointermove", draw);
  }, []);
  return (
    <div className={`margin-tools`}>
      <button
        type={`button`}
        aria-label={text("Large text")}
        aria-pressed={large}
        onClick={() => setLarge(!large)}
      >
        {large ? <ZoomOut /> : <ZoomIn />}
      </button>
      <button
        type={`button`}
        aria-label={text("A little note")}
        aria-expanded={note}
        onClick={() => show(!note)}
      >
        ❀
      </button>
      {note && (
        <p>{text("The best part of this story is sharing it with you.")}</p>
      )}
    </div>
  );
}
