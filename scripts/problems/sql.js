// The sample problems about tables. The input of a test makes the tables, and the output is what a
// solution finds, as CSV with the names of the columns. The inputs are SQL that PostgreSQL, MySQL and
// SQLite, which makes the tables for Pandas, all understand.
const { TABLE_STUBS } = require('codedex-shared/contracts');

const slugify = require('../../src/utils/slugify');

const SAMPLES = 2;
const rows = (...lines) => lines.join('\n');

const SHOP = `CREATE TABLE customers (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE orders (id int PRIMARY KEY, customer_id int NOT NULL REFERENCES customers, amount int NOT NULL);`;
const STAFF = 'CREATE TABLE employees (id int PRIMARY KEY, name text NOT NULL, team text NOT NULL, salary int NOT NULL);';
const BANK = 'CREATE TABLE transactions (id int PRIMARY KEY, account text NOT NULL, day date NOT NULL, amount int NOT NULL);';
const LOGINS = 'CREATE TABLE logins (user_name text NOT NULL, day date NOT NULL);';

/** Inserts rows that are made from each number i up to `count`. */
const insertMany = (table, count, columns, condition = '') =>
    `INSERT INTO ${table} WITH RECURSIVE numbers (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM numbers WHERE i < ${count}) SELECT ${columns} FROM numbers${condition};`;

/** 20 users, who each miss a day after as many days as their number. */
const manyLogins = Array.from({ length: 20 }, (_, i) => i + 1).flatMap(user => Array.from({ length: 100 }, (_, day) => day + 1)
    .filter(day => day % (user + 1) !== 0)
    .map(day => `('u${user}', '${new Date(Date.UTC(2020, 0, day)).toISOString().slice(0, 10)}')`));

