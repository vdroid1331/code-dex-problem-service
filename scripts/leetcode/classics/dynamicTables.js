// Problems about tables that tableRules.js can't describe: those whose columns differ from test to test, whose result
// depends on the order of the rows, or that are functions with parameters on LeetCode, which are in the table Input here.
// tables     the columns with their types, and the key
// make       (random, size) => rows, or { tables, rows } where the columns differ. The first of `examples` has its output
// keepsOrder the rows only make sense in the order in which they are
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const table = (name, columns, key = []) => ({ name, key, columns: columns.split(', ').map(column => ({ name: column.split(' ')[0], type: column.split(' ')[1] })) });
const text = value => value === null ? null : String(value);
const rowsOf = rows => rows.map(row => row.map(text));

const PURCHASES = [table('Purchases', 'user_id int, time_stamp datetime, amount int', ['user_id', 'time_stamp']), table('Input', 'startDate date, endDate date, minAmount int')];
const DISCOUNT = [['2022-04-20 09:03:00', '1', '4416'], ['2022-03-19 19:24:02', '2', '678'], ['2022-03-18 12:03:09', '3', '4523'], ['2022-03-30 09:43:42', '3', '626']].map(([time, user, amount]) => [user, time, amount]);
function purchases(r, size) {
    const start = r.int(1, 20);
    const end = r.int(start, 28);
    const day = value => `2022-03-${String(value).padStart(2, '0')}`;
    const seen = new Set();
    const rows = r.many(size, () => [r.int(1, Math.ceil(size / 2)), `${day(r.pick([start, end, r.int(1, 28)]))} ${r.pick(['00:00:00', '00:00:01', '09:43:42', '23:59:59'])}`, r.int(1, 20) * 100])
        .filter(([user, time]) => !seen.has(user + time) && seen.add(user + time));
    return { Purchases: rowsOf(rows), Input: [[day(start), day(end), text(r.int(1, 15) * 100)]] };
}
const eligible = select => `${select} FROM Purchases CROSS JOIN Input WHERE amount >= minAmount AND time_stamp BETWEEN startDate AND endDate`;
const exists = select => `${select} FROM (SELECT DISTINCT user_id FROM Purchases) u WHERE EXISTS (SELECT 1 FROM Purchases p JOIN Input i ON p.amount >= i.minAmount AND p.time_stamp >= i.startDate AND p.time_stamp <= i.endDate WHERE p.user_id = u.user_id)`;
const pandasEligible = name => `import pandas as pd

def ${name}(purchases, startDate, endDate, minAmount):
    times = pd.to_datetime(purchases["time_stamp"])
    rows = purchases[(times >= pd.Timestamp(startDate)) & (times <= pd.Timestamp(endDate)) & (purchases["amount"] >= minAmount)]
`;
const DISCOUNT_STUB = name => ({
    code: `import pandas as pd\n\ndef ${name}(purchases: pd.DataFrame, startDate, endDate, minAmount: int) -> pd.DataFrame:\n    `,
    call: `${name}(Purchases, Input.startDate[0], Input.endDate[0], int(Input.minAmount[0]))`
});

const STORES = ['Amber', 'Bazaar', 'Corner', 'Depot', 'Emporium', 'Fair', 'Galleria', 'Harbor', 'Island', 'Junction'];
function prices(r, size) {
    const stores = r.shuffle(STORES).slice(0, r.int(1, Math.min(10, size)));
    const products = r.shuffle(range(size, 1)).slice(0, r.int(1, size));
    return { stores, rows: products.map(product => [product, stores.map(() => r.chance(0.6) ? r.int(1, 2000) : null)]) };
}

