# Sketchbook

Use Node 24 with a persistent writable disk. Run `npm ci --legacy-peer-deps` and `npm run dev` here. Open [the invitation](http://localhost:3000/?to=Family%20and%20Friends). Use `npm run build` followed by `npm start` for production.

## Personalize the invitation

Edit `SITE` and `wedding` in `data/site.ts`. The portraits, parents, venues, date and gift identifiers are examples. Replace them and check every destination before sharing. Use an ISO date, local 24-hour times, and a matching time zone, offset and abbreviation. The countdown uses the first event. Keep at least one event.

- Set `SITE_URL` to the public origin before building. Replace `public/images/invitation.jpg` with a 1200 × 630 preview when changing names or date.
- Gallery entries pair the basename of a WebP in `public/images/` with a caption. Empty the gallery or gifts array to omit that chapter.
- Use an empty music path to omit audio. The automatic preview is silent. Choosing Open Invitation starts the waltz unless muted. The music button controls playback after opening.
- Personalize a link with `?to=Clara%20and%20Family`. Append `#event` or `#rsvp` for direct access. Names in links are visible in browser history. They do not authenticate guests.
- Enter Instagram and email values for links on the closing page.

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

## Navigation

On a visit without a chapter link the closed book opens automatically, previews all enabled chapters and the four story spreads, and rests on Contents. Open Invitation skips the preview. During the preview, choose Skip intro, press Escape or choose a chapter. Reduced motion and direct chapter links bypass the preview.

Turn pages across chapters by tapping or dragging the book edges, swiping horizontally, using the arrow keys, or choosing the previous and next links. The ribbon jumps to RSVP. On mobile, each spread stacks its two sheets vertically.

## Replies and moderation

The API stores data in `.invitation/guests.sqlite`. Set `RSVP_DIR` to a private persistent directory outside the public tree for hosting. Use a single Node server with backups or replace `app/api/rsvp/route.ts` with shared storage before running multiple instances or using ephemeral hosting. Only names, public wishes, record IDs and timestamps are returned by the public endpoint. Attendance, party size and song choices remain private.

On the server, with the same `RSVP_DIR` as the app, run these commands after the first guestbook visit.

- `node scripts/replies.mjs list` displays private replies.
- `node scripts/replies.mjs hide 12` hides the wish with ID 12 while keeping its RSVP.
- `node scripts/replies.mjs show 12` restores it.

Anyone with the link can submit. A hidden field and a short duplicate check discourage basic spam. Add host-level rate limiting for public campaigns.
