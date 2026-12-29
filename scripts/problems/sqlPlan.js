// The problems of the study plan "SQL from Zero", from a first SELECT to recursion. sql.js explains the format
const { insertMany, rows } = require('./sqlHelpers');

/** A table with its columns, for a statement. */
const describe = (name, columns) => rows(`**${name}**`, '', '| Column | Type |', '|---|---|', ...Object.entries(columns).map(([column, type]) => `| ${column} | ${type} |`));
/** Rows as a table, for an example. */
const show = (columns, ...values) => rows(`| ${columns.join(' | ')} |`, `|${'---|'.repeat(columns.length)}`, ...values.map(row => `| ${row.join(' | ')} |`));

const BOOKS = 'CREATE TABLE books (id int PRIMARY KEY, title text NOT NULL, pages int NOT NULL, rating decimal(2, 1) NOT NULL);';
const PARCELS = 'CREATE TABLE parcels (id int PRIMARY KEY, street text NOT NULL, signed_by text);';
const PEOPLE = 'CREATE TABLE people (id int PRIMARY KEY, name text NOT NULL);';
const FLIGHTS = `CREATE TABLE airports (code varchar(3) PRIMARY KEY, city text NOT NULL);
CREATE TABLE flights (id int PRIMARY KEY, origin varchar(3) NOT NULL, destination varchar(3) NOT NULL);`;
const BLOG = `CREATE TABLE articles (id int PRIMARY KEY, title text NOT NULL);
CREATE TABLE comments (id int PRIMARY KEY, article_id int NOT NULL, author text NOT NULL);`;
const RUNNERS = 'CREATE TABLE runners (id int PRIMARY KEY, name text NOT NULL, seconds int NOT NULL, coach_id int);';
const VISITS = 'CREATE TABLE visits (id int PRIMARY KEY, guest text NOT NULL, day date NOT NULL);';
const SALES = 'CREATE TABLE sales (id int PRIMARY KEY, product text NOT NULL, day date NOT NULL, amount int NOT NULL);';
const REVIEWS = 'CREATE TABLE reviews (id int PRIMARY KEY, reviewer text NOT NULL, verdict text NOT NULL);';
const BILLS = 'CREATE TABLE bills (id int PRIMARY KEY, customer text NOT NULL, amount int NOT NULL);';
const OFFERS = 'CREATE TABLE offers (id int PRIMARY KEY, product text NOT NULL, shop text NOT NULL, price int NOT NULL);';
const PURCHASES = 'CREATE TABLE purchases (id int PRIMARY KEY, customer text NOT NULL, item text NOT NULL);';
const SCORES = 'CREATE TABLE scores (id int PRIMARY KEY, game text NOT NULL, player text NOT NULL, points int NOT NULL);';
const MUSEUM = 'CREATE TABLE museum (day date PRIMARY KEY, visitors int NOT NULL);';
const READINGS = 'CREATE TABLE readings (sensor text NOT NULL, step int NOT NULL, value int NOT NULL);';
const ORDERS = 'CREATE TABLE orders (id int PRIMARY KEY, customer text NOT NULL, day date NOT NULL);';
const STAYS = 'CREATE TABLE stays (id int PRIMARY KEY, arrives int NOT NULL, leaves int NOT NULL);';
const STAFF = 'CREATE TABLE staff (id int PRIMARY KEY, name text NOT NULL, boss_id int);';
const TICKETS = 'CREATE TABLE tickets (number int PRIMARY KEY);';
const FLATS = 'CREATE TABLE flats (id int PRIMARY KEY, district text NOT NULL, rent int NOT NULL);';
const SHIFTS = 'CREATE TABLE shifts (id int PRIMARY KEY, worker text NOT NULL, starts int NOT NULL, ends int NOT NULL);';

