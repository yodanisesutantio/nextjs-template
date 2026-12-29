# Invitation template baseline

Use [01-sketchbook](01-sketchbook/) as the reference for the next numbered template. Keep the buyer settings, RSVP contract and release process consistent. Give each design its own layout, artwork and interactions.

- [Project map](#project-map)
- [Starting the next template](#starting-the-next-template)
- [Receiving RSVPs](#receiving-rsvps)
- [RSVP API contract](#rsvp-api-contract)
- [Release checks](#release-checks)

## Project map

Run commands from the template directory. Sketchbook uses Next.js App Router, React, TypeScript and Node.js 24. The buyer edits [data/site.ts](01-sketchbook/data/site.ts) and replaces assets under `public/`. The deployer sets environment variables separately.

| Path inside a template | Responsibility |
| --- | --- |
| [app/layout.tsx](01-sketchbook/app/layout.tsx) | Fonts, theme provider, document language, title and social preview. Set `SITE_URL` to the public origin before building. |
| [app/page.tsx](01-sketchbook/app/page.tsx) | Entry point. Wraps the invitation in the language provider. |
| [app/globals.css](01-sketchbook/app/globals.css) | Global styles, typography and book surface. |
| [data/site.ts](01-sketchbook/data/site.ts) | `SITE` controls branding, language and theme. `wedding` supplies people, story, schedule, RSVP settings, gifts, gallery, media and translated wording. |
| [core/lib/config.ts](01-sketchbook/core/lib/config.ts) | Configuration types, defaults and validation. Keep required fields explicit and give invalid values field-specific errors. |
| [core/lib/derive.ts](01-sketchbook/core/lib/derive.ts) | Wedding-zone timestamps, deadline, dates, maps, Google Calendar links and ICS downloads. |
| [data/chapters.ts](01-sketchbook/data/chapters.ts) | Chapter order, visibility, spread counts, navigation links and the first spread for each chapter. |
| [data/spreads.ts](01-sketchbook/data/spreads.ts) | Exposes the configured story to the page renderer. Edit the story in `site.ts`. |
| [core/components/Invitation/](01-sketchbook/core/components/Invitation/) | `Invitation.tsx` coordinates the cover, tour, reading state, deep links and chapters. Calendar, Gallery, Responses, Language, Progress and Margins own their respective features. `invitation.css` styles this design. |
| [core/components/Navbar/](01-sketchbook/core/components/Navbar/) | Language picker and theme toggle. [core/lib/i18n.ts](01-sketchbook/core/lib/i18n.ts) supplies English and Indonesian interface strings. |
| [core/components/Sketchbook/](01-sketchbook/core/components/Sketchbook/) | Spread layout, curved paper and page-turn tutorial. [usePageFlip.ts](01-sketchbook/core/hooks/usePageFlip.ts) coordinates gestures, keyboard input and navigation. |
| [public/](01-sketchbook/public/) | Browser-visible artwork, social preview and optional audio. Keep private records outside this directory. |
| [core/lib/session.ts](01-sketchbook/core/lib/session.ts) | Session preferences and progress, with memory fallback. The language provider remembers language separately in local storage. |
| [licenses/](01-sketchbook/licenses/) | Font notices. Track permission to distribute other assets separately. |

### How the pages fit together

1. `site.ts` calls `site()` and `configure()`. The chapter registry turns the resulting data into visible links and pages.
2. The cover reads the guest name from `?to=`. A link such as `/?to=Sam%20Lee#event` opens the chosen chapter after the cover. A guest name in a URL is only a greeting.
3. Desktop shows two pages. Below 768 px, guests read one side at a time. Each story entry creates a spread. People and events are paired, and each gallery spread holds up to six photos. Empty story, gallery and gift arrays remove those chapters.
4. To add a chapter, update the configuration, register its title and count, render the appropriate part in `ChapterPages`, and add language strings. Check contents, deep links, progress, both page sides and the empty case.

## Starting the next template

1. Create a sibling such as `02-garden/` when work begins. Use the source files listed in the [packaging guide](01-sketchbook/DELIVERABLES.md). Keep developer documentation, lockfile and configuration available. Never copy another wedding’s environment files, database, guest records or private media.
2. Update the package name, site identity, social preview, demo content and assets. Use sample details until the buyer supplies their own.
3. Reuse the configuration, date helpers, translations, RSVP client and API contract. For a non-book design, replace the spread renderer, page gestures, paper effects, cover and associated styles. Keep navigation derived from the chapter registry.
4. Give each wedding its own deployment settings and storage. The SQLite table has no wedding identifier. Two websites pointed at the same database will mix replies.
5. Keep the [buyer guide](01-sketchbook/README.md) current. Generate the buyer ZIP only when releasing. An extracted package is a snapshot.

## Receiving RSVPs

**Use a single Next.js application for both the UI and backend.** [Responses.tsx](01-sketchbook/core/components/Invitation/Responses.tsx) collects the form fields. The [RSVP client](01-sketchbook/core/lib/rsvp.ts) checks the name, honeypot and three-second submission interval, generates a ticket ID, and posts to the same-origin [Next.js route](01-sketchbook/app/api/rsvp/route.ts). The route validates the reply and persists it to SQLite. Keep database access inside the server route in future templates.

Live storage is the default. For a sample preview only, set `NEXT_PUBLIC_RSVP_DEMO=true` before building or starting development. The API then returns 404 and the client uses [sample wishes](01-sketchbook/data/sampleWishes.ts). Preview messages disappear on reload. The old endpoint variable is ignored.

### Try the built-in backend locally

1. Leave `NEXT_PUBLIC_RSVP_DEMO` unset. For an isolated test, run `export RSVP_DIR="$(mktemp -d)"` and use that same folder for the app and management script.

2. Restart `npm run dev`. Open [a local test invitation](http://localhost:3000/?to=Test%20Guest#rsvp), tap Open Invitation and submit a test reply before the configured deadline.
3. From a second terminal in `01-sketchbook/`, run the following command.

   ```sh
   node scripts/replies.mjs list
   ```

4. Confirm the row exists, restart the server and list it again. Test a reply with a blank public wish. It should appear in the private list only. A ticket alone does not prove that a reply was saved because demo mode also generates tickets.

The database defaults to `.invitation/guests.sqlite`. The first enabled guestbook read or accepted submission initializes the table. The [management script](01-sketchbook/scripts/replies.mjs) needs access to the same disk. It reads the shell environment directly. If you configured a custom folder, pass it explicitly or export it in that terminal.

```sh
# Example on the host with the persistent volume mounted
export RSVP_DIR=/srv/invitations/example-wedding
node scripts/replies.mjs list
node scripts/replies.mjs hide 12
node scripts/replies.mjs show 12
```

Replace 12 with the numeric row ID. Hiding a wish preserves the private reply. The list contains private attendance details, so avoid sharing its output publicly.

### Receive replies from actual guests

- **Single Node server with persistent storage** — use `/api/rsvp`. Set `RSVP_DIR` to a private writable persistent directory, then build and deploy. Back up the database. Verify that a test reply survives a redeploy.
- **Ephemeral or multiple app instances** — adapt the existing Next.js route to use a shared database before deploying. A local SQLite file on a temporary deployment can disappear or split replies between instances.
- **Email or chat alerts** — the current route saves rows only. To receive notifications, send them from the backend after a successful write. Keep credentials server-side and handle notification retries independently so a failed alert does not create a duplicate RSVP.

Never put tokens or credentials in `NEXT_PUBLIC_*`. Rebuild after changing this setting in production. Local configuration does not configure a deployed site.

## RSVP API contract

### POST

The browser sends JSON to `/api/rsvp`. Example payload

```json
{
  "name": "Test Guest",
  "attendance": "Yes",
  "guests": 2,
  "song": "",
  "message": "Congratulations!",
  "website": "",
  "guestId": "example-random-identifier"
}
```

- The bundled route accepts `Yes`, `No` or `Unsure`. Send an integer from 1 through `wedding.maxGuests` even for a decline. The database records zero guests for `No`.
- Send strings for name, song and message, including empty strings for optional fields. Maximum lengths are 140, 120 and 600 respectively. Keep the honeypot `website` empty.
- The deadline runs through the configured day in the wedding time zone. The built-in route rejects invalid submissions, closed RSVPs and repeats of the same trimmed name within 15 seconds. Later submissions create additional rows. The script lists submissions, so reconcile repeat replies before counting attendees.
- The built-in route returns HTTP 200 with `{"ok":true}` after insertion. The client checks both the HTTP success status and the JSON acknowledgment.
- The client uses `guestId` for the [bookmark ticket](01-sketchbook/core/lib/ticket.ts). The built-in table assigns its own integer ID and does not store `guestId`. The QR is a keepsake, with no check-in validation.

### GET

The guestbook requests `?offset=0`, then 4, 8 and so on. Return a JSON array of up to five visible wishes, newest first. The client shows four and uses the fifth to decide whether to fetch another batch. Each entry exposes only `id`, `name`, `message` and `created` in Unix milliseconds. Exclude blank and hidden wishes. Keep attendance, guest counts and song requests private.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Demo notice still visible | Remove `NEXT_PUBLIC_RSVP_DEMO=true` and restart development or rebuild production. |
| Built-in API returns 404 | Check whether the app was built in demo mode and that the host runs the Next.js server. |
| POST returns 400, 403, 413 or 429 | Check the JSON and guest limit, deadline, payload size or 15-second repeat window, respectively. |
| List command cannot open the database | Initialize the enabled route first. Check the working directory, volume, permissions and shell value of `RSVP_DIR`. |
| A saved reply is missing from the public page | Check whether its message was blank or hidden. Use the private list to confirm attendance. |

## Release checks

- Run `npm ci`, `npm run lint`, `npm run build` and `npm start` with the intended environment.
- Check a small phone and desktop, long names, both languages, optional sections, reduced motion, direct links, map URLs and calendar time zones.
- Submit a test RSVP on the deployed site. Confirm persistence, public field filtering, moderation and deadline handling. Check notification delivery separately if added.
- Review asset permissions and use [DELIVERABLES.md](01-sketchbook/DELIVERABLES.md) to package a clean release.
