=== Keep the Latest Row | easy | Data Engineering | unordered
A job loaded some customers more than once, so **loads** can have several rows for one `customer_id`. The true row is the one with the latest `loaded_on`. If there are several from that day, it is the one with the largest `id`.

Return `customer_id` and `email` of the true row of each customer. The rows can be in any order.
--- tables
CREATE TABLE loads (id int PRIMARY KEY, customer_id int NOT NULL, email text NOT NULL, loaded_on date NOT NULL);
--- notes
Number the rows of each customer, the best one first, and keep number 1. This works for any rule, as long as it always names one winner: without `id` in the order, the database could take either of two rows from the same day, and another one the next time. `DISTINCT` doesn't help here, because the rows differ. In Pandas, sort and take the last row of each customer.
--- sql
SELECT customer_id, email
FROM (
    SELECT customer_id, email, row_number() OVER (PARTITION BY customer_id ORDER BY loaded_on DESC, id DESC) AS place
    FROM loads
) AS numbered
WHERE place = 1;
--- pandas
    latest = loads.sort_values(['loaded_on', 'id']).drop_duplicates('customer_id', keep='last')
    return latest[['customer_id', 'email']]
--- test
INSERT INTO loads VALUES (1, 7, 'ann@old.example', '2026-03-01'), (2, 7, 'ann@new.example', '2026-03-02'), (3, 8, 'bob@mail.example', '2026-03-01');
--- test
INSERT INTO loads VALUES (1, 1, 'a@x.example', '2026-01-05'), (2, 1, 'b@x.example', '2026-01-05'), (3, 1, 'c@x.example', '2026-01-04');
--- test
--- test
INSERT INTO loads VALUES (9, 1, 'z', '2026-01-01'), (3, 1, 'y', '2026-01-01'), (5, 2, 'x', '2025-12-31'), (4, 2, 'w', '2026-01-01'), (8, 3, 'v', '2024-02-29');
=== A Row for Every Time It Was True | medium | Data Engineering, Window Functions | unordered
**changes** has a row whenever a customer moved. Turn it into a history, as in a slowly changing dimension of type 2. Each row says from when until when a city was true.

Return `customer_id`, `city`, `valid_from` and `valid_to`:

- `valid_from` is the day of the move.
- `valid_to` is the day of the next move of this customer, or `NULL` if the customer still lives there.
- A row that names the same city as the one before it changed nothing. Leave it out, and let the earlier row go on.

Nobody has two rows on the same day. The rows can be in any order.
--- tables
CREATE TABLE changes (customer_id int NOT NULL, city text NOT NULL, changed_on date NOT NULL);
--- notes
Two steps, and their order matters. First `lag` shows the city before, and rows without a change go. Only then `lead` finds the next row, or a row that is about to go would end a period. Days are in a period if `valid_from <= day` and `day < valid_to`, so no day belongs to two rows. Many warehouses write a date such as 9999-12-31 instead of `NULL`, which makes joins simpler. In Pandas, `shift(1)` and `shift(-1)` of each group do the same.
--- sql
WITH compared AS (
    SELECT customer_id, city, changed_on, lag(city) OVER (PARTITION BY customer_id ORDER BY changed_on) AS city_before
    FROM changes
)
SELECT customer_id, city, changed_on AS valid_from, lead(changed_on) OVER (PARTITION BY customer_id ORDER BY changed_on) AS valid_to
FROM compared
WHERE city_before IS NULL OR city_before <> city;
--- pandas
    rows = changes.sort_values(['customer_id', 'changed_on'])
    rows = rows[rows['city'] != rows.groupby('customer_id')['city'].shift(1)].rename(columns={'changed_on': 'valid_from'})
    rows['valid_to'] = rows.groupby('customer_id')['valid_from'].shift(-1)
    return rows[['customer_id', 'city', 'valid_from', 'valid_to']]
