// Storage can be disabled in embedded browsers. Keep the current visit usable.
const memory = new Map<string, string>();
export function recall(key: string) {
  try {
    return sessionStorage.getItem(key) ?? memory.get(key);
  } catch {
    return memory.get(key);
  }
}
export function remember(key: string, value: string) {
  memory.set(key, value);
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* In-memory fallback above. */
  }
}
