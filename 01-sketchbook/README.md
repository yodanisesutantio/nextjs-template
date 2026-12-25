# Sketchbook

Run `npm ci` and `npm run dev` from this directory, then open [localhost:3000](http://localhost:3000). Run `npm run build` to create a production build.

## Personalize the site

Edit `data/site.ts`. The name appears in the header and browser tab. The description supplies the page metadata. Enter a full Instagram URL and a plain email address to show footer links. Empty strings hide them.

## Add a spread

1. Put your artwork in `public/images/`.
2. In `data/spreads.ts`, add an entry inside the `SPREADS` array. The array order controls the reading order. Keep at least one entry.

```ts
{
  title: "Joo Chiat Shophouse",
  image: "/images/joo-chiat.webp",
  date: "Nov 12, 2023",
  location: "Singapore",
},
```

Only `title` is required. The title, date and location are announced to screen readers when a spread changes.

- For one continuous illustration, use a 2:1 image. The spine crosses its center. The older `spreadImage` field also works.
- For separate square illustrations, use `leftImage` and `rightImage` and omit the full spread image. Images crop to fill their pages.
- Use `left` and `right` for centered text. Delete the sample text fields for artwork without labels.

## Preview

Select the bottom-right ? for a drag demonstration, then choose Next for a keyboard demo. Only the simulated keys fade after the return flip. Choose Replay to repeat either demonstration or Done to close the tour. Reduced motion skips the animations and hides Replay. Use the left and right arrow keys or drag either outer edge. Try the theme button and a narrow viewport before publishing. With a single spread, navigation is disabled.