--- test
INSERT INTO changes VALUES (1, 'Pune', '2025-01-10'), (1, 'Delhi', '2025-06-01'), (2, 'Agra', '2025-03-03');
--- test
INSERT INTO changes VALUES (1, 'Pune', '2025-01-10'), (1, 'Pune', '2025-02-01'), (1, 'Delhi', '2025-06-01'), (1, 'Pune', '2026-01-01');
--- test
--- test
INSERT INTO changes VALUES (5, 'A', '2025-05-03'), (5, 'A', '2025-05-01'), (5, 'A', '2025-05-02'), (6, 'B', '2025-05-02'), (6, 'A', '2025-05-01'), (6, 'B', '2025-05-04'), (6, 'B', '2025-05-03'), (7, 'B', '2024-12-31');
=== The Price on That Day | medium | Data Engineering | unordered
Prices change, and **prices** has a row for each change. A price is valid from `valid_from` on, until the next row of this product.

Return the `id` of each order and its `total`: the price on the day of the order, times `quantity`. If there was no price yet, `total` is `NULL`. The rows can be in any order.
--- tables
CREATE TABLE prices (product varchar(20) NOT NULL, price int NOT NULL, valid_from date NOT NULL, PRIMARY KEY (product, valid_from));
CREATE TABLE orders (id int PRIMARY KEY, product varchar(20) NOT NULL, quantity int NOT NULL, ordered_on date NOT NULL);
--- notes
This is a join at a point in time. First give every price an end with `lead`, then join where the day is between both. The end isn't part of the period. A `LEFT JOIN` keeps the orders without a price, which matters: an order that silently disappears is worse than one that is visibly incomplete. A join with today's price is a classic mistake, because then last year's revenue changes with every new price. In Pandas, `merge_asof` finds the last row that isn't later, for both tables sorted by day.
--- sql
WITH periods AS (
    SELECT product, price, valid_from, lead(valid_from) OVER (PARTITION BY product ORDER BY valid_from) AS valid_to
    FROM prices
)
SELECT orders.id, periods.price * orders.quantity AS total
FROM orders
LEFT JOIN periods ON periods.product = orders.product AND periods.valid_from <= orders.ordered_on
    AND (periods.valid_to IS NULL OR orders.ordered_on < periods.valid_to);
--- pandas
    joined = pd.merge_asof(orders.sort_values('ordered_on'), prices.sort_values('valid_from'), left_on='ordered_on', right_on='valid_from', by='product')
    joined['total'] = joined['price'] * joined['quantity']
    return joined[['id', 'total']]
--- test
INSERT INTO prices VALUES ('tea', 10, '2026-01-01'), ('tea', 12, '2026-02-01');
INSERT INTO orders VALUES (1, 'tea', 2, '2026-01-31'), (2, 'tea', 2, '2026-02-01'), (3, 'tea', 1, '2025-12-31');
--- test
INSERT INTO prices VALUES ('pen', 3, '2026-01-01'), ('ink', 7, '2026-01-15'), ('pen', 4, '2026-03-01'), ('pen', 2, '2026-02-01');
INSERT INTO orders VALUES (1, 'ink', 1, '2026-01-14'), (2, 'ink', 3, '2026-06-01'), (3, 'pen', 10, '2026-02-15'), (4, 'pen', 1, '2026-03-01');
--- test
INSERT INTO prices VALUES ('pen', 3, '2026-01-01');
--- test
INSERT INTO orders VALUES (4, 'cup', 1, '2026-02-01'), (2, 'mug', 5, '2026-02-02');
INSERT INTO prices VALUES ('cup', 0, '2026-02-01');
=== What Changed Since Yesterday? | medium | Data Engineering | unordered
A supplier sends its whole list of products every day. **yesterday** and **today** are two of these lists.

Return `sku` and `kind` for each product that is different: `added` if it is only in today's list, `removed` if it is only in yesterday's, and `changed` if its `name` or its `price` is another one. A `price` can be `NULL` when it isn't known. Two unknown prices are no change. The rows can be in any order.
--- tables
CREATE TABLE yesterday (sku int PRIMARY KEY, name text NOT NULL, price int);
CREATE TABLE today (sku int PRIMARY KEY, name text NOT NULL, price int);
--- notes
Comparing two full lists is how changes are found when the source has no log of them. The trap is `NULL`: `price <> price` is neither true nor false if one of them is `NULL`, so the change gets lost. PostgreSQL has `IS DISTINCT FROM` for this, MySQL `<=>`, which is true for two `NULL`s. PostgreSQL has a `FULL JOIN`, MySQL needs two queries and a `UNION ALL`. For wide tables, it is usual to compare one hash of all columns.
--- sql
SELECT coalesce(today.sku, yesterday.sku) AS sku,
    CASE WHEN yesterday.sku IS NULL THEN 'added' WHEN today.sku IS NULL THEN 'removed' ELSE 'changed' END AS kind
