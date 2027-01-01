# Caching: Fast, and Sometimes Wrong
System design
Where copies live, how they get old, and three ways in which a cache takes the whole system down.
quiz: cache-or-database-first, everything-runs-out-at-midnight, a-file-that-never-changes
---
A cache keeps an answer near to whoever needs it. It works as most requests are for a few things. Every cache asks two questions: **when is it old, and who removes it?**

## It's everywhere

Browser → CDN → a cache in front of the app → memory of the app → a shared cache such as Redis → the database has one, too. The closer to the user, the faster, and the harder to get something back out.

## Look aside

The most common way:

```mermaid
sequenceDiagram
  participant A as App
  participant C as Cache
  participant D as Database
  A->>C: user:42?
  C-->>A: not here
  A->>D: read user 42
  D-->>A: Asha
  A->>C: keep it for 10 minutes
```

When something changes: write to the database **first**, then *delete* the entry. Don't write the new value into the cache, as two writers could do that in the wrong order. And always set a time after which it ends, in case the deletion gets lost.

## Three ways to fall

- **Stampede:** a popular entry ends, and 5,000 requests go to the database at once. Let only one fetch it, and give the others the old value until then.
- **All at the same time:** everything was loaded at 8:00 and ends at 9:00. Add a random minute or two to each.
- **Things that don't exist:** someone asks for random ids, and each goes through to the database. Keep "doesn't exist" for a short time, too.

## Which ones stay?

If it's full, LRU removes what wasn't used for the longest time. It's a good default. LFU keeps what is used often, so one large scan doesn't push everything out.

## When not

If nearly each request is for something else, if old data does harm (the balance of an account before a payment), or if the database is fast enough. A cache is a second truth, and that always costs something. First measure, then look for a missing index, then cache.

**The hit rate decides.** At 90 percent, one in ten requests gets to the database. At 99 percent, it's one in a hundred: ten times less, for nine points more.
