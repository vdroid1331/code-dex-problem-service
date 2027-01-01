// test: A bookmark can be added, read and deleted
const ask = await start();
const made = await ask("POST", "/bookmarks", link("Trees", { tags: ["cs"] }));
assert.equal(made.status, 201, made.text);
const { id, ...rest } = made.data;
assert.ok(id, "It needs an id");
assert.deepEqual([rest.url, rest.title, rest.tags], ["https://example.com/a", "Trees", ["cs"]]);
assert.deepEqual((await ask("GET", `/bookmarks/${id}`)).data, made.data);
assert.equal((await ask("DELETE", `/bookmarks/${id}`)).status, 204);
assert.equal((await ask("GET", `/bookmarks/${id}`)).status, 404);
assert.equal((await ask("DELETE", `/bookmarks/${id}`)).status, 404, "Deleting it again");
// test: Wrong bookmarks are refused with a 400
const ask = await start();
for (const body of [{}, { title: "No link" }, { url: "https://example.com" }, link("  "), link("x", { url: "not a link" }), link("x", { url: "javascript:alert(1)" }), link("x", { tags: "cs" }), link("x", { tags: [1] }), null, [], "{broken"]) {
  const { status, data } = await ask("POST", "/bookmarks", body);
  assert.equal(status, 400, `${JSON.stringify(body)} gave ${status}`);
  assert.equal(typeof data?.error, "string", "The answer needs a text in error");
}
// test: Quotes in a title are only text
const ask = await start();
const title = `Robert'); DROP TABLE bookmarks; --"`;
const { data } = await ask("POST", "/bookmarks", link(title));
assert.equal((await ask("GET", `/bookmarks/${data.id}`)).data.title, title);
// test: More than 100 kB are refused with a 413
const ask = await start();
assert.equal((await ask("POST", "/bookmarks", link("x".repeat(200_000)))).status, 413);
assert.equal((await ask("GET", "/health")).status, 200, "It still has to answer after that");
// test: Everything is still there after a restart
const first = await start({ path: "test.db" });
const { data } = await first("POST", "/bookmarks", link("Trees"));
await first.stop();
const second = await start({ path: "test.db" });
second.key = first.key;
assert.equal((await second("GET", `/bookmarks/${data.id}`)).data?.title, "Trees");
