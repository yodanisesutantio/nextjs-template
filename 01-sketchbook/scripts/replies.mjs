import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
const [, , action = "list", id] = process.argv;
const db = new DatabaseSync(
  join(process.env.RSVP_DIR || ".invitation", "guests.sqlite"),
  { readOnly: action === "list" },
);
try {
  if (action === "list") {
    console.table(db.prepare("SELECT * FROM replies ORDER BY id DESC").all());
  } else if (["hide", "show"].includes(action) && /^\d+$/.test(id)) {
    const result = db
      .prepare("UPDATE replies SET hidden=? WHERE id=?")
      .run(Number(action === "hide"), Number(id));
    console.log(result.changes ? "Wish updated" : "No matching reply");
  } else throw Error("Use list, hide ID or show ID");
} finally {
  db.close();
}
