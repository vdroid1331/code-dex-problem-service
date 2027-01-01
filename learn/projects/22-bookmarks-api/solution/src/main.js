// Starts the service, asks it a few things and stops. "Run" shows what this prints.
import { createApp } from "./app.js";

const app = createApp();
await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${app.address().port}`;

const { key } = await (await fetch(`${address}/keys`, { method: "POST" })).json();
const headers = { authorization: `Bearer ${key}` };
await fetch(`${address}/bookmarks`, { method: "POST", headers, body: JSON.stringify({ url: "https://example.com", title: "An example" }) });
console.log(await (await fetch(`${address}/bookmarks`, { headers })).json());

app.close();
