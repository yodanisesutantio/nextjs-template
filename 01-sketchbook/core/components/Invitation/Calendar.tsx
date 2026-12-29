import { useLanguage } from "./Language";
import { useEffect, useRef, useState } from "react";
import { wedding as w } from "@/data/site";
import { details, instant } from "@/core/lib/derive";

export function Countdown() {
  const { text } = useLanguage();
  const [seconds, set] = useState<number>();
  useEffect(() => {
    const first = w.events[0],
      target = instant(first.date, first.start);
    function tick() {
      const left = Math.max(0, Math.ceil((target - Date.now()) / 1000));
      set(left);
      if (!left) clearInterval(timer);
    }
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, []);
  if (seconds === undefined) return null;
  if (!seconds) return <p>{text("The celebration has begun")}</p>;
  return (
    <div className={`countdown`}>
      {[86400, 3600, 60, 1].map((unit, i) => (
        <span key={unit}>
          <strong>
            {String(
              Math.floor(seconds / unit) % [Infinity, 24, 60, 60][i],
            ).padStart(2, "0")}
          </strong>{" "}
          {[text("days"), text("hours"), text("minutes"), text("seconds")][i]}
        </span>
      ))}
    </div>
  );
}
function Reveal() {
  const { text, date } = useLanguage();
  const ref = useRef<HTMLCanvasElement>(null);
  const [shown, show] = useState(false);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#806c59ad";
    ctx.lineWidth = 1.7;
    for (let i = 0; i < 190; i++) {
      const y = (i % 95) * 1.44 + 9;
      const span = Math.sqrt(Math.max(0, 1 - ((y - 77) / 70) ** 2)) * 82;
      const tilt = i < 95 ? 12 : -12;
      ctx.beginPath();
      ctx.moveTo(90 - span + Math.random() * 8, y + tilt);
      ctx.quadraticCurveTo(
        92,
        y + Math.random() * 9,
        90 + span - Math.random() * 8,
        y - tilt,
      );
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "destination-out";
    const timer = setTimeout(() => show(true), 4500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <div className={`date-circle reveal`}>
        {date({ weekday: "long" })}
        <b>{date({ day: "numeric" })}</b>
        {date({ month: "long", year: "numeric" })}
        {!shown && (
          <canvas
            ref={ref}
            width={180}
            height={154}
            aria-hidden={true}
            onPointerMove={(e) => {
              if (!e.buttons) return;
              const c = e.currentTarget,
                r = c.getBoundingClientRect(),
                ctx = c.getContext("2d")!;
              ctx.beginPath();
              ctx.arc(
                ((e.clientX - r.left) * 180) / r.width,
                ((e.clientY - r.top) * 154) / r.height,
                22,
                0,
                Math.PI * 2,
              );
              ctx.fill();
            }}
          />
        )}
      </div>
      {!shown && (
        <button className={`reveal-button`} onClick={() => show(true)}>
          {text("Rub or tap to reveal")}
        </button>
      )}
    </>
  );
}
export function SaveDate() {
  const { text, date, copy } = useLanguage();
  const e = w.events[0];
  return (
    <>
      <section>
        <div className={`sprig`} />
        <h2>{text("Save the date")}</h2>
        <Reveal />
        <a
          className={`rust`}
          href={details(e).calendar}
          target={`_blank`}
          rel={`noreferrer`}
        >
          {text("Add to Calendar")}
        </a>
      </section>
      <section>
        <h2>{w.names}</h2>
        <Countdown />
        <p>{date({ dateStyle: "full" }, e.date)}</p>
        {w.dressCode?.note && <p>{copy(w.dressCode.note)}</p>}
        {!!w.dressCode?.colors?.length && (
          <div>
            {w.dressCode.colors.map((color, i) => (
              <span
                className={`dab`}
                key={i}
                title={color}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        )}
        {w.livestream && (
          <a href={w.livestream} target={`_blank`} rel={`noreferrer`}>
            {text("Watch live")}
          </a>
        )}
        <a className={`rust`} href={`#event`}>
          {text("Event details")} →
        </a>
      </section>
    </>
  );
}
