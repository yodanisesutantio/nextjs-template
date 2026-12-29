import { deadline } from "@/core/lib/derive";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { wedding } from "@/data/site";

function database() {
  const dir = process.env.RSVP_DIR || ".invitation";
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(dir + "/guests.sqlite");
  db.exec(
    "CREATE TABLE IF NOT EXISTS replies (id INTEGER PRIMARY KEY, name TEXT, attendance TEXT, guests INTEGER, song TEXT, message TEXT, created INTEGER, hidden INTEGER DEFAULT 0)",
  );
  return db;
}
export async function GET(request: Request) {
  if (process.env.NEXT_PUBLIC_RSVP_ENDPOINT !== "/api/rsvp")
    return new Response(null, { status: 404 });
  const offset = Math.max(
    0,
    parseInt(new URL(request.url).searchParams.get("offset") || "0") || 0,
  );
  const db = database();
  try {
    return Response.json(
      db
        .prepare(
          "SELECT id,name,message,created FROM replies WHERE message <> '' AND hidden=0 ORDER BY id DESC LIMIT 5 OFFSET ?",
        )
        .all(offset),
      { headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    db.close();
  }
}
export async function POST(req: Request) {
  if (process.env.NEXT_PUBLIC_RSVP_ENDPOINT !== "/api/rsvp")
    return new Response(null, { status: 404 });
  if (
    !req.headers.get("content-type")?.includes("application/json") ||
    Number(req.headers.get("content-length")) > 8192
  )
    return new Response(null, { status: 400 });
  if (Date.now() >= deadline) return new Response(null, { status: 403 });
  const raw = await req.text();
  if (raw.length > 8192) return new Response(null, { status: 413 });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (
    !body ||
    body.website ||
    !["name", "message", "song"].every((k) => typeof body[k] === "string")
  )
    return new Response(null, { status: 400 });
  const { attendance, guests } = body;
  const name = body.name.trim(),
    message = body.message.trim(),
    song = body.song.trim();
  if (
    !name ||
    name.length > 140 ||
    song.length > 120 ||
    message.length > 600 ||
    !["Yes", "No", "Unsure"].includes(attendance) ||
    !Number.isInteger(guests) ||
    guests < 1 ||
    guests > wedding.maxGuests
  )
    return new Response(null, { status: 400 });
  const db = database();
  try {
    const now = Date.now();
    if (
      db
        .prepare("SELECT id FROM replies WHERE name=? AND created>?")
        .get(name, now - 15000)
    )
      return new Response(null, { status: 429 });
    db.prepare(
      "INSERT INTO replies(name,attendance,guests,song,message,created) VALUES(?,?,?,?,?,?)",
    ).run(
      name,
      attendance,
      attendance === "No" ? 0 : guests,
      song,
      message,
      now,
    );
    return Response.json({ ok: true });
  } finally {
    db.close();
  }
}
