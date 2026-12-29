import { test } from "node:test";
import assert from "node:assert/strict";
test("demo replies stay in the simulated guestbook and the server is disabled", async () => {
  process.env.NEXT_PUBLIC_RSVP_DEMO = "true";
  const { GET, POST } = await import("../app/api/rsvp/route");
  const request = new Request("http://localhost/api/rsvp");
  assert.equal((await GET(request)).status, 404);
  assert.equal((await POST(request)).status, 404);
  const { submit, wishes } = await import("../core/lib/rsvp");
  assert.ok(await submit({ name: "Sam", message: "A demo wish" }));
  const page = await wishes(0, new AbortController().signal);
  assert.equal(page[0].message, "A demo wish");
});
