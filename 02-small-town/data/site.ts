import { site, configure, configureWorld } from "@/core/lib/config";
// Edit this file and public assets. Empty optional strings or lists hide those items.
// Language: en | id. Theme: terracotta | sage | dusty-blue | plum.
export const SITE = site({
  language: "en",
  theme: "terracotta",
  collection: "Our Story",
  name: "Little Town",
  description: "Join Clara and Leo for a stroll through Daisy Town.",
  // Leave either field empty to hide its link.
  instagram: "",
  email: "",
});

export const wedding = configure({
  // Original wording → Indonesian. Unlisted copy stays in its original language.
  indonesian: {
    "Friends & Family": "Sahabat dan Keluarga",
    "The Bride": "Mempelai Wanita",
    "The Groom": "Mempelai Pria",
    "Daughter of": "Putri dari",
    "Son of": "Putra dari",
    "The ceremony": "Prosesi pernikahan",
    "The reception": "Jamuan pernikahan",
    "One more daisy": "Satu aster lagi",
    "Eleven white daisies tied with a pink ribbon":
      "Sebelas bunga aster putih diikat pita merah muda",
    "Leo offers Clara one more daisy at the flower stall":
      "Leo menawarkan satu aster lagi kepada Clara di kios bunga",
    "Clara bought daisies.\nEleven, to be exact.":
      "Clara membeli bunga aster.\nSebelas, tepatnya.",
    "Leo had the twelfth.\nAnd the courage\nto say hello.":
      "Leo membawa aster kedua belas.\nIa pun memberanikan diri\nmenyapa Clara.",
    "A picnic for two": "Piknik berdua",
    "Clara and Leo walk beside the lake":
      "Clara dan Leo berjalan di tepi danau",
    "Two cups of tea on a picnic blanket":
      "Dua cangkir teh di atas tikar piknik",
    "On their first date,\nthey took the long way\nto the lake.":
      "Saat kencan pertama,\nmereka memilih jalan memutar\nmenuju danau.",
    "The tea went cold.\nThey were too busy\ntelling stories.":
      "Teh mereka sudah dingin.\nKeduanya terlalu asyik\nbercerita.",
    "By the sea": "Di tepi laut",
    "A velvet ring box on a seashell": "Kotak cincin beludru di atas kerang",
    "Leo proposes on the beach": "Leo melamar Clara di pantai",
    "Years later, Leo packed\na tiny box instead\nof a picnic.":
      "Bertahun-tahun kemudian,\nLeo membawa kotak mungil\nsebagai ganti bekal piknik.",
    "“Will you marry me?”\nClara said yes before\nhe could finish.":
      "“Maukah kamu menikah denganku?”\nBelum selesai Leo bertanya,\nClara sudah menjawab, “Ya!”",
    "You’re invited": "Undangan untukmu",
    "An envelope sealed with red wax": "Amplop bersegel lilin merah",
    "Clara and Leo dance together": "Clara dan Leo berdansa bersama",
    "Now there’s a letter\nwith your name on it.":
      "Kini ada sepucuk surat\nbertuliskan namamu.",
    "Come dance with us\non our wedding day!":
      "Ayo berdansa bersama kami\ndi hari pernikahan kami!",
    "Among the daisies": "Di antara bunga aster",
    "The long way home": "Jalan panjang menuju pulang",
    "Just the two of us": "Hanya kita berdua",
    "A question by the sea": "Sebuah tanya di tepi laut",
    "Our first dance": "Dansa pertama kami",
    "A new chapter": "Babak baru",
    "Bank transfer · Sample": "Transfer bank · Contoh",
    "E-wallet · Sample": "Dompet digital · Contoh",
    "Together with our families, we invite you to celebrate our marriage. Come share a meal, a dance and the beginning of our next chapter.":
      "Bersama keluarga, kami mengundang Anda untuk merayakan pernikahan kami. Mari bersantap, berdansa, dan menyambut babak baru dalam hidup kami.",
    "Thank you for being part of our story. Please forgive any mistakes in the spelling of your name or title.":
      "Terima kasih telah menjadi bagian dari kisah kami. Mohon maaf jika ada kesalahan dalam penulisan nama atau gelar Anda.",
  },
  opening: "",
  voiceNote: "",
  livestream: "",
  dressCode: { note: "", colors: [] },
  names: "Clara & Leo",
  greeting: "Friends & Family",
  music: "/music/town.m4a",
  date: "2027-06-14",
  zone: "Asia/Jakarta",
  timezone: "WIB",
  maxGuests: 4,
  deadline: "2027-05-12",
  couple: [
    {
      role: "The Bride",
      name: "Clara Amelia",
      relation: "Daughter of",
      parents: "Daniel Wijaya & Maya Santoso",
      image: "/images/bride.webp",
    },
    {
      role: "The Groom",
      name: "Leo Pratama",
      relation: "Son of",
      parents: "Arif Pratama & Lina Hartono",
      image: "/images/groom.webp",
    },
  ],
  // Copy an event to add another. Optional date: "2027-06-15", map: "https://..."
  events: [
    {
      name: "Akad Nikah",
      label: "The ceremony",
      start: "09:00",
      end: "10:00",
      doors: "08:30",
      venue: "The Botanical Atrium",
      address: "Jl. Kenanga No. 14, Jakarta Selatan, Indonesia",
    },
    {
      name: "Resepsi",
      label: "The reception",
      start: "18:00",
      end: "20:00",
      doors: "17:30",
      venue: "The Grand Ballroom",
      address: "Hotel Mulia, Jl. Asia Afrika, Senayan, Jakarta, Indonesia",
    },
  ],
  // One object per story card, in reading order. Use [] to omit the story.
  story: [
    {
      title: "One more daisy",
      leftAlt: "Eleven white daisies tied with a pink ribbon",
      rightAlt: "Leo offers Clara one more daisy at the flower stall",
      leftImage: "/images/eleven.webp",
      left: "Clara bought daisies.\nEleven, to be exact.",
      rightImage: "/images/flower-stall.webp",
      right: "Leo had the twelfth.\nAnd the courage\nto say hello.",
    },
    {
      title: "A picnic for two",
      leftAlt: "Clara and Leo walk beside the lake",
      rightAlt: "Two cups of tea on a picnic blanket",
      leftImage: "/images/walk.webp",
      left: "On their first date,\nthey took the long way\nto the lake.",
      rightImage: "/images/basket.webp",
      right: "The tea went cold.\nThey were too busy\ntelling stories.",
    },
    {
      title: "By the sea",
      leftAlt: "A velvet ring box on a seashell",
      rightAlt: "Leo proposes on the beach",
      leftImage: "/images/ring.webp",
      left: "Years later, Leo packed\na tiny box instead\nof a picnic.",
      rightImage: "/images/question.webp",
      right: "“Will you marry me?”\nClara said yes before\nhe could finish.",
    },
    {
      title: "You’re invited",
      leftAlt: "An envelope sealed with red wax",
      rightAlt: "Clara and Leo dance together",
      leftImage: "/images/letter.webp",
      left: "Now there’s a letter\nwith your name on it.",
      rightImage: "/images/dance.webp",
      right: "Come dance with us\non our wedding day!",
    },
  ],
  gallery: [
    ["first-meeting", "Among the daisies"],
    ["walk", "The long way home"],
    ["picnic", "Just the two of us"],
    ["proposal", "A question by the sea"],
    ["dance", "Our first dance"],
    ["wedding", "A new chapter"],
  ],
  gifts: [
    {
      label: "Bank transfer · Sample",
      holder: "Clara Amelia",
      number: "DEMO-000-001",
    },
    {
      label: "E-wallet · Sample",
      holder: "Leo Pratama",
      number: "DEMO-000-002",
    },
  ],
  invitation:
    "Together with our families, we invite you to celebrate our marriage. Come share a meal, a dance and the beginning of our next chapter.",
  thanks:
    "Thank you for being part of our story. Please forgive any mistakes in the spelling of your name or title.",
});

// Lighting: day | golden | dusk. Season: spring | autumn.
export const world = configureWorld({
  townName: "Daisy Town",
  timeOfDay: "golden",
  season: "spring",
  showGuestName: true,
  guest: {
    skin: "#c68863",
    hair: "bun",
    hairColor: "#462b23",
    outfit: "#bf5340",
    accessory: "flower",
  },
  couple: { brideOutfit: "#fff4dd", groomOutfit: "#435749" },
});
