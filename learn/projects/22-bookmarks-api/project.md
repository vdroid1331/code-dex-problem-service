# A Bookmarks API
track: Backend
level: medium
hours: 12
skills: HTTP, SQL, security, tests
environment: node
run: node src/main.js
A service that keeps links for many users, with only Node.js and SQLite. No framework, so you see what one does for you.
---
Most backends are this service with other nouns: take a request, check it, save something, answer. What sets a good one apart is what happens with a wrong request, a list that is too long, or somebody else's id.

**Your files:** the tests call `createApp` in `src/app.js`. It returns an [HTTP server](https://nodejs.org/api/http.html) that doesn't listen yet. `node:sqlite` is the database. Packages can't be installed, and there is no internet.

**In an interview, you can talk about** why a page begins after an id and not at a number, why somebody else's bookmark is a 404 and not a 403, and why you don't save the keys.
## routes: Answer
read: apis-that-last
All answers are JSON. `GET /health` says `{ "status": "ok" }`. An address that doesn't exist is a 404, and a wrong method on one that does is a 405 with an `Allow` header. Errors have a text in `error`.
> hint: Keep a list of routes, each with a pattern and its methods. Then a 405 is a pattern that fits with a method that doesn't.
## store: Keep a bookmark
read: databases
`POST /bookmarks` takes `url`, `title` and, if wanted, a list of `tags`. It answers 201 with the bookmark, which has an `id` now. `GET` and `DELETE /bookmarks/:id` do what they say. With `createApp({ path })`, everything is in that file, and still there after a restart.
> hint: `new URL(text).protocol` tells you whether it's a link to the web. `javascript:` is a URL, too.
> hint: Count the bytes while the body arrives, and stop as soon as there are too many.
## list: Long lists
read: databases, sql-that-counts
solve: page-after-page
`GET /bookmarks` gives `{ items, next }`, the newest first, 20 at a time or as many as `limit` says, up to 100. `?after=` with the last `next` gives the next page, and `next` is null on the last one. `?search=` finds a part of the title, in any case.
> hint: Ask the database for one more than you need. If it comes, there is another page.
> hint: In `LIKE`, `%` and `_` mean something. `ESCAPE` takes that away from them.
## safe: Who is asking?
read: logins-and-tokens
solve: rate-limiter-with-several-rules
`POST /keys` makes a new user and answers 201 with a `key`. From now on, everything about bookmarks needs the header `Authorization: Bearer` with a key, and everybody only sees their own. With `createApp({ perMinute })`, a key can only make that many requests in a minute.
> hint: Save the SHA-256 of the key. Whoever steals the database then has no keys.
> hint: Put the user into the `WHERE` of every query. Then nobody can forget to check.
