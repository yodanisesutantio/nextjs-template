export type Spread = {
  image?: string;
  date?: string;
  location?: string;
  title: string;
  left?: string;
  right?: string;
  spreadImage?: string;
  leftImage?: string;
  rightImage?: string;
};

export const SPREADS: [Spread, ...Spread[]] = [
  {
    title: "Joo Chiat Shophouse",
    left: "Page 1 — Left",
    right: "Page 2 — Right",
  },
  {
    title: "Buddha Tooth Relic Temple",
    left: "Page 3 — Left",
    right: "Page 4 — Right",
  },
  {
    title: "The Merlion",
    left: "Page 5 — Left",
    right: "Page 6 — Right",
  },
  {
    title: "Gardens by the Bay",
    left: "Page 7 — Left",
    right: "Page 8 — Right",
  },
];
