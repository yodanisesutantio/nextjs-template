import { SITE, wedding as w } from "@/data/site";
export const locale = SITE.language === "id" ? "id-ID" : "en-GB";
const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: w.zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
// Resolve a local wall clock time using the offset on that particular day.
export function instant(day: string, time: string) {
  const target = Date.parse(day + "T" + time + "Z");
  let value = target;
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      clock.formatToParts(value).map((p) => [p.type, Number(p.value)]),
    );
    const local = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
    );
    if (local === target) return value;
    value += target - local;
  }
  throw Error("Invalid local time in " + w.zone + ": " + day + " " + time);
}
export function date(
  options: Intl.DateTimeFormatOptions,
  day = w.date,
  language = locale,
) {
  return new Date(day + "T12:00Z").toLocaleDateString(language, {
    ...options,
    timeZone: "UTC",
  });
}
export const deadline = w.deadline
  ? instant(w.deadline, "23:59") + 60000
  : Infinity;
export function details(e: (typeof w.events)[number]) {
  const location = [e.venue, e.address].filter(Boolean).join(", ");
  const text = w.names + " — " + e.name;
  const utc = (time: string) =>
    new Date(instant(e.date, time))
      .toISOString()
      .replace(/[-:]/g, "")
      .split(".")[0] + "Z";
  const start = utc(e.start),
    end = utc(e.end);
  const escape = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, "\\$&");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Little Town//Wedding//EN",
    "BEGIN:VEVENT",
    "UID:" + start + "-" + encodeURIComponent(text) + "@small-town",
    "DTSTAMP:" + start,
    "DTSTART:" + start,
    "DTEND:" + end,
    "SUMMARY:" + escape(text),
    "LOCATION:" + escape(location),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return {
    map:
      e.map ||
      "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(location),
    calendar:
      "https://calendar.google.com/calendar/render?" +
      new URLSearchParams({
        action: "TEMPLATE",
        text,
        location,
        dates: start + "/" + end,
        ctz: w.zone,
      }),
    ics: "data:text/calendar;charset=utf-8," + encodeURIComponent(ics),
  };
}
