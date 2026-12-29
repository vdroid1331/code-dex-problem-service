// The sample problems in SQL. The input of a test makes the tables, and the output is what the
// query finds, as CSV with the names of the columns.
const { SQL_STUB } = require('../../src/drivers');
const slugify = require('../../src/utils/slugify');

const SAMPLES = 2;
const rows = (...lines) => lines.join('\n');

const SHOP = `CREATE TABLE customers (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE orders (id int PRIMARY KEY, customer_id int NOT NULL REFERENCES customers, amount int NOT NULL);`;
const STAFF = 'CREATE TABLE employees (id int PRIMARY KEY, name text NOT NULL, team text NOT NULL, salary int NOT NULL);';
const BANK = 'CREATE TABLE transactions (id int PRIMARY KEY, account text NOT NULL, day date NOT NULL, amount int NOT NULL);';
const LOGINS = 'CREATE TABLE logins (user_name text NOT NULL, day date NOT NULL);';

const definitions = [
    {
        title: 'Customers Who Never Ordered',
        difficulty: 'easy',
        companies: ['Globex', 'Hooli'],
        description: `
A shop keeps its customers and their orders in two tables.

**customers**

| Column | Type |
|---|---|
| id | int, unique |
| name | text |

**orders**

| Column | Type |
|---|---|
| id | int, unique |
| customer_id | int, the \`id\` of a customer |
| amount | int |

Find the customers without a single order. Return one column, \`name\`, in alphabetical order.

### Example 1

If the customers are Ann, Bob and Cleo, and only Bob has ordered something, the answer is:

| name |
|---|
| Ann |
| Cleo |
`,
        editorial: 'Keep the customers for whom no order exists: `WHERE NOT EXISTS (…)`. A `LEFT JOIN` that keeps the rows without a match works too. Be careful with `NOT IN`: a single `NULL` in its list makes it find nothing.',
        tests: [
            [`${SHOP}\nINSERT INTO customers VALUES (1, 'Ann'), (2, 'Bob'), (3, 'Cleo');\nINSERT INTO orders VALUES (1, 2, 40), (2, 2, 15);`, rows('name', 'Ann', 'Cleo')],
            [`${SHOP}\nINSERT INTO customers VALUES (1, 'Zoe'), (2, 'Max');`, rows('name', 'Max', 'Zoe')],
            [`${SHOP}\nINSERT INTO customers VALUES (7, 'Ann');\nINSERT INTO orders VALUES (1, 7, 0);`, 'name'],
            [`${SHOP}\nINSERT INTO customers VALUES (1, 'Sam'), (2, 'Sam'), (3, 'Kim');\nINSERT INTO orders VALUES (1, 1, 5), (2, 3, 5);`, rows('name', 'Sam')],
            [`${SHOP}\nINSERT INTO customers SELECT n, 'c' || lpad(n::text, 5, '0') FROM generate_series(1, 20000) n;
INSERT INTO orders SELECT n, n, n FROM generate_series(1, 20000) n WHERE n NOT IN (17, 12345);`, rows('name', 'c00017', 'c12345')]
        ],
        solution: `SELECT name
FROM customers
WHERE NOT EXISTS (SELECT FROM orders WHERE orders.customer_id = customers.id)
ORDER BY name;`
    },
    {
        title: 'Best Paid of Every Team',
        difficulty: 'medium',
        companies: ['Acme', 'Initech'],
        checker: { type: 'unordered' },
        description: `
**employees**

| Column | Type |
|---|---|
| id | int, unique |
| name | text |
| team | text |
| salary | int |

For each team, find who earns the most. If several people share the highest salary of a team, return all of them.

Return the columns \`team\`, \`name\` and \`salary\`. The rows can be in any order.

### Example 1

| id | name | team | salary |
|---|---|---|---|
| 1 | Ann | Search | 90 |
| 2 | Bob | Search | 70 |
| 3 | Cleo | Ads | 80 |
| 4 | Dan | Ads | 80 |

Ann earns the most in Search. In Ads, Cleo and Dan earn the same, so both are in the answer.
`,
        editorial: 'Number the salaries within each team with `rank() OVER (PARTITION BY team ORDER BY salary DESC)` and keep those with rank 1. Unlike `row_number()`, `rank()` gives equal salaries the same number.',
        tests: [
            [`${STAFF}\nINSERT INTO employees VALUES (1, 'Ann', 'Search', 90), (2, 'Bob', 'Search', 70), (3, 'Cleo', 'Ads', 80), (4, 'Dan', 'Ads', 80);`, rows('team,name,salary', 'Search,Ann,90', 'Ads,Cleo,80', 'Ads,Dan,80')],
            [`${STAFF}\nINSERT INTO employees VALUES (1, 'Eve', 'Ops', 50);`, rows('team,name,salary', 'Ops,Eve,50')],
            [STAFF, 'team,name,salary'],
            [`${STAFF}\nINSERT INTO employees VALUES (1, 'Ann', 'A', 80), (2, 'Bob', 'B', 90), (3, 'Cleo', 'B', 80);`, rows('team,name,salary', 'A,Ann,80', 'B,Bob,90')],
            [`${STAFF}\nINSERT INTO employees SELECT n, 'e' || n, 't' || n % 3, n FROM generate_series(1, 30000) n;`, rows('team,name,salary', 't0,e30000,30000', 't1,e29998,29998', 't2,e29999,29999')]
        ],
        solution: `SELECT team, name, salary
FROM (
    SELECT team, name, salary, rank() OVER (PARTITION BY team ORDER BY salary DESC) AS place
    FROM employees
) AS ranked
WHERE place = 1;`
    },
    {
        title: 'Balance After Every Transaction',
        difficulty: 'medium',
        companies: ['Globex', 'Initech'],
        description: `
**transactions**

| Column | Type |
|---|---|
| id | int, unique |
| account | text |
| day | date |
| amount | int, negative if money was taken out |

Every account starts with 0. After each transaction, what is the balance of its account?

Return the columns \`id\` and \`balance\`, ordered by \`id\`. Transactions happened in the order of \`day\`, and on the same day in the order of \`id\`. A higher \`id\` doesn't always mean a later day.

### Example 1

| id | account | day | amount |
|---|---|---|---|
| 1 | A | 2026-03-02 | -30 |
| 2 | A | 2026-03-01 | 100 |
| 3 | B | 2026-03-01 | 50 |

Transaction 2 came first and made the balance of A 100. Transaction 1 then took it down to 70.
`,
        editorial: 'A sum with a window adds up everything so far: `sum(amount) OVER (PARTITION BY account ORDER BY day, id)`. Without `id` in the window, all transactions of one day would get the same balance.',
        tests: [
            [`${BANK}\nINSERT INTO transactions VALUES (1, 'A', '2026-03-02', -30), (2, 'A', '2026-03-01', 100), (3, 'B', '2026-03-01', 50);`, rows('id,balance', '1,70', '2,100', '3,50')],
            [`${BANK}\nINSERT INTO transactions VALUES (1, 'A', '2026-01-01', 10), (2, 'A', '2026-01-01', 5), (3, 'A', '2026-01-01', -15);`, rows('id,balance', '1,10', '2,15', '3,0')],
            [BANK, 'id,balance'],
            [`${BANK}\nINSERT INTO transactions VALUES (5, 'X', '2026-05-05', 1), (4, 'X', '2026-05-06', 2), (3, 'X', '2026-05-07', 4), (9, 'Y', '2025-01-01', -8);`, rows('id,balance', '3,7', '4,3', '5,1', '9,-8')]
        ],
        solution: `SELECT id, sum(amount) OVER (PARTITION BY account ORDER BY day, id) AS balance
FROM transactions
ORDER BY id;`
    },
    {
        title: 'Longest Login Streaks',
        difficulty: 'hard',
        companies: ['Hooli'],
        checker: { type: 'unordered' },
        description: `
**logins**

| Column | Type |
|---|---|
| user_name | text |
| day | date |

There is a row for every login, so a user can have several on the same day.

For each user, find the longest streak: the most days in a row with at least one login. Return the columns \`user_name\` and \`streak\`. The rows can be in any order.

### Example 1

| user_name | day |
|---|---|
| ann | 2026-02-27 |
| ann | 2026-02-28 |
| ann | 2026-02-28 |
| ann | 2026-03-01 |
| ann | 2026-03-05 |
| bob | 2026-03-05 |

February 2026 has 28 days, so Ann was there on 3 days in a row. Bob has a streak of 1.
`,
        editorial: 'Take every day of a user once, and number the days in order. On days in a row, both the day and its number go up by one, so `day - number` stays the same. Each value of it is one streak: count the days in each, and take the largest count of each user.',
        tests: [
            [`${LOGINS}\nINSERT INTO logins VALUES ('ann', '2026-02-27'), ('ann', '2026-02-28'), ('ann', '2026-02-28'), ('ann', '2026-03-01'), ('ann', '2026-03-05'), ('bob', '2026-03-05');`, rows('user_name,streak', 'ann,3', 'bob,1')],
            [`${LOGINS}\nINSERT INTO logins VALUES ('cleo', '2025-12-31'), ('cleo', '2026-01-01');`, rows('user_name,streak', 'cleo,2')],
            [LOGINS, 'user_name,streak'],
            [`${LOGINS}\nINSERT INTO logins VALUES ('a', '2026-01-05'), ('a', '2026-01-01'), ('a', '2026-01-04'), ('a', '2026-01-02'), ('a', '2026-01-06'), ('b', '2026-01-03');`, rows('user_name,streak', 'a,3', 'b,1')],
            [`${LOGINS}\nINSERT INTO logins SELECT 'u' || u, date '2020-01-01' + d FROM generate_series(1, 20) u, generate_series(1, 1000) d WHERE d % (u + 1) <> 0;`,
                rows('user_name,streak', ...Array.from({ length: 20 }, (_, i) => `u${i + 1},${i + 1}`))]
        ],
        solution: `WITH days AS (
    SELECT DISTINCT user_name, day FROM logins
), streaks AS (
    SELECT user_name, day - row_number() OVER (PARTITION BY user_name ORDER BY day)::int AS start
    FROM days
), lengths AS (
    SELECT user_name, count(*) AS streak FROM streaks GROUP BY user_name, start
)
SELECT user_name, max(streak) AS streak
FROM lengths
GROUP BY user_name;`
    }
];

module.exports = definitions.map(({ tests, solution, ...problem }) => ({
    problem: {
        ...problem,
        slug: slugify(problem.title),
        tags: ['Database'],
        codeStubs: [{ language: 'SQL', startSnippet: '', userSnippet: SQL_STUB, endSnippet: '' }],
        testCases: tests.map(([input, output], i) => ({ input, output, isSample: i < SAMPLES }))
    },
    solutions: { SQL: solution }
}));
