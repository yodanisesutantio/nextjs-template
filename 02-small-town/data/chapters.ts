import { wedding as w } from "./site";
export function checkpoints(w: typeof import("./site").wedding) {
  const cafe = w.livestream || w.dressCode?.note || w.dressCode?.colors?.length;
  // x and z locate the interaction ring. Buildings sit behind it.
  const chapters = [
    {
      id: "story",
      x: -7,
      z: -3,
      en: ["Florist", "Our story"],
      idn: ["Toko bunga", "Kisah kami"],
      enabled: w.story.length,
    },
    {
      id: "couple",
      x: -7,
      z: 5,
      en: ["Cottages", "The couple"],
      idn: ["Pondok", "Mempelai"],
      enabled: true,
    },
    {
      id: "event",
      x: 0,
      z: -7,
      en: ["Chapel", "Wedding day"],
      idn: ["Kapel", "Hari pernikahan"],
      enabled: true,
    },
    {
      id: "gallery",
      x: 7,
      z: -3,
      en: ["Studio", "Photo gallery"],
      idn: ["Studio", "Galeri foto"],
      enabled: w.gallery.length,
    },
    {
      id: "rsvp",
      x: 7,
      z: 5,
      en: ["Post office", "RSVP & wishes"],
      idn: ["Kantor pos", "RSVP & ucapan"],
      enabled: true,
    },
    {
      id: "gift",
      x: 6,
      z: 12,
      en: ["Gift shop", "Wedding gift"],
      idn: ["Toko kado", "Hadiah"],
      enabled: w.gifts.length,
    },
    {
      id: "cafe",
      x: -6,
      z: 12,
      en: ["Café", "Guest guide"],
      idn: ["Kafe", "Panduan tamu"],
      enabled: cafe,
    },
  ] as const;
  return chapters.filter((c) => c.enabled);
}
export const stops = checkpoints(w);
export const fountain = {
  id: "thanks",
  x: 0,
  z: 2.4,
  en: ["Fountain", "Thank you"],
  idn: ["Air mancur", "Terima kasih"],
} as const;
export const places = [...stops, fountain];
export type Place = (typeof places)[number];
export const title = (p: Place, id: boolean) => (id ? p.idn : p.en);
