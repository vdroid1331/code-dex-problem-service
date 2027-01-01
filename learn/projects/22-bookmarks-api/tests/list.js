// test: The newest come first, 20 at a time
const ask = await start();
for (let i = 1; i <= 25; i++) await ask("POST", "/bookmarks", link(`Number ${i}`));
const first = (await ask("GET", "/bookmarks")).data;
assert.deepEqual(first.items.map(({ title }) => title), Array.from({ length: 20 }, (_, i) => `Number ${25 - i}`));
const second = (await ask("GET", `/bookmarks?after=${encodeURIComponent(first.next)}`)).data;
assert.deepEqual(second.items.map(({ title }) => title), ["Number 5", "Number 4", "Number 3", "Number 2", "Number 1"]);
assert.equal(second.next, null);
// test: A full last page has no next one
const ask = await start();
for (let i = 1; i <= 4; i++) await ask("POST", "/bookmarks", link(`Number ${i}`));
const { next } = (await ask("GET", "/bookmarks?limit=2")).data;
const last = (await ask("GET", `/bookmarks?limit=2&after=${encodeURIComponent(next)}`)).data;
assert.deepEqual([last.items.length, last.next], [2, null]);
// test: What is added in between doesn't show anything twice
const ask = await start();
for (let i = 1; i <= 4; i++) await ask("POST", "/bookmarks", link(`Number ${i}`));
const { next } = (await ask("GET", "/bookmarks?limit=2")).data;
await ask("POST", "/bookmarks", link("New"));
const { items } = (await ask("GET", `/bookmarks?limit=2&after=${encodeURIComponent(next)}`)).data;
assert.deepEqual(items.map(({ title }) => title), ["Number 2", "Number 1"]);
// test: A limit has to be a number from 1 to 100
const ask = await start();
for (const limit of ["0", "-1", "101", "x", "1.5"]) assert.equal((await ask("GET", `/bookmarks?limit=${limit}`)).status, 400, `limit=${limit}`);
assert.equal((await ask("GET", "/bookmarks?limit=100")).status, 200);
// test: The search finds a part of the title, and % is only a sign
const ask = await start();
for (const title of ["Trees and graphs", "Save 50% today", "A street", "50 ways"]) await ask("POST", "/bookmarks", link(title));
const find = async (text) => (await ask("GET", `/bookmarks?search=${encodeURIComponent(text)}`)).data.items.map(({ title }) => title);
assert.deepEqual(await find("TREE"), ["A street", "Trees and graphs"]);
assert.deepEqual(await find("50%"), ["Save 50% today"]);
assert.deepEqual(await find("_"), []);
assert.deepEqual(await find("' OR 1=1 --"), []);
