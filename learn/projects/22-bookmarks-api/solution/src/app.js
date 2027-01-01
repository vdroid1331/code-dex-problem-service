import { createServer } from "node:http";

import { HttpError, readJson, send } from "./http.js";
import { createLimiter } from "./limiter.js";
import { createStore } from "./store.js";
import { checkBookmark, readLimit } from "./validate.js";

/** Returns an HTTP server that doesn't listen yet. */
export function createApp({ path = ":memory:", perMinute = 600, now = Date.now } = {}) {
  const store = createStore(path);
  const checkSpeed = createLimiter(perMinute, now);

  /** Only after this does anybody get to a bookmark. */
  const withUser = (action) => async (request, ...rest) => {
    const key = request.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    const user = key && store.findUser(key);
    if (!user) throw new HttpError(401, "A key is missing, or wrong");
    checkSpeed(user);
    return action(user, request, ...rest);
  };
  const orNotFound = (found) => {
    if (!found) throw new HttpError(404, "There is no such bookmark");
    return found;
  };

  const routes = [
    [/^\/health$/, { GET: () => [200, { status: "ok" }] }],
    [/^\/keys$/, { POST: () => [201, { key: store.addUser() }] }],
    [
      /^\/bookmarks$/,
      {
        GET: withUser((user, request, query) => {
          const after = query.get("after");
          if (after !== null && !/^\d+$/.test(after)) throw new HttpError(400, "after has to come from next");
          return [200, store.list(user, { limit: readLimit(query.get("limit")), after: after === null ? null : Number(after), search: query.get("search") ?? "" })];
        }),
        POST: withUser(async (user, request) => [201, store.add(user, checkBookmark(await readJson(request)))]),
      },
    ],
    [
      /^\/bookmarks\/(\d+)$/,
      {
        GET: withUser((user, request, query, id) => [200, orNotFound(store.get(user, Number(id)))]),
        DELETE: withUser((user, request, query, id) => [204, void orNotFound(store.delete(user, Number(id)))]),
      },
    ],
  ];

  async function answer(request) {
    const { pathname, searchParams } = new URL(request.url, "http://localhost");
    for (const [pattern, methods] of routes) {
      const found = pathname.match(pattern);
      if (!found) continue;
      const action = methods[request.method];
      if (!action) throw new HttpError(405, "This method isn't allowed here", { allow: Object.keys(methods).join(", ") });
      return action(request, searchParams, ...found.slice(1));
    }
    throw new HttpError(404, "There is nothing here");
  }

  const server = createServer(async (request, response) => {
    try {
      const [status, body] = await answer(request);
      send(response, status, body);
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error);
      // What went wrong inside is nobody's business
      const { status, message, headers } = error instanceof HttpError ? error : new HttpError(500, "Something went wrong");
      send(response, status, { error: message }, headers);
    }
  });
  server.on("close", () => store.close());
  return server;
}
