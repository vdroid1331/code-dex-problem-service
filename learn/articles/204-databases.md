# Databases: Indexes and Transactions
Computer science basics
Why a question takes 2 milliseconds or 20 seconds, and what ACID promises.
quiz: the-money-is-gone, read-before-the-commit, two-doctors-on-call
---
## An index is a sorted copy

Without an index, the database reads every row. An index on `email` is a tree, sorted by email, that points to the rows. Three or four steps are enough for millions.

It isn't free: each insert has to update every index. So add one for the questions you really ask, not for each column.

**The order of columns matters.** An index on `(city, age)` is like a phone book, sorted by city and then by age. It helps with `city = 'Pune'` and with `city = 'Pune' AND age > 30`, but hardly with `age > 30` alone.

An index isn't used if you hide the column in a function (`WHERE lower(email) = …`), search for the end of a text (`LIKE '%son'`), or if the answer is half of the table anyway. `EXPLAIN` tells you what the database does. Look at it, don't guess.

## Transactions

Move 500 from Asha to Ravi: two updates that belong together. A transaction does **both or nothing**.

| Letter | Promise |
|---|---|
| Atomicity | All of it, or nothing |
| Consistency | The rules of the database hold before and after |
| Isolation | Others don't see your half-done work |
| Durability | Once it says "done", a power cut doesn't undo it |

## How isolated?

More isolation costs speed, so there are levels:

| Level | What can still go wrong |
|---|---|
| Read committed | Read twice, and get two values |
| Repeatable read | New rows may appear that fit your condition, and write skew |
| Serializable | Nothing, as if one ran after the other. But some have to try again |

The details differ between databases: PostgreSQL's repeatable read shows no new rows, for example.

**Write skew** in one sentence: two doctors are on call, both look, both see "there is another one", and both go home.

## Normal forms, in plain words

Store each fact **once**. If the address of a customer is in every order, it will be different in two of them one day. Each column depends on the key, the whole key, and nothing but the key. Later, you may store something twice on purpose, to be faster. But then you have to keep both the same.