module.exports = {
    'the-number-of-users-that-are-eligible-for-discount': {
        tables: PURCHASES, pandas: DISCOUNT_STUB('count_valid_users'), make: purchases,
        examples: [{ rows: { Purchases: DISCOUNT, Input: [['2022-03-08', '2022-03-20', '1000']] }, output: 'user_cnt\n1' }],
        text: 'Each row of `Purchases` says how much a user paid at which time. The table `Input` has a single row.\n\nA user gets a discount with a purchase of at least `minAmount` between `startDate` and `endDate`. Both dates stand for the start of that day, so a purchase later on the day of `endDate` is too late.\n\nFind how many users get the discount, as `user_cnt`. In Pandas, your function gets the values of `Input` as parameters.',
        solutions: {
            MYSQL: `${eligible('SELECT COUNT(DISTINCT user_id) AS user_cnt')};`, SQL: `${exists('SELECT COUNT(*) AS user_cnt')};`,
            PANDAS: `${pandasEligible('count_valid_users')}    return pd.DataFrame({"user_cnt": [rows["user_id"].nunique()]})\n`
        }
    },
    'the-users-that-are-eligible-for-discount': {
        tables: PURCHASES, pandas: DISCOUNT_STUB('find_valid_users'), make: purchases, isOrdered: true,
        examples: [{ rows: { Purchases: DISCOUNT, Input: [['2022-03-08', '2022-03-20', '1000']] }, output: 'user_id\n3' }],
        text: 'Each row of `Purchases` says how much a user paid at which time. The table `Input` has a single row.\n\nA user gets a discount with a purchase of at least `minAmount` between `startDate` and `endDate`. Both dates stand for the start of that day, so a purchase later on the day of `endDate` is too late.\n\nFind all users who get the discount. Sort by `user_id`. In Pandas, your function gets the values of `Input` as parameters.',
        solutions: {
            MYSQL: `${eligible('SELECT DISTINCT user_id')} ORDER BY user_id;`, SQL: `${exists('SELECT user_id')} ORDER BY user_id;`,
            PANDAS: `${pandasEligible('find_valid_users')}    return rows[["user_id"]].drop_duplicates().sort_values("user_id")\n`
        }
    },
    'dynamic-pivoting-of-a-table': {
        tables: [table('Products', 'product_id int, store varchar, price int', ['product_id', 'store'])],
        pandas: { code: 'import pandas as pd\n\ndef pivot_products(products: pd.DataFrame) -> pd.DataFrame:\n    ', call: 'pivot_products(Products)' },
        make: (r, size) => {
            const { stores, rows } = prices(r, size);
            return { Products: rowsOf(r.shuffle(rows.flatMap(([product, list]) => list.flatMap((price, i) => price === null ? [] : [[product, stores[i], price]])))) };
        },
        examples: [{ rows: { Products: [['1', 'Shop', '110'], ['1', 'Lane', '100'], ['2', 'Nozama', '200'], ['2', 'Souq', '190'], ['3', 'Shop', '1000'], ['3', 'Souq', '1900']] }, output: 'product_id,Lane,Nozama,Shop,Souq\n1,100,NULL,110,NULL\n2,NULL,200,NULL,190\n3,NULL,NULL,1000,1900' }],
        text: 'Each row has the price of a product in a store. There are at most 30 stores, and every test has other ones.\n\nMake a table with one row for each product, and one column for each store, whose name is that of the store. It has the price of the product there, or `null` if the store doesn\'t have it. The columns of the stores are sorted by their names.\n\nA plain query always has the same columns. So in MySQL, first put a statement together with `PREPARE`. In PostgreSQL, a `DO` block can make a view or a table, from which you then select. Only the last statement may return rows.',
        solutions: {
            MYSQL: `SET SESSION group_concat_max_len = 100000;
SELECT CONCAT('SELECT product_id, ', GROUP_CONCAT(DISTINCT 'MAX(IF(store = ''', store, ''', price, NULL)) AS \`', store, '\`' ORDER BY store), ' FROM Products GROUP BY product_id') INTO @query FROM Products;
PREPARE pivot FROM @query;
EXECUTE pivot;`,
            SQL: `DO $$
BEGIN
    EXECUTE (SELECT 'CREATE VIEW pivot AS SELECT product_id, ' || string_agg(format('MAX(price) FILTER (WHERE store = %L) AS %I', store, store), ', ' ORDER BY store) || ' FROM Products GROUP BY product_id' FROM (SELECT DISTINCT store FROM Products) s);
END;
$$;
SELECT * FROM pivot;`,
            PANDAS: 'import pandas as pd\n\ndef pivot_products(products):\n    return products.pivot(index="product_id", columns="store", values="price").sort_index(axis=1).reset_index()\n'
        }
    },
    'dynamic-unpivoting-of-a-table': {
        tables: [table('Products', 'product_id int, lane int, nozama int, shop int, souq int', ['product_id'])],
        pandas: { code: 'import pandas as pd\n\ndef unpivot_products(products: pd.DataFrame) -> pd.DataFrame:\n    ', call: 'unpivot_products(Products)' },
        make: (r, size) => {
            const { stores, rows } = prices(r, size);
            return { tables: [table('Products', ['product_id int', ...stores.map(store => `${store.toLowerCase()} int`)].join(', '), ['product_id'])], rows: { Products: rowsOf(rows.map(([product, list]) => [product, ...list])) } };
        },
        examples: [{ rows: { Products: [['1', '100', null, '110', null], ['2', null, '200', null, '190'], ['3', null, null, '1000', '1900']] }, output: 'product_id,store,price\n1,lane,100\n1,shop,110\n2,nozama,200\n2,souq,190\n3,shop,1000\n3,souq,1900' }],
        text: 'Each row has the prices of a product. After `product_id`, there is one column for each store, with the price there, or `null` if the store doesn\'t have the product. There are 1 to 30 stores. **Every test has other ones**, so your code has to find out the names of the columns.\n\nMake a table with one row for each product and each store that has it: the `product_id`, the name of the `store`, and the `price`.\n\nIn MySQL, you can put a statement together with `PREPARE`, and `information_schema.columns` has the names. Only the last statement may return rows.',
        solutions: {
            MYSQL: `SET SESSION group_concat_max_len = 100000;
SELECT GROUP_CONCAT('SELECT product_id, ''', column_name, ''' AS store, \`', column_name, '\` AS price FROM Products WHERE \`', column_name, '\` IS NOT NULL' SEPARATOR ' UNION ALL ') INTO @query
FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'Products' AND column_name <> 'product_id';
PREPARE unpivot FROM @query;
EXECUTE unpivot;`,
            SQL: 'SELECT product_id, store, price::int AS price FROM Products p CROSS JOIN LATERAL jsonb_each_text(to_jsonb(p)) AS cells(store, price) WHERE store <> \'product_id\' AND price IS NOT NULL;',
            PANDAS: 'import pandas as pd\n\ndef unpivot_products(products):\n    return products.melt(id_vars="product_id", var_name="store", value_name="price").dropna()\n'
        }
    },
    'change-null-values-in-a-table-to-the-previous-value': {
        // Without a key, all databases return the rows as they were added
        tables: [table('CoffeeShop', 'id int, drink varchar')], keepsOrder: true, isOrdered: true,
        pandas: { code: 'import pandas as pd\n\ndef change_null_values(coffee_shop: pd.DataFrame) -> pd.DataFrame:\n    ', call: 'change_null_values(CoffeeShop)' },
        make: (r, size) => ({ CoffeeShop: rowsOf(r.shuffle(range(size, 1)).map((id, i) => [id, i > 0 && r.chance(0.5) ? null : r.pick(['Espresso', 'Latte', 'Mocha', 'Flat White', 'Cortado', 'Ristretto'])])) }),
        examples: [{ rows: { CoffeeShop: [['9', 'Rum and Coke'], ['6', null], ['7', null], ['3', 'St Germain Spritz'], ['1', 'Orange Margarita'], ['2', null]] }, output: 'id,drink\n9,Rum and Coke\n6,Rum and Coke\n7,Rum and Coke\n3,St Germain Spritz\n1,Orange Margarita\n2,Orange Margarita' }],
        text: 'Each row is an order in a coffee shop, and no `id` comes up twice. Some orders have no `drink`, but the first one does.\n\nIn each row without a drink, put that of the last row before it that has one. "Before" is the order of the rows in the table, not that of `id`. Keep the order of the rows in the result.',
        solutions: {
            MYSQL: 'WITH numbered AS (SELECT id, drink, ROW_NUMBER() OVER () AS place FROM CoffeeShop), parts AS (SELECT *, COUNT(drink) OVER (ORDER BY place) AS part FROM numbered)\nSELECT id, FIRST_VALUE(drink) OVER (PARTITION BY part ORDER BY place) AS drink FROM parts ORDER BY place;',
            SQL: 'WITH numbered AS (SELECT id, drink, ROW_NUMBER() OVER () AS place FROM CoffeeShop)\nSELECT id, (SELECT b.drink FROM numbered b WHERE b.place <= a.place AND b.drink IS NOT NULL ORDER BY b.place DESC LIMIT 1) AS drink FROM numbered a ORDER BY place;',
            PANDAS: 'import pandas as pd\n\ndef change_null_values(coffee_shop):\n    coffee_shop["drink"] = coffee_shop["drink"].ffill()\n    return coffee_shop\n'
        }
    },
    'find-circular-gift-exchange-chains': {
        tables: [table('SecretSanta', 'giver_id int, receiver_id int, gift_value int', ['giver_id', 'receiver_id'])], isOrdered: true,
        pandas: { code: 'import pandas as pd\n\ndef find_gift_chains(secret_santa: pd.DataFrame) -> pd.DataFrame:\n    ', call: 'find_gift_chains(SecretSanta)' },
        make: (r, size) => {
            const people = r.shuffle(range(Math.max(2, size), 1));
            const rows = [];
            while(people.length > 1) {
                const chain = people.splice(0, people.length < 4 ? people.length : r.int(2, Math.min(8, people.length - 2)));
                rows.push(...chain.map((giver, i) => [giver, chain[(i + 1) % chain.length], r.pick([10, 20, 30, 40])]));
            }
            return { SecretSanta: rowsOf(r.shuffle(rows)) };
        },
        examples: [{ rows: { SecretSanta: [['1', '2', '20'], ['2', '3', '30'], ['3', '1', '40'], ['4', '5', '25'], ['5', '4', '35']] }, output: 'chain_id,chain_length,total_gift_value\n1,3,90\n2,2,60' }],
        text: 'Each row says that one person gave a gift to another one, and its value. Everybody in the table gave exactly one gift, and got exactly one.\n\nSo each person is in a chain that comes back to its start: a gives to b, b gives to c, and c gives to a. Find the `chain_length`, which is how many people are in it, and the `total_gift_value` of each chain.\n\nIf several chains have the same length and the same value, show them only once. Sort by `chain_length` and then by `total_gift_value`, both from the largest to the smallest. `chain_id` numbers the rows in this order, beginning with 1.',
        solutions: {
            MYSQL: `WITH RECURSIVE steps AS (
    SELECT giver_id AS start, receiver_id AS now, 1 AS size, gift_value AS total FROM SecretSanta
    UNION ALL
    SELECT start, receiver_id, size + 1, total + gift_value FROM steps JOIN SecretSanta ON giver_id = now WHERE now <> start
), chains AS (SELECT DISTINCT size, total FROM steps WHERE now = start)
SELECT ROW_NUMBER() OVER (ORDER BY size DESC, total DESC) AS chain_id, size AS chain_length, total AS total_gift_value FROM chains ORDER BY chain_id;`,
            SQL: `WITH RECURSIVE reach AS (
    SELECT giver_id AS person, giver_id AS other FROM SecretSanta
    UNION
    SELECT person, receiver_id FROM reach JOIN SecretSanta ON giver_id = other
), groups AS (SELECT person, MIN(other) AS chain FROM reach GROUP BY person)
, chains AS (SELECT DISTINCT COUNT(*) AS size, SUM(gift_value) AS total FROM groups JOIN SecretSanta ON giver_id = person GROUP BY chain)
SELECT ROW_NUMBER() OVER (ORDER BY size DESC, total DESC) AS chain_id, size AS chain_length, total AS total_gift_value FROM chains ORDER BY chain_id;`,
            PANDAS: `import pandas as pd

def find_gift_chains(secret_santa):
    gifts = {giver: (receiver, value) for giver, receiver, value in secret_santa.itertuples(index=False)}
    chains = set()
    while gifts:
        person, size, total = next(iter(gifts)), 0, 0
        while person in gifts:
            person, value = gifts.pop(person)
            size, total = size + 1, total + value
        chains.add((size, total))
    rows = [(i, *chain) for i, chain in enumerate(sorted(chains, reverse=True), 1)]
    return pd.DataFrame(rows, columns=["chain_id", "chain_length", "total_gift_value"])
`
        }
    }
};
