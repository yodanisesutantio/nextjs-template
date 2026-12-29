# Little Town

A wedding invitation guests can explore on foot. **View all info** opens the same invitation without the game. Start with the sample wedding of Clara and Leo in Daisy Town.

## Preview on your computer

Use Node.js 24. Run these commands in the folder containing this README.

```sh
npm ci
NEXT_PUBLIC_RSVP_DEMO=true npm run dev
```

Open [Sam’s invitation](http://localhost:3000/?to=Sam%20Lee) or [go straight to the chapel](http://localhost:3000/?to=Sam%20Lee#event). Replace the name after `?to=` with a URL-encoded greeting. Guests can change the URL, so this is never proof of identity.

In demo mode the guestbook shows samples, replies disappear on refresh and the API returns 404. Without that setting, the app saves real replies by default.

## Personalize the invitation

Edit [data/site.ts](data/site.ts) and the files under [public](public/). All sample venues, contacts and payment details should be checked or replaced. Everything in these locations is public.

| Setting | What to change |
| --- | --- |
| SITE | Choose English (`en`) or Indonesian (`id`). Use `terracotta`, `sage`, `dusty-blue` or `plum` for the controls and buildings. Set the description, email and full Instagram URL. |
| wedding | Set names, greeting, invitation, closing message, wedding date, deadline, guest limit, people and events. Add exact English text and its translation to `indonesian`, including any line breaks. |
| world | Set the town name, guest name tag visibility, clothing colors and starting appearance. Choose `day`, `golden` or `dusk` lighting and `spring` or `autumn` foliage. These settings affect the playable town. The cover is a separate image. |
| world.guest | Use hex colors for skin, hairColor and outfit. Pick short, long, bun or hijab for hair, and none, flower, glasses or hat for accessory. Guests can change their look. |

Keep at least one named person and one event. Enter dates as YYYY-MM-DD and local times as HH:MM in 24-hour format. Each event must end later the same day. Set `zone` to the actual time zone, such as Asia/Jakarta, and `timezone` to the display label, such as WIB. Events inherit the wedding date unless given their own date. Supply an optional full `map` URL to override the venue and address search. The countdown uses the earliest event.

| Link | Content |
| --- | --- |
| #story | Each story object becomes one card. Use leftImage and rightImage with their alt text or one spreadImage. |
| #couple | Couple profiles, optional pictures and parents |
| #event | Schedule, countdown, Google Maps, Google Calendar and ICS files |
| #gallery | Each pair gives a filename without the .webp extension and a caption |
| #rsvp | Attendance, optional song and public wish, guestbook and attending guest’s bookmark |
| #gift | Account labels, holders and numbers with copy buttons |
| #cafe | Dress code note, colors and livestream |
| #thanks | Thank you, optional contact links and completed passport |

Set story, gallery or gifts to an empty array to remove that stop and its stamp. Clear livestream, dressCode.note and dressCode.colors to omit the café. Use empty strings for optional text or audio. Opening words and an optional voiceNote appear in the information list.

Replace the demo illustrations in `public/images` with your own licensed WebP files. Keep the main subject of `share.webp` in the center and leave the upper quarter clear for the title. It serves as the cover, list banner and social preview. Put optional music in `public/music` and voice recordings in `public/audio`. Use paths starting with / in site.ts. Sound starts only when the guest enables it.

## Getting around

Choose **Explore town**, adjust the character or keep the default, and press **Start exploring**. Select **?** in the town to open the three-step tour. Replay a demonstration or press Escape to resume exploring.

Tap a sign, map number or footprints in the information list to walk to a stop. Tap the ground, drag the joystick or use WASD and arrow keys to steer. Drag the scene to rotate and use a mouse wheel to zoom. Press Enter or E, or select the nearby place to interact. Escape closes a panel.

Each stop earns one stamp. The post office requires a successful reply. When all stamps are filled, visit the fountain to download a passport. A closed RSVP prevents new RSVP stamps. All invitation details remain available. Progress lasts for the browser tab session. The language preference is saved separately. Settings include large text, reduced motion, dark panels and graphics quality. Browsers without WebGL can use the list.

## Receive replies

Use a single running Next.js server with a private persistent disk and a separate directory for every wedding. Never put guest files under public. The app uses the same-origin /api/rsvp route and stores replies in `.invitation/guests.sqlite` by default. For ephemeral hosting or multiple instances, first adapt that route to a shared persistent database. Static hosting cannot run the RSVP backend.

For a local live test, stop the demo and run the following. Substitute the permanent address and mounted storage folder when deploying. Configure these variables on the host as well. Remove the demo flag before building and restart after any changes.

```sh
unset NEXT_PUBLIC_RSVP_DEMO
export SITE_URL=http://localhost:3000
export RSVP_DIR="$PWD/.invitation"
npm run lint
npm run build
npm start
```

Open [a test reply](http://localhost:3000/?to=Test%20Guest#rsvp) and submit before the end of the deadline day in the wedding time zone. A blank wish should appear only in the private list. In another terminal set the same RSVP_DIR and run the following, replacing 12 with an actual row ID.

```sh
node scripts/replies.mjs list
node scripts/replies.mjs hide 12
node scripts/replies.mjs show 12
```

The list contains private data. Hiding a wish keeps the reply. A repeated name is blocked for 15 seconds, then a later reply creates another row. Reconcile repeat submissions before counting guests. The bookmark QR is a souvenir. The server saves replies without sending notifications.

Back up the directory. Verify a real test reply survives a restart and redeploy. Check both languages, your actual phone, calendar times, venue links, audio playback and every optional section before sharing. Confirm redistribution permission for all replacement assets. Font licenses and sample media notes are under licenses/.
