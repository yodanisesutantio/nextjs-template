# Packaging Sketchbook for buyers

Work in `01-sketchbook/`. When a release is ready, create a fresh ZIP directly from this project. The buyer should see `README.md` and `package.json` at the root when they unzip it. No separate working copy is needed.

## Folders to include

| Path | Contents |
| --- | --- |
| `app/` | Next.js pages, layout, global styles, favicon and RSVP API |
| `core/` | Components, hooks, translations and shared logic |
| `data/` | Buyer settings, chapter registry, story data and sample wishes |
| `licenses/` | Font licenses and any additional notices required for distribution |
| `public/images/` | Story artwork, portraits, gallery, paper textures and share preview. Omit the unused `invitation.jpg` |
| `public/music/` | Compressed demo soundtrack, if cleared for distribution |
| `public/audio/` | Optional. Include only when the demo uses a voice note |
| `scripts/` | SQLite guestbook management script |

## Root files to include

- `README.md`
- `package.json` and `package-lock.json`
- `next.config.ts`, `tsconfig.json` and `eslint.config.mjs`
- `.gitignore` and `.npmrc`. The current npm configuration contains only `legacy-peer-deps=true`. Never ship credentials or private registry settings.

## Leave out

- **Private data** — `.env*`, `.invitation/`, SQLite databases, guest records, client photos, payment details and private recordings.
- **Generated files** — `node_modules/`, `.next/`, `out/`, `coverage/`, `next-env.d.ts`, `*.tsbuildinfo`, logs and caches.
- **Internal files** — `.git/`, editor settings, `.DS_Store`, `AGENTS.md`, this guide and development tests.
- **Unused assets** — `public/waltz.wav`, the starter SVGs in the root of `public/` and unused image exports.
- **Previous releases** — existing ZIPs, extracted copies and promotional videos. Share the preview video separately.

## Create the ZIP when ready

1. Review `data/site.ts` and the media folders. Use sample details and confirm redistribution rights for every included asset. Replace any uncleared artwork or music and update its path before packaging.
2. Run the following from `01-sketchbook/` in macOS Terminal. It writes a new, timestamped ZIP beside the project. If you added other public asset paths, include them in the command as well.

```sh
archive="../sketchbook-$(date +%Y%m%d-%H%M%S).zip"
zip -r -MM "$archive" \
  app core data licenses scripts public/images public/music \
  README.md package.json package-lock.json next.config.ts \
  tsconfig.json eslint.config.mjs .gitignore .npmrc \
  -x 'public/images/invitation.jpg' '*/.DS_Store' '*/._*' '*/.gitkeep' \
     '*/.env*' '*.sqlite*' '*.db' '*.log'
```

If the demo uses a voice note, add the specific file before verification. Adjust the filename to match `wedding.voiceNote`.

```sh
zip -MM "$archive" public/audio/greeting.mp3
```

## Verify before sending

Run these in the same terminal. Review the file list for private or unused files before sharing.

```sh
unzip -t "$archive"
unzip -Z1 "$archive"
```

With Node.js 24, test a clean install from the actual archive in a temporary directory.

```sh
(
  set -e
  check_dir="$(mktemp -d)"
  unzip -q "$archive" -d "$check_dir"
  cd "$check_dir"
  npm ci
  npm run lint
  npm run build
  npm start -- -p 3100
)
```

Open [the local preview](http://localhost:3100/?to=Sam%20%26%20Alex). Check both languages, mobile and desktop navigation, illustrations, music, calendar links, RSVP and ticket download using synthetic guest details in this temporary copy. Stop the preview with Ctrl+C. Send the verified ZIP.
