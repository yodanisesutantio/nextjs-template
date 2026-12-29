"use client";
import { recall, remember } from "@/core/lib/session";
import { useLanguage } from "./Language";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Music, VolumeX, MapPin, CalendarPlus } from "lucide-react";
import Image from "next/image";
import { wedding as w, SITE } from "@/data/site";
import Navbar from "../Navbar/Navbar";
import Sketchbook from "../Sketchbook/Sketchbook";
import Responses from "./Responses";
import Margins from "./Margins";
import Progress from "./Progress";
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
import { details } from "@/core/lib/derive";
import { SaveDate } from "./Calendar";
const numericDate = w.date.split("-").reverse().join(" . ");
function Events({ part }: { part: number }) {
  const { text, date, copy } = useLanguage();
  return (
    <>
      {w.events.slice(part * 2, part * 2 + 2).map((e, i) => {
        const { map, calendar, ics } = details(e);
        const format = (options: Intl.DateTimeFormatOptions) =>
          date(options, e.date);
        return (
          <section key={i} className={`event-page`}>
            <div className={`sprig`} />
            <h2>{e.name}</h2>
            {e.label && <small>{copy(e.label)}</small>}
            <div className={`date-circle`}>
              {format({ weekday: "short" })}
              <b>{format({ day: "numeric" })}</b>
              {format({ month: "short", year: "numeric" })}
            </div>
            <strong>
              {e.start} – {e.end} {w.timezone}
            </strong>
            {e.doors && (
              <em>
                {text("Doors open at")} {e.doors}
              </em>
            )}
            <div className={`flourish`}>♡</div>
            <strong>{e.venue}</strong>
            {e.address && <p>{e.address}</p>}
            <div className={`actions`}>
              <a target={`_blank`} rel={`noreferrer`} href={map}>
                <MapPin />
                {text("View Map")}
              </a>
              <a
                className={`rust`}
                target={`_blank`}
                rel={`noreferrer`}
                href={calendar}
              >
                <CalendarPlus />
                {text("Add to Calendar")}
              </a>
              <a href={ics} download={`event.ics`}>
                .ics
              </a>
            </div>
          </section>
        );
      })}
      {part * 2 + 1 >= w.events.length && (
        <section>
          <h2>{w.names}</h2>
          <p>{date({ dateStyle: "full" }, w.events[part * 2].date)}</p>
          <div className={`sprig`} />
        </section>
      )}
    </>
  );
}

function Gifts() {
  const { text, copy } = useLanguage();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>();
  return (
    <>
      <section>
        <h2>{text("With love")}</h2>
        <p>
          {text(
            "Your presence is our favorite gift. If you’d like to give something more, you can open the envelope.",
          )}
        </p>
        <button
          className={`letter`}
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            if (!open && matchMedia("(max-width:767px)").matches)
              window.dispatchEvent(new Event("gift-open"));
          }}
        >
          <Image
            src={`/images/letter.webp`}
            alt={``}
            width={200}
            height={200}
          />
          {open ? text("Close envelope") : text("Open envelope")}
        </button>
      </section>
      <section>
        {open ? (
          w.gifts.map((g) => (
            <div className={`gift`} key={g.label}>
              <small>{copy(g.label)}</small>
              <p>{g.holder}</p>
              <strong>{g.number}</strong>{" "}
              <button
                className={`pill`}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(g.number);
                    setNotice(g.label);
                  } catch {
                    setNotice(null);
                  }
                }}
              >
                {text("Copy")}
              </button>
            </div>
          ))
        ) : (
          <>
            <div className={`sprig`} />
            <h2>{w.names}</h2>
          </>
        )}
        <p role={`status`}>
          {open &&
            notice !== undefined &&
            (notice === null
              ? text("Please select and copy the number above.")
              : copy(notice) + text(" copied"))}
        </p>
      </section>
    </>
  );
}

