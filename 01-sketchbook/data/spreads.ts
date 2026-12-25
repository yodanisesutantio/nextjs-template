export type Spread = {
  id: number;
  title: string;
  left: string;
  right: string;
  spreadImage?: string;
  leftImage?: string;
  rightImage?: string;
};

export const SPREADS: Spread[] = [
  {
    id: 1,
    title: "Joo Chiat Shophouse",
    left: "Page 1 — Left",
    right: "Page 2 — Right",
  },
  {
    id: 2,
    title: "Buddha Tooth Relic Temple",
    left: "Page 3 — Left",
    right: "Page 4 — Right",
  },
  {
    id: 3,
    title: "The Merlion",
    left: "Page 5 — Left",
    right: "Page 6 — Right",
  },
  {
    id: 4,
    title: "Gardens by the Bay",
    left: "Page 7 — Left",
    right: "Page 8 — Right",
  },
];
