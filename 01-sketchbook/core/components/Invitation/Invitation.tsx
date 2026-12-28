"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Music, VolumeX, MapPin, CalendarPlus } from "lucide-react";
import Image from "next/image";
import { wedding as w, SITE } from "@/data/site";
import Navbar from "../Navbar/Navbar";
import Sketchbook from "../Sketchbook/Sketchbook";
import Responses from "./Responses";
import Gallery from "./Gallery";
import "@fontsource/allura/latin-400.css";
import "./invitation.css";

import {
  chapters,
  links,
  pages,
  chapterStart,
  type Chapter,
} from "@/data/chapters";
import { usePageFlip } from "@/core/hooks/usePageFlip";
import { SPREADS } from "@/data/spreads";
const day = new Date(w.date + "T12:00:00" + w.offset);
function date(options: Intl.DateTimeFormatOptions) {
  return day.toLocaleDateString("en-GB", { ...options, timeZone: w.zone });
}
const numericDate = w.date.split("-").reverse().join(" . ");
function Countdown() {
  const [remaining, set] = useState<number | null>(null);
  useEffect(() => {
    const start = Date.parse(w.date + "T" + w.events[0].start + w.offset);
    const timer = setInterval(update, 1000);
    function update() {
      const seconds = Math.max(0, Math.floor((start - Date.now()) / 1000));
      set(seconds);
      if (!seconds) clearInterval(timer);
    }
    update();
    return () => clearInterval(timer);
  }, []);
  if (remaining === null) return null;
  return (
    <div className={`countdown`}>
      {remaining
        ? [
            ["days", Math.floor(remaining / 86400)],
            ["hours", Math.floor(remaining / 3600) % 24],
            ["minutes", Math.floor(remaining / 60) % 60],
            ["seconds", remaining % 60],
          ].map(([label, n]) => (
            <span key={label}>
              <strong>{String(n).padStart(2, "0")}</strong> {label}
            </span>
          ))
        : "The celebration has begun"}
    </div>
  );
}

function Events() {
  return (
    <>
      {w.events.map((e) => {
        const location = e.venue + ", " + e.address;
        const utc = (time: string) =>
          new Date(w.date + "T" + time + w.offset)
            .toISOString()
            .replace(/[-:]/g, "")
            .split(".")[0] + "Z";
        const calendar = new URLSearchParams({
          action: "TEMPLATE",
          text: w.names + " — " + e.name,
          dates: utc(e.start) + "/" + utc(e.end),
          location,
          ctz: w.zone,
        });
        return (
          <section key={e.name} className={`event-page`}>
            <div className={`sprig`} />
            <h2>{e.name}</h2>
            <small>{e.label}</small>
            <div className={`date-circle`}>
              {date({ weekday: "short" })}
              <b>{date({ day: "numeric" })}</b>
              {date({ month: "short", year: "numeric" })}
            </div>
            <strong>
              {e.start} – {e.end} {w.timezone}
            </strong>
            <em>Doors open at {e.doors}</em>
            <div className={`flourish`}>♡</div>
            <strong>{e.venue}</strong>
            <p>{e.address}</p>
            <div className={`actions`}>
              <a
                target={`_blank`}
                rel={`noreferrer`}
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`}
              >
                <MapPin />
                View Map
              </a>
              <a
                className={`rust`}
                target={`_blank`}
                rel={`noreferrer`}
                href={`https://calendar.google.com/calendar/render?${calendar}`}
              >
                <CalendarPlus />
                Add to Calendar
              </a>
            </div>
          </section>
        );
      })}
    </>
  );
}

function Gifts() {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  return (
    <>
      <section>
        <h2>With love</h2>
        <p>
          Your presence is our favorite gift. If you’d like to give something
          more, you can open the envelope.
        </p>
        <button
          className={`letter`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Image
            src={`/images/letter.webp`}
            alt={``}
            width={200}
            height={200}
          />
          {open ? "Close" : "Open"} envelope
        </button>
      </section>
      <section>
        {open ? (
          w.gifts.map((g) => (
            <div className={`gift`} key={g.label}>
              <small>{g.label}</small>
              <p>{g.holder}</p>
              <strong>{g.number}</strong>{" "}
              <button
                className={`pill`}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(g.number);
                    setNotice(g.label + " copied");
                  } catch {
                    setNotice("Please select and copy the number above.");
                  }
                }}
              >
                Copy
              </button>
            </div>
          ))
        ) : (
          <>
            <div className={`sprig`} />
            <h2>{w.names}</h2>
          </>
        )}
        <p role={`status`}>{open && notice}</p>
      </section>
    </>
  );
}

