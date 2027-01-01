import { HttpError } from "./http.js";

const MINUTE = 60_000;

/** Counts from the first request of a user on, for a minute. */
export function createLimiter(perMinute, now) {
  const windows = new Map();
  return (user) => {
    const time = now();
    let window = windows.get(user);
    if (!window || time >= window.endsAt) windows.set(user, (window = { count: 0, endsAt: time + MINUTE }));
    if (++window.count > perMinute) throw new HttpError(429, "Too many requests", { "retry-after": String(Math.ceil((window.endsAt - time) / 1000)) });
  };
}
