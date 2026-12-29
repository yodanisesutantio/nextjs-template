export type Spread = {
  image?: string;
  date?: string;
  location?: string;
  title: string;
  leftAlt?: string;
  rightAlt?: string;
  left?: string;
  right?: string;
  spreadImage?: string;
  leftImage?: string;
  rightImage?: string;
};

type EventInfo = {
  name: string;
  start: string;
  end: string;
  venue: string;
  label?: string;
  date?: string;
  doors?: string;
  address?: string;
  map?: string;
};
type Wedding = {
  indonesian?: Record<string, string>;
  names: string;
  date: string;
  zone?: string;
  timezone?: string;
  couple: {
    name: string;
    role?: string;
    image?: string;
    relation?: string;
    parents?: string;
  }[];
  events: EventInfo[];
  music?: string;
  greeting?: string;
  deadline?: string;
  maxGuests?: number;
  opening?: string;
  invitation?: string;
  voiceNote?: string;
  thanks?: string;
  story?: Spread[];
  gallery?: [string, string][];
  gifts?: { label: string; holder: string; number: string }[];
  dressCode?: { note?: string; colors?: string[] };
  livestream?: string;
};

export function site(
  input: Partial<
    Record<
      | "name"
      | "description"
      | "collection"
      | "instagram"
      | "email"
      | "theme"
      | "language",
      string
    >
  >,
) {
  return {
    ...{
      name: "Little Town",
      description: "",
      collection: "",
      instagram: "",
      email: "",
    },
    ...input,
    theme: ["sage", "dusty-blue", "plum"].includes(input.theme || "")
      ? input.theme
      : "terracotta",
    language: input.language === "id" ? ("id" as const) : ("en" as const),
  };
}
function checkDate(value: string, field: string) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw Error("wedding." + field + " must use a valid YYYY-MM-DD date");
}
export function configure(input: Wedding) {
  if (!input.names?.trim()) throw Error("wedding.names is required");
  checkDate(input.date, "date");
  if (input.deadline) checkDate(input.deadline, "deadline");
  if (!input.couple?.length || input.couple.some((p) => !p.name?.trim()))
    throw Error("wedding.couple needs at least one named person");
  if (!input.events?.length)
    throw Error("wedding.events needs at least one event");
  const zone = input.zone || "Asia/Jakarta";
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
  } catch {
    throw Error("Invalid wedding.zone");
  }
  const maxGuests = input.maxGuests ?? 4;
  if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 100)
    throw Error("wedding.maxGuests must be 1–100");
  const events = input.events.map((e, i) => {
    const field = "events[" + i + "]";
    if (e.date) checkDate(e.date, field + ".date");
    for (const key of ["start", "end", "doors"] as const) {
      if (key === "doors" && !e.doors) continue;
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(e[key] || ""))
        throw Error("wedding." + field + "." + key + " must use HH:MM");
    }
    if (!e.venue?.trim() || !e.name?.trim() || e.end <= e.start)
      throw Error("Check wedding." + field + " name, venue and end time");
    return { ...e, date: e.date || input.date };
  });
  return {
    greeting: "",
    music: "",
    deadline: "",
    opening: "",
    voiceNote: "",
    invitation: "",
    thanks: "",
    livestream: "",
    story: [] as Spread[],
    gallery: [] as [string, string][],
    gifts: [] as NonNullable<Wedding["gifts"]>,
    ...input,
    zone,
    timezone: input.timezone || zone,
    maxGuests,
    events,
  };
}

export type Look = {
  skin: string;
  hair: "short" | "long" | "bun" | "hijab";
  hairColor: string;
  outfit: string;
  accessory: "none" | "hat" | "flower" | "glasses";
};
export type World = {
  townName: string;
  timeOfDay: "day" | "golden" | "dusk";
  season: "spring" | "autumn";
  showGuestName: boolean;
  guest: Look;
  couple: { brideOutfit: string; groomOutfit: string };
};

export function configureWorld(input: World) {
  for (const [field, color] of Object.entries({
    "guest.skin": input.guest.skin,
    "guest.hairColor": input.guest.hairColor,
    "guest.outfit": input.guest.outfit,
    "couple.brideOutfit": input.couple.brideOutfit,
    "couple.groomOutfit": input.couple.groomOutfit,
  })) {
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color))
      throw Error("world." + field + " must be a hex color such as #bf5340");
  }
  return input;
}