export default function Invitation() {
  const [phase, setPhase] = useState<
    "closed" | "opening" | "preview" | "reading"
  >("closed");
  const preview = phase === "preview";
  const skipTour = useRef(false);
  const opening = phase === "opening";
  const book = usePageFlip(phase === "reading", preview, () =>
    setPhase("reading"),
  );
  const { index, flip, turn, jump } = book;
  const chapter = phase === "reading" || preview ? pages[index].chapter : null;
  const [guest, setGuest] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  function finish(at: number) {
    jump(at);
    setPhase("reading");
  }

  useEffect(() => {
    let timer: number;
    function sync(event?: HashChangeEvent) {
      if (event) skipTour.current = false;
      else if (skipTour.current) return;
      clearTimeout(timer);
      const hash = location.hash.slice(1) as Chapter;
      if (links.includes(hash)) {
        jump(chapterStart(hash));
        setPhase("reading");
      } else if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        jump(0);
        setPhase("reading");
      } else {
        jump(0);
        setPhase("closed");
        timer = window.setTimeout(
          () => setPhase((value) => (value === "closed" ? "opening" : value)),
          1800,
        );
      }
      window.scrollTo(0, 0);
    }
    const frame = requestAnimationFrame(() => {
      setGuest(
        new URLSearchParams(location.search).get("to")?.trim().slice(0, 140) ||
          "",
      );
      setMuted(sessionStorage.getItem("quiet") === "yes");
      sync();
    });
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("hashchange", sync);
    };
  }, [jump]);

  useEffect(() => {
    if (!preview || flip) return;
    turn("next");
  }, [preview, flip, turn]);

  useEffect(() => {
    if (!preview) return;
    function skip(e: KeyboardEvent) {
      if (["Escape", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        jump(0);
        setPhase("reading");
      }
    }
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [preview, jump]);

  useEffect(() => {
    if (phase !== "reading" || !chapter) return;
    const hash = location.hash.slice(1);
    if (hash !== chapter && (hash || chapter !== "contents")) {
      history.replaceState(
        history.state,
        "",
        chapter === "contents"
          ? location.pathname + location.search
          : "#" + chapter,
      );
    }
    window.scrollTo(0, 0);
  }, [phase, chapter, index]);

  function play() {
    if (audio.current) {
      audio.current.volume = 0.28;
      audio.current.play().catch(() => setPlaying(false));
    }
  }
  function enter() {
    if (!muted) play();
    skipTour.current = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) finish(0);
    else setPhase("opening");
  }
  const previous = pages[(index + pages.length - 1) % pages.length];
  const next = pages[(index + 1) % pages.length];
  function label(page: typeof next) {
    return page.story >= 0 ? SPREADS[page.story].title : chapters[page.chapter];
  }
  return (
    <div
      className={`journal invitation ${chapter ? "chapter-" + chapter : "closed"}`}
    >
      <Navbar
        title={
          chapter && chapter !== "contents" ? chapters[chapter] : SITE.name
        }
      />
      {w.music && (
        <>
          <audio
            ref={audio}
            src={w.music}
            loop
            preload={`none`}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
          <button
            className={`ink-button music`}
            aria-label={
              chapter
                ? playing
                  ? "Mute music"
                  : "Play music"
                : muted
                  ? "Enable music on open"
                  : "Mute music on open"
            }
            onClick={() => {
              const quiet = chapter ? playing : !muted;
              setMuted(quiet);
              sessionStorage.setItem("quiet", quiet ? "yes" : "no");
              if (quiet) audio.current?.pause();
              else if (chapter) play();
            }}
          >
            {(chapter ? !playing : muted) ? <VolumeX /> : <Music />}
          </button>
        </>
      )}
      <main
        data-phase={phase}
        onClick={(event) => {
          const link = (event.target as HTMLElement).closest<HTMLAnchorElement>(
            'a[href^="#"]',
          );
          if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
          const id = link.hash.slice(1) as Chapter;
          if (!links.includes(id)) return;
          event.preventDefault();
          const to = chapterStart(id);
          if (preview) finish(to);
          else if (!flip && to !== index)
            turn(to > index ? "next" : "prev", to);
        }}
      >
        <nav aria-label={`Chapters`}>
          {links.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={chapter === id ? "page" : undefined}
            >
              {(
                {
                  couple: "Couple",
                  event: "Events",
                  rsvp: "RSVP",
                  story: "Story",
                  closing: "Closing",
                  gift: "Gift",
                } as Record<string, string>
              )[id] || chapters[id]}
            </a>
          ))}
        </nav>
        <div className={`book-stage`}>
          {!chapter && (
            <div className={`scene`}>
              <div
                className={`cover-board`}
                onAnimationEnd={(event) => {
                  if (opening && event.animationName === "open-cover") {
                    setPhase(skipTour.current ? "reading" : "preview");
                  }
                }}
              >
                <div className={`sprig`} />
                <h2>{w.names}</h2>
                <div className={`flourish`}>♡</div>
                <div className={`cover-date`}>{numericDate}</div>
                <div className={`guest`}>
                  <small>Dear</small>
                  <span>{guest || w.greeting}</span>
                </div>
                <button className={`rust`} onClick={enter}>
                  Open Invitation <ArrowRight />
                </button>
                <small>A love story in pages</small>
              </div>
              <span className={`note`}>
                our story
                <br />
                begins here ↙
              </span>
            </div>
          )}
          <Sketchbook
            book={book}
            preview={phase !== "reading"}
            renderChapter={(id) => <ChapterPages chapter={id} guest={guest} />}
          />
        </div>
        {!preview && chapter === "event" && <Countdown />}
        {preview && (
          <button
            type={`button`}
            className={`skip-preview`}
            onClick={() => finish(0)}
          >
            Skip intro
          </button>
        )}
        {phase === "reading" && (
          <footer>
            <button type={`button`} onClick={() => turn("prev")}>
              ← {label(previous)}
            </button>
            <button type={`button`} onClick={() => turn("next")}>
              {label(next)} →
            </button>
          </footer>
        )}
      </main>
      {!chapter && (
        <footer>
          {w.names} — {date({ dateStyle: "long" })}
        </footer>
      )}
    </div>
  );
}

