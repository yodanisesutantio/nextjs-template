# Sketchbook wedding invitation

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Open [the invitation](http://localhost:3000/?to=Sam%20%26%20Alex). The Next.js app serves both the invitation and its RSVP API. Submissions are saved by default, even during local development.

## Personalize

Edit **data/site.ts** and replace files under **public/**. Names, family details, artwork, addresses, wishes, dates and gift accounts in the example are samples. Use your own before launch.

1. Set SITE.language to `en` or `id` and SITE.theme to `terracotta`, `sage`, `dusty-blue` or `plum`. The top-left menu lets guests switch between English and Bahasa Indonesia. The browser remembers their choice, overriding the default. For bilingual wording, pair each original phrase with its Indonesian translation in `wedding.indonesian`, including any line breaks. Unlisted phrases and guest wishes stay as written.
2. Set wedding.names and wedding.date. Use YYYY-MM-DD and 24-hour HH:MM. Set zone to an IANA time zone such as Asia/Jakarta. Set timezone to its display label, such as WIB. Check the first event, which drives the countdown and ticket. Each event ends later the same day. An optional event date overrides the wedding date. An empty map uses a search for the venue and address.
3. Keep at least one named person and one event. Copy an object in couple, events, story or gifts to add an entry. Each story object is a spread. Gallery pairs use the image filename without extension and a caption. Six photos fit per spread. Set story, gallery or gifts to [] to remove that chapter. Leave opening, voiceNote, music, livestream, dressCode.note, email or instagram empty to omit them. Use [] for dressCode.colors.
4. Set maxGuests from 1 to 100. The optional deadline is inclusive through the last minute of that date in the wedding zone. Afterward, guests can still read the public wishes. Confirm all map links, downloadable calendars, contact details, media rights and account numbers before sharing.

Example event to add inside wedding.events

```ts
{
  name: "Family lunch", date: "2027-06-15", start: "12:00", end: "14:00",
  doors: "11:45", venue: "Garden Terrace", address: "Jakarta", map: "",
},
```

Example spread to add inside wedding.story

```ts
{
  title: "Our first walk",
  left: "We got lost.", leftImage: "/images/walk.webp", leftAlt: "A couple by the lake",
  right: "And found a picnic.", rightImage: "/images/basket.webp", rightAlt: "A picnic basket",
},
```

## Files to replace

| Inside public | Recommendation |
| --- | --- |
| images/bride.webp, groom.webp | Square portraits, 1000 × 1000, under 250 KB each |
| images/eleven.webp, flower-stall.webp, walk.webp, basket.webp, ring.webp, question.webp, letter.webp, dance.webp | Story art around 1200 px square, under 300 KB each. Use transparent or white edges for the paper blend |
| images/first-meeting.webp, walk.webp, picnic.webp, proposal.webp, dance.webp, wedding.webp | Gallery images around 1600 × 1000, under 700 KB each. Some files are shared with story and closing pages |
| images/share.webp | 1200 × 630 social preview. The title includes names and date |
| images/bouquet.webp, sprig.webp, corner.webp | Cover and page decorations. Keep the existing aspect ratios |
| music/waltz.mp3 | Optional licensed MP3, 96–128 kbps, ideally under 2 MB |
| audio/greeting.mp3 | Optional recording. Add this file and set voiceNote to /audio/greeting.mp3 |

## Receive RSVPs

The form posts to `/api/rsvp` on the same Next.js server. No endpoint configuration is needed. The first guestbook read or accepted submission creates `.invitation/guests.sqlite`. A public wish displays the guest’s name, message and date. Attendance, party size and song requests stay private. The server also saves replies without a wish.

Run these commands on the host from the project directory. Replace 12 with the reply ID.

```sh
node scripts/replies.mjs list
node scripts/replies.mjs hide 12
node scripts/replies.mjs show 12
```

For a VPS, set `RSVP_DIR` to a private, persistent directory outside the deployment folder, such as `/srv/weddings/clara-leo`. Give the app write access. Export the same variable in the terminal running the commands above. Use a separate directory for each wedding and back up the database. The route has basic validation and a 15-second per-name throttle. Add infrastructure-level abuse protection for public launches.

For a preview without writes, set `NEXT_PUBLIC_RSVP_DEMO=true` in `.env.local`. This disables the API and displays twenty sample wishes with simulated loading. Remove the setting to resume saving. Restart development or rebuild production after changing modes. The former `NEXT_PUBLIC_RSVP_ENDPOINT` setting is ignored.

An affirmative reply unlocks a downloadable PNG bookmark. The QR contains a random identifier. It is a keepsake with no check-in validation.

## Deploy and check

Set SITE_URL to the public HTTPS origin. Run `npm run lint`, `npm run build` and `npm start`. Deploy one Next.js server with a persistent disk. Ephemeral storage can lose replies. Keep the SQLite directory, .env files, local builds and guest records out of source packages.

- **How do I invite one family?** Use `/?to=Sam%20%26%20Alex#event`. A direct link shows the cover first, then opens the chosen chapter. URL names are public and capped at 140 characters. They do not authenticate anyone.
- **Why is the preview silent?** The automatic page tour is silent. Tapping Open Invitation starts music unless muted. Use the music control to change playback.
- **How do I navigate?** Swipe, tap the edges or use arrows. Below 768 px the book shows one page at a time. Events and RSVP are always in the bottom bar. The flower records visits for the session.
- **What should I check before sharing?** Test the smallest phones, Safari, large text, reduced motion, gallery gestures, ticket download and a real submission to your chosen service. Ask a guest unfamiliar with the design to find the venue and RSVP unaided.

## Distribution

Font license texts are in licenses/. The repository does not establish commercial redistribution rights for the supplied artwork and soundtrack. Confirm provenance or replace those assets before selling. Keep applicable third-party notices. The example release is for review, with no deployment or publication included.
