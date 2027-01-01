# SQL: Joins, Groups and Windows
Computer science basics
In which order a query really runs, and how to rank, compare and add up without leaving the table.
quiz: counting-with-null, where-or-having, a-left-join-that-isnt-one, count-without-doubles
---
You write `SELECT` first, but it runs almost last. This explains most error messages:

```mermaid
flowchart LR
  F[FROM and JOIN] --> W[WHERE] --> G[GROUP BY] --> H[HAVING] --> S[SELECT and windows] --> O[ORDER BY] --> L[LIMIT]
```

So `WHERE` can't use a sum, and `HAVING` can. And a name given in `SELECT` isn't known in `WHERE`.

## Joins

- `INNER JOIN`: only what has a partner on both sides.
- `LEFT JOIN`: everything on the left, with `NULL` where there is no partner.

**Trap 1:** `LEFT JOIN orders o ... WHERE o.status = 'paid'` removes all customers without orders, as `NULL = 'paid'` isn't true. The condition belongs into the `ON`.

**Trap 2:** if a customer has 3 orders and 2 addresses, joining both gives 6 rows, and every sum is wrong. Add up first, then join.

"Customers who never ordered" is a `LEFT JOIN` with `WHERE o.id IS NULL`, or `NOT EXISTS`. Avoid `NOT IN` if there can be a `NULL`: it then returns nothing at all.

## Windows

`GROUP BY` turns many rows into one. A window function keeps the rows, and adds a column that looks at the others.

The best-paid two of every team:

```sql
SELECT team, name, pay
FROM (
    SELECT team, name, pay,
           DENSE_RANK() OVER (PARTITION BY team ORDER BY pay DESC) AS place
    FROM employees
) ranked
WHERE place <= 2;
```

| Function | For 90, 80, 80, 70 |
|---|---|
| `ROW_NUMBER` | 1, 2, 3, 4 |
| `RANK` | 1, 2, 2, 4 |
| `DENSE_RANK` | 1, 2, 2, 3 |

`LAG(x)` is the value of the row before: this month compared to the last one. `SUM(x) OVER (ORDER BY day)` is a running total.

## Days in a row

Number the days of each user, and subtract the number from the date. In a streak, both grow by one, so the difference stays the same. Group by it, and each streak is one group. This trick solves all "gaps and islands" questions.

## NULL

`NULL` means "unknown". So `NULL = NULL` isn't true, `COUNT(column)` leaves it out while `COUNT(*)` doesn't, and `AVG` ignores those rows. Ask what an empty value means before you turn it into zero.
