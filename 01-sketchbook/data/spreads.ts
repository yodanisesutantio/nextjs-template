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
    title: "One more daisy",
    leftImage: "/images/bouquet.webp",
    left: "Clara bought daisies.\nEleven, to be exact.",
    rightImage: "/images/flower-stall.webp",
    right: "Leo had the twelfth.\nAnd the courage\nto say hello.",
  },
  {
    title: "A picnic for two",
    leftImage: "/images/walk.webp",
    left: "On their first date,\nthey took the long way\nto the lake.",
    rightImage: "/images/basket.webp",
    right: "The tea went cold.\nThey were too busy\ntelling stories.",
  },
  {
    title: "By the sea",
    leftImage: "/images/ring.webp",
    left: "Years later, Leo packed\na tiny box instead\nof a picnic.",
    rightImage: "/images/question.webp",
    right: "“Will you marry me?”\nClara said yes before\nhe could finish.",
  },
  {
    title: "You’re invited",
    leftImage: "/images/letter.webp",
    left: "Now there’s a letter\nwith your name on it.",
    rightImage: "/images/dance.webp",
    right: "Come dance with us\non our wedding day!",
  },
];
