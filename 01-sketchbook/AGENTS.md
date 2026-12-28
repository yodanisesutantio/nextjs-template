## JSX attributes

Use template literals for all string literals in JSX attributes and component props, including static values. Keep non-string values and variable references in their original types.

```tsx
<button id={`save`} type={`button`} className={`font-bold`} disabled={isSaving} />
```

## Component location

Keep React components in `core/components/`, grouped by feature. Place related components together, such as `core/components/Sketchbook/SketchbookFlip.tsx`. Use relative imports within a feature and `@/core/components/...` from elsewhere. Do not create a top-level `components/` directory.

## Template conventions

- Keep site identity, metadata and optional contact links in `data/site.ts`. Keep all spread content in `data/spreads.ts` and local artwork in `public/images/`.
- Keep `app/page.tsx` focused on layout. Use `Sketchbook.tsx` for the book and controls, `FoldingLeaf.tsx` for page rendering and folding, and `core/hooks/usePageFlip.ts` for navigation and gesture state.
- Keep ordinary customization possible through the two data files and images. Prefer sensible defaults, native browser APIs and existing dependencies. Avoid redundant re-exports and unnecessary configuration.
- Update the README when the customization workflow changes. Preserve theme support, touch scrolling outside the grab zones and reduced motion.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
