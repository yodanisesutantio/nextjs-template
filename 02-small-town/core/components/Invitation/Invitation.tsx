"use client";
import {
  useState,
  useEffect,
  useRef,
  useEffectEvent,
  type PointerEvent,
} from "react";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Globe2,
  MapPinned,
  Music2,
  Moon,
  Sun,
  VolumeX,
  Settings2,
  X,
  Stamp,
  House,
  Navigation,
} from "lucide-react";
import { wedding as w, world, SITE } from "@/data/site";
import { places, stops, title, type Place, fountain } from "@/data/chapters";
import { recall, remember } from "@/core/lib/session";
import type { mount } from "@/core/town/TownScene";
import type { Controls, Options, WorldView } from "@/core/town/navigation";
import Creator from "./Creator";
import TownTour from "./TownTour";
import { Panel } from "./Panels";
import { useLanguage } from "./Language";

type Sheet = Place | "list" | "settings" | "tour";
export default function Invitation() {
  const { language, choose, date, text, copy } = useLanguage(),
    id = language === "id";
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const night = resolvedTheme === "dark";
  const toggleLighting = () => setTheme(night ? "light" : "dark");
  const [mode, modeTo] = useState<"cover" | "creator" | "town">("cover"),
    [sheet, show] = useState<Sheet>(),
    [guest, name] = useState("");
  const [stage, setStage] = useState(0);
  const [notice, setNotice] = useState(false);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(false), 4500);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  const [view, setView] = useState<WorldView>("basic");
  const [no3D, disable3D] = useState(false);
  function selectView(next: WorldView) {
    if (next === view) return;
    loaded(false);
    setStage(0);
    setView(next);
    try {
      localStorage.setItem("town-view", next);
    } catch {}
  }
  const [look, change] = useState(world.guest),
    [ready, loaded] = useState(false),
    [near, nearby] = useState<Place>(),
    [visited, mark] = useState<string[]>([]);
  const [reduced, reduce] = useState(false),
    [large, enlarge] = useState(false),
    [quality, setQuality] = useState("auto"),
    [sound, mute] = useState(false),
    [failed, fail] = useState(false);
  const scene = useRef<ReturnType<typeof mount>>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    dot = useRef<HTMLSpanElement>(null),
    label = useRef<HTMLSpanElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const music = useRef<HTMLAudioElement>(null),
    audio = useRef<AudioContext>(null);
  const controls = useRef<Controls>({ stick: { x: 0, z: 0 } });
  const complete = stops.every((p) => visited.includes(p.id));
  const playing = mode === "town",
    worldOn = mode !== "cover",
    person = guest || copy(w.greeting);
  const options: Options = {
    night,
    view,
    look,
    preview: !playing,
    paused: !!sheet,
    id,
    visited,
    reduced,
    quality,
    celebrate: complete && typeof sheet === "object" && sheet.id === "thanks",
  };
  const all = id ? "Semua info" : "View all info";
  function toggle() {
    const enabled = !sound;
    mute(enabled);
    if (!enabled) {
      music.current?.pause();
      return;
    }
    if (window.AudioContext) {
      audio.current ??= new AudioContext();
      void audio.current.resume();
    }
    if (music.current) {
      music.current.volume = 0.34;
      void music.current.play().catch(() => {});
    }
  }
  function cue(type: string) {
    const ctx = audio.current;
    if (!sound || !ctx) return;
    const step = type === "step",
      bird = type === "bird";
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime;
    tone.frequency.value = step
      ? 116
      : bird
        ? 1900
        : type === "event"
          ? 524
          : type === "gift"
            ? 1040
            : 780;
    if (step || bird)
      tone.frequency.exponentialRampToValueAtTime(step ? 46 : 3200, now + 0.09);
    gain.gain.value = bird ? 0.012 : 0.065;
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + (step ? 0.09 : bird ? 0.23 : 1.3),
    );
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(now + 1.4);
  }
  function stamp(key: string) {
    mark((old) => (old.includes(key) ? old : [...old, key]));
  }
  function open(p: Place) {
    show(p);
    cue(p.id);
    if (p.id !== "rsvp" && p.id !== "thanks") stamp(p.id);
    history.replaceState(null, "", "#" + p.id);
  }
  function back(next?: Sheet) {
    show(next);
    history.replaceState(null, "", location.pathname + location.search);
  }
  const followHash = useEffectEvent(() => {
    const key = location.hash.slice(1),
      p = places.find((v) => v.id === (key === "date" ? "event" : key));
    if (p) open(p);
  });
  const keyFor = (to: string) => "town-" + w.date + "-" + to;
  const saved = useRef(false);
  useEffect(() => {
    const to = (new URLSearchParams(location.search).get("to") || "")
      .trim()
      .slice(0, 140);
    const frame = requestAnimationFrame(() => {
      setMounted(true);
      try {
        const preferred = localStorage.getItem("town-view");
        if (preferred === "detailed" || preferred === "2d") setView(preferred);
        const q = localStorage.getItem("town-graphics");
        if (q && ["0", "1", "2"].includes(q)) setQuality(q);
      } catch {}
      name(to);
      reduce(matchMedia("(prefers-reduced-motion: reduce)").matches);
      mark(
        (recall(keyFor(to)) || "")
          .split(",")
          .filter((k) => stops.some((p) => p.id === k)),
      );
      saved.current = true;
      followHash();
    });
    function received() {
      stamp("rsvp");
    }
    const hash = () => followHash();
    window.addEventListener("hashchange", hash);
    window.addEventListener("rsvp-complete", received);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("rsvp-complete", received);
      void audio.current?.close();
    };
  }, []);
  useEffect(() => {
    if (saved.current) remember(keyFor(guest), visited.join(","));
  }, [visited, guest]);
  const arrive = useEffectEvent(open),
    effect = useEffectEvent(cue),
    current = useEffectEvent(() => options);
  useEffect(() => {
    if (!worldOn) return;
    let cancelled = false;
    function fallback() {
      if (cancelled) return;
      if (view === "detailed") {
        cancelled = true;
        loaded(false);
        setView("basic");
        setNotice(true);
        return;
      }
      if (view !== "2d" && current().preview) {
        disable3D(true);
        loaded(false);
        setView("2d");
        return;
      }
      fail(true);
      modeTo("cover");
      nearby(undefined);
      show("list");
      loaded(false);
    }
    const renderer =
      view === "2d"
        ? import("@/core/town/Town2D")
        : view === "detailed"
          ? import("@/core/town/detail")
          : import("@/core/town/TownScene");
    renderer
      .then(async ({ mount }) => {
        if (cancelled) return;
        if (
          view !== "2d" &&
          !canvas.current?.getContext("webgl2", {
            antialias: true,
            alpha: true,
          })
        ) {
          fallback();
          return;
        }
        if (view === "detailed") {
          setStage(1);
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          );
          if (cancelled) return;
        }
        scene.current = mount(
          canvas.current!,
          dot.current!,
          label.current!,
          controls.current,
          {
            near: nearby,
            arrive: (p) => arrive(p),
            fail: fallback,
            cue: (type) => effect(type),
          },
          current(),
        );
        if (scene.current.warm) {
          setStage(2);
          await scene.current.warm();
        }
        if (!cancelled) loaded(true);
      })
      .catch((e) => {
        if (process.env.NODE_ENV === "development") console.error(e);
        fallback();
      });
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [worldOn, view]);
  useEffect(() => {
    scene.current?.update(current());
  }, [look, playing, sheet, id, visited, reduced, quality, complete, night]);
  useEffect(() => {
    if (!playing || sheet || !sound || night) return;
    const timer = setInterval(() => effect("bird"), 9100);
    return () => clearInterval(timer);
  }, [playing, sheet, sound, night]);
  useEffect(() => {
    const d = dialog.current;
    if (!sheet) {
      d?.close();
      return;
    }
    d?.showModal();
    d?.scrollTo(0, 0);
    d?.querySelector("button")?.focus();
  }, [sheet]);
  function walk(p: Place) {
    back();
    controls.current.walk?.(p);
  }
  function stick(e: PointerEvent<HTMLButtonElement>) {
    const el = e.currentTarget;
    if (e.type === "pointerdown") el.setPointerCapture(e.pointerId);
    if (!el.hasPointerCapture(e.pointerId)) return;
    const rect = el.getBoundingClientRect(),
      x = e.clientX - rect.left - rect.width / 2,
      z = e.clientY - rect.top - rect.height / 2;
    const length = Math.max(30, Math.hypot(x, z));
    controls.current.stick = { x: x / length, z: z / length };
    el.style.setProperty(
      "--shift",
      "translate(" + (x / length) * 26 + "px," + (z / length) * 26 + "px)",
    );
  }
  function reset(e: PointerEvent<HTMLButtonElement>) {
    controls.current.stick = { x: 0, z: 0 };
    e.currentTarget.style.removeProperty("--shift");
  }
  const selectLanguage = (
    <button
      onClick={() => choose(id ? "en" : "id")}
      aria-label={text("Language")}
    >
      <Globe2 />
      {id ? "ID" : "EN"}
    </button>
  );
  const info = (
    <button className={`info`} onClick={() => show("list")}>
      <BookOpen />
      {all}
    </button>
  );
  const settings = id ? "Pengaturan" : "Settings";
  const displayName = w.names.split("&");
  return (
    <main
      className={`${mode} ${large ? "large" : ""} ${reduced ? "still" : ""}`}
    >
      {w.music && <audio ref={music} src={w.music} loop preload={`none`} />}
      {!playing && <div className={`landscape`} />}
      {worldOn && (
        <canvas
          key={view}
          ref={canvas}
          tabIndex={-1}
          aria-label={world.townName || SITE.name}
        />
      )}
      {notice && (
        <div className={`town-notice`} role={`status`}>
          {id
            ? "Beralih ke 3D dasar agar tetap lancar."
            : "Switched to Basic 3D for smoother play."}
        </div>
      )}
      <header>
        {mode === "cover" ? (
          <div className={`brand`}>
            <i className={`daisy`} />
            {world.townName || SITE.name}
          </div>
        ) : (
          <button
            aria-label={text("Back")}
            onClick={() => {
              modeTo("cover");
              loaded(false);
              nearby(undefined);
            }}
          >
            <House />
          </button>
        )}
        {playing && info}
        <nav>
          {!playing && selectLanguage}
          <button
            type={`button`}
            className={`lighting`}
            aria-label={text("Night mode")}
            title={text("Night mode")}
            aria-pressed={mounted ? night : undefined}
            onClick={toggleLighting}
          >
            <Moon className={`moon`} />
            <Sun className={`sun`} />
          </button>
          <button
            aria-label={sound ? text("Mute music") : text("Play music")}
            onClick={toggle}
          >
            {sound ? <Music2 /> : <VolumeX />}
          </button>
          <button aria-label={settings} onClick={() => show("settings")}>
            <Settings2 />
          </button>
        </nav>
      </header>
      {mode === "cover" && (
        <>
          <section className={`hero`}>
            <div className={`eyebrow`}>
              {id ? "Pernikahan" : "The wedding of"}
            </div>
            <h1
              style={{
                fontSize:
                  w.names.length > 14
                    ? `clamp(1.3rem,${Math.min(6, 140 / w.names.length)}vw,6.4vh)`
                    : undefined,
              }}
            >
              {displayName.map((part, i) => (
                <span key={i}>
                  {i > 0 && <em>&amp;</em>}
                  {part.trim()}
                </span>
              ))}
            </h1>
            <div className={`date`}>
              {date({ weekday: "long" })} <i />{" "}
              {date({ day: "numeric", month: "long", year: "numeric" })}
            </div>
            {person && (
              <div className={`dear`}>
                {text("Dear")} <strong>{person}</strong>
              </div>
            )}
          </section>
          <footer>
            <button
              className={`rust explore`}
              onClick={() => {
                setStage(0);
                if (failed) show("list");
                else modeTo("creator");
              }}
            >
              <MapPinned />
              {failed ? all : id ? "Jelajahi kota" : "Explore town"}
              <ArrowRight />
            </button>
            {!failed && info}
          </footer>
        </>
      )}
      {mode === "creator" && (
        <>
          <Creator
            {...{ view, selectView, no3D, look, change, ready, stage }}
            start={() => modeTo("town")}
          />
          <div className={`skip`}>{info}</div>
        </>
      )}
      {worldOn && (
        <div hidden={!playing} className={`town-controls`}>
          <span ref={label} className={`nametag`}>
            {world.showGuestName && guest}
          </span>
          <div className={`map`}>
            {places.map((p, i) => (
              <button
                className={visited.includes(p.id) ? "done" : ""}
                key={p.id}
                title={title(p, id)[0]}
                aria-label={title(p, id)[0]}
                style={{
                  left: 50 + p.x * 3.68 + "%",
                  top: 50 + p.z * 3.38 + "%",
                }}
                onClick={() => walk(p)}
              >
                {visited.includes(p.id) ? (
                  <Check />
                ) : p.id === "thanks" ? (
                  "✦"
                ) : (
                  i + 1
                )}
              </button>
            ))}
            <span ref={dot} className={`player`}>
              <Navigation />
            </span>
          </div>
          <button
            aria-label={id ? "Paspor" : "Passport"}
            className={`passport`}
            onClick={() => show("list")}
          >
            <Stamp />
            {stops.filter((p) => visited.includes(p.id)).length} /{" "}
            {stops.length}
          </button>
          <button
            type={`button`}
            className={`tour-help`}
            aria-label={text("How to explore")}
            aria-haspopup={`dialog`}
            onClick={() => show("tour")}
          >
            ?
          </button>
          {!near && (
            <p className={`tip`}>
              {complete ? (
                <button onClick={() => walk(fountain)}>
                  {id ? "Ke air mancur" : "Visit the fountain"} <Footprints />
                </button>
              ) : (
                <>
                  {!visited.length && (
                    <b>
                      {id ? "Selamat datang" : "Welcome"}, {person}!
                    </b>
                  )}
                  {id
                    ? "Ketuk tujuan atau gunakan tombol panah"
                    : "Tap a place or use the arrow keys"}
                </>
              )}
            </p>
          )}
          <button
            aria-label={id ? "Gerak" : "Move"}
            className={`stick`}
            onPointerDown={stick}
            onPointerMove={stick}
            onLostPointerCapture={reset}
          >
            <i />
          </button>
          {near && (
            <button
              className={`rust interact`}
              aria-keyshortcuts={`Enter E`}
              onClick={() => open(near)}
            >
              {title(near, id)[1]}
              <ArrowRight />
            </button>
          )}
        </div>
      )}
      <dialog
        ref={dialog}
        className={sheet === "tour" ? "town-tour" : undefined}
        closedby={sheet === "tour" ? "any" : "closerequest"}
        onCancel={(e) => {
          if (e.target !== e.currentTarget) return;
          e.preventDefault();
          back();
        }}
        aria-label={
          sheet === "tour"
            ? text("Town tour")
            : sheet === "list"
              ? all
              : typeof sheet === "object"
                ? title(sheet, id)[1]
                : settings
        }
      >
        {sheet === "tour" ? (
          <TownTour close={() => back()} reduced={reduced} />
        ) : (
          <div className={`bar`}>
            {typeof sheet === "object" ? (
              <button onClick={() => back("list")}>
                <ChevronLeft />
                {all}
              </button>
            ) : (
              selectLanguage
            )}
            <button
              onClick={() => enlarge(!large)}
              aria-pressed={large}
              aria-label={text("Large text")}
            >
              Aa
            </button>
            <button aria-label={text("Close ×")} onClick={() => back()}>
              <X />
            </button>
          </div>
        )}
        {sheet === "settings" && (
          <>
            <h2>{settings}</h2>
            <label>
              {text("Large text")}
              <input
                type={`checkbox`}
                checked={large}
                onChange={() => enlarge(!large)}
              />
            </label>
            <label>
              {id ? "Kurangi gerakan" : "Reduce motion"}
              <input
                type={`checkbox`}
                checked={reduced}
                onChange={() => reduce(!reduced)}
              />
            </label>
            <label>
              {text("Night mode")}
              <input
                type={`checkbox`}
                checked={night}
                onChange={toggleLighting}
              />
            </label>
            <label hidden={worldOn && view === "2d"}>
              {id ? "Grafis" : "Graphics"}
              <select
                value={quality}
                onChange={(e) => {
                  setQuality(e.target.value);
                  try {
                    localStorage.setItem("town-graphics", e.target.value);
                  } catch {}
                }}
              >
                {(id
                  ? ["Otomatis", "Rendah", "Sedang", "Tinggi"]
                  : ["Auto", "Low", "Medium", "High"]
                ).map((v, i) => (
                  <option key={v} value={i ? i - 1 : "auto"}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {info}
          </>
        )}
        {sheet === "list" && (
          <>
            <div className={`banner`} />
            <h2>{w.names}</h2>
            <b>{date({ dateStyle: "long" })}</b>
            {failed && (
              <p>
                {id
                  ? "Mode daftar aktif di perangkat ini."
                  : "List mode is active on this device."}
              </p>
            )}
            {w.opening && <p>{copy(w.opening)}</p>}
            {w.voiceNote && <audio controls src={w.voiceNote} />}
            <p>{copy(w.invitation)}</p>
            {places.map((p, i) => (
              <div className={`entry`} key={p.id}>
                <button onClick={() => open(p)}>
                  <span>
                    {visited.includes(p.id) ? (
                      <Check />
                    ) : p.id === "thanks" ? (
                      "✦"
                    ) : (
                      i + 1
                    )}
                  </span>
                  <div>
                    {title(p, id)[1]}
                    <small>{title(p, id)[0]}</small>
                  </div>
                  <ChevronRight />
                </button>
                {playing && (
                  <button
                    aria-label={
                      (id ? "Jalan ke " : "Walk to ") + title(p, id)[0]
                    }
                    onClick={() => walk(p)}
                  >
                    <Footprints />
                  </button>
                )}
              </div>
            ))}
          </>
        )}
        {typeof sheet === "object" && (
          <div
            key={sheet.id}
            className={sheet.id === "thanks" && complete ? "party" : ""}
          >
            {sheet.id === "thanks" && complete && !reduced && (
              <div className={`petals`} aria-hidden={true}>
                {Array.from({ length: 24 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      left: ((i * 37) % 100) + "%",
                      animationDelay: i * 0.09 + "s",
                    }}
                  />
                ))}
              </div>
            )}
            <small>{title(sheet, id)[0]}</small>
            <Panel guest={guest} place={sheet} complete={complete} />
          </div>
        )}
      </dialog>
    </main>
  );
}
