// test: Without a right key, it's a 401
const ask = await start();
assert.ok(typeof ask.key === "string" && ask.key.length >= 20, "POST /keys has to answer with a key of 20 characters or more");
for (const authorization of ["", "Bearer ", "Bearer wrong", ask.key]) {
  assert.equal((await ask("GET", "/bookmarks", undefined, { authorization })).status, 401, `Authorization: ${authorization}`);
}
assert.equal((await ask("GET", "/bookmarks")).status, 200);
assert.equal((await ask("GET", "/health", undefined, { authorization: "" })).status, 200, "/health is for everybody");
// test: Nobody sees what belongs to others, or learns that it exists
const ask = await start();
const { data } = await ask("POST", "/bookmarks", link("Secret"));
ask.key = await ask.newKey();
assert.equal((await ask("GET", `/bookmarks/${data.id}`)).status, 404);
assert.equal((await ask("DELETE", `/bookmarks/${data.id}`)).status, 404);
assert.deepEqual((await ask("GET", "/bookmarks")).data.items, []);
assert.deepEqual((await ask("GET", "/bookmarks?search=secret")).data.items, []);
// test: Whoever has the file of the database has no keys
import { readdirSync, readFileSync } from "node:fs";
const ask = await start({ path: "test.db" });
assert.ok(ask.key, "There is no key yet");
await ask("POST", "/bookmarks", link("Trees"));
await ask.stop();
const files = readdirSync(".").filter((name) => name.startsWith("test.db"));
assert.ok(files.length > 0, "test.db has to be there");
for (const name of files) assert.ok(!readFileSync(name).includes(ask.key), `The key is in ${name}`);
// test: Too many requests are a 429 that says how long to wait, for this key only
const ask = await start({ perMinute: 3 });
for (let i = 0; i < 3; i++) assert.equal((await ask("GET", "/bookmarks")).status, 200, `Request ${i + 1}`);
const { status, headers } = await ask("GET", "/bookmarks");
assert.equal(status, 429);
const seconds = Number(headers.get("retry-after"));
assert.ok(seconds >= 1 && seconds <= 60, `Retry-After is ${headers.get("retry-after")}`);
ask.key = await ask.newKey();
assert.equal((await ask("GET", "/bookmarks")).status, 200, "Another key");
