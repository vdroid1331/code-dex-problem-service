import assert from "node:assert/strict";
import { createApp } from "./src/app.js";

/** Starts the app, and returns a function that asks it. With a key, as soon as there are any. */
async function start(options = {}) {
  const server = createApp(options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const ask = async (method, path, body, headers = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: { ...(body !== undefined && { "content-type": "application/json" }), ...(ask.key && { authorization: `Bearer ${ask.key}` }), ...headers },
      body: body === undefined || typeof body === "string" ? body : JSON.stringify(body),
    });
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {}
    return { status: response.status, headers: response.headers, data, text };
  };
  ask.newKey = async () => (await ask("POST", "/keys", {})).data?.key;
  ask.stop = () => new Promise((resolve) => (server.close(resolve), server.closeAllConnections()));
  ask.key = await ask.newKey();
  return ask;
}
const link = (title, more = {}) => ({ url: "https://example.com/a", title, ...more });