export default function Invitation() {
  const { text, date, copy } = useLanguage();
  const [phase, setPhase] = useState<
    "closed" | "opening" | "preview" | "reading"
  >("closed");
  const preview = phase === "preview";
  const destination = useRef(0);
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
      destination.current = links.includes(hash) ? chapterStart(hash) : 0;
      if (event && links.includes(hash)) {
        jump(destination.current);
        setPhase("reading");
      } else {
        jump(0);
        setPhase("closed");
        if (
          !links.includes(hash) &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          timer = window.setTimeout(
            () => setPhase((value) => (value === "closed" ? "opening" : value)),
            3200,
          );
        }
      }
      window.scrollTo(0, 0);
    }
    const frame = requestAnimationFrame(() => {
      setGuest(
        new URLSearchParams(location.search)
          .get("to")
          ?.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "")
          .trim()
          .slice(0, 140) || "",
      );
      setMuted(recall("quiet") === "yes");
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
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      finish(destination.current);
    else setPhase("opening");
  }
  useEffect(() => {
    if (chapter !== "gift") return;
    const reveal = () => turn("next");
    window.addEventListener("gift-open", reveal);
    return () => window.removeEventListener("gift-open", reveal);
  }, [chapter, turn]);
  useEffect(() => {
    if (phase !== "reading" || index !== 0 || recall("peel")) return;
    const edge = document.querySelector(".chapter-contents .edge:last-of-type");
    if (edge) {
      edge.classList.add("show-peel");
      remember("peel", "1");
      return () => edge.classList.remove("show-peel");
    }
  }, [phase, index]);
  const upcoming = SPREADS[pages[index + 1]?.story];
  const previous = pages[(index + pages.length - 1) % pages.length];
  const next = pages[(index + 1) % pages.length];
  function label(page: typeof next) {
    return page.story >= 0
      ? copy(SPREADS[page.story].title)
      : text(chapters[page.chapter]);
  }
  return (
    <div
      className={`journal invitation ${chapter ? "chapter-" + chapter : "closed"}`}
    >
      {phase === "reading" && upcoming && (
        <div hidden aria-hidden={true}>
          {[
            upcoming.leftImage,
            upcoming.rightImage,
            upcoming.image || upcoming.spreadImage,
          ].map(
            (src, i) =>
              src && (
                <Image
                  key={i}
                  src={src}
                  alt={``}
                  width={540}
                  height={540}
                  loading={`eager`}
                  fetchPriority={`low`}
                  sizes={
                    i === 2
                      ? "min(100vw, 1080px)"
                      : "(max-width: 767px) 90vw, min(50vw, 540px)"
                  }
                />
              ),
          )}
        </div>
      )}
      <Navbar
        title={
          chapter && chapter !== "contents"
            ? text(chapters[chapter])
            : SITE.name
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
                  ? text("Mute music")
                  : text("Play music")
                : muted
                  ? text("Enable music on open")
                  : text("Mute music on open")
            }
            onClick={() => {
              const quiet = chapter ? playing : !muted;
              setMuted(quiet);
              remember("quiet", quiet ? "yes" : "no");
              if (quiet) audio.current?.pause();
              else if (chapter) play();
            }}
          >
            {(chapter ? !playing : muted) ? <VolumeX /> : <Music />}
          </button>
        </>
      )}
      {phase === "reading" && <Margins />}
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
          else if (!flip && (to !== index || book.right))
            turn(to > index ? "next" : "prev", to);
        }}
      >
        <nav aria-label={text("Chapters")}>
          <Progress chapter={phase === "reading" ? chapter : null} />
          <select
            className={`chapter-menu`}
            aria-label={text("Chapters")}
            value={chapter || "contents"}
            onChange={(event) => {
              const to = chapterStart(event.target.value as Chapter);
              if (preview) finish(to);
              else if (!flip) turn(to > index ? "next" : "prev", to);
            }}
          >
            {links.map((id) => (
              <option key={id} value={id}>
                {text(chapters[id])}
              </option>
            ))}
          </select>
          {links.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={chapter === id ? "page" : undefined}
            >
              {(
                {
                  couple: text("Couple"),
                  story: text("Story"),
                  save: text("Date"),
                  rsvp: "RSVP",
                  gift: text("Gift"),
                  closing: text("Closing"),
                } as Partial<Record<Chapter, string>>
              )[id] || text(chapters[id])}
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
                    if (skipTour.current) finish(destination.current);
                    else setPhase("preview");
                  }
                }}
              >
                <div className={`sprig`} />
                <h2>{w.names}</h2>
                <div className={`flourish`}>♡</div>
                <div className={`cover-date`}>{numericDate}</div>
                {(guest || copy(w.greeting)) && (
                  <div className={`guest`}>
                    <small>{text("Dear")}</small>
                    <span key={guest}>{guest || copy(w.greeting)}</span>
                  </div>
                )}
                <button className={`rust`} onClick={enter}>
                  {text("Open Invitation")} <ArrowRight />
                </button>
                <small>{text("A love story in pages")}</small>
              </div>
              <span className={`note`}>
                {text("our story")}
                <br />
                {text("begins here ↙")}
              </span>
            </div>
          )}
          <Sketchbook
            book={book}
            preview={phase !== "reading"}
            renderChapter={(id, part) => (
              <ChapterPages chapter={id} part={part} guest={guest} />
            )}
          />
        </div>

        {preview && (
          <button
            type={`button`}
            className={`skip-preview`}
            onClick={() => finish(0)}
          >
            {text("Skip intro")}
          </button>
        )}
        {phase === "reading" && (
          <footer>
            <button type={`button`} onClick={() => turn("prev")}>
              ← <span className={`wide-label`}>{label(previous)}</span>
              <span className={`mobile-label`}>{text("Back")}</span>
            </button>
            <span className={`mobile-label`}>
              {index * 2 + (book.right ? 2 : 1)} / {pages.length * 2}
            </span>
            <button type={`button`} onClick={() => turn("next")}>
              <span className={`wide-label`}>{label(next)}</span>
              <span className={`mobile-label`}>{text("Next")}</span> →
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

function ChapterPages({
  chapter,
  guest,
  part,
}: {
  chapter: Chapter;
  guest: string;
  part: number;
}) {
  const { text, date, copy } = useLanguage();
  return (
    <>
      {" "}
      {chapter === "contents" && (
        <>
          <section>
            <div className={`sprig`} />
            <small>{text("With love, from")}</small>
            <h2>{w.names}</h2>
            {w.opening && <em>{copy(w.opening)}</em>}
            {w.invitation && <p>{copy(w.invitation)}</p>}
            {w.voiceNote && (
              <audio controls preload={`none`} src={w.voiceNote} />
            )}
            <div className={`flourish`}>♡</div>
            <strong>{date({ dateStyle: "full" })}</strong>
            <a className={`rust`} href={`#${links[1]}`}>
              {w.story.length
                ? text("Read our story")
                : text(chapters[links[1]])}{" "}
              <ArrowRight />
            </a>
          </section>
          <section>
            <h2>{text("Contents")}</h2>
            <div className={`index-list`}>
              {links.slice(1).map((id, i) => (
                <a key={id} href={`#${id}`}>
                  <small>{String(i + 1).padStart(2, "0")}</small>
                  {text(chapters[id])}
                  <ArrowRight />
                </a>
              ))}
            </div>
          </section>
        </>
      )}
      {chapter === "couple" &&
        w.couple.slice(part * 2, part * 2 + 2).map((person, i) => (
          <section key={i}>
            {person.role && <small>— {copy(person.role)} —</small>}
            {person.image && (
              <div className={`portrait`}>
                <Image
                  src={person.image}
                  width={480}
                  height={480}
                  alt={person.name}
                />
              </div>
            )}
            <h2>{person.name}</h2>
            {person.relation && <small>{copy(person.relation)}</small>}
            {person.parents && <p>{person.parents}</p>}
          </section>
        ))}
      {chapter === "couple" && part * 2 + 1 >= w.couple.length && (
        <section>
          <div className={`sprig`} />
          <h2>{w.names}</h2>
        </section>
      )}
      {chapter === "save" && <SaveDate />}
      {chapter === "event" && <Events part={part} />}
      {chapter === "gallery" && <Gallery part={part} key={part} />}
      {chapter === "rsvp" && <Responses guest={guest} />}
      {chapter === "gift" && <Gifts />}
      {chapter === "closing" && (
        <>
          <section>
            <Image
              src={`/images/dance.webp`}
              width={320}
              height={320}
              alt={text("The newlyweds dancing")}
            />
          </section>
          <section>
            <h2>{text("Thank you")}</h2>
            {w.thanks && <p>{copy(w.thanks)}</p>}
            <span className={`daisy-sketch`} aria-hidden={true}>
              ❀
            </span>
            <div className={`flourish`}>♡</div>
            <h2>{w.names}</h2>
            <a href={`#contents`}>{text("Back to contents")}</a>
            {SITE.instagram && <a href={SITE.instagram}>Instagram</a>}
            {SITE.email && <a href={`mailto:${SITE.email}`}>Email</a>}
            <small>{text("Made with Sketchbook")}</small>
          </section>
        </>
      )}
    </>
  );
}
