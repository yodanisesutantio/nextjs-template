## JSX attributes

Use template literals for all string literals in JSX attributes and component props, including static values. Keep non-string values and variable references in their original types.

```tsx
<button id={`save`} type={`button`} className={`font-bold`} disabled={isSaving} />
```

## Component location

Keep React components in `core/components/`, grouped by feature. Place related components together, such as `core/components/Sketchbook/SketchbookFlip.tsx`. Use relative imports within a feature and `@/core/components/...` from elsewhere. Do not create a top-level `components/` directory.