FROM yesterday
FULL JOIN today ON today.sku = yesterday.sku
WHERE yesterday.sku IS NULL OR today.sku IS NULL OR today.name <> yesterday.name OR today.price IS DISTINCT FROM yesterday.price;
--- mysql
SELECT today.sku, IF(yesterday.sku IS NULL, 'added', 'changed') AS kind
FROM today
LEFT JOIN yesterday ON yesterday.sku = today.sku
WHERE yesterday.sku IS NULL OR today.name <> yesterday.name OR NOT today.price <=> yesterday.price
UNION ALL
SELECT sku, 'removed' FROM yesterday WHERE sku NOT IN (SELECT sku FROM today);
--- pandas
    both = yesterday.merge(today, on='sku', how='outer', suffixes=('_old', '_new'), indicator='kind')
    both['kind'] = both['kind'].astype(str).replace({'left_only': 'removed', 'right_only': 'added', 'both': 'changed'})
    same_price = (both['price_old'] == both['price_new']).fillna(False) | both['price_old'].isna() & both['price_new'].isna()
    same = (both['name_old'] == both['name_new']) & same_price
    return both.loc[(both['kind'] != 'changed') | ~same, ['sku', 'kind']]
--- test
INSERT INTO yesterday VALUES (1, 'cup', 5), (2, 'pen', 2), (3, 'mug', 7);
INSERT INTO today VALUES (1, 'cup', 6), (3, 'mug', 7), (4, 'ink', 9);
--- test
INSERT INTO yesterday VALUES (1, 'cup', NULL), (2, 'pen', NULL), (3, 'mug', 7);
INSERT INTO today VALUES (1, 'cup', NULL), (2, 'pen', 3), (3, 'mug', NULL);
--- test
--- test
INSERT INTO yesterday VALUES (1, 'a', 1), (2, 'b', 0);
INSERT INTO today VALUES (1, 'A', 1), (2, 'b', NULL), (3, 'c', NULL);
--- test
INSERT INTO yesterday VALUES (10, 'a', 1), (20, 'b', 2);
=== Do Both Sides Agree? | easy | Data Engineering | ordered
Every night, the orders of the shop are copied into the warehouse. Find the days on which something went wrong.

For each `day` where the number of orders or the sum of their amounts differs between **shop** and **warehouse**, return `day`, `missing_rows` and `missing_amount`. Both are what the shop has minus what the warehouse has, so they are negative if the warehouse has too much. A day can be missing on one side. Sort by `day`.
--- tables
CREATE TABLE shop (id int PRIMARY KEY, day date NOT NULL, amount int NOT NULL);
CREATE TABLE warehouse (id int NOT NULL, day date NOT NULL, amount int NOT NULL);
--- notes
Instead of a join of both sides, which needs care for days that are missing on one of them, put all rows below each other. Those of the warehouse count negatively, so whatever agrees adds up to 0. Comparing counts and sums for each day is cheap, and finds most mistakes. It can't find two that cancel each other out, for which one compares hashes of the rows.
--- sql
SELECT day, sum(one) AS missing_rows, sum(amount) AS missing_amount
FROM (
    SELECT day, 1 AS one, amount FROM shop
    UNION ALL
    SELECT day, -1, -amount FROM warehouse
) AS both_sides
GROUP BY day
HAVING sum(one) <> 0 OR sum(amount) <> 0
ORDER BY day;
--- pandas
    both = pd.concat([shop.assign(one=1), warehouse.assign(one=-1, amount=-warehouse['amount'])])
    result = both.groupby('day', as_index=False).agg(missing_rows=('one', 'sum'), missing_amount=('amount', 'sum'))
    return result[(result['missing_rows'] != 0) | (result['missing_amount'] != 0)].sort_values('day')
