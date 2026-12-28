import { useEffect, useRef, useState, type FormEvent } from "react";
import { wedding as w } from "@/data/site";
import { sampleWishes } from "@/data/sampleWishes";

type Wish = { id: number; name: string; message: string; created: number };
export default function Responses({ guest }: { guest: string }) {
  const [attendance, setAttendance] = useState("Yes");
  const [status, setStatus] = useState("");
  const [wishes, setWishes] = useState<Wish[]>([]);
  const preview = useRef(false);
  const [page, setPage] = useState(0);
  const [refresh, update] = useState(0);
  const [failed, fail] = useState(false);
  const [more, setMore] = useState<boolean | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const marker = end.current;
    if (!more || !marker || failed) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setMore(null);
      setPage((i) => i + 1);
    }, { root: marker.parentElement, rootMargin: "0px 0px 80px" });
    observer.observe(marker);
    return () => observer.disconnect();
  }, [more, failed]);

  useEffect(() => {
    if (page > 0 && preview.current) {
      const timer = window.setTimeout(() => {
        const count = (page + 1) * 4;
        setWishes(sampleWishes.slice(0, count));
        setMore(count < sampleWishes.length);
      }, 1500);
      return () => window.clearTimeout(timer);
    }

    const controller = new AbortController();
    fetch("/api/rsvp?offset=" + page * 4, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((items: Wish[]) => {
        // Preview an empty guestbook locally until the first real wish arrives.
        if (page === 0) {
          preview.current = process.env.NODE_ENV === "development" && !items.length;
        }
        if (preview.current) items = sampleWishes;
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
    setStatus("Sending…");
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...body,
          attendance,
          guests: Number(body.guests || 1),
        }),
      });
      if (!res.ok) throw Error();
      setStatus("Thank you! Your reply has been saved.");
      setMore(null);
      setPage(0);
      update((i) => i + 1);
    } catch {
      setStatus("We couldn’t save your reply. Please try again in a moment.");
    }
  }
  return (
    <>
      <section className={`response-page`}>
        <h2>RSVP</h2>
        <em>We can’t wait to celebrate with you.</em>
        <form onSubmit={send}>
          <label>
            Your name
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
            <legend>Attending?</legend>
            {["Yes", "No", "Unsure"].map((a) => (
              <label key={a}>
                <input
                  type={`radio`}
                  name={`attendance`}
                  checked={attendance === a}
                  onChange={() => setAttendance(a)}
                />
                {a}
              </label>
            ))}
          </fieldset>
          {attendance !== "No" && (
            <label>
              Number of guests{" "}
              <select name={`guests`}>
                {Array.from({ length: w.maxGuests }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Song request (optional)
            <input name={`song`} maxLength={120} />
          </label>
          <label>
            Public wish (optional)
            <textarea
              name={`message`}
              rows={2}
              maxLength={600}
              placeholder={`Your name and wish will appear in the guestbook.`}
            />
          </label>
          <button
            className={`rust`}
            disabled={status === "Sending…" || status.startsWith("Thank")}
          >
            Send RSVP
          </button>
          {status && <p role={`status`}>{status}</p>}
        </form>
        <small>Kindly reply by {w.deadline}</small>
      </section>
      <section className={`response-page`}>
        <h2>Send Wishes ♡</h2>
        <em>Leave a little love for {w.names}</em>
        <div className={`wishes`} hidden={!wishes.length && !failed && !more}>
          {wishes.map((item) => (
            <article key={item.id}>
              <b>{item.name[0]}</b>
              <p>{item.message}</p>
              <cite>
                — {item.name} ·{" "}
                {new Date(item.created).toLocaleDateString("en-GB")}
              </cite>
            </article>
          ))}
          {failed ? (
            <button onClick={() => update((i) => i + 1)}>
              Couldn’t load wishes. Retry
            </button>
          ) : wishes.length ? (
            <div ref={end} className={`wishes-end`} role={`status`}>
              {more === false ? "You’re all caught up" : more === null ? (
                <>
                  <span className={`wish-spinner`} aria-hidden={true} />
                  Loading wishes…
                </>
              ) : null}
            </div>
          ) : null}
        </div>
        {w.gifts.length > 0 && (
          <a className={`letter gift-link`} href={`#gift`}>
            Wedding Gift →
          </a>
        )}
      </section>
    </>
  );
}
