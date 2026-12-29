import { wedding as w } from "./site";
export const chapters = {
  contents: "Contents",
  story: "Our Story",
  couple: "The Bride & Groom",
  save: "Save the Date",
  event: "Events",
  gallery: "Gallery",
  rsvp: "RSVP & Wishes",
  gift: "Wedding Gift",
  closing: "Thank You",
} as const;
export type Chapter = keyof typeof chapters;
const counts: Record<Chapter, number> = {
  contents: 1,
  story: w.story.length,
  couple: Math.ceil(w.couple.length / 2),
  save: 1,
  event: Math.ceil(w.events.length / 2),
  gallery: Math.ceil(w.gallery.length / 6),
  rsvp: 1,
  gift: Number(!!w.gifts.length),
  closing: 1,
};
export const links = (Object.keys(chapters) as Chapter[]).filter(
  (id) => counts[id],
);
export const pages = links.flatMap((chapter) =>
  Array.from({ length: counts[chapter] }, (_, part) => ({
    chapter,
    part,
    story: chapter === "story" ? part : -1,
  })),
);
export function chapterStart(chapter: Chapter) {
  return pages.findIndex((page) => page.chapter === chapter);
}
