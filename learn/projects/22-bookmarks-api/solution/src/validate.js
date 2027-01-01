import { HttpError } from "./http.js";

const isText = (value) => typeof value === "string" && value.trim() !== "";

/** Only what we know, so that nobody can send along an owner or an id. */
export function checkBookmark(body) {
  const { url, title, tags = [] } = body ?? {};
  if (!isText(title)) throw new HttpError(400, "title is missing");
  if (!isText(url) || !URL.canParse(url) || !["http:", "https:"].includes(new URL(url).protocol)) throw new HttpError(400, "url has to be a link to the web");
  if (!Array.isArray(tags) || !tags.every(isText)) throw new HttpError(400, "tags has to be a list of texts");
  return { url, title: title.trim(), tags };
}

export function readLimit(text) {
  if (text === null) return 20;
  const limit = Number(text);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new HttpError(400, "limit has to be a number from 1 to 100");
  return limit;
}
