// test: GET /health is fine, as JSON
const ask = await start();
const { status, headers, data } = await ask("GET", "/health");
assert.equal(status, 200);
assert.match(headers.get("content-type") ?? "", /^application\/json/);
assert.deepEqual(data, { status: "ok" });
// test: An address that doesn't exist is a 404 with an error
const ask = await start();
const { status, data } = await ask("GET", "/nothing");
assert.equal(status, 404);
assert.equal(typeof data?.error, "string", "The answer needs a text in error");
// test: A wrong method is a 405 that says which are allowed
const ask = await start();
const { status, headers, data } = await ask("DELETE", "/health");
assert.equal(status, 405);
assert.match(headers.get("allow") ?? "", /GET/, "The Allow header");
assert.equal(typeof data?.error, "string", "The answer needs a text in error");
// test: What is behind the question mark doesn't change the address
const ask = await start();
assert.equal((await ask("GET", "/health?x=1")).status, 200);
