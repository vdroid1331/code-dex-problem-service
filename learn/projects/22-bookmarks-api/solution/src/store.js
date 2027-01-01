import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

// The key is random and long, so that one fast hash is enough. Passwords would need a slow one
const hash = (key) => createHash("sha256").update(key).digest("hex");
const toBookmark = (row) => row && { id: row.id, url: row.url, title: row.title, tags: JSON.parse(row.tags) };

/** All SQL is in here. Every query about bookmarks has the user in it. */
export function createStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, key_hash TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users (id),
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      tags TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS bookmarks_of_user ON bookmarks (user_id, id);
  `);
  const sql = {
    addUser: db.prepare("INSERT INTO users (key_hash) VALUES (?)"),
    findUser: db.prepare("SELECT id FROM users WHERE key_hash = ?"),
    add: db.prepare("INSERT INTO bookmarks (user_id, url, title, tags) VALUES (?, ?, ?, ?) RETURNING *"),
    get: db.prepare("SELECT * FROM bookmarks WHERE user_id = ? AND id = ?"),
    delete: db.prepare("DELETE FROM bookmarks WHERE user_id = ? AND id = ?"),
    list: db.prepare(`SELECT * FROM bookmarks WHERE user_id = ? AND id < ? AND title LIKE ? ESCAPE '!' ORDER BY id DESC LIMIT ?`),
  };
  return {
    addUser() {
      const key = randomBytes(24).toString("base64url");
      sql.addUser.run(hash(key));
      return key;
    },
    findUser: (key) => sql.findUser.get(hash(key))?.id,
    add: (user, { url, title, tags }) => toBookmark(sql.add.get(user, url, title, JSON.stringify(tags))),
    get: (user, id) => toBookmark(sql.get.get(user, id)),
    delete: (user, id) => sql.delete.run(user, id).changes > 0,
    /** Pages begin after an id, so what is added in between moves nothing. */
    list(user, { limit, after, search }) {
      const pattern = `%${search.replace(/[!%_]/g, "!$&")}%`;
      // One more, to see whether there is another page
      const rows = sql.list.all(user, after ?? Number.MAX_SAFE_INTEGER, pattern, limit + 1);
      const items = rows.slice(0, limit).map(toBookmark);
      return { items, next: rows.length > limit ? items.at(-1).id : null };
    },
    close: () => db.close(),
  };
}
