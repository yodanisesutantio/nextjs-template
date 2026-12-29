## JSX attributes

Use template literals for all string literals in JSX attributes and component props, including static values. Keep non-string values and variable references in their original types.

```tsx
<button id={`save`} type={`button`} className={`font-bold`} disabled={isSaving} />
```

## Little Town conventions

Keep UI components in core/components/Invitation. Load the Three.js runtime only after guests choose to explore. Keep the list usable without WebGL. Keep wedding and world settings in data/site.ts and public media under public/. Derive signs, navigation, passport and movement targets from data/chapters.ts. Preserve bilingual copy, accessible HTML panels, the same-origin RSVP contract and the session fallback.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
