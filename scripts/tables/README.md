# Problems about tables

20 problems for data engineers and data analysts: loads, histories and data quality, funnels, retention and growth. Each can be solved in PostgreSQL, MySQL and Pandas. Texts, tables and solutions are our own. They have the numbers from 17601 on, and `npm run seed` adds them.

`source/*.md` has one after the other:

    === Title | medium | Data Engineering, Another Tag | unordered
    What to find, and how the columns of the answer are called.
    --- tables
    CREATE TABLE orders (id int PRIMARY KEY, amount int NOT NULL);
    --- notes
    How it works. This is the editorial, together with the solutions.
    --- sql
    SELECT ...
    --- mysql
    SELECT ...
    --- pandas
        return orders
    --- test
    INSERT INTO orders VALUES (1, 20), (2, 30);

- **The last word of the first line** says how answers are compared: `ordered`, `unordered`, or `float`, which is in order and with a tolerance. Decimals need `float`, since PostgreSQL writes `50.0` and Pandas `50`.
- **Tables** each need a line of their own. The statement shows their columns, and the rows of the first test.
- **`mysql`** is only needed if the solution for PostgreSQL doesn't work there.
- **Tests** are at least four. The first two are examples.

Then build `problems.json`, which is committed. The answers are what the solution for PostgreSQL finds, in the evaluator's image, which is made when the evaluator starts:

    node scripts/tables/build.js

Problems keep their numbers, and new ones get the next. `npm run seed:check` submits all three solutions, so MySQL and Pandas have to find the same as PostgreSQL.

[LICENSES.md](../questions/LICENSES.md) names the collections that showed which topics are asked.
