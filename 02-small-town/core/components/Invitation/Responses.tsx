import type { Message } from "@/core/lib/i18n";
import { useLanguage } from "./Language";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { wedding as w } from "@/data/site";
import { demo, submit, wishes as loadWishes, type Wish } from "@/core/lib/rsvp";
import { deadline } from "@/core/lib/derive";
import { ticket } from "@/core/lib/ticket";
export default function Responses({ guest }: { guest: string }) {
  const { text, locale, date } = useLanguage();
  const [attendance, setAttendance] = useState("Yes");
  const [status, setStatus] = useState<Message | "">("");
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [receipt, save] = useState<{ id: string; name: string }>();
  const [closed, close] = useState(false);
  const sending = "Sending…";
  useEffect(() => {
    if (!w.deadline) return;
    const check = () => close(Date.now() >= deadline);
    const timer = setInterval(check, 10000);
    const frame = requestAnimationFrame(check);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
    };
  }, []);
  const [page, setPage] = useState(0);
  const [refresh, update] = useState(0);
  const [failed, fail] = useState(false);
  const [more, setMore] = useState<boolean | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const marker = end.current;
    if (!more || !marker || failed) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setMore(null);
        setPage((i) => i + 1);
      },
      { root: marker.parentElement, rootMargin: "0px 0px 80px" },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [more, failed]);

  useEffect(() => {
    const controller = new AbortController();
    loadWishes(page * 4, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setWishes((old) => [...(page ? old : []), ...items.slice(0, 4)]);
        setMore(items.length > 4);
        fail(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [page, refresh]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (Date.now() >= deadline) {
      close(true);
      return;
    }
    setStatus(sending);
    try {
      const id = await submit({
        ...body,
        attendance,
        guests: Number(body.guests || 1),
      });
      save({ id, name: String(body.name).trim() });
      document.querySelector("dialog[open]")?.scrollTo(0, 0);
      window.dispatchEvent(new Event("rsvp-complete"));
      setStatus(
        demo ? "Demo only. No reply was sent." : "Your reply has been saved.",
      );
      if (end.current?.parentElement) end.current.parentElement.scrollTop = 0;
      setMore(null);
      setPage(0);
      update((i) => i + 1);
    } catch {
      setStatus("Please try again in a few seconds.");
    }
  }
  return (
    <>
      <section className={`response-page`}>
        <h2>RSVP</h2>
        <em>{text("We can’t wait to celebrate with you.")}</em>
        {receipt ? (
          <div className={`receipt`}>
            <span>{receipt.name}</span>
            <strong>
              {attendance === "Yes" ? text("See you there") : text("Thank you")}
            </strong>
            <p role={`status`}>{status && text(status)}</p>
            {attendance === "Yes" && (
              <button
                className={`rust`}
                onClick={() =>
                  ticket(receipt.name, receipt.id, locale).catch(() =>
                    setStatus("Download failed. Try again."),
                  )
                }
              >
                {text("Download bookmark")}
              </button>
            )}
          </div>
        ) : closed ? (
          <p>{text("RSVPs are closed. Thank you for your wishes.")}</p>
        ) : (
          <form onSubmit={send}>
            <label>
              {text("Your name")}
              <input
                required
                name={`name`}
                autoComplete={`name`}
                defaultValue={guest}
                maxLength={140}
              />
            </label>
            <input hidden tabIndex={-1} name={`website`} autoComplete={`off`} />
            <fieldset>
              <legend>{text("Attending?")}</legend>
              {["Yes", "No", "Unsure"].map((a) => (
                <label key={a}>
                  <input
                    type={`radio`}
                    name={`attendance`}
                    checked={attendance === a}
                    onChange={() => setAttendance(a)}
                  />
                  {a === "Yes"
                    ? text("Yes")
                    : a === "No"
                      ? text("No")
                      : text("Unsure")}
                </label>
              ))}
            </fieldset>
            {attendance !== "No" && (
              <label>
                {text("Number of guests")}{" "}
                <select name={`guests`}>
                  {Array.from({ length: w.maxGuests }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {text("Song request (optional)")}
              <input name={`song`} maxLength={120} />
            </label>
            <label>
              {text("Public wish (optional)")}
              <textarea
                name={`message`}
                rows={2}
                maxLength={600}
                placeholder={text(
                  "Your name and wish will appear in the guestbook.",
                )}
              />
            </label>
            <button className={`rust`} disabled={status === sending}>
              {text("Send RSVP")}
            </button>
            {status && <p role={`status`}>{text(status)}</p>}
          </form>
        )}
        {demo && !receipt && (
          <small>{text("Demo · replies aren’t saved")}</small>
        )}
        {w.deadline && !closed && !receipt && (
          <small>
            {text("Kindly reply by")} {date({ dateStyle: "long" }, w.deadline)}
          </small>
        )}
      </section>
      <section className={`response-page`}>
        <h2>{text("Send Wishes ♡")}</h2>
        <em>
          {text("Leave a little love for")} {w.names}
        </em>
        <div className={`wishes`} hidden={!wishes.length && !failed && !more}>
          {wishes.map((item) => (
            <article key={item.id}>
              <b>{item.name[0]}</b>
              <p>{item.message}</p>
              <cite>
                — {item.name} ·{" "}
                {new Date(item.created).toLocaleDateString(locale)}
              </cite>
            </article>
          ))}
          {failed ? (
            <button onClick={() => update((i) => i + 1)}>
              {text("Couldn’t load wishes. Retry")}
            </button>
          ) : wishes.length ? (
            <div ref={end} className={`wishes-end`} role={`status`}>
              {more === false ? (
                text("You’re all caught up")
              ) : more === null ? (
                <>
                  <span className={`wish-spinner`} aria-hidden={true} />
                  {text("Loading wishes…")}
                </>
              ) : null}
            </div>
          ) : null}
        </div>
        {w.gifts.length > 0 && (
          <a className={`letter gift-link`} href={`#gift`}>
            {text("Wedding Gift →")}
          </a>
        )}
      </section>
    </>
  );
}
