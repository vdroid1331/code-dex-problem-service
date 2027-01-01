import { createServer } from "node:http";

/** Returns an HTTP server that doesn't listen yet. */
export function createApp() {
  return createServer((request, response) => {
    response.statusCode = 501;
    response.end(`${request.method} ${request.url} isn't there yet`);
  });
}