const pandasStub = tables => TABLE_STUBS.PANDAS
    .replace(/# The parameters.*\n/, '')
    .replace('my_table: pd.DataFrame', tables.map(name => `${name}: pd.DataFrame`).join(', '));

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
        editorial: 'Keep the customers for whom no order exists: `WHERE NOT EXISTS (…)`. A `LEFT JOIN` that keeps the rows without a match works too. Be careful with `NOT IN`: a single `NULL` in its list makes it find nothing. In Pandas, `isin` tells which customers have orders, and `~` turns that around.',
        tests: [
            [`${SHOP}\nINSERT INTO customers VALUES (1, 'Ann'), (2, 'Bob'), (3, 'Cleo');\nINSERT INTO orders VALUES (1, 2, 40), (2, 2, 15);`, rows('name', 'Ann', 'Cleo')],
            [`${SHOP}\nINSERT INTO customers VALUES (1, 'Zoe'), (2, 'Max');`, rows('name', 'Max', 'Zoe')],
            [`${SHOP}\nINSERT INTO customers VALUES (7, 'Ann');\nINSERT INTO orders VALUES (1, 7, 0);`, 'name'],
            [`${SHOP}\nINSERT INTO customers VALUES (1, 'Sam'), (2, 'Sam'), (3, 'Kim');\nINSERT INTO orders VALUES (1, 1, 5), (2, 3, 5);`, rows('name', 'Sam')],
            [`${SHOP}\n${insertMany('customers', 20000, "i, concat('c', 100000 + i)")}\n${insertMany('orders', 20000, 'i, i, i', ' WHERE i NOT IN (17, 12345)')}`,
                rows('name', 'c100017', 'c112345')]
        ],
        tables: ['customers', 'orders'],
        query: `SELECT name
FROM customers
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE orders.customer_id = customers.id)
ORDER BY name;`,
        pandas: `
    missing = customers[~customers['id'].isin(orders['customer_id'])]
    return missing[['name']].sort_values('name')`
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
        editorial: 'Number the salaries within each team with `rank() OVER (PARTITION BY team ORDER BY salary DESC)` and keep those with rank 1. Unlike `row_number()`, `rank()` gives equal salaries the same number. In Pandas, `groupby(…).transform(\'max\')` puts the highest salary of the team next to everyone.',
        tests: [
            [`${STAFF}\nINSERT INTO employees VALUES (1, 'Ann', 'Search', 90), (2, 'Bob', 'Search', 70), (3, 'Cleo', 'Ads', 80), (4, 'Dan', 'Ads', 80);`, rows('team,name,salary', 'Search,Ann,90', 'Ads,Cleo,80', 'Ads,Dan,80')],
            [`${STAFF}\nINSERT INTO employees VALUES (1, 'Eve', 'Ops', 50);`, rows('team,name,salary', 'Ops,Eve,50')],
            [STAFF, 'team,name,salary'],
            [`${STAFF}\nINSERT INTO employees VALUES (1, 'Ann', 'A', 80), (2, 'Bob', 'B', 90), (3, 'Cleo', 'B', 80);`, rows('team,name,salary', 'A,Ann,80', 'B,Bob,90')],
            [`${STAFF}\n${insertMany('employees', 30000, "i, concat('e', i), concat('t', i % 3), i")}`, rows('team,name,salary', 't0,e30000,30000', 't1,e29998,29998', 't2,e29999,29999')]
        ],
        tables: ['employees'],
        query: `SELECT team, name, salary
FROM (
    SELECT team, name, salary, rank() OVER (PARTITION BY team ORDER BY salary DESC) AS place
    FROM employees
) AS ranked
WHERE place = 1;`,
        pandas: `
    highest = employees.groupby('team')['salary'].transform('max')
    return employees[employees['salary'] == highest][['team', 'name', 'salary']]`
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
        editorial: 'A sum with a window adds up everything so far: `sum(amount) OVER (PARTITION BY account ORDER BY day, id)`. Without `id` in the window, all transactions of one day would get the same balance. In Pandas, sort by `day` and `id` first, then use `groupby(…).cumsum()`.',
        tests: [
            [`${BANK}\nINSERT INTO transactions VALUES (1, 'A', '2026-03-02', -30), (2, 'A', '2026-03-01', 100), (3, 'B', '2026-03-01', 50);`, rows('id,balance', '1,70', '2,100', '3,50')],
            [`${BANK}\nINSERT INTO transactions VALUES (1, 'A', '2026-01-01', 10), (2, 'A', '2026-01-01', 5), (3, 'A', '2026-01-01', -15);`, rows('id,balance', '1,10', '2,15', '3,0')],
            [BANK, 'id,balance'],
            [`${BANK}\nINSERT INTO transactions VALUES (5, 'X', '2026-05-05', 1), (4, 'X', '2026-05-06', 2), (3, 'X', '2026-05-07', 4), (9, 'Y', '2025-01-01', -8);`, rows('id,balance', '3,7', '4,3', '5,1', '9,-8')]
        ],
        tables: ['transactions'],
        query: `SELECT id, sum(amount) OVER (PARTITION BY account ORDER BY day, id) AS balance
FROM transactions
ORDER BY id;`,
        pandas: `
    ordered = transactions.sort_values(['day', 'id'])
    ordered['balance'] = ordered.groupby('account')['amount'].cumsum()
    return ordered[['id', 'balance']].sort_values('id')`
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
        editorial: 'Take every day of a user once, and number the days in order. On days in a row, both the day and its number go up by one, so `day - number` stays the same. Each value of it is one streak: count the days in each, and take the largest count of each user. In Pandas, `cumcount()` numbers the days.',
        tests: [
            [`${LOGINS}\nINSERT INTO logins VALUES ('ann', '2026-02-27'), ('ann', '2026-02-28'), ('ann', '2026-02-28'), ('ann', '2026-03-01'), ('ann', '2026-03-05'), ('bob', '2026-03-05');`, rows('user_name,streak', 'ann,3', 'bob,1')],
            [`${LOGINS}\nINSERT INTO logins VALUES ('cleo', '2025-12-31'), ('cleo', '2026-01-01');`, rows('user_name,streak', 'cleo,2')],
            [LOGINS, 'user_name,streak'],
            [`${LOGINS}\nINSERT INTO logins VALUES ('a', '2026-01-05'), ('a', '2026-01-01'), ('a', '2026-01-04'), ('a', '2026-01-02'), ('a', '2026-01-06'), ('b', '2026-01-03');`, rows('user_name,streak', 'a,3', 'b,1')],
            [`${LOGINS}\nINSERT INTO logins VALUES ${manyLogins.join(', ')};`,
                rows('user_name,streak', ...Array.from({ length: 20 }, (_, i) => `u${i + 1},${i + 1}`))]
        ],
        tables: ['logins'],
        query: `WITH days AS (
    SELECT DISTINCT user_name, day FROM logins
), streaks AS (
    SELECT user_name, day - row_number() OVER (PARTITION BY user_name ORDER BY day)::int AS start
    FROM days
), lengths AS (
    SELECT user_name, count(*) AS streak FROM streaks GROUP BY user_name, start
)
SELECT user_name, max(streak) AS streak
FROM lengths
GROUP BY user_name;`,
        // Only dates are counted differently
        mysql: query => query.replace('day - row_number() OVER (PARTITION BY user_name ORDER BY day)::int', 'day - INTERVAL row_number() OVER (PARTITION BY user_name ORDER BY day) DAY'),
        pandas: `
    days = logins.drop_duplicates().sort_values(['user_name', 'day'])
    number = days.groupby('user_name').cumcount()
    days['start'] = days['day'] - pd.to_timedelta(number, unit='D')
    lengths = days.groupby(['user_name', 'start'], as_index=False).agg(streak=('day', 'count'))
    return lengths.groupby('user_name', as_index=False)['streak'].max()`
    }
];

module.exports = definitions.map(({ tests, tables, query, mysql = query => query, pandas, ...problem }) => ({
    problem: {
        ...problem,
        slug: slugify(problem.title),
        tags: ['Database'],
        codeStubs: Object.entries({ ...TABLE_STUBS, PANDAS: pandasStub(tables) }).map(([language, userSnippet]) => ({ language, startSnippet: '', userSnippet, endSnippet: '' })),
        testCases: tests.map(([input, output], i) => ({ input, output, isSample: i < SAMPLES }))
    },
    solutions: { SQL: query, MYSQL: mysql(query), PANDAS: pandasStub(tables).replace(/\n {4}# Write[^]*/, () => pandas) }
}));
