import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deadline } from "../core/lib/derive";

test("local RSVP validates the deadline and filters private information", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "little-town-tests-"));
  process.env.RSVP_DIR = dir;
  delete process.env.NEXT_PUBLIC_RSVP_DEMO;
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { GET, POST } = await import("../app/api/rsvp/route");
  const url = "http://localhost/api/rsvp";
  const send = (name: string, message: string) =>
    POST(
      new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          message,
          guests: 1,
          attendance: "Yes",
          website: "",
          song: "Private song",
          guestId: "test-id",
        }),
      }),
    );
  t.mock.method(Date, "now", () => deadline - 1);
  assert.equal((await send("A", "Hello")).status, 200);
  assert.equal((await send("B", "")).status, 200);
  assert.equal((await send("A", "Repeat")).status, 429);
  assert.deepEqual(await (await GET(new Request(url))).json(), [
    { id: 1, name: "A", message: "Hello", created: deadline - 1 },
  ]);
  t.mock.method(Date, "now", () => deadline);
  assert.equal((await send("C", "Late")).status, 403);
});