--- test
INSERT INTO shop VALUES (1, '2026-04-01', 10), (2, '2026-04-01', 20), (3, '2026-04-02', 5);
INSERT INTO warehouse VALUES (1, '2026-04-01', 10), (3, '2026-04-02', 5);
--- test
INSERT INTO shop VALUES (1, '2026-04-01', 10), (2, '2026-04-03', 20);
INSERT INTO warehouse VALUES (1, '2026-04-01', 11), (2, '2026-04-03', 20), (2, '2026-04-03', 20), (9, '2026-04-02', 1);
--- test
--- test
INSERT INTO shop VALUES (1, '2026-04-01', 10);
INSERT INTO warehouse VALUES (1, '2026-04-01', 10);
--- test
INSERT INTO shop VALUES (1, '2026-04-30', 0), (2, '2026-04-29', 3);
INSERT INTO warehouse VALUES (2, '2026-04-29', 1), (3, '2026-04-29', 2);
=== The Last Value We Know | medium | Data Engineering, Window Functions | unordered
A sensor only sends its temperature when it changed. In **readings**, `celsius` is `NULL` in all other minutes.

Return `sensor`, `minute` and `celsius`, with every `NULL` replaced by the last value before it from the same sensor. Where there is none yet, it stays `NULL`. The rows can be in any order.
--- tables
CREATE TABLE readings (sensor varchar(10) NOT NULL, minute int NOT NULL, celsius int, PRIMARY KEY (sensor, minute));
--- notes
`count(celsius)` with a window counts only values that aren't `NULL`. So it goes up at each value, and stays the same in the gap after it: together with the sensor, it is the number of a group that has one value and its gap. The value is then the largest of the group, because there is only one. Some databases have `IGNORE NULLS` for `last_value`, which is shorter. In Pandas, it is `ffill`, and without `groupby` the last value of one sensor would run into the next.
--- sql
SELECT sensor, minute, max(celsius) OVER (PARTITION BY sensor, part) AS celsius
FROM (
    SELECT sensor, minute, celsius, count(celsius) OVER (PARTITION BY sensor ORDER BY minute) AS part
    FROM readings
) AS parts;
--- pandas
    filled = readings.sort_values(['sensor', 'minute'])
    filled['celsius'] = filled.groupby('sensor')['celsius'].ffill()
    return filled
--- test
INSERT INTO readings VALUES ('a', 1, 20), ('a', 2, NULL), ('a', 3, NULL), ('a', 4, 19), ('a', 5, NULL);
--- test
INSERT INTO readings VALUES ('a', 1, 20), ('a', 2, NULL), ('b', 1, NULL), ('b', 2, 7), ('b', 3, NULL);
--- test
--- test
INSERT INTO readings VALUES ('x', 9, NULL), ('x', 3, 0), ('x', 5, -4), ('x', 8, NULL), ('x', 4, NULL), ('y', 1, NULL), ('y', 2, NULL);
=== Every Setting in Its Own Column | easy | Data Engineering | ordered
An app keeps the settings of its users as names and values. A report needs one row for each user.

Return `user_id`, `theme`, `language` and `font`, sorted by `user_id`. A setting that a user doesn't have is `NULL`. Other settings are left out, but a user who only has those still gets a row.
--- tables
CREATE TABLE settings (user_id int NOT NULL, name varchar(20) NOT NULL, value varchar(20) NOT NULL, PRIMARY KEY (user_id, name));
--- notes
One group for each user, and one `max(CASE …)` for each column. The `CASE` is `NULL` for all rows but one, and `max` ignores `NULL`. The columns have to be known when the query is written. If they aren't, a program has to write the query, which is what tools such as dbt do. In Pandas, `pivot` makes the columns, and `reindex` keeps exactly those that are wanted, even if nobody has one.
--- sql
SELECT user_id,
    max(CASE WHEN name = 'theme' THEN value END) AS theme,
    max(CASE WHEN name = 'language' THEN value END) AS language,
    max(CASE WHEN name = 'font' THEN value END) AS font
