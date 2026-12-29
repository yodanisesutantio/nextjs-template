import { test } from "node:test";
import assert from "node:assert/strict";
import { configure } from "../core/lib/config";
import { checkpoints, places } from "../data/chapters";
import { wedding } from "../data/site";
import { details } from "../core/lib/derive";
import { streets, distance } from "../core/town/routes";
const minimal = configure({
  names: "A & B",
  date: "2030-04-21",
  couple: [{ name: "A" }, { name: "B" }],
  events: [
    { name: "Reception", venue: "Garden", start: "14:30", end: "17:00" },
  ],
});
test("minimal, optional and long-content invitations", () => {
  assert.deepEqual(
    checkpoints(minimal).map((s) => s.id),
    ["couple", "event", "rsvp"],
  );
  const full = {
    ...wedding,
    names: "Long name ".repeat(14),
    dressCode: { colors: ["#ffffff"] },
  };
  assert.equal(checkpoints(full).length, 7);
  assert.deepEqual(
    checkpoints({ ...full, gifts: [], gallery: [] }).map((s) => s.id),
    ["story", "couple", "event", "rsvp", "cafe"],
  );
  assert.throws(
    () => configure({ ...minimal, zone: "Invalid" }),
    /wedding.zone/,
  );
});
test("Jakarta event converts to the same UTC instant for Google and ICS", () => {
  const links = details(minimal.events[0]);
  assert.equal(
    new URL(links.calendar).searchParams.get("dates"),
    "20300421T073000Z/20300421T100000Z",
  );
  assert.match(decodeURIComponent(links.ics), /DTSTART:20300421T073000Z/);
});
test("grid detours around the fountain and stops short of inaccessible scenery", () => {
  const map = streets();
  map.block(0, 0, 1.52);
  for (const p of places) {
    const path = map.route({ x: 0, z: 7.8 }, p);
    assert.ok(distance(path.at(-1)!, p) < 0.36);
    assert.ok(path.every((point) => map.free(point.x, point.z)));
  }
  const last = map.route({ x: 0, z: 3 }, { x: 0, z: 0 }).at(-1)!;
  assert.ok(map.free(last.x, last.z));
});
