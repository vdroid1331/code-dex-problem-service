# From Messy Orders to a Report
track: Data engineering
level: easy
hours: 10
skills: Python, cleaning data, SQL, idempotence
environment: python
run: python3 main.py
Three shops send their orders as CSV, each in its own way. Clean them, load them into a database, and report what was sold.
---
Files from others are never as promised: dates in two orders, amounts with commas, the same order twice. A pipeline has to take them anyway, say what it left out, and give the same result if somebody starts it twice.

```mermaid
flowchart TD
  C[orders.csv] --> R[read] --> S[split]
  S -- good --> L[load] --> D[(SQLite)] --> P[report]
  S -- rejected --> X[with a reason]
```

**Your files:** each step is a module in `pipeline`, and `main.py` puts them together. Python comes with SQLite, and Pandas is there if you like it. There is no internet.

**In an interview, you can talk about** why money isn't a float, what "idempotent" means, and why rejected rows are kept.
## read: Read what they sent
read: pipelines-you-can-repeat
`read_orders(path)` in `pipeline/read.py` returns a list of dicts with the keys `id`, `date`, `country`, `cents` and `updated`. Spaces around values are gone, countries are capital letters, and dates look like `2026-12-31`. Some shops write `31/12/2026`, the day first. `cents` is a whole number: `1,234.50` are 123450. What can't be read becomes `None`, and nothing is left out yet.
> hint: `csv.DictReader` handles quotes, which `line.split(",")` doesn't.
> hint: `Decimal` reads amounts without rounding them.
## split: Good or not
read: arrays-and-hashing
solve: keep-the-latest-row
`split(orders)` in `pipeline/split.py` returns two lists: good orders, and rejected ones with a `reason` in addition. Reject what has no id, no date, no country or no amount, and amounts below zero. If an id comes more than once, the one with the latest `updated` is good, and the others are rejected as `duplicate`.
> hint: Look for broken orders first. A broken one shouldn't win against a good one with the same id.
## load: Load it, twice if need be
read: databases
`load(connection, orders)` in `pipeline/load.py` writes into the table `orders` of a SQLite database, and makes it if it isn't there. Loading the same file again changes nothing, and a newer version of an order replaces the old one. If anything fails, nothing of this load is there.
> hint: `INSERT … ON CONFLICT (id) DO UPDATE … WHERE excluded.updated > orders.updated`
> hint: `with connection:` is a transaction. It ends with a rollback if there is an error inside.
## report: What was sold?
read: sql-that-counts
solve: compared-with-a-year-ago
`report(connection)` in `pipeline/report.py` returns a list of dicts, sorted by country and month: `country`, `month` such as `2026-12`, `orders`, `cents`, and `total_cents`, which is the sum of this country up to and including this month.
> hint: Group first, and then use `SUM(…) OVER (PARTITION BY … ORDER BY …)` on the result.