FROM settings
GROUP BY user_id
ORDER BY user_id;
--- mysql
SELECT user_id,
    max(CASE WHEN name = 'theme' THEN value END) AS theme,
    max(CASE WHEN name = 'language' THEN value END) AS `language`,
    max(CASE WHEN name = 'font' THEN value END) AS font
FROM settings
GROUP BY user_id
ORDER BY user_id;
--- pandas
    wide = settings.pivot(index='user_id', columns='name', values='value').reindex(columns=['theme', 'language', 'font'])
    return wide.reset_index().sort_values('user_id')
--- test
INSERT INTO settings VALUES (1, 'theme', 'dark'), (1, 'language', 'hi'), (2, 'font', 'serif'), (2, 'theme', 'light');
--- test
INSERT INTO settings VALUES (5, 'sound', 'off'), (3, 'language', 'en'), (3, 'sound', 'on');
--- test
--- test
INSERT INTO settings VALUES (2, 'font', 'mono'), (1, 'font', 'sans'), (1, 'theme', 'dark'), (1, 'language', 'ta'), (10, 'theme', 'auto');
=== Days to Load Again | easy | Data Engineering | ordered
The report for a day is made at the end of the next day, from everything in **events** that has arrived by then. So an event is late if it arrived more than one day after it happened.

For each day with late events, return `happened_on`, and as `late_events` how many there are. These reports have to be made again. Sort by `happened_on`.
--- tables
CREATE TABLE events (id int PRIMARY KEY, happened_on date NOT NULL, arrived_on date NOT NULL);
--- notes
Each event has two times: when it happened, and when it was seen. Reports are about the first one, and pipelines run by the second. That is why a table needs both. PostgreSQL subtracts two dates to a number of days, MySQL has `datediff`. In practice, one loads the last few days again every time, and has an alarm for anything that is even later.
--- sql
SELECT happened_on, count(*) AS late_events
FROM events
WHERE arrived_on - happened_on > 1
GROUP BY happened_on
ORDER BY happened_on;
--- mysql
SELECT happened_on, count(*) AS late_events
FROM events
WHERE datediff(arrived_on, happened_on) > 1
GROUP BY happened_on
ORDER BY happened_on;
--- pandas
    late = events[(events['arrived_on'] - events['happened_on']).dt.days > 1]
    return late.groupby('happened_on').size().reset_index(name='late_events').sort_values('happened_on')
--- test
INSERT INTO events VALUES (1, '2026-02-27', '2026-02-28'), (2, '2026-02-27', '2026-03-01'), (3, '2026-02-28', '2026-02-28'), (4, '2026-02-27', '2026-03-05');
--- test
INSERT INTO events VALUES (1, '2026-01-02', '2026-01-09'), (2, '2025-12-31', '2026-01-02'), (3, '2025-12-31', '2026-01-01');
--- test
--- test
INSERT INTO events VALUES (1, '2024-02-28', '2024-03-01'), (2, '2024-02-29', '2024-03-01'), (3, '2025-02-28', '2025-03-01');
=== One Record From Three Sources | hard | Data Engineering, Window Functions | ordered
The same customer is in the systems `crm`, `shop` and `support`, which don't agree. Build one record for each customer, field by field:

- Take the value from the best system that has one. `crm` is better than `shop`, and `shop` is better than `support`.
- If this system has several rows for the customer, the latest `updated_on` with a value counts. There are never two from the same day.

Return `customer_id`, `phone` and `city`, sorted by `customer_id`. A field is `NULL` if no system has a value.
--- tables
CREATE TABLE records (customer_id int NOT NULL, system_name varchar(10) NOT NULL, phone varchar(20), city varchar(20), updated_on date NOT NULL);
--- notes
Each field has its own winner, so one `row_number` for the whole row isn't enough: the best row could have a phone number, but no city. `first_value` takes the first row of an order, and the order can put rows without a value last. So each field gets its own window, and as every row of a customer then has the same result, `DISTINCT` leaves one. In practice, the order of the systems is in a table of its own. In Pandas, `first()` of a group already skips missing values, so one sorting is enough for all fields.
--- sql
WITH ranked AS (
    SELECT *, CASE system_name WHEN 'crm' THEN 1 WHEN 'shop' THEN 2 ELSE 3 END AS priority
    FROM records
)
SELECT DISTINCT customer_id,
    first_value(phone) OVER (PARTITION BY customer_id ORDER BY CASE WHEN phone IS NULL THEN 1 ELSE 0 END, priority, updated_on DESC) AS phone,
    first_value(city) OVER (PARTITION BY customer_id ORDER BY CASE WHEN city IS NULL THEN 1 ELSE 0 END, priority, updated_on DESC) AS city
