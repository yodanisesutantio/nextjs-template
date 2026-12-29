import { sampleWishes } from "@/data/sampleWishes";
export type Wish = (typeof sampleWishes)[number];
const endpoint = process.env.NEXT_PUBLIC_RSVP_ENDPOINT?.trim();
export const demo = !endpoint;
const samples = [...sampleWishes];
let last = 0;
export async function wishes(
  offset: number,
  signal: AbortSignal,
): Promise<Wish[]> {
  if (!endpoint) {
    if (offset)
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 1500);
        signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(signal.reason);
          },
          { once: true },
        );
      });
    return samples.slice(offset, offset + 5);
  }
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("offset", String(offset));
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw Error();
  const items = await response.json();
  if (!Array.isArray(items)) throw Error();
  return items;
}
export async function submit(body: Record<string, unknown>) {
  const name = String(body.name || "").trim(),
    message = String(body.message || "").trim();
  if (!name || body.website || Date.now() - last < 3000) throw Error();
  last = Date.now();
  const id =
    crypto.randomUUID?.() ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
  if (!endpoint) {
    if (message)
      samples.unshift({ id: Date.now(), name, message, created: Date.now() });
    return id;
  }
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, name, guestId: id }),
  });
  if (!res.ok) throw Error();
  return id;
}
