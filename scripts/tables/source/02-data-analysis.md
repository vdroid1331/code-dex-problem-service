=== Where Do They Give Up? | medium | Data Analysis | ordered
People come to a shop, look at a product, put it into the basket and pay. These steps are `visit`, `product`, `basket` and `payment` in **events**. Somebody has reached a step only if they did all steps before it, too, and in this order: the first time of each step is later than the first time of the one before.

Return `step` and `users`, how many users reached it, for all four steps in their order.
--- tables
CREATE TABLE events (user_id int NOT NULL, step varchar(10) NOT NULL, minute int NOT NULL);
--- notes
First bring each user into one row, with the first time of each step. Then the steps are conditions that build on each other. A comparison with `NULL` is not true, so whoever skipped a step falls out by themselves. Just counting the users of each event is the usual mistake: somebody who opens a product from a link in a mail never had a visit, and a later step could be larger than an earlier one. Before you build a funnel, ask whether the order matters, and how much time may lie between the steps.
--- sql
WITH firsts AS (
    SELECT user_id,
        min(CASE WHEN step = 'visit' THEN minute END) AS visit,
        min(CASE WHEN step = 'product' THEN minute END) AS product,
        min(CASE WHEN step = 'basket' THEN minute END) AS basket,
        min(CASE WHEN step = 'payment' THEN minute END) AS payment
    FROM events
    GROUP BY user_id
), reached AS (
    SELECT CASE
        WHEN visit < product AND product < basket AND basket < payment THEN 4
        WHEN visit < product AND product < basket THEN 3
        WHEN visit < product THEN 2
        WHEN visit IS NOT NULL THEN 1
        ELSE 0 END AS place
    FROM firsts
), steps AS (
    SELECT 1 AS place, 'visit' AS step UNION ALL SELECT 2, 'product' UNION ALL SELECT 3, 'basket' UNION ALL SELECT 4, 'payment'
)
SELECT steps.step, count(reached.place) AS users
FROM steps
LEFT JOIN reached ON reached.place >= steps.place
GROUP BY steps.place, steps.step
ORDER BY steps.place;
--- pandas
    steps = ['visit', 'product', 'basket', 'payment']
    firsts = events.groupby(['user_id', 'step'])['minute'].min().unstack().reindex(columns=steps)
    reached = firsts['visit'].notna()
    users = [int(reached.sum())]
    for before, step in zip(steps, steps[1:]):
        reached = reached & (firsts[before] < firsts[step]).fillna(False).astype(bool)
        users.append(int(reached.sum()))
    return pd.DataFrame({'step': steps, 'users': users})
--- test
INSERT INTO events VALUES (1, 'visit', 1), (1, 'product', 2), (1, 'basket', 5), (1, 'payment', 9), (2, 'visit', 3), (2, 'product', 4), (3, 'visit', 8);
--- test
INSERT INTO events VALUES (1, 'product', 1), (1, 'visit', 2), (1, 'basket', 3), (2, 'product', 1), (2, 'basket', 2), (3, 'visit', 1), (3, 'product', 2), (3, 'payment', 3);
--- test
INSERT INTO events VALUES (1, 'payment', 1);
--- test
INSERT INTO events VALUES (1, 'visit', 1), (1, 'visit', 9), (1, 'product', 5), (1, 'basket', 6), (1, 'basket', 2), (2, 'visit', 1), (2, 'product', 2), (2, 'basket', 3), (2, 'payment', 3), (4, 'visit', 2), (4, 'product', 2);
=== Who Comes Back? | hard | Data Analysis | ordered
A user belongs to the month in which they were active for the first time. Of these users, how many were active again one month later, and two months later?

Return one row for each month in which somebody was new, sorted by `month`. `month` is the year times 100 plus the month, such as 202603 for March 2026. `new_users` is how many were new. `after_1` and `after_2` are how many of them were active in the first and the second month after it. A user can be in both.
--- tables
CREATE TABLE activity (user_id int NOT NULL, day date NOT NULL);
--- notes
Count the months without a break at the end of the year: `year * 12 + month`. Then "one month later" is a difference of 1, also from December to January. The smallest month of each user is their group. Each active month is then compared with it, and `count(DISTINCT …)` takes care of users with many days. Young groups look bad here, because their later months haven't happened yet. A report should leave those empty instead of showing 0.
--- sql
WITH months AS (
    SELECT DISTINCT user_id, extract(year FROM day) * 12 + extract(month FROM day) - 1 AS month_number
    FROM activity
), firsts AS (
    SELECT user_id, min(month_number) AS first_month FROM months GROUP BY user_id
)
SELECT floor(first_month / 12) * 100 + mod(first_month, 12) + 1 AS month,
    count(DISTINCT firsts.user_id) AS new_users,
    count(DISTINCT CASE WHEN month_number = first_month + 1 THEN firsts.user_id END) AS after_1,
    count(DISTINCT CASE WHEN month_number = first_month + 2 THEN firsts.user_id END) AS after_2
