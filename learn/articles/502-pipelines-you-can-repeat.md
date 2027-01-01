# Pipelines You Can Run Twice
Data
Every job fails one night. What matters is what happens when you start it again.
quiz: the-same-job-twice, which-load-can-be-repeated, yesterdays-run, silent-failure
---
A pipeline takes data from somewhere, changes it and stores it. That's easy. Hard is: it stopped in the middle, nobody knows where, and you are half asleep.

So there is one rule above all: **running it again gives the same result.** Such a job is *idempotent*.

## Replace, don't append

`INSERT` a second time, and each sale is there twice. Instead:

```sql
BEGIN;
DELETE FROM daily_sales WHERE day = '2027-01-01';
INSERT INTO daily_sales
SELECT day, product, SUM(amount) FROM sales
WHERE day = '2027-01-01' GROUP BY day, product;
COMMIT;
```

Each run owns one day, and replaces it as a whole. Or use `MERGE` with a key.

## The day is a parameter

Never write `today()` into a job. If Monday's run is repeated on Wednesday, it has to load Monday. Your scheduler gives you the day. Then loading the whole last year again is just 365 runs.

```mermaid
flowchart LR
  S[(App database)] --> R[Raw, as it came] --> C[Clean: types, doubles] --> M[Tables for analysts]
  C -.-> T{Tests}
  M -.-> T
```

Keep the raw data. If a rule was wrong, you can compute everything again without asking the source.

## Late data

An event from Monday can arrive on Wednesday, as a phone had no connection. So there are two times: when it **happened**, and when it **arrived**. Load by arrival, count by event, and compute the last few days again each night.

## The worst failure is silent

A job that stops sends an alarm. A job that loads 0 rows is green. So check what came in:

- Are there about as many rows as on other days?
- Is the key unique, and never empty?
- Is the newest row from today?

If a check fails, don't publish. Old numbers with a note are better than wrong ones without.

## Only what is new

Loading everything each time is the simplest and safest way, as long as it's fast enough. After that, load what changed since the last run, by a time or an id. But that misses deleted rows, and rows whose time nobody updates. Reading the database's log (change data capture) sees all of it.