FROM ranked
ORDER BY customer_id;
--- pandas
    ranked = records.assign(priority=records['system_name'].map({'crm': 1, 'shop': 2, 'support': 3}))
    ranked = ranked.sort_values(['priority', 'updated_on'], ascending=[True, False])
    return ranked.groupby('customer_id', as_index=False)[['phone', 'city']].first().sort_values('customer_id')
--- test
INSERT INTO records VALUES (1, 'crm', NULL, 'Pune', '2025-01-01'), (1, 'shop', '111', 'Delhi', '2026-01-01'), (2, 'support', '222', NULL, '2026-01-01');
--- test
INSERT INTO records VALUES (1, 'shop', '1', 'A', '2026-01-01'), (1, 'shop', NULL, 'B', '2026-02-01'), (1, 'support', '9', 'C', '2026-03-01');
--- test
--- test
INSERT INTO records VALUES (3, 'support', '5', 'X', '2026-01-01'), (3, 'crm', '6', NULL, '2024-01-01'), (3, 'crm', '7', NULL, '2023-01-01'), (3, 'shop', NULL, NULL, '2026-01-01'), (1, 'crm', NULL, NULL, '2026-01-01'), (2, 'shop', NULL, 'Y', '2026-01-02'), (2, 'support', NULL, 'Z', '2026-01-03');
=== Rules That Were Broken | medium | Data Engineering | ordered
Before a load is used, it is tested. Count in **payments** how many rows break each of these rules:

- `amount is positive`: `amount` is not `NULL`, and more than 0
- `customer exists`: `customer_id` is the `id` of a row in **customers**. `NULL` breaks the rule
- `id is unique`: all rows with an `id` that is there more than once break the rule

Return `rule_name` and `broken` for all three, also if it is 0. Sort by `rule_name`.
--- tables
CREATE TABLE customers (id int PRIMARY KEY);
CREATE TABLE payments (id int NOT NULL, customer_id int, amount int);
--- notes
One query for each rule, and `UNION ALL` between them. Each has to return 0 instead of nothing, which `count(*)` without a `GROUP BY` does. `amount <= 0` alone would miss the `NULL`s, and so would `NOT IN` for the customers: `NULL NOT IN (…)` isn't true. Tools for tests of data, such as those of dbt, do just this: each test is a query for the rows that break a rule, and none may be found.
--- sql
SELECT 'amount is positive' AS rule_name, count(*) AS broken FROM payments WHERE amount IS NULL OR amount <= 0
UNION ALL
SELECT 'customer exists', count(*) FROM payments WHERE NOT EXISTS (SELECT 1 FROM customers WHERE customers.id = payments.customer_id)
UNION ALL
SELECT 'id is unique', count(*) FROM payments WHERE id IN (SELECT id FROM payments GROUP BY id HAVING count(*) > 1)
ORDER BY rule_name;
--- pandas
    return pd.DataFrame({
        'rule_name': ['amount is positive', 'customer exists', 'id is unique'],
        'broken': [
            len(payments) - int((payments['amount'] > 0).fillna(False).sum()),
            int((~payments['customer_id'].isin(customers['id'])).sum()),
            int(payments['id'].duplicated(keep=False).sum())
        ]
    })
--- test
INSERT INTO customers VALUES (1), (2);
INSERT INTO payments VALUES (1, 1, 50), (2, 3, 20), (2, 2, 0), (3, NULL, NULL);
--- test
INSERT INTO customers VALUES (1);
INSERT INTO payments VALUES (1, 1, 50), (2, 1, 1);
--- test
--- test
INSERT INTO payments VALUES (7, 1, -1), (7, 1, 5), (7, NULL, 5), (8, 2, 0);
