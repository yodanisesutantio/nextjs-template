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

export const SPREADS: [Spread, ...Spread[]] = [
  {
    title: "One more daisy",
    leftAlt: "A bouquet of white daisies",
    rightAlt: "Leo offers Clara one more daisy at the flower stall",
    leftImage: "/images/bouquet.webp",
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
];
