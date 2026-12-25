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
