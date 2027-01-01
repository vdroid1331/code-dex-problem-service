// Starts the service, asks it a few things and stops. "Run" shows what this prints.
import { createApp } from "./app.js";

const app = createApp();
await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${app.address().port}`;

const response = await fetch(`${address}/health`);
console.log(response.status, await response.text());

app.close();
