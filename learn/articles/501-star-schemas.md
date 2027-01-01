# Facts and Dimensions
Data
How to build tables that answer questions nobody has asked yet.
quiz: facts-and-dimensions, the-first-question-about-a-fact-table, last-years-address, can-this-be-added-up
---
An app's database is made for writing: many small tables, each fact once. Analysts ask other questions: "revenue by city and month". For that, a **star** is better.

```mermaid
erDiagram
  SALES }o--|| DATE : on
  SALES }o--|| CUSTOMER : by
  SALES }o--|| PRODUCT : of
  SALES {
    int date_key
    int customer_key
    int product_key
    int quantity
    decimal amount
  }
```

- **Fact table:** something happened, with numbers. Long and narrow, and it grows each day.
- **Dimensions:** who, what, where, when. Few rows, many columns, and words to filter and group by.

## The first question: what is one row?

This is the **grain**. "One row per product in an order." Write that sentence down before you choose a column. If a table has orders and products mixed, each sum is wrong.

Choose the finest grain you can. You can always add up, but never take apart.

## What can be added up?

An amount, yes. An account balance can be added over customers, but not over days. A percentage never: store both numbers it is made of.

## When the customer moves

Asha lives in Pune and then in Delhi. To which city does last year's order belong?

| Type | What happens | The old order is in |
|---|---|---|
| 1 | The address is overwritten | Delhi |
| 2 | A new row, each with "valid from" and "valid to" | Pune |

Type 2 needs a **key of its own** (a surrogate key), as the same customer now has two rows. The fact keeps the key that was valid at that time.

## Many small things that help

- A table of dates, with week, quarter and holidays, saves a lot of date arithmetic.
- For "unknown", have a real row with the key 0, not `NULL`. Then no join loses anything.
- If two fact tables use the same customers, they can be compared. If each has its own, the meetings begin with "why are our numbers different?"
