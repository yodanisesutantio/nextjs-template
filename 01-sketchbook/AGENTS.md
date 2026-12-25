## JSX attributes

Use template literals for all string literals in JSX attributes and component props, including static values. Keep non-string values and variable references in their original types.

```tsx
<button id={`save`} type={`button`} className={`font-bold`} disabled={isSaving} />
```
