# URL Shortener
track: Backend
level: easy
hours: 15
skills: HTTP, SQL, caching, tests
Short links that lead to long ones, with counts and a date on which they end. Small, but with everything a service needs.
---
The classic of all interviews, but for once not on a board. The first version takes an evening. The rest is what makes a service of it.

```mermaid
flowchart TB
  B[Browser] --> S[Service] --> C[(Cache)]
  S --> D[(Database)]
  S -. clicks .-> Q[(Queue)] --> D
```

**Not part of it:** accounts and a dashboard.

**In an interview, you can talk about** 301 or 302, how the codes are made, and what happens to the counts when the database is slow.
## first: It works
read: what-happens-when-you-open-a-page, apis-that-last
solve: service-for-short-links
- [ ] `POST /links` gives a short code, and `GET /:code` leads to the long address
- [ ] An unknown code answers 404, and an address that isn't one answers 400 and says why
- [ ] Links are still there after a restart
> hint: Only take `http` and `https`. A link to `javascript:` is an attack.
## codes: Codes that fit
read: databases
solve: nothing-new-since-then
- [ ] Two requests at the same moment never get the same code
- [ ] Codes can't be guessed by counting up
- [ ] Users can choose their own word, and get a clear answer if it's taken
- [ ] Links can end on a date, and answer 410 after it
> hint: Let a unique index in the database decide. "Look first, then write" goes wrong when two come at once.
## fast: Fast
read: caching
solve: remember-it-for-a-while
- [ ] Popular links come from a cache, and a deleted one is gone there, too
- [ ] Clicks are counted without making the user wait
- [ ] You have measured with 100 requests at once, before and after, and both numbers are in the README
## safe: Not for everybody
solve: not-so-fast
- [ ] One address may only make a few links a minute, and gets 429 with `Retry-After` beyond it
- [ ] Short links to the service itself are refused
- [ ] Logs say what happened, without full addresses of visitors
## tests: Tests and a release
read: tests-you-can-trust
- [ ] Tests send real requests to a service with a real database
- [ ] They run on each push
- [ ] One command starts the service with everything it needs
