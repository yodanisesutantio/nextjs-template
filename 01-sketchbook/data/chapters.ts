import { wedding as w } from "./site";
import { SPREADS } from "./spreads";

export const chapters = {
  contents: "Contents",
  story: "Our Story",
  couple: "The Bride & Groom",
  event: "Save the Date",
  gallery: "Gallery",
  rsvp: "RSVP & Wishes",
  gift: "Wedding Gift",
  closing: "Thank You",
};
export type Chapter = keyof typeof chapters;
export const links = (Object.keys(chapters) as Chapter[]).filter(
  (id) =>
    (id !== "gift" || w.gifts.length > 0) &&
    (id !== "gallery" || w.gallery.length > 0),
);

export const pages = links.flatMap<{chapter: Chapter; story: number}>((chapter) =>
  chapter === "story"
    ? SPREADS.map((_, story) => ({ chapter, story }))
    : [{ chapter, story: -1 }],
);
export function chapterStart(chapter: Chapter) {
  return pages.findIndex((page) => page.chapter === chapter);
}