function ChapterPages({ chapter, guest }: { chapter: Chapter; guest: string }) {
  return (
    <>
      {" "}
      {chapter === "contents" && (
        <>
          <section>
            <div className={`sprig`} />
            <small>With love, from</small>
            <h2>{w.names}</h2>
            <p>{w.invitation}</p>
            <div className={`flourish`}>♡</div>
            <strong>{date({ dateStyle: "full" })}</strong>
            <a className={`rust`} href={`#story`}>
              Read our story <ArrowRight />
            </a>
          </section>
          <section>
            <h2>Contents</h2>
            <div className={`index-list`}>
              {links.slice(1).map((id, i) => (
                <a key={id} href={`#${id}`}>
                  <small>0{i + 1}</small>
                  {chapters[id]}
                  <ArrowRight />
                </a>
              ))}
            </div>
          </section>
        </>
      )}
      {chapter === "couple" &&
        w.couple.map((person) => (
          <section key={person.role}>
            <small>— {person.role} —</small>
            <div className={`portrait`}>
              <Image
                src={person.image}
                width={480}
                height={480}
                alt={person.name}
              />
            </div>
            <h2>{person.name}</h2>
            <small>{person.relation}</small>
            <p>{person.parents}</p>
          </section>
        ))}
      {chapter === "event" && <Events />}
      {chapter === "gallery" && <Gallery />}
      {chapter === "rsvp" && <Responses guest={guest} />}
      {chapter === "gift" && <Gifts />}
      {chapter === "closing" && (
        <>
          <section>
            <Image
              src={`/images/dance.webp`}
              width={320}
              height={320}
              alt={`The newlyweds dancing`}
            />
          </section>
          <section>
            <h2>Thank you</h2>
            <p>{w.thanks}</p>
            <div className={`flourish`}>♡</div>
            <h2>{w.names}</h2>
            <a href={`#contents`}>Back to contents</a>
            {SITE.instagram && <a href={SITE.instagram}>Instagram</a>}
            {SITE.email && <a href={`mailto:${SITE.email}`}>Email</a>}
            <small>Made with Sketchbook</small>
          </section>
        </>
      )}
    </>
  );
}