module.exports = [
    {
        title: 'Short or Loved Books',
        difficulty: 'easy',
        companies: [],
        description: `
${describe('books', { id: 'int, unique', title: 'text, unique', pages: 'int', rating: 'decimal, from 0.0 to 5.0' })}

A book is worth a look if it has fewer than 200 pages, or a rating of at least 4.5.

Return the \`title\` of those books, the best rating first. Books with the same rating come in alphabetical order.

### Example 1

${show(['id', 'title', 'pages', 'rating'], [1, 'Winter Garden', 420, 4.8], [2, 'A Short Walk', 90, 3.1], [3, 'The Long Road', 650, 4.4])}

"The Long Road" is neither short nor loved. The answer is:

${show(['title'], ['Winter Garden'], ['A Short Walk'])}
`,
        editorial: 'Two conditions with `OR` in the `WHERE`, and two columns in the `ORDER BY`: `rating DESC` first, then `title`. A column can be used for sorting without being returned. In Pandas, `|` joins two conditions, each in its own parentheses.',
        tests: [
            [`${BOOKS}\nINSERT INTO books VALUES (1, 'Winter Garden', 420, 4.8), (2, 'A Short Walk', 90, 3.1), (3, 'The Long Road', 650, 4.4);`, rows('title', 'Winter Garden', 'A Short Walk')],
            [`${BOOKS}\nINSERT INTO books VALUES (1, 'Moss', 199, 2.0), (2, 'Fern', 200, 4.5), (3, 'Oak', 200, 4.4), (4, 'Birch', 50, 4.5);`, rows('title', 'Birch', 'Fern', 'Moss')],
            [BOOKS, 'title'],
            [`${BOOKS}\nINSERT INTO books VALUES (1, 'Tides', 900, 1.0);`, 'title'],
            [`${BOOKS}\n${insertMany('books', 20000, "i, concat('b', 100000 + i), i, 1.5")}`, rows('title', ...Array.from({ length: 199 }, (_, i) => `b${100001 + i}`))]
        ],
        tables: ['books'],
        query: `SELECT title
FROM books
WHERE pages < 200 OR rating >= 4.5
ORDER BY rating DESC, title;`,
        pandas: `
    worth = books[(books['pages'] < 200) | (books['rating'] >= 4.5)]
    return worth.sort_values(['rating', 'title'], ascending=[False, True])[['title']]`
    },
    {
        title: 'Parcels Nobody at Reception Took',
        difficulty: 'easy',
        companies: ['Initech'],
        description: `
${describe('parcels', { id: 'int, unique', street: 'text', signed_by: 'text, or NULL if nobody signed' })}

Find the parcels that were **not** signed for by \`Reception\`. That includes those that nobody signed for.

Return the column \`id\`, in ascending order.

### Example 1

${show(['id', 'street', 'signed_by'], [1, 'Mill Lane', 'Reception'], [2, 'Mill Lane', 'Ann'], [3, 'High Street', 'NULL'])}

The answer is 2 and 3.
`,
        editorial: '`signed_by <> \'Reception\'` alone loses the parcels that nobody signed for: comparing anything with `NULL` is neither true nor false, and `WHERE` only keeps what is true. Ask for them with `OR signed_by IS NULL`. In Pandas, `!=` is true for missing values, so one comparison is enough.',
        tests: [
            [`${PARCELS}\nINSERT INTO parcels VALUES (1, 'Mill Lane', 'Reception'), (2, 'Mill Lane', 'Ann'), (3, 'High Street', NULL);`, rows('id', '2', '3')],
            [`${PARCELS}\nINSERT INTO parcels VALUES (9, 'Mill Lane', NULL), (4, 'Mill Lane', NULL);`, rows('id', '4', '9')],
            [PARCELS, 'id'],
            [`${PARCELS}\nINSERT INTO parcels VALUES (1, 'Dock 1', 'Reception'), (2, 'Dock 2', 'Reception');`, 'id'],
            [`${PARCELS}\nINSERT INTO parcels VALUES (1, 'Reception', 'reception'), (2, 'Reception', ''), (3, 'Reception', 'Reception');`, rows('id', '1', '2')]
        ],
        tables: ['parcels'],
        query: `SELECT id
FROM parcels
WHERE signed_by <> 'Reception' OR signed_by IS NULL
ORDER BY id;`,
        pandas: `
    return parcels[parcels['signed_by'] != 'Reception'][['id']].sort_values('id')`
    },
    {
        title: 'Tidy Up the Names',
        difficulty: 'easy',
        companies: [],
        description: `
People typed their names in all kinds of ways.

${describe('people', { id: 'int, unique', name: 'text, one word with English letters only' })}

Write each name with a capital first letter and small letters after it. Return the columns \`id\` and \`name\`, ordered by \`id\`.

### Example 1

${show(['id', 'name'], [1, 'aNN'], [2, 'BOB'], [3, 'cleo'])}

The answer is:

${show(['id', 'name'], [1, 'Ann'], [2, 'Bob'], [3, 'Cleo'])}
`,
        editorial: 'Take the name apart: `left(name, 1)` is the first letter, and `substring(name, 2)` everything after it. Change them with `upper` and `lower`, and put them together with `concat`. PostgreSQL has `initcap`, which does all of it, but MySQL doesn\'t. In Pandas, it is `str.capitalize()`.',
        tests: [
            [`${PEOPLE}\nINSERT INTO people VALUES (1, 'aNN'), (2, 'BOB'), (3, 'cleo');`, rows('id,name', '1,Ann', '2,Bob', '3,Cleo')],
            [`${PEOPLE}\nINSERT INTO people VALUES (7, 'x'), (5, 'Dan');`, rows('id,name', '5,Dan', '7,X')],
            [PEOPLE, 'id,name'],
            [`${PEOPLE}\nINSERT INTO people VALUES (1, 'mCdonald'), (2, 'mcdonald');`, rows('id,name', '1,Mcdonald', '2,Mcdonald')]
        ],
        tables: ['people'],
        query: `SELECT id, concat(upper(left(name, 1)), lower(substring(name, 2))) AS name
FROM people
ORDER BY id;`,
        pandas: `
    people['name'] = people['name'].astype(str).str.capitalize()
    return people[['id', 'name']].sort_values('id')`
    },
    {
        title: 'Flights With City Names',
        difficulty: 'easy',
        companies: ['Globex'],
        description: `
${describe('airports', { code: 'text, unique', city: 'text' })}

${describe('flights', { id: 'int, unique', origin: 'text, the `code` of an airport', destination: 'text, the `code` of an airport' })}

Show each flight with the names of its cities instead of the codes. Return the columns \`id\`, \`from_city\` and \`to_city\`, ordered by \`id\`.

### Example 1

If \`DEL\` is Delhi and \`BOM\` is Mumbai, then a flight 7 from \`DEL\` to \`BOM\` is shown as:

${show(['id', 'from_city', 'to_city'], [7, 'Delhi', 'Mumbai'])}
`,
        editorial: 'Join `airports` twice, once for each end of the flight, and give each its own name with `AS`. In Pandas, looking the codes up with `map` is shorter than two merges.',
        tests: [
            [`${FLIGHTS}\nINSERT INTO airports VALUES ('DEL', 'Delhi'), ('BOM', 'Mumbai');\nINSERT INTO flights VALUES (7, 'DEL', 'BOM');`, rows('id,from_city,to_city', '7,Delhi,Mumbai')],
            [`${FLIGHTS}\nINSERT INTO airports VALUES ('LHR', 'London'), ('LGW', 'London'), ('OSL', 'Oslo');\nINSERT INTO flights VALUES (3, 'OSL', 'LGW'), (1, 'LHR', 'OSL'), (2, 'LHR', 'LGW');`, rows('id,from_city,to_city', '1,London,Oslo', '2,London,London', '3,Oslo,London')],
            [`${FLIGHTS}\nINSERT INTO airports VALUES ('OSL', 'Oslo');`, 'id,from_city,to_city'],
            [`${FLIGHTS}\nINSERT INTO airports VALUES ('OSL', 'Oslo');\nINSERT INTO flights VALUES (1, 'OSL', 'OSL');`, rows('id,from_city,to_city', '1,Oslo,Oslo')]
        ],
        tables: ['airports', 'flights'],
        query: `SELECT flights.id, start.city AS from_city, goal.city AS to_city
FROM flights
JOIN airports AS start ON start.code = flights.origin
JOIN airports AS goal ON goal.code = flights.destination
ORDER BY flights.id;`,
        pandas: `
    city = airports.set_index('code')['city']
    flights['from_city'] = flights['origin'].map(city)
    flights['to_city'] = flights['destination'].map(city)
    return flights[['id', 'from_city', 'to_city']].sort_values('id')`
    },
    {
        title: 'Comments on Every Article',
        difficulty: 'easy',
        companies: ['Hooli'],
        description: `
${describe('articles', { id: 'int, unique', title: 'text, unique' })}

${describe('comments', { id: 'int, unique', article_id: 'int, the `id` of an article', author: 'text' })}

How many comments does each article have? An article without comments has 0, and is part of the answer.

Return the columns \`title\` and \`total\`, the most comments first. Articles with the same number come in alphabetical order.

### Example 1

If there are three comments on "Joins", one on "Views" and none on "Indexes", the answer is:

${show(['title', 'total'], ['Joins', 3], ['Views', 1], ['Indexes', 0])}
`,
        editorial: 'A `LEFT JOIN` keeps the articles without comments, with `NULL` in the columns of the comment. `count(comments.id)` doesn\'t count those, while `count(*)` would say 1. In Pandas, `value_counts()` only knows articles with comments, so fill the others with 0.',
        tests: [
            [`${BLOG}\nINSERT INTO articles VALUES (1, 'Indexes'), (2, 'Joins'), (3, 'Views');\nINSERT INTO comments VALUES (1, 2, 'ann'), (2, 2, 'bob'), (3, 3, 'ann'), (4, 2, 'ann');`, rows('title,total', 'Joins,3', 'Views,1', 'Indexes,0')],
            [`${BLOG}\nINSERT INTO articles VALUES (1, 'Keys'), (2, 'Dates');`, rows('title,total', 'Dates,0', 'Keys,0')],
            [BLOG, 'title,total'],
            [`${BLOG}\nINSERT INTO articles VALUES (5, 'B'), (6, 'A'), (7, 'C');\nINSERT INTO comments VALUES (1, 7, 'x'), (2, 5, 'x'), (3, 6, 'x');`, rows('title,total', 'A,1', 'B,1', 'C,1')],
            [`${BLOG}\nINSERT INTO articles VALUES (0, 'Zero'), (1, 'One'), (2, 'Two');\n${insertMany('comments', 20000, "i, i % 2, 'x'")}`, rows('title,total', 'One,10000', 'Zero,10000', 'Two,0')]
        ],
        tables: ['articles', 'comments'],
        query: `SELECT articles.title, count(comments.id) AS total
FROM articles
LEFT JOIN comments ON comments.article_id = articles.id
GROUP BY articles.id, articles.title
ORDER BY total DESC, articles.title;`,
        pandas: `
    counts = comments['article_id'].value_counts()
    articles['total'] = articles['id'].map(counts).fillna(0).astype(int)
    return articles.sort_values(['total', 'title'], ascending=[False, True])[['title', 'total']]`
    },
    {
        title: 'Faster Than Their Coach',
        difficulty: 'easy',
        companies: ['Acme'],
        description: `
${describe('runners', { id: 'int, unique', name: 'text, unique', seconds: 'int, the time for the same distance', coach_id: 'int, the `id` of another runner, or NULL without a coach' })}

Find the runners who needed less time than their coach. Return the column \`name\`, in alphabetical order.

### Example 1

${show(['id', 'name', 'seconds', 'coach_id'], [1, 'Ann', 300, 'NULL'], [2, 'Bob', 280, 1], [3, 'Cleo', 310, 1])}

Only Bob is faster than Ann, who coaches both.
`,
        editorial: 'The coach is in the same table, so join `runners` with itself: once as the runner, once as the coach. Runners without a coach find no partner and disappear, which is right here.',
        tests: [
            [`${RUNNERS}\nINSERT INTO runners VALUES (1, 'Ann', 300, NULL), (2, 'Bob', 280, 1), (3, 'Cleo', 310, 1);`, rows('name', 'Bob')],
            [`${RUNNERS}\nINSERT INTO runners VALUES (1, 'Zoe', 200, 2), (2, 'Max', 250, 3), (3, 'Kim', 260, NULL);`, rows('name', 'Max', 'Zoe')],
            [`${RUNNERS}\nINSERT INTO runners VALUES (1, 'Ann', 300, NULL), (2, 'Bob', 300, 1);`, 'name'],
            [`${RUNNERS}\nINSERT INTO runners VALUES (1, 'Ann', 300, NULL);`, 'name'],
            [`${RUNNERS}\n${insertMany('runners', 20000, "i, concat('r', 100000 + i), CASE WHEN i IN (77, 15000) THEN 1 ELSE i + 10 END, CASE WHEN i > 1 THEN i - 1 END")}`, rows('name', 'r100077', 'r115000')]
        ],
        tables: ['runners'],
        query: `SELECT runners.name
FROM runners
JOIN runners AS coach ON coach.id = runners.coach_id
WHERE runners.seconds < coach.seconds
ORDER BY runners.name;`,
        pandas: `
    pairs = runners.merge(runners, left_on='coach_id', right_on='id', suffixes=('', '_coach'))
    faster = pairs[pairs['seconds'] < pairs['seconds_coach']]
    return faster[['name']].sort_values('name')`
    },
    {
        title: 'Regulars of the Cafe',
        difficulty: 'easy',
        companies: ['Globex'],
        description: `
${describe('visits', { id: 'int, unique', guest: 'text', day: 'date' })}

A guest is a regular if they came on at least 3 different days. Coming twice on the same day counts once.

Return the columns \`guest\` and \`days\`, the number of different days, in alphabetical order of the guests.

### Example 1

Ann came on March 1, 2 and 3. Bob came three times, but twice of those on March 1. The answer is:

${show(['guest', 'days'], ['Ann', 3])}
`,
        editorial: 'Group the visits by guest and count with `count(DISTINCT day)`. A condition about a whole group belongs in `HAVING`, because `WHERE` looks at single rows before there are groups. In Pandas, `nunique()` counts different values.',
        tests: [
            [`${VISITS}\nINSERT INTO visits VALUES (1, 'Ann', '2026-03-01'), (2, 'Bob', '2026-03-01'), (3, 'Ann', '2026-03-02'), (4, 'Bob', '2026-03-01'), (5, 'Ann', '2026-03-03'), (6, 'Bob', '2026-03-04');`, rows('guest,days', 'Ann,3')],
            [`${VISITS}\nINSERT INTO visits VALUES (1, 'Zoe', '2025-01-01'), (2, 'Zoe', '2026-01-01'), (3, 'Zoe', '2027-01-01'), (4, 'Zoe', '2028-01-01'), (5, 'Max', '2026-01-01'), (6, 'Max', '2026-01-02'), (7, 'Max', '2026-01-03');`, rows('guest,days', 'Max,3', 'Zoe,4')],
            [VISITS, 'guest,days'],
            [`${VISITS}\n${insertMany('visits', 10000, "i, 'Dan', '2026-05-05'")}`, 'guest,days']
        ],
        tables: ['visits'],
        query: `SELECT guest, count(DISTINCT day) AS days
FROM visits
GROUP BY guest
HAVING count(DISTINCT day) >= 3
ORDER BY guest;`,
        pandas: `
    days = visits.groupby('guest', as_index=False).agg(days=('day', 'nunique'))
    return days[days['days'] >= 3].sort_values('guest')`
    },
    {
        title: 'Sales in Every Quarter',
        difficulty: 'medium',
        companies: ['Initech', 'Acme'],
        description: `
${describe('sales', { id: 'int, unique', product: 'text', day: 'date', amount: 'int' })}

Show the sales of 2026 as a report with one row for each product and one column for each quarter: \`q1\` is January to March, and so on. A quarter without sales is 0. Products that weren't sold in 2026 are left out.

Return the columns \`product\`, \`q1\`, \`q2\`, \`q3\` and \`q4\`, in alphabetical order of the products.

### Example 1

${show(['id', 'product', 'day', 'amount'], [1, 'Lamp', '2026-01-10', 20], [2, 'Lamp', '2026-03-31', 5], [3, 'Lamp', '2026-12-01', 40], [4, 'Chair', '2025-06-01', 90])}

The answer is:

${show(['product', 'q1', 'q2', 'q3', 'q4'], ['Lamp', 25, 0, 0, 40])}
`,
        editorial: 'Rows become columns with a sum for each quarter that only looks at its own rows: `sum(CASE WHEN … THEN amount ELSE 0 END)`. `extract(quarter FROM day)` gives the number of the quarter. In Pandas, this is `pivot_table`, and `reindex` adds quarters in which nothing was sold.',
        tests: [
            [`${SALES}\nINSERT INTO sales VALUES (1, 'Lamp', '2026-01-10', 20), (2, 'Lamp', '2026-03-31', 5), (3, 'Lamp', '2026-12-01', 40), (4, 'Chair', '2025-06-01', 90);`, rows('product,q1,q2,q3,q4', 'Lamp,25,0,0,40')],
            [`${SALES}\nINSERT INTO sales VALUES (1, 'Rug', '2026-04-01', 1), (2, 'Rug', '2026-06-30', 2), (3, 'Rug', '2026-07-01', 4), (4, 'Rug', '2026-09-30', 8), (5, 'Rug', '2026-10-01', 16), (6, 'Bed', '2026-02-28', 7);`, rows('product,q1,q2,q3,q4', 'Bed,7,0,0,0', 'Rug,0,3,12,16')],
            [SALES, 'product,q1,q2,q3,q4'],
            [`${SALES}\nINSERT INTO sales VALUES (1, 'Rug', '2025-12-31', 1), (2, 'Rug', '2027-01-01', 2);`, 'product,q1,q2,q3,q4'],
            [`${SALES}\nINSERT INTO sales VALUES (1, 'A', '2025-12-31', 1), (2, 'A', '2026-01-01', 2), (3, 'A', '2026-12-31', 3), (4, 'A', '2027-01-01', 4);`, rows('product,q1,q2,q3,q4', 'A,2,0,0,3')]
        ],
        tables: ['sales'],
        query: `SELECT product,
    sum(CASE WHEN extract(quarter FROM day) = 1 THEN amount ELSE 0 END) AS q1,
    sum(CASE WHEN extract(quarter FROM day) = 2 THEN amount ELSE 0 END) AS q2,
    sum(CASE WHEN extract(quarter FROM day) = 3 THEN amount ELSE 0 END) AS q3,
    sum(CASE WHEN extract(quarter FROM day) = 4 THEN amount ELSE 0 END) AS q4
FROM sales
WHERE day >= '2026-01-01' AND day < '2027-01-01'
GROUP BY product
ORDER BY product;`,
        pandas: `
    day = pd.to_datetime(sales['day'])
    sales['quarter'] = day.dt.quarter
    table = sales[day.dt.year == 2026].pivot_table(index='product', columns='quarter', values='amount', aggfunc='sum', fill_value=0)
    table = table.reindex(columns=[1, 2, 3, 4], fill_value=0).astype(int)
    table.columns = ['q1', 'q2', 'q3', 'q4']
    return table.rename_axis('product').reset_index().sort_values('product')`
    },
    {
        title: 'How Often Reviewers Say Yes',
        difficulty: 'medium',
        companies: ['Hooli'],
        checker: { type: 'float', tolerance: 1e-6 },
        description: `
${describe('reviews', { id: 'int, unique', reviewer: 'text', verdict: 'text: `approved`, `rejected` or `unsure`' })}

For each reviewer, how many percent of their reviews are \`approved\`? Round to 2 decimals.

Return the columns \`reviewer\` and \`percent_approved\`, in alphabetical order of the reviewers.

### Example 1

Ann approved 1 of 3, and Bob none of 2. The answer is:

${show(['reviewer', 'percent_approved'], ['Ann', '33.33'], ['Bob', '0.00'])}
`,
        editorial: 'Count the approved ones with `sum(CASE WHEN verdict = \'approved\' THEN 1 ELSE 0 END)` and divide by `count(*)`. Multiply by `100.0`, not `100`: in PostgreSQL, a division of two whole numbers drops everything after the point. In Pandas, the mean of true and false is the share of true.',
        tests: [
            [`${REVIEWS}\nINSERT INTO reviews VALUES (1, 'Ann', 'approved'), (2, 'Ann', 'rejected'), (3, 'Bob', 'unsure'), (4, 'Ann', 'unsure'), (5, 'Bob', 'rejected');`, rows('reviewer,percent_approved', 'Ann,33.33', 'Bob,0.00')],
            [`${REVIEWS}\nINSERT INTO reviews VALUES (1, 'Zoe', 'approved'), (2, 'Zoe', 'approved'), (3, 'Kim', 'approved'), (4, 'Kim', 'rejected');`, rows('reviewer,percent_approved', 'Kim,50.00', 'Zoe,100.00')],
            [REVIEWS, 'reviewer,percent_approved'],
            [`${REVIEWS}\n${insertMany('reviews', 7000, "i, 'Max', CASE WHEN i % 7 < 2 THEN 'approved' ELSE 'rejected' END")}`, rows('reviewer,percent_approved', 'Max,28.57')]
        ],
        tables: ['reviews'],
        query: `SELECT reviewer, round(100.0 * sum(CASE WHEN verdict = 'approved' THEN 1 ELSE 0 END) / count(*), 2) AS percent_approved
FROM reviews
GROUP BY reviewer
ORDER BY reviewer;`,
        pandas: `
    reviews['percent_approved'] = (reviews['verdict'] == 'approved') * 100.0
    shares = reviews.groupby('reviewer', as_index=False)['percent_approved'].mean()
    return shares.round(2).sort_values('reviewer')`
    },
    {
        title: 'Bills Above the Usual',
        difficulty: 'medium',
        companies: ['Globex'],
        description: `
${describe('bills', { id: 'int, unique', customer: 'text', amount: 'int' })}

Find the bills that are higher than the average bill **of the same customer**. Return the column \`id\`, in ascending order.

### Example 1

${show(['id', 'customer', 'amount'], [1, 'Ann', 10], [2, 'Ann', 30], [3, 'Bob', 500], [4, 'Bob', 500])}

Ann usually pays 20, so bill 2 is above that. The bills of Bob are all the same, so none is above his average.
`,
        editorial: 'Put the average next to every bill with a window, `avg(amount) OVER (PARTITION BY customer)`, and compare in an outer query, because `WHERE` can\'t see windows. A subquery that calculates the average again for each bill gives the same answer, but takes far longer on large tables.',
        tests: [
            [`${BILLS}\nINSERT INTO bills VALUES (1, 'Ann', 10), (2, 'Ann', 30), (3, 'Bob', 500), (4, 'Bob', 500);`, rows('id', '2')],
            [`${BILLS}\nINSERT INTO bills VALUES (6, 'Kim', 1), (5, 'Kim', 2), (4, 'Kim', 3), (3, 'Kim', 4), (2, 'Max', 9), (1, 'Max', -9);`, rows('id', '2', '3', '4')],
            [BILLS, 'id'],
            [`${BILLS}\nINSERT INTO bills VALUES (1, 'Ann', 7);`, 'id'],
            [`${BILLS}\n${insertMany('bills', 30000, "i, concat('c', i % 100), CASE WHEN i IN (5, 29999) THEN 1000 ELSE 1 END")}`, rows('id', '5', '29999')]
        ],
        tables: ['bills'],
        query: `SELECT id
FROM (
    SELECT id, amount, avg(amount) OVER (PARTITION BY customer) AS usual
    FROM bills
) AS compared
WHERE amount > usual
ORDER BY id;`,
        pandas: `
    usual = bills.groupby('customer')['amount'].transform('mean')
    return bills[bills['amount'] > usual][['id']].sort_values('id')`
    },
    {
        title: 'Second Lowest Price',
        difficulty: 'medium',
        companies: ['Acme', 'Hooli'],
        description: `
${describe('offers', { id: 'int, unique', product: 'text', shop: 'text', price: 'int' })}

For each product, find the second lowest price. If several shops share the lowest price, the second lowest is the next higher one. Products that have only one price are left out.

Return the columns \`product\` and \`price\`, in alphabetical order of the products.

### Example 1

${show(['id', 'product', 'shop', 'price'], [1, 'Kettle', 'North', 20], [2, 'Kettle', 'South', 20], [3, 'Kettle', 'West', 25], [4, 'Toaster', 'North', 30])}

The lowest price of the kettle is 20, in two shops, and the next one is 25. The toaster has only one price.
`,
        editorial: 'Take every price once and number them within each product: `dense_rank()` gives equal prices the same number and skips none, so the second price is always 2. Another way is the lowest price that is higher than the lowest one. In Pandas, `drop_duplicates()` and `cumcount()` do the same.',
        tests: [
            [`${OFFERS}\nINSERT INTO offers VALUES (1, 'Kettle', 'North', 20), (2, 'Kettle', 'South', 20), (3, 'Kettle', 'West', 25), (4, 'Toaster', 'North', 30);`, rows('product,price', 'Kettle,25')],
            [`${OFFERS}\nINSERT INTO offers VALUES (1, 'Pan', 'A', 9), (2, 'Pan', 'B', 8), (3, 'Pan', 'C', 7), (4, 'Jug', 'A', 2), (5, 'Jug', 'B', 1), (6, 'Jug', 'C', 2);`, rows('product,price', 'Jug,2', 'Pan,8')],
            [OFFERS, 'product,price'],
            [`${OFFERS}\nINSERT INTO offers VALUES (1, 'Pan', 'A', 9), (2, 'Pan', 'B', 9);`, 'product,price'],
            [`${OFFERS}\n${insertMany('offers', 20000, "i, 'Pan', concat('s', i), 20001 - i")}`, rows('product,price', 'Pan,2')]
        ],
        tables: ['offers'],
        query: `SELECT DISTINCT product, price
FROM (
    SELECT product, price, dense_rank() OVER (PARTITION BY product ORDER BY price) AS place
    FROM offers
) AS ranked
WHERE place = 2
ORDER BY product;`,
        pandas: `
    prices = offers[['product', 'price']].drop_duplicates().sort_values(['product', 'price'])
    return prices[prices.groupby('product').cumcount() == 1]`
    },
    {
        title: 'Tea Drinkers Only',
        difficulty: 'medium',
        companies: ['Initech'],
        description: `
${describe('purchases', { id: 'int, unique', customer: 'text', item: 'text' })}

Find the customers who bought both \`tea\` and a \`cup\`, but never \`coffee\`. Return the column \`customer\`, in alphabetical order, and each customer once.

### Example 1

${show(['id', 'customer', 'item'], [1, 'Ann', 'tea'], [2, 'Ann', 'cup'], [3, 'Bob', 'tea'], [4, 'Bob', 'cup'], [5, 'Bob', 'coffee'], [6, 'Cleo', 'tea'])}

Bob also bought coffee, and Cleo has no cup. Only Ann is left.
`,
        editorial: 'No single row says enough, so group by customer and ask about the whole group in `HAVING`: count the rows with `tea`, with `cup` and with `coffee`, and compare. In Pandas, turn the items of each customer into a set.',
        tests: [
            [`${PURCHASES}\nINSERT INTO purchases VALUES (1, 'Ann', 'tea'), (2, 'Ann', 'cup'), (3, 'Bob', 'tea'), (4, 'Bob', 'cup'), (5, 'Bob', 'coffee'), (6, 'Cleo', 'tea');`, rows('customer', 'Ann')],
            [`${PURCHASES}\nINSERT INTO purchases VALUES (1, 'Zoe', 'cup'), (2, 'Zoe', 'tea'), (3, 'Zoe', 'tea'), (4, 'Kim', 'milk'), (5, 'Kim', 'tea'), (6, 'Kim', 'cup');`, rows('customer', 'Kim', 'Zoe')],
            [PURCHASES, 'customer'],
            [`${PURCHASES}\nINSERT INTO purchases VALUES (1, 'Dan', 'coffee'), (2, 'Eve', 'cup'), (3, 'Eve', 'cup'), (4, 'Fay', 'tea'), (5, 'Fay', 'tea');`, 'customer']
        ],
        tables: ['purchases'],
        query: `SELECT customer
FROM purchases
GROUP BY customer
HAVING sum(CASE WHEN item = 'tea' THEN 1 ELSE 0 END) > 0
    AND sum(CASE WHEN item = 'cup' THEN 1 ELSE 0 END) > 0
    AND sum(CASE WHEN item = 'coffee' THEN 1 ELSE 0 END) = 0
ORDER BY customer;`,
        pandas: `
    items = {customer: set(bought) for customer, bought in purchases.groupby('customer')['item']}
    found = [customer for customer, bought in items.items() if {'tea', 'cup'} <= bought and 'coffee' not in bought]
    return pd.DataFrame({'customer': sorted(found)})`
    },
    {
        title: 'Three Best Scores of Every Game',
        difficulty: 'medium',
        companies: ['Acme'],
        checker: { type: 'unordered' },
        description: `
${describe('scores', { id: 'int, unique', game: 'text', player: 'text', points: 'int' })}

For each game, find everyone who has one of its three highest **different** scores. If several players have the same score, all of them are in the answer.

Return the columns \`game\`, \`player\` and \`points\`. The rows can be in any order.

### Example 1

${show(['id', 'game', 'player', 'points'], [1, 'Darts', 'Ann', 90], [2, 'Darts', 'Bob', 90], [3, 'Darts', 'Cleo', 80], [4, 'Darts', 'Dan', 70], [5, 'Darts', 'Eve', 60])}

The three highest scores are 90, 80 and 70, so everyone but Eve is in the answer.
`,
        editorial: 'There are three ways to number rows. With points 90, 90, 80, `row_number()` says 1, 2, 3, `rank()` says 1, 1, 3, and `dense_rank()` says 1, 1, 2. Only the last one counts different scores. In Pandas, that is `rank(method=\'dense\', ascending=False)`.',
        tests: [
            [`${SCORES}\nINSERT INTO scores VALUES (1, 'Darts', 'Ann', 90), (2, 'Darts', 'Bob', 90), (3, 'Darts', 'Cleo', 80), (4, 'Darts', 'Dan', 70), (5, 'Darts', 'Eve', 60);`, rows('game,player,points', 'Darts,Ann,90', 'Darts,Bob,90', 'Darts,Cleo,80', 'Darts,Dan,70')],
            [`${SCORES}\nINSERT INTO scores VALUES (1, 'Chess', 'Ann', 5), (2, 'Go', 'Ann', 1), (3, 'Go', 'Bob', 2), (4, 'Go', 'Cleo', 3), (5, 'Go', 'Dan', 4);`, rows('game,player,points', 'Chess,Ann,5', 'Go,Bob,2', 'Go,Cleo,3', 'Go,Dan,4')],
            [SCORES, 'game,player,points'],
            [`${SCORES}\n${insertMany('scores', 30000, "i, concat('g', i % 2), concat('p', i), i")}`, rows('game,player,points', 'g0,p30000,30000', 'g0,p29998,29998', 'g0,p29996,29996', 'g1,p29999,29999', 'g1,p29997,29997', 'g1,p29995,29995')]
        ],
        tables: ['scores'],
        query: `SELECT game, player, points
FROM (
    SELECT game, player, points, dense_rank() OVER (PARTITION BY game ORDER BY points DESC) AS place
    FROM scores
) AS ranked
WHERE place <= 3;`,
        pandas: `
    place = scores.groupby('game')['points'].rank(method='dense', ascending=False)
    return scores[place <= 3][['game', 'player', 'points']]`
    },
    {
        title: 'Busier Than a Week Ago',
        difficulty: 'medium',
        companies: ['Hooli', 'Globex'],
        description: `
${describe('museum', { day: 'date, unique', visitors: 'int' })}

Find the days with more visitors than exactly 7 days before. The museum is closed on some days, and those have no row. A day without a row 7 days before is not part of the answer.

Return the columns \`day\` and \`more\`, the number of additional visitors, ordered by \`day\`.

### Example 1

${show(['day', 'visitors'], ['2026-05-01', 100], ['2026-05-02', 150], ['2026-05-08', 130], ['2026-05-09', 150], ['2026-05-10', 900])}

May 8 had 30 visitors more than May 1. May 9 had as many as May 2, and there is nothing to compare May 10 with.
`,
        editorial: 'Join the table with itself, and match each day with the one 7 days before. `lag(visitors, 7)` looks similar, but takes the row 7 places before, which is another day as soon as one is missing. PostgreSQL adds days to a date with `+ 7`, MySQL with `+ INTERVAL 7 DAY`, and Pandas with `pd.Timedelta(days=7)`.',
        tests: [
            [`${MUSEUM}\nINSERT INTO museum VALUES ('2026-05-01', 100), ('2026-05-02', 150), ('2026-05-08', 130), ('2026-05-09', 150), ('2026-05-10', 900);`, rows('day,more', '2026-05-08,30')],
            [`${MUSEUM}\nINSERT INTO museum VALUES ('2026-01-04', 12), ('2025-12-28', 10), ('2026-01-11', 20), ('2026-01-18', 5);`, rows('day,more', '2026-01-04,2', '2026-01-11,8')],
            [MUSEUM, 'day,more'],
            [`${MUSEUM}\nINSERT INTO museum VALUES ('2028-02-22', 1), ('2028-02-29', 2), ('2028-03-07', 3), ('2028-03-08', 99);`, rows('day,more', '2028-02-29,1', '2028-03-07,1')],
            [`${MUSEUM}\nINSERT INTO museum VALUES ('2026-06-01', 1), ('2026-06-02', 2), ('2026-06-03', 3), ('2026-06-04', 4), ('2026-06-05', 5), ('2026-06-06', 6), ('2026-06-07', 7), ('2026-06-09', 8);`, rows('day,more', '2026-06-09,6')]
        ],
        tables: ['museum'],
        query: `SELECT museum.day, museum.visitors - earlier.visitors AS more
FROM museum
JOIN museum AS earlier ON museum.day = earlier.day + 7
WHERE museum.visitors > earlier.visitors
ORDER BY museum.day;`,
        mysql: query => query.replace('earlier.day + 7', 'earlier.day + INTERVAL 7 DAY'),
        pandas: `
    earlier = museum.assign(day=museum['day'] + pd.Timedelta(days=7))
    both = museum.merge(earlier, on='day', suffixes=('', '_earlier'))
    both['more'] = both['visitors'] - both['visitors_earlier']
    return both[both['more'] > 0][['day', 'more']].sort_values('day')`
    },
    {
        title: 'Smooth the Sensor Readings',
        difficulty: 'medium',
        companies: ['Initech'],
        checker: { type: 'float', tolerance: 1e-6 },
        description: `
${describe('readings', { sensor: 'text', step: 'int, unique for each sensor', value: 'int' })}

Sensors jump around, so replace each reading with the average of itself and the two readings before it of the same sensor, in the order of \`step\`. The first readings have fewer before them: then take those that exist. Steps can be missing, which doesn't matter.

Return the columns \`sensor\`, \`step\` and \`smooth\`, rounded to 2 decimals, ordered by \`sensor\` and then \`step\`.

### Example 1

${show(['sensor', 'step', 'value'], ['A', 1, 10], ['A', 2, 20], ['A', 5, 40], ['A', 6, 40])}

The answer is:

${show(['sensor', 'step', 'smooth'], ['A', 1, '10.00'], ['A', 2, '15.00'], ['A', 5, '23.33'], ['A', 6, '33.33'])}
`,
        editorial: 'A window can say which rows it looks at: `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`. Without that, it would be the average of everything so far. In Pandas, `rolling(3, min_periods=1)` looks at up to three rows.',
        tests: [
            [`${READINGS}\nINSERT INTO readings VALUES ('A', 1, 10), ('A', 2, 20), ('A', 5, 40), ('A', 6, 40);`, rows('sensor,step,smooth', 'A,1,10.00', 'A,2,15.00', 'A,5,23.33', 'A,6,33.33')],
            [`${READINGS}\nINSERT INTO readings VALUES ('B', 2, 5), ('A', 1, 1), ('B', 1, 4), ('A', 2, -2);`, rows('sensor,step,smooth', 'A,1,1.00', 'A,2,-0.50', 'B,1,4.00', 'B,2,4.50')],
            [READINGS, 'sensor,step,smooth'],
            [`${READINGS}\nINSERT INTO readings VALUES ('X', 9, 0), ('X', 8, 3), ('X', 7, 6), ('X', 6, 9), ('X', 5, 100);`, rows('sensor,step,smooth', 'X,5,100', 'X,6,54.5', 'X,7,38.33', 'X,8,6', 'X,9,3')]
        ],
        tables: ['readings'],
        query: `SELECT sensor, step, round(avg(value) OVER (PARTITION BY sensor ORDER BY step ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS smooth
FROM readings
ORDER BY sensor, step;`,
        pandas: `
    ordered = readings.sort_values(['sensor', 'step']).reset_index(drop=True)
    ordered['smooth'] = ordered.groupby('sensor')['value'].transform(lambda values: values.rolling(3, min_periods=1).mean()).round(2)
    return ordered[['sensor', 'step', 'smooth']]`
    },
    {
        title: 'New Customers of Every Month',
        difficulty: 'medium',
        companies: ['Globex', 'Hooli'],
        description: `
${describe('orders', { id: 'int, unique', customer: 'text', day: 'date' })}

A customer is new in the month of their first order. How many new customers did each month bring? Months without new customers are left out.

Return the columns \`month\`, written like \`2026-03\`, and \`new_customers\`, ordered by \`month\`.

### Example 1

${show(['id', 'customer', 'day'], [1, 'Ann', '2026-03-05'], [2, 'Bob', '2026-03-20'], [3, 'Ann', '2026-04-01'], [4, 'Cleo', '2026-05-01'])}

Ann ordered again in April, but was already known. The answer is:

${show(['month', 'new_customers'], ['2026-03', 2], ['2026-05', 1])}
`,
        editorial: 'Two steps: first the earliest day of each customer, `min(day)`, and then how many of those are in each month. A `WITH` query keeps them apart. A date becomes text with `to_char(day, \'YYYY-MM\')` in PostgreSQL, `date_format(day, \'%Y-%m\')` in MySQL and `dt.strftime(\'%Y-%m\')` in Pandas.',
        tests: [
            [`${ORDERS}\nINSERT INTO orders VALUES (1, 'Ann', '2026-03-05'), (2, 'Bob', '2026-03-20'), (3, 'Ann', '2026-04-01'), (4, 'Cleo', '2026-05-01');`, rows('month,new_customers', '2026-03,2', '2026-05,1')],
            [`${ORDERS}\nINSERT INTO orders VALUES (1, 'Ann', '2026-01-31'), (2, 'Ann', '2025-12-31'), (3, 'Bob', '2026-12-01');`, rows('month,new_customers', '2025-12,1', '2026-12,1')],
            [ORDERS, 'month,new_customers'],
            [`${ORDERS}\nINSERT INTO orders VALUES (1, 'Ann', '2025-07-01'), (2, 'Bob', '2026-07-01'), (3, 'Cleo', '2026-07-31');`, rows('month,new_customers', '2025-07,1', '2026-07,2')],
            [`${ORDERS}\nINSERT INTO orders VALUES ${Array.from({ length: 5000 }, (_, i) => `(${i}, 'c${i % 500}', '2026-0${i < 100 ? 1 : 2}-15')`).join(', ')};`, rows('month,new_customers', '2026-01,100', '2026-02,400')]
        ],
        tables: ['orders'],
        query: `WITH firsts AS (
    SELECT customer, min(day) AS day
    FROM orders
    GROUP BY customer
)
SELECT to_char(day, 'YYYY-MM') AS month, count(*) AS new_customers
FROM firsts
GROUP BY to_char(day, 'YYYY-MM')
ORDER BY month;`,
        mysql: query => query.replaceAll("to_char(day, 'YYYY-MM')", "date_format(day, '%Y-%m')"),
        pandas: `
    firsts = pd.to_datetime(orders.groupby('customer')['day'].min())
    months = firsts.dt.strftime('%Y-%m').value_counts().sort_index()
    return pd.DataFrame({'month': months.index, 'new_customers': months.values})`
    },
    {
        title: 'Fullest Moment of the Car Park',
        difficulty: 'hard',
        companies: ['Acme', 'Globex'],
        description: `
${describe('stays', { id: 'int, unique', arrives: 'int, a minute', leaves: 'int, a later minute' })}

Each row is a car that was in the car park from the minute \`arrives\` until the minute \`leaves\`. If one car leaves in the same minute in which another arrives, they are not there together.

What was the highest number of cars at the same time? Return one row with the column \`cars\`. Without any stays, it is 0.

### Example 1

${show(['id', 'arrives', 'leaves'], [1, 0, 30], [2, 10, 20], [3, 15, 40], [4, 20, 25])}

From minute 15 to 20, cars 1, 2 and 3 are there. In minute 20, car 2 makes room for car 4. The answer is 3.
`,
        editorial: 'Comparing all stays with each other takes too long. Turn each into two events instead: `+1` when it arrives and `-1` when it leaves. In the order of the minutes, the sum of all events so far is the number of cars, and its maximum is the answer. In the same minute, the `-1` has to come first. `coalesce` turns the `NULL` of an empty table into 0.',
        tests: [
            [`${STAYS}\nINSERT INTO stays VALUES (1, 0, 30), (2, 10, 20), (3, 15, 40), (4, 20, 25);`, rows('cars', '3')],
            [`${STAYS}\nINSERT INTO stays VALUES (1, 0, 10), (2, 10, 20), (3, 20, 30);`, rows('cars', '1')],
            [STAYS, rows('cars', '0')],
            [`${STAYS}\nINSERT INTO stays VALUES (1, 5, 6), (2, 5, 9), (3, 5, 7), (4, 5, 6), (5, 6, 7);`, rows('cars', '4')],
            [`${STAYS}\n${insertMany('stays', 30000, 'i, i, i + 5000')}`, rows('cars', '5000')]
        ],
        tables: ['stays'],
        query: `WITH events AS (
    SELECT arrives AS minute, 1 AS change FROM stays
    UNION ALL
    SELECT leaves, -1 FROM stays
), totals AS (
    SELECT sum(change) OVER (ORDER BY minute, change) AS cars FROM events
)
SELECT coalesce(max(cars), 0) AS cars
FROM totals;`,
        // Two words that MySQL keeps for itself
        mysql: query => query.replace(/\bchange\b/g, 'step').replace(/\bminute\b/g, 'moment'),
        pandas: `
    arrivals = pd.DataFrame({'minute': stays['arrives'], 'change': 1})
    departures = pd.DataFrame({'minute': stays['leaves'], 'change': -1})
    events = pd.concat([arrivals, departures]).sort_values(['minute', 'change'])
    cars = events['change'].cumsum().max() if len(events) else 0
    return pd.DataFrame({'cars': [int(cars)]})`
    },
    {
        title: 'Everyone Below the Boss',
        difficulty: 'hard',
        companies: ['Initech', 'Hooli'],
        description: `
${describe('staff', { id: 'int, unique', name: 'text, unique', boss_id: 'int, the `id` of their boss, or NULL at the top' })}

For each person, count everyone below them: those they are the boss of, those whose boss is one of them, and so on.

Return the columns \`name\` and \`people\`, the most people first. Those with the same number come in alphabetical order. People with nobody below them have 0.

### Example 1

${show(['id', 'name', 'boss_id'], [1, 'Ann', 'NULL'], [2, 'Bob', 1], [3, 'Cleo', 2], [4, 'Dan', 1])}

Ann is the boss of Bob and Dan, and Cleo works for Bob. The answer is:

${show(['name', 'people'], ['Ann', 3], ['Bob', 1], ['Cleo', 0], ['Dan', 0])}
`,
        editorial: 'Nobody knows how many levels there are, so one join for each level isn\'t enough. A recursive query starts with every person and their boss, and in each round goes one level up from there, until it reaches the top. That gives each pair of a boss and someone below them. Then count, with a `LEFT JOIN` for those with nobody. In Pandas, a loop can walk up from each person.',
        tests: [
            [`${STAFF}\nINSERT INTO staff VALUES (1, 'Ann', NULL), (2, 'Bob', 1), (3, 'Cleo', 2), (4, 'Dan', 1);`, rows('name,people', 'Ann,3', 'Bob,1', 'Cleo,0', 'Dan,0')],
            [`${STAFF}\nINSERT INTO staff VALUES (5, 'Zoe', NULL), (4, 'Kim', NULL), (3, 'Max', 5);`, rows('name,people', 'Zoe,1', 'Kim,0', 'Max,0')],
            [STAFF, 'name,people'],
            [`${STAFF}\nINSERT INTO staff VALUES (1, 'E', 2), (2, 'D', 3), (3, 'C', 4), (4, 'B', 5), (5, 'A', NULL);`, rows('name,people', 'A,4', 'B,3', 'C,2', 'D,1', 'E,0')],
            [`${STAFF}\n${insertMany('staff', 300, "i, concat('s', 1000 + i), CASE WHEN i > 1 THEN i - 1 END")}`, rows('name,people', ...Array.from({ length: 300 }, (_, i) => `s${1001 + i},${299 - i}`))]
        ],
        tables: ['staff'],
        query: `WITH RECURSIVE pairs AS (
    SELECT boss_id, id FROM staff
    UNION ALL
    SELECT staff.boss_id, pairs.id
    FROM pairs
    JOIN staff ON staff.id = pairs.boss_id
)
SELECT staff.name, count(pairs.id) AS people
FROM staff
LEFT JOIN pairs ON pairs.boss_id = staff.id
GROUP BY staff.id, staff.name
ORDER BY people DESC, staff.name;`,
        pandas: `
    boss = {person: above for person, above in zip(staff['id'], staff['boss_id']) if pd.notna(above)}
    people = dict.fromkeys(staff['id'], 0)
    for person in staff['id']:
        while person in boss:
            person = boss[person]
            people[person] += 1
    staff['people'] = staff['id'].map(people).astype(int)
    return staff.sort_values(['people', 'name'], ascending=[False, True])[['name', 'people']]`
    },
    {
        title: 'Missing Ticket Numbers',
        difficulty: 'hard',
        companies: ['Globex'],
        description: `
${describe('tickets', { number: 'int, unique' })}

Tickets are numbered, but some got lost. Between the smallest and the largest number, find every range of missing numbers.

Return the columns \`first_missing\` and \`last_missing\` for each range, ordered by \`first_missing\`. If only one number is missing, both are the same.

### Example 1

If there are the tickets 3, 4, 7, 8 and 10, the answer is:

${show(['first_missing', 'last_missing'], [5, 6], [9, 9])}
`,
        editorial: 'Don\'t look for the missing numbers, but for the gaps: `lead(number)` puts the next ticket next to each one. If it is more than 1 higher, everything between the two is missing. In Pandas, that is `shift(-1)` after sorting.',
        tests: [
            [`${TICKETS}\nINSERT INTO tickets VALUES (3), (4), (7), (8), (10);`, rows('first_missing,last_missing', '5,6', '9,9')],
            [`${TICKETS}\nINSERT INTO tickets VALUES (30), (10), (20);`, rows('first_missing,last_missing', '11,19', '21,29')],
            [TICKETS, 'first_missing,last_missing'],
            [`${TICKETS}\nINSERT INTO tickets VALUES (5);`, 'first_missing,last_missing'],
            [`${TICKETS}\n${insertMany('tickets', 30000, 'i', ' WHERE i NOT IN (1, 500, 501, 502, 20000)')}`, rows('first_missing,last_missing', '500,502', '20000,20000')],
            [`${TICKETS}\nINSERT INTO tickets VALUES (1), (1000000000);`, rows('first_missing,last_missing', '2,999999999')]
        ],
        tables: ['tickets'],
        query: `SELECT number + 1 AS first_missing, following - 1 AS last_missing
FROM (
    SELECT number, lead(number) OVER (ORDER BY number) AS following
    FROM tickets
) AS neighbors
WHERE following > number + 1
ORDER BY number;`,
        // Another word that MySQL keeps for itself
        mysql: query => query.replace(/\bfollowing\b/g, 'next_number'),
        pandas: `
    numbers = tickets['number'].sort_values().tolist()
    gaps = [(low + 1, high - 1) for low, high in zip(numbers, numbers[1:]) if high > low + 1]
    return pd.DataFrame(gaps, columns=['first_missing', 'last_missing'])`
    },
    {
        title: 'Median Rent of Every District',
        difficulty: 'hard',
        companies: ['Acme', 'Hooli'],
        checker: { type: 'float', tolerance: 1e-6 },
        description: `
${describe('flats', { id: 'int, unique', district: 'text', rent: 'int' })}

An average is misleading if one flat costs far more than the others. Find the median rent of each district instead: the one in the middle after sorting. With an even number of flats, it is the average of the two in the middle.

Return the columns \`district\` and \`median\`, in alphabetical order of the districts.

### Example 1

${show(['id', 'district', 'rent'], [1, 'Docks', 500], [2, 'Docks', 9000], [3, 'Docks', 700], [4, 'Hill', 800], [5, 'Hill', 1000])}

The answer is:

${show(['district', 'median'], ['Docks', 700], ['Hill', 900])}
`,
        editorial: 'Number the flats of each district by rent, and write the size of the district next to each. With 5 flats the middle is place 3, with 6 it is places 3 and 4. One condition covers both: `place * 2 BETWEEN total AND total + 2`. The average of what is left is the median. PostgreSQL has a shortcut, `percentile_cont(0.5) WITHIN GROUP (ORDER BY rent)`, and Pandas has `median()`.',
        tests: [
            [`${FLATS}\nINSERT INTO flats VALUES (1, 'Docks', 500), (2, 'Docks', 9000), (3, 'Docks', 700), (4, 'Hill', 800), (5, 'Hill', 1000);`, rows('district,median', 'Docks,700', 'Hill,900')],
            [`${FLATS}\nINSERT INTO flats VALUES (1, 'Park', 1), (2, 'Park', 2), (3, 'Mill', 5);`, rows('district,median', 'Mill,5', 'Park,1.5')],
            [FLATS, 'district,median'],
            [`${FLATS}\nINSERT INTO flats VALUES (1, 'A', 7), (2, 'A', 7), (3, 'A', 7), (4, 'A', 1), (5, 'B', 4), (6, 'B', 4), (7, 'B', 9), (8, 'B', 10);`, rows('district,median', 'A,7', 'B,6.5')],
            [`${FLATS}\n${insertMany('flats', 30000, "i, concat('d', i % 2), 30001 - i")}`, rows('district,median', 'd0,15000', 'd1,15001')]
        ],
        tables: ['flats'],
        query: `SELECT district, avg(rent) AS median
FROM (
    SELECT district, rent,
        row_number() OVER (PARTITION BY district ORDER BY rent) AS place,
        count(*) OVER (PARTITION BY district) AS total
    FROM flats
) AS numbered
WHERE place * 2 BETWEEN total AND total + 2
GROUP BY district
ORDER BY district;`,
        pandas: `
    medians = flats.groupby('district', as_index=False)['rent'].median()
    return medians.rename(columns={'rent': 'median'}).sort_values('district')`
    },
    {
        title: 'Merge the Shifts of Every Worker',
        difficulty: 'hard',
        companies: ['Initech'],
        description: `
${describe('shifts', { id: 'int, unique', worker: 'text', starts: 'int, a minute', ends: 'int, a later minute' })}

Some shifts of a worker overlap, or one starts in the minute in which another ends. Merge those into one, so that every worker has only separate shifts.

Return the columns \`worker\`, \`starts\` and \`ends\`, ordered by \`worker\` and then \`starts\`.

### Example 1

${show(['id', 'worker', 'starts', 'ends'], [1, 'Ann', 0, 60], [2, 'Ann', 30, 90], [3, 'Ann', 90, 120], [4, 'Ann', 200, 260], [5, 'Bob', 100, 210])}

The first three shifts of Ann become one. The answer is:

${show(['worker', 'starts', 'ends'], ['Ann', 0, 120], ['Ann', 200, 260], ['Bob', 100, 210])}
`,
        editorial: 'Sort the shifts of a worker by their start. A new merged shift begins where a shift starts after **all** earlier ones have ended, so compare with the maximum of the earlier ends, not with the one before: a long shift can cover several short ones. Mark those places with 1, and the sum of the marks so far numbers the merged shifts. Then take the smallest start and the largest end of each.',
        tests: [
            [`${SHIFTS}\nINSERT INTO shifts VALUES (1, 'Ann', 0, 60), (2, 'Ann', 30, 90), (3, 'Ann', 90, 120), (4, 'Ann', 200, 260), (5, 'Bob', 100, 210);`, rows('worker,starts,ends', 'Ann,0,120', 'Ann,200,260', 'Bob,100,210')],
            [`${SHIFTS}\nINSERT INTO shifts VALUES (1, 'Kim', 50, 60), (2, 'Kim', 0, 100), (3, 'Kim', 10, 20), (4, 'Kim', 90, 95), (5, 'Kim', 101, 102);`, rows('worker,starts,ends', 'Kim,0,100', 'Kim,101,102')],
            [SHIFTS, 'worker,starts,ends'],
            [`${SHIFTS}\nINSERT INTO shifts VALUES (1, 'Max', 5, 9), (2, 'Max', 5, 9), (3, 'Max', 5, 7), (4, 'Zoe', 1, 2), (5, 'Zoe', 3, 4);`, rows('worker,starts,ends', 'Max,5,9', 'Zoe,1,2', 'Zoe,3,4')],
            [`${SHIFTS}\n${insertMany('shifts', 4000, "i, 'Dan', i * 10, i * 10 + CASE WHEN i % 2000 = 0 THEN 9 ELSE 10 END")}`, rows('worker,starts,ends', 'Dan,10,20009', 'Dan,20010,40009')]
        ],
        tables: ['shifts'],
        query: `WITH marked AS (
    SELECT id, worker, starts, ends,
        CASE WHEN starts > max(ends) OVER (PARTITION BY worker ORDER BY starts, id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) THEN 1 ELSE 0 END AS is_new
    FROM shifts
), numbered AS (
    SELECT worker, starts, ends, sum(is_new) OVER (PARTITION BY worker ORDER BY starts, id) AS part
    FROM marked
)
SELECT worker, min(starts) AS starts, max(ends) AS ends
FROM numbered
GROUP BY worker, part
ORDER BY worker, starts;`,
        pandas: `
    merged = []
    for shift in shifts.sort_values(['worker', 'starts']).itertuples():
        if merged and merged[-1][0] == shift.worker and shift.starts <= merged[-1][2]:
            merged[-1][2] = max(merged[-1][2], shift.ends)
        else:
            merged.append([shift.worker, shift.starts, shift.ends])
    return pd.DataFrame(merged, columns=['worker', 'starts', 'ends'])`
    }
];
