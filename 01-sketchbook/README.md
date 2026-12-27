# Sketchbook

Run `npm ci` and `npm run dev` from this directory, then open [localhost:3000](http://localhost:3000). Run `npm run build` to create a production build.

## Personalize the site

Edit `data/site.ts`. The collection name appears beside the heart. The name appears in the header and browser tab. The description supplies the page metadata. Enter a full Instagram URL and a plain email address to show footer links. Empty strings hide them.

## Add a spread

1. Put your artwork in `public/images/`.
2. In `data/spreads.ts`, add an entry inside the `SPREADS` array. The array order controls the reading order. Keep at least one entry.

```ts
{
  title: "One more daisy",
  leftImage: "/images/bouquet.webp",
  left: "Clara bought daisies.\nEleven, to be exact.",
  rightImage: "/images/flower-stall.webp",
  right: "Leo had the twelfth.\nAnd the courage\nto say hello.",
},
```

Only `title` is required. The handwritten caption shows the title, location and date and announces changes to screen readers.

- For one continuous illustration, use a 2:1 image. The spine crosses its center. The older `spreadImage` field also works.
- For separate square illustrations, use `leftImage` and `rightImage` and omit the full spread image. Pair each image with two or three short lines in `left` or `right`. Use `\n` for line breaks. White backgrounds blend into the paper.
- Without an illustration, text is centered. Delete the sample text fields for artwork without labels.

## Preview

Select the bottom-right ? for a drag demonstration, then choose Next for a keyboard demo. Only the simulated keys fade after the return flip. Choose Replay to repeat either demonstration or Done to close the tour. Reduced motion skips the animations and hides Replay. Use the left and right arrow keys or drag either outer edge. Try the theme button and a narrow viewport before publishing. With a single spread, navigation is disabled.

## Opening sequence

The cover opens and previews each spread before returning to the first. Select Skip intro, press Escape or use either arrow key to start reading immediately. Reduced motion bypasses the sequence. The default Sketchbook title uses a hand-drawn SVG. Custom names use a left-to-right ink reveal. Illustrated story pages vary their text placement on each visit and keep it consistent while turning.