FROM firsts
JOIN months ON months.user_id = firsts.user_id
GROUP BY first_month
ORDER BY first_month;
--- pandas
    months = activity.assign(number=activity['day'].dt.year * 12 + activity['day'].dt.month - 1)[['user_id', 'number']].drop_duplicates()
    months['first'] = months.groupby('user_id')['number'].transform('min')
    months['later'] = months['number'] - months['first']
    result = pd.DataFrame({name: months[months['later'] == later].groupby('first').size()
        for later, name in enumerate(['new_users', 'after_1', 'after_2'])}).fillna(0).astype(int).sort_index()
    result.insert(0, 'month', result.index // 12 * 100 + result.index % 12 + 1)
    return result
--- test
INSERT INTO activity VALUES (1, '2026-01-05'), (1, '2026-02-10'), (2, '2026-01-20'), (2, '2026-03-01'), (3, '2026-02-02');
--- test
INSERT INTO activity VALUES (1, '2025-11-30'), (1, '2025-12-01'), (1, '2026-01-01'), (2, '2025-12-31'), (2, '2026-01-15'), (2, '2026-01-16'), (2, '2026-02-01');
--- test
--- test
INSERT INTO activity VALUES (1, '2024-01-01'), (1, '2025-01-01'), (1, '2025-02-01'), (2, '2025-02-28'), (3, '2024-01-31'), (3, '2024-03-01'), (3, '2024-02-29');
=== New, Kept, Back and Lost | hard | Data Analysis | ordered
The number of active users hides what goes on below it. Explain each month with four groups. `month` is a number here, and goes up by 1.

- `new_users` are active for the first time.
- `kept_users` were also active in the month before.
- `back_users` were active earlier, but not in the month before.
- `lost_users` were active in the month before, but aren't any more.

Return `month` and these four, for each month from the first to the last with any activity, sorted by `month`. Every number can be 0.
--- tables
CREATE TABLE activity (user_id int NOT NULL, month int NOT NULL, PRIMARY KEY (user_id, month));
--- notes
`lag` gives the month in which a user was active before. None means new, the month before means kept, anything else back. A lost user has no row in the month in which they are missing. So look from the other side: whoever isn't active in the next month is lost there, which `lead` tells. A recursive query makes the list of all months, also those in which nobody was active. The active users of a month are new, kept and back together, and the growth is new and back minus lost. In the last month, nobody is lost yet: the month after it isn't part of the answer.
--- sql
WITH RECURSIVE months AS (
    SELECT min(month) AS month FROM activity HAVING count(*) > 0
    UNION ALL
    SELECT month + 1 FROM months WHERE month < (SELECT max(month) FROM activity)
), neighbors AS (
    SELECT month, lag(month) OVER (PARTITION BY user_id ORDER BY month) AS earlier, lead(month) OVER (PARTITION BY user_id ORDER BY month) AS later
    FROM activity
), groups_of_users AS (
    SELECT month, CASE WHEN earlier IS NULL THEN 'new' WHEN earlier = month - 1 THEN 'kept' ELSE 'back' END AS kind FROM neighbors
    UNION ALL
    SELECT month + 1, 'lost' FROM neighbors WHERE later IS NULL OR later > month + 1
)
SELECT months.month,
    count(CASE WHEN kind = 'new' THEN 1 END) AS new_users,
    count(CASE WHEN kind = 'kept' THEN 1 END) AS kept_users,
    count(CASE WHEN kind = 'back' THEN 1 END) AS back_users,
    count(CASE WHEN kind = 'lost' THEN 1 END) AS lost_users
FROM months
LEFT JOIN groups_of_users ON groups_of_users.month = months.month
GROUP BY months.month
ORDER BY months.month;
--- pandas
    rows = []
    seen, before = set(), set()
    active = activity.groupby('month')['user_id'].agg(set).to_dict()
    for month in range(min(active), max(active) + 1) if active else []:
        now = active.get(month, set())
        rows.append([month, len(now - seen), len(now & before), len((now & seen) - before), len(before - now)])
        seen |= now
        before = now
    return pd.DataFrame(rows, columns=['month', 'new_users', 'kept_users', 'back_users', 'lost_users'])
--- test
INSERT INTO activity VALUES (1, 1), (1, 2), (2, 1), (2, 3), (3, 2);
--- test
INSERT INTO activity VALUES (1, 5), (1, 8), (2, 5), (2, 6);
--- test
--- test
INSERT INTO activity VALUES (1, 10), (2, 10), (3, 10), (1, 11), (2, 11), (4, 11), (3, 12), (4, 12), (1, 13), (2, 13), (3, 13), (4, 13), (5, 13);
=== Which Button Sells More? | easy | Data Analysis | float
Half of the visitors saw a green button, the other half a blue one. **visitors** says who saw which, and **orders** who bought something. Some bought more than once, and some orders are from people who weren't part of the test.

Return `variant`, `people`, `buyers` and `percent`, which is how many of the people bought at least once, in percent, rounded to one digit. Sort by `variant`.
--- tables
CREATE TABLE visitors (id int PRIMARY KEY, variant varchar(10) NOT NULL);
CREATE TABLE orders (id int PRIMARY KEY, visitor_id int NOT NULL);
--- notes
What is measured is people, so each of them counts once: `count(DISTINCT …)` on both sides, because the join repeats a visitor for each order. The `LEFT JOIN` keeps those who bought nothing. They are the larger part, and without them every variant would have 100 percent. Before believing in a winner, one needs to know how likely the difference is by chance alone, as in [Two-Proportion Z-Test](/problems/two-proportion-z-test).
--- sql
SELECT variant, count(DISTINCT visitors.id) AS people, count(DISTINCT orders.visitor_id) AS buyers,
    round(100.0 * count(DISTINCT orders.visitor_id) / count(DISTINCT visitors.id), 1) AS percent
FROM visitors
LEFT JOIN orders ON orders.visitor_id = visitors.id
GROUP BY variant
ORDER BY variant;
--- pandas
    bought = visitors.assign(bought=visitors['id'].isin(orders['visitor_id']))
    result = bought.groupby('variant', as_index=False).agg(people=('id', 'count'), buyers=('bought', 'sum')).sort_values('variant')
    result['percent'] = (100 * result['buyers'] / result['people'] + 1e-9).round(1)
    return result
--- test
INSERT INTO visitors VALUES (1, 'green'), (2, 'green'), (3, 'green'), (4, 'blue'), (5, 'blue');
INSERT INTO orders VALUES (1, 1), (2, 1), (3, 4), (4, 99);
--- test
INSERT INTO visitors VALUES (1, 'a'), (2, 'b'), (3, 'b'), (4, 'b');
INSERT INTO orders VALUES (1, 2), (2, 3);
--- test
--- test
INSERT INTO visitors VALUES (1, 'x'), (2, 'x'), (3, 'x'), (4, 'x'), (5, 'x'), (6, 'x'), (7, 'x'), (8, 'x'), (9, 'y');
INSERT INTO orders VALUES (1, 3), (2, 3), (3, 3), (4, 8), (5, 9), (6, 5);
=== A Few Products Earn Most of It | medium | Data Analysis, Window Functions | ordered
Often, a small part of the products brings most of the money. Find the products that it takes to reach 80 percent.

Sort the products by their `revenue`, the largest first, and those with the same revenue by `name`. Go down this list, and stop as soon as the products so far have at least 80 percent of the whole revenue. Return `name` and `revenue` of these products, in this order. Every `revenue` is more than 0.
--- tables
CREATE TABLE products (name varchar(20) PRIMARY KEY, revenue int NOT NULL);
--- notes
A product belongs to the list if those before it don't have 80 percent yet. So compare the running sum without the product itself. Comparing the running sum with it is off by one: the product that crosses the line would be missing. With `name` in the window, products with the same revenue come one after the other. Without it, they would all get the same sum. Comparing whole numbers, 100 times the sum with 80 times the total, avoids rounding.
--- sql
SELECT name, revenue
FROM (
    SELECT name, revenue, sum(revenue) OVER (ORDER BY revenue DESC, name) - revenue AS before_it, sum(revenue) OVER () AS total
    FROM products
) AS sums
WHERE before_it * 100 < total * 80
ORDER BY revenue DESC, name;
--- pandas
    ordered = products.sort_values(['revenue', 'name'], ascending=[False, True])
    before_it = ordered['revenue'].cumsum() - ordered['revenue']
    return ordered[before_it * 100 < ordered['revenue'].sum() * 80]
--- test
INSERT INTO products VALUES ('phone', 700), ('case', 50), ('cable', 50), ('laptop', 200);
--- test
INSERT INTO products VALUES ('a', 80), ('b', 10), ('c', 10);
--- test
--- test
INSERT INTO products VALUES ('e', 1), ('d', 1), ('c', 1), ('b', 1), ('a', 1);
--- test
INSERT INTO products VALUES ('one', 5);
=== Compared With a Year Ago | medium | Data Analysis | float
Shops sell more before holidays, so a month is best compared with the same month a year earlier.

Return `year`, `month`, `revenue`, and `growth`: by how many percent the revenue is higher than that of the same month in the year before, rounded to one digit. It is negative if it is lower, and `NULL` if there is no such month. Sort by `year` and `month`.
--- tables
CREATE TABLE months (year int NOT NULL, month int NOT NULL, revenue int NOT NULL, PRIMARY KEY (year, month));
--- notes
Join the table with itself: the same month, and a year that is smaller by 1. `lag(revenue, 12)` looks simpler, but it takes the row 12 places before, which is another month as soon as one is missing. `100.0` instead of `100` avoids that whole numbers are divided without a rest. The growth is the new value divided by the old one, minus 1. Swapping the two is a common mistake.
--- sql
SELECT months.year, months.month, months.revenue, round(100.0 * (months.revenue - earlier.revenue) / earlier.revenue, 1) AS growth
FROM months
LEFT JOIN months AS earlier ON earlier.year = months.year - 1 AND earlier.month = months.month
ORDER BY months.year, months.month;
--- pandas
    earlier = months.assign(year=months['year'] + 1)
    joined = months.merge(earlier, on=['year', 'month'], how='left', suffixes=('', '_before')).sort_values(['year', 'month'])
    joined['growth'] = (100 * (joined['revenue'] - joined['revenue_before']) / joined['revenue_before']).round(1)
    return joined[['year', 'month', 'revenue', 'growth']]
--- test
INSERT INTO months VALUES (2025, 1, 200), (2025, 2, 300), (2026, 1, 250), (2026, 2, 240);
--- test
INSERT INTO months VALUES (2024, 12, 90), (2025, 11, 50), (2025, 12, 120), (2026, 11, 50), (2027, 11, 75);
--- test
--- test
INSERT INTO months VALUES (2025, 3, 700), (2026, 3, 0), (2023, 3, 9), (2024, 3, 7);
=== Bought Together | medium | Data Analysis | ordered
Which products do people buy together? **items** has the products of each order. A product can be in an order more than once, but counts once.

Return `first_product`, `second_product` and `orders`, in how many orders both are, for all pairs that are together in at least 2 orders. `first_product` comes before `second_product` in the alphabet, so each pair is there only once. The most frequent pairs come first, and those with the same number in alphabetical order, by the first product and then the second.
--- tables
CREATE TABLE items (order_id int NOT NULL, product varchar(20) NOT NULL);
--- notes
Join the table with itself on the order. With `<` instead of `<>` between the products, each pair appears once, and no product with itself. Repeated products have to go first, or a pair would count several times within one order. The number of pairs grows with the square of the products in an order, so a few huge orders can make this join slow. Frequent pairs alone say little: something that everybody buys is in many of them. See [Baskets With Apriori](/problems/baskets-with-apriori) for how to take this into account.
--- sql
WITH products AS (
    SELECT DISTINCT order_id, product FROM items
)
SELECT one.product AS first_product, two.product AS second_product, count(*) AS orders
FROM products AS one
JOIN products AS two ON two.order_id = one.order_id AND one.product < two.product
GROUP BY one.product, two.product
HAVING count(*) >= 2
ORDER BY orders DESC, first_product, second_product;
--- pandas
    products = items.drop_duplicates()
    pairs = products.merge(products, on='order_id', suffixes=('_1', '_2'))
    pairs = pairs[pairs['product_1'] < pairs['product_2']]
    counts = pairs.groupby(['product_1', 'product_2']).size().reset_index(name='orders')
    counts.columns = ['first_product', 'second_product', 'orders']
    return counts[counts['orders'] >= 2].sort_values(['orders', 'first_product', 'second_product'], ascending=[False, True, True])
--- test
INSERT INTO items VALUES (1, 'tea'), (1, 'milk'), (2, 'milk'), (2, 'tea'), (2, 'bread'), (3, 'bread'), (3, 'tea');
--- test
INSERT INTO items VALUES (1, 'a'), (1, 'a'), (1, 'b'), (2, 'b'), (2, 'c'), (3, 'c'), (3, 'b'), (3, 'b');
--- test
--- test
INSERT INTO items VALUES (1, 'x'), (1, 'y'), (1, 'z'), (2, 'z'), (2, 'y'), (2, 'x'), (3, 'z'), (3, 'x'), (4, 'x');
=== An Average of Averages | easy | Data Analysis | float
Somebody reports the average rating of each region as the average of its shops' averages. That is wrong, because a shop with 3 ratings then counts as much as one with 3000.

Return `region`, the `wrong` value from above, and the `right` one, which is the average of all single ratings. Both are rounded to two digits. In **shops**, `average` is that of the shop, and `ratings` is how many it has, always at least 1. Call the columns `region`, `wrong_average` and `right_average`, and sort by `region`.
--- tables
CREATE TABLE shops (id int PRIMARY KEY, region varchar(20) NOT NULL, average decimal(3, 1) NOT NULL, ratings int NOT NULL);
--- notes
An average times its count gives back the sum. So the right average is the sum of all products, divided by the sum of all counts: a weighted average. The same mistake hides in averages of percentages, and in dashboards that add up tables which are already averages. So keep the sum and the count in such tables, and divide last.
--- sql
SELECT region, round(avg(average), 2) AS wrong_average, round(sum(average * ratings) / sum(ratings), 2) AS right_average
FROM shops
GROUP BY region
ORDER BY region;
--- pandas
    shops['total'] = shops['average'] * shops['ratings']
    result = shops.groupby('region', as_index=False).agg(wrong_average=('average', 'mean'), total=('total', 'sum'), ratings=('ratings', 'sum')).sort_values('region')
    result['right_average'] = (result['total'] / result['ratings'] + 1e-9).round(2)
    result['wrong_average'] = (result['wrong_average'] + 1e-9).round(2)
    return result[['region', 'wrong_average', 'right_average']]
--- test
INSERT INTO shops VALUES (1, 'north', 5.0, 3), (2, 'north', 3.0, 97), (3, 'south', 4.0, 10);
--- test
INSERT INTO shops VALUES (1, 'east', 2.0, 1), (2, 'east', 4.0, 1), (3, 'west', 1.0, 30), (4, 'west', 5.0, 10);
--- test
--- test
INSERT INTO shops VALUES (1, 'a', 4.3, 7), (2, 'a', 3.9, 11), (3, 'a', 4.9, 2), (4, 'b', 1.1, 1), (5, 'b', 2.2, 2);
=== The First Ad and the Last | medium | Data Analysis, Window Functions | ordered
Before somebody signs up, they may have seen several ads. Which one gets the credit? Show two common answers.

For each `channel` in **clicks**, return `channel`, `first_touch` and `last_touch`: how many signups had their first and their last click from this channel. Only clicks before the signup count, or in the same minute. Nobody has two clicks in the same minute. Both can be 0. Sort by `channel`.
--- tables
CREATE TABLE clicks (user_id int NOT NULL, channel varchar(20) NOT NULL, minute int NOT NULL);
CREATE TABLE signups (user_id int PRIMARY KEY, minute int NOT NULL);
--- notes
Number the clicks of each user that count, once from the front and once from the back. Number 1 is the first click, or the last. Starting from all channels with a `LEFT JOIN` keeps those with 0. The first touch favors ads that make something known, the last touch those that are there when people have already decided, such as a search for the name of the shop. So the budget depends on the choice, and an experiment tells more than both. [Which Ad Gets the Credit?](/problems/which-ad-gets-the-credit) shares it among all of them.
--- sql
WITH counted AS (
    SELECT channel,
        row_number() OVER (PARTITION BY clicks.user_id ORDER BY clicks.minute) AS from_front,
        row_number() OVER (PARTITION BY clicks.user_id ORDER BY clicks.minute DESC) AS from_back
    FROM clicks
    JOIN signups ON signups.user_id = clicks.user_id AND clicks.minute <= signups.minute
)
SELECT channels.channel,
    count(CASE WHEN from_front = 1 THEN 1 END) AS first_touch,
    count(CASE WHEN from_back = 1 THEN 1 END) AS last_touch
FROM (SELECT DISTINCT channel FROM clicks) AS channels
LEFT JOIN counted ON counted.channel = channels.channel
GROUP BY channels.channel
ORDER BY channels.channel;
--- pandas
    joined = clicks.merge(signups, on='user_id', suffixes=('', '_signup'))
    counted = joined[joined['minute'] <= joined['minute_signup']].sort_values('minute').groupby('user_id')['channel']
    result = pd.DataFrame({'channel': sorted(clicks['channel'].unique())})
    result['first_touch'] = result['channel'].map(counted.first().value_counts()).fillna(0).astype(int)
    result['last_touch'] = result['channel'].map(counted.last().value_counts()).fillna(0).astype(int)
    return result
--- test
INSERT INTO clicks VALUES (1, 'video', 1), (1, 'search', 5), (2, 'search', 2), (3, 'video', 4);
INSERT INTO signups VALUES (1, 6), (2, 2);
--- test
INSERT INTO clicks VALUES (1, 'mail', 1), (1, 'video', 3), (1, 'search', 9), (2, 'mail', 7);
INSERT INTO signups VALUES (1, 8), (2, 6);
--- test
--- test
INSERT INTO clicks VALUES (1, 'a', 3), (1, 'b', 2), (1, 'a', 1), (2, 'b', 1), (2, 'a', 2), (3, 'c', 1), (4, 'c', 1);
INSERT INTO signups VALUES (1, 3), (2, 10), (3, 0), (5, 1);
=== Users of the Last Seven Days | hard | Data Analysis | ordered
For each `day` on which anybody was active, count the different users who were active on this day or on one of the 6 days before it.

Return `day`, `users` of this day, and `users_7_days`, sorted by `day`. A user can have several rows for a day.
--- tables
CREATE TABLE activity (user_id int NOT NULL, day date NOT NULL);
--- notes
Adding up the users of 7 days counts people several times, and windows can't help: `count(DISTINCT …) OVER` isn't allowed in PostgreSQL or MySQL. So join each day with all activity of its 7 days, and count different users there. A window of the last 7 rows would also be wrong, because days without activity have no row. Each row is used up to 7 times, which is fine for 7 days but not for a year. Large systems keep a small sketch of each day instead, which can be merged, as in [Count Without Remembering](/problems/count-without-remembering). Users of a day divided by users of 30 days is known as stickiness.
--- sql
WITH active AS (
    SELECT DISTINCT user_id, day FROM activity
), days AS (
    SELECT DISTINCT day FROM activity
)
SELECT days.day,
    count(CASE WHEN active.day = days.day THEN 1 END) AS users,
    count(DISTINCT active.user_id) AS users_7_days
FROM days
JOIN active ON active.day BETWEEN days.day - 6 AND days.day
GROUP BY days.day
ORDER BY days.day;
--- mysql
WITH active AS (
    SELECT DISTINCT user_id, day FROM activity
), days AS (
    SELECT DISTINCT day FROM activity
)
SELECT days.day,
    count(CASE WHEN active.day = days.day THEN 1 END) AS users,
    count(DISTINCT active.user_id) AS users_7_days
FROM days
JOIN active ON active.day BETWEEN days.day - INTERVAL 6 DAY AND days.day
GROUP BY days.day
ORDER BY days.day;
--- pandas
    active = activity.drop_duplicates()
    users = active.groupby('day')['user_id'].agg(set).sort_index()
    week = [len(set().union(*users[(users.index > day - pd.Timedelta(days=7)) & (users.index <= day)])) for day in users.index]
    return pd.DataFrame({'day': users.index, 'users': [len(found) for found in users], 'users_7_days': week})
--- test
INSERT INTO activity VALUES (1, '2026-03-01'), (2, '2026-03-01'), (1, '2026-03-02'), (3, '2026-03-07'), (3, '2026-03-08');
--- test
INSERT INTO activity VALUES (1, '2026-02-25'), (1, '2026-02-25'), (2, '2026-03-03'), (2, '2026-03-04'), (4, '2026-03-04');
--- test
--- test
INSERT INTO activity VALUES (1, '2025-12-29'), (2, '2025-12-30'), (3, '2025-12-31'), (4, '2026-01-01'), (1, '2026-01-04'), (5, '2026-01-05'), (2, '2026-01-06'), (9, '2026-02-01');
