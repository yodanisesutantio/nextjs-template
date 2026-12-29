import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  CalendarDays,
  Download,
  Copy,
  X,
} from "lucide-react";
import { wedding as w, world, SITE } from "@/data/site";
import { stops, title, type Place } from "@/data/chapters";
import { details, instant } from "@/core/lib/derive";
import { useLanguage } from "./Language";
import Responses from "./Responses";

function EventPanel() {
  const { text, date, copy } = useLanguage();
  const [seconds, set] = useState<number>();
  useEffect(() => {
    const start = Math.min(...w.events.map((e) => instant(e.date, e.start)));
    const tick = () => set(Math.ceil((start - Date.now()) / 1000));
    const frame = requestAnimationFrame(tick),
      timer = setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, []);
  return (
    <>
      <h2>{date({ dateStyle: "full" })}</h2>
      <p>{copy(w.invitation)}</p>
      {seconds !== undefined &&
        (seconds <= 0 ? (
          <b>{text("The celebration has begun")}</b>
        ) : (
          <div className={`countdown`}>
            {(
              [
                ["days", Math.floor(seconds / 86400)],
                ["hours", Math.floor(seconds / 3600) % 24],
                ["minutes", Math.floor(seconds / 60) % 60],
                ["seconds", seconds % 60],
              ] as const
            ).map(([unit, n]) => (
              <div key={unit}>
                <strong>{n}</strong>
                {text(unit)}
              </div>
            ))}
          </div>
        ))}
      {w.events.map((e, i) => {
        const { map, calendar, ics } = details(e);
        return (
          <article key={i}>
            <small>{copy(e.label || "")}</small>
            <h3>{copy(e.name)}</h3>
            <p>
              {date({ dateStyle: "long" }, e.date)}
              <br />
              {e.start} – {e.end} {w.timezone}
              <br />
              {e.doors && text("Doors open at") + " " + e.doors}
            </p>
            <b>{e.venue}</b>
            <p>{e.address}</p>
            <div className={`row`}>
              <a href={map} target={`_blank`} rel={`noreferrer`}>
                <MapPin />
                {text("View Map")}
              </a>
              <a href={calendar} target={`_blank`} rel={`noreferrer`}>
                <CalendarDays />
                Google Calendar
              </a>
              <a download={`wedding-${i + 1}.ics`} href={ics}>
                <Download />
                ICS
              </a>
            </div>
          </article>
        );
      })}
      {w.livestream && <a href={w.livestream}>{text("Watch live")}</a>}
    </>
  );
}
function passport(guest: string, id: boolean, date: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 1250;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff6df";
  c.fillRect(0, 0, 960, 1250);
  c.strokeStyle = "#c77943";
  c.lineWidth = 5;
  c.strokeRect(25, 25, 910, 1200);
  c.textAlign = "center";
  function line(value: string, y: number, size: number) {
    c.fillStyle = "#693a24";
    c.font = size + "px Fraunces,serif";
    c.fillText(value, 480, y, 840);
  }
  line(world.townName + " · " + (id ? "Paspor" : "Passport"), 140, 45);
  line(guest, 250, 70);
  stops.forEach((p, i) => {
    c.save();
    c.translate(230 + (i % 3) * 250, 437 + Math.floor(i / 3) * 218);
    c.rotate(i % 2 ? 0.12 : -0.12);
    c.strokeStyle = c.fillStyle = i % 2 ? "#557853" : "#b8503c";
    c.beginPath();
    c.arc(0, 0, 99, 0, Math.PI * 2);
    c.stroke();
    c.font = "55px sans-serif";
    c.fillText("✓", 0, 0);
    c.font = "bold 26px Nunito";
    c.fillText(title(p, id)[0], 0, 46, 162);
    c.restore();
  });
  line(w.names, 1080, 62);
  line(date, 1155, 36);
  const link = document.createElement("a");
  link.download = "passport.png";
  link.href = canvas.toDataURL();
  link.click();
}
export function Panel({
  place,
  guest,
  complete,
}: {
  place: Place;
  guest: string;
  complete: boolean;
}) {
  const { language, text, copy, date } = useLanguage(),
    id = language === "id";
  const [index, set] = useState(0),
    [message, notify] = useState("");
  const lightbox = useRef<HTMLDialogElement>(null);
  function pager(n: number) {
    return (
      <div className={`row`}>
        <button
          aria-label={text("Back")}
          onClick={() => set((index + n - 1) % n)}
        >
          <ChevronLeft />
        </button>
        {index + 1} / {n}
        <button aria-label={text("Next")} onClick={() => set((index + 1) % n)}>
          <ChevronRight />
        </button>
      </div>
    );
  }
  switch (place.id) {
    case "event":
      return <EventPanel />;
    case "story": {
      const s = w.story[index],
        image = s.leftImage || s.spreadImage || s.image;
      return (
        <>
          <h2>{copy(s.title)}</h2>
          {pager(w.story.length)}
          <p>{[s.date, s.location].filter(Boolean).join(" · ")}</p>
          {image && (
            <Image
              src={image}
              width={420}
              height={210}
              alt={copy(s.leftAlt || "")}
            />
          )}
          <p>{copy(s.left || "")}</p>
          {s.rightImage && (
            <Image
              src={s.rightImage}
              width={420}
              height={210}
              alt={copy(s.rightAlt || "")}
            />
          )}
          <p>{copy(s.right || "")}</p>
        </>
      );
    }
    case "couple":
      return (
        <>
          {w.couple.map((p, i) => (
            <article key={i}>
              {p.image && (
                <Image src={p.image} width={260} height={230} alt={p.name} />
              )}
              <small>{copy(p.role || "")}</small>
              <h2>{p.name}</h2>
              <p>
                {copy(p.relation || "")} {p.parents}
              </p>
            </article>
          ))}
        </>
      );
    case "gallery": {
      const [photo, caption] = w.gallery[index];
      return (
        <>
          <div className={`gallery`}>
            {w.gallery.map(([name, alt], i) => (
              <button
                key={i}
                onClick={() => {
                  set(i);
                  lightbox.current?.showModal();
                }}
              >
                <Image
                  src={`/images/${name}.webp`}
                  width={300}
                  height={200}
                  alt={copy(alt)}
                />
                {copy(alt)}
              </button>
            ))}
          </div>
          <dialog ref={lightbox}>
            <button
              aria-label={text("Close ×")}
              onClick={() => lightbox.current?.close()}
            >
              <X />
            </button>
            <Image
              src={`/images/${photo}.webp`}
              width={850}
              height={590}
              alt={copy(caption)}
            />
            <p>{copy(caption)}</p>
            {pager(w.gallery.length)}
          </dialog>
        </>
      );
    }
    case "rsvp":
      return <Responses guest={guest} />;
    case "gift":
      return (
        <>
          <h2>{text("Wedding Gift")}</h2>
          {w.gifts.map((g, i) => (
            <article key={i}>
              <b>{copy(g.label)}</b>
              <h3>{g.holder}</h3>
              <p>{g.number}</p>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(g.number);
                    notify(g.number + text(" copied"));
                  } catch {
                    notify(text("Please select and copy the number above."));
                  }
                }}
              >
                <Copy />
                {text("Copy")}
              </button>
            </article>
          ))}
          <p role={`status`}>{message}</p>
        </>
      );
    case "cafe":
      return (
        <>
          <h2>{title(place, id)[1]}</h2>
          <p>{copy(w.dressCode?.note || "")}</p>
          {w.dressCode?.colors?.map((color) => (
            <span
              className={`swatch`}
              key={color}
              style={{ background: color }}
              title={color}
            />
          ))}
          {w.livestream && (
            <p>
              <a href={w.livestream}>{text("Watch live")}</a>
            </p>
          )}
        </>
      );
    case "thanks":
      return (
        <>
          <h2>{text("Thank you")}</h2>
          <p>{copy(w.thanks)}</p>
          <h3>{w.names}</h3>
          {complete && (
            <button
              className={`rust`}
              onClick={() =>
                passport(
                  guest || copy(w.greeting),
                  id,
                  date({ dateStyle: "long" }),
                )
              }
            >
              <Download />
              {id ? "Unduh paspor" : "Download passport"}
            </button>
          )}
          <p>
            {SITE.email && <a href={`mailto:${SITE.email}`}>{SITE.email}</a>}{" "}
            {SITE.instagram && <a href={SITE.instagram}>Instagram</a>}
          </p>
        </>
      );
  }
}
