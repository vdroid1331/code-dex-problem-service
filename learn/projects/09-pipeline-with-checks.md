# A Pipeline With Checks
track: Data engineering
level: medium
hours: 25
skills: SQL, Python, scheduling, data quality
Load open data each day, turn it into clean tables, and notice mistakes before others do.
---
Take something that changes every day, such as the weather, the prices of electricity or departures of trains. Many cities and offices publish such data for free. Check that its licence allows what you do with it.

```mermaid
flowchart TB
  S[Source] --> R[(Raw files)] --> C[(Clean)] --> M[(Tables for questions)] --> B[Board]
  C -. checks .-> A[Alert]
```

**Not part of it:** large clusters. One computer with DuckDB or PostgreSQL is enough.

**In an interview, you can talk about** what happens when a day is loaded twice, and how you found out that the source had changed.
## raw: Keep what came
read: pipelines-you-can-repeat
solve: load-only-what-is-new
- [ ] Each day is saved as it came, in a folder with its date
- [ ] Loading a day again gives exactly the same result, and no doubles
- [ ] If the source doesn't answer, it tries again a few times, and then says so
## clean: Clean it
solve: keep-the-latest-row, flat-columns-from-nested-data, a-new-column-a-wider-type
- [ ] Types, times and units are right, with the time zone in mind
- [ ] Rows that don't fit go to a table of their own, with the reason
- [ ] A new column in the source doesn't break anything
## model: Tables for questions
read: star-schemas
solve: the-price-on-that-day, days-to-load-again
- [ ] Above each table, it says what one row is
- [ ] Three real questions can be answered with one short query each
- [ ] A month can be computed again without touching the others
## check: Trust it
read: tests-you-can-trust
solve: rules-that-were-broken, do-both-sides-agree
- [ ] Checks look at doubles, missing days, empty values and strange amounts
- [ ] If a check fails, the old tables stay, and you get a message
- [ ] You have broken the data on purpose, and the checks found it
> hint: Write to a new table, check it, and only then switch the names.
## daily: Every day
solve: what-has-to-run-again
- [ ] It runs by itself, and has done so for two weeks
- [ ] A page or a table shows when each step ran, how long it took and how many rows came
- [ ] The README has a picture, and a story of something that went wrong
