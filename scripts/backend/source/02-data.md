=== Search Without a Hole | medium | Databases, Security, SQL
`GET /products` answers `200` with a list of products, each with `id`, `name` and `price`. The query can have:

- `search`: only products whose name contains this text, in capital or small letters. Every character stands for itself, also `%`, `_`, `\` and `'`.
- `sort`: `id`, `name` or `price`. It is `id` if it is missing. Anything else is a `400` without a body. Equal ones are sorted by `id`.

Let the database do the work. `db` is the connection.
--- schema
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL);
INSERT INTO products VALUES (1, '100% Juice', 4), (2, '1000 Nails', 9), (3, 'O''Hara Tea', 6), (4, 'snake_case Mug', 9), (5, 'snakeXcase Mug', 8), (6, 'Back\slash Pen', 2), (7, 'green tea', 5);
--- notes
Values belong into parameters (`?`). Then it makes no difference what is in them, because the database never reads them as SQL. To double every `'` by hand works, until somebody forgets it once.

A column can't be a parameter. So compare the text with a fixed list, and take the name from there. This is where many holes are, because people think that parameters had solved it all.

`%` and `_` have a meaning in `LIKE`. That is no security hole, but a wrong answer. `ESCAPE` says which character takes their meaning away, and it has to be escaped as well. `instr(lower(name), lower(?)) > 0` works, too.
--- js
const COLUMNS = ['id', 'name', 'price'];

function handle({ path, query: { search = '', sort = 'id' } }) {
    if(path !== '/products') return { status: 404 };
    if(!COLUMNS.includes(sort)) return { status: 400 };
    const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    return { status: 200, body: db.prepare(`SELECT id, name, price FROM products WHERE name LIKE ? ESCAPE '\\' ORDER BY ${sort}, id`).all(pattern) };
}
--- py
import re

def handle(request):
    if request["path"] != "/products": return {"status": 404}
    sort = request["query"].get("sort", "id")
    if sort not in ("id", "name", "price"): return {"status": 400}
    pattern = "%" + re.sub(r"([\\%_])", r"\\\1", request["query"].get("search", "")) + "%"
    rows = db.execute(f"SELECT id, name, price FROM products WHERE name LIKE ? ESCAPE '\\' ORDER BY {sort}, id", [pattern])
    return {"status": 200, "body": [dict(row) for row in rows]}
--- trap
.replace(/[\\%_]/g, '\\$&') =>
--- test
GET /products?search=tea&sort=price
GET /products?search=o%27hara
--- test
GET /products?search=100%25
GET /products?sort=color
--- test
GET /products?search=e_c
GET /products?search=%5C
GET /products?search=%25&sort=name
GET /products?search=nothing
--- test
GET /products
GET /products?sort=price
GET /products?sort=price;DROP%20TABLE%20products
GET /products?sort=price%20DESC
GET /products?search=%27%20OR%201=1%20--
GET /products?search=MUG&sort=name
=== One Query Too Many | medium | Databases, SQL, Performance
`GET /authors` answers `200` with all authors by `id`, each with the titles of their books by the `id` of the books:

`[{"id": 1, "name": "Ada", "books": ["Notes", "Letters"]}, …]`

Use at most **two** queries for each request, however many authors there are. `db` is the connection, and it counts. In the tests, `report` is `{"enough": true}` if no request needed more.
--- schema
CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE books (id INTEGER PRIMARY KEY, author_id INTEGER NOT NULL REFERENCES authors (id), title TEXT NOT NULL);
INSERT INTO authors VALUES (1, 'Ada'), (2, 'Bo'), (3, 'Cy'), (4, 'Di');
INSERT INTO books VALUES (1, 2, 'Rivers'), (2, 1, 'Notes'), (3, 2, 'Hills'), (4, 1, 'Letters'), (5, 4, 'Rivers');
--- js-given
{
    const { DatabaseSync, StatementSync } = require('node:sqlite');
    let most = 0, queries = 0;
    for(const [{ prototype }, names] of [[DatabaseSync, ['exec']], [StatementSync, ['all', 'get', 'iterate', 'run']]]) for(const name of names) {
        const original = prototype[name];
        prototype[name] = function(...args) { most = Math.max(most, ++queries); return original.apply(this, args); };
    }
    globalThis.startCount = () => { queries = 0; };
    globalThis.report = () => ({ enough: most <= 2 });
}
--- py-given
class _Count:
    queries = most = 0

def _count(_):
    _Count.queries += 1
    _Count.most = max(_Count.most, _Count.queries)
db.set_trace_callback(_count)

def start_count():
    _Count.queries = 0

def report():
    return {"enough": _Count.most <= 2}
--- notes
One query for the authors and then one for each of them is the N+1 problem. With 4 authors, nobody notices. With 1,000, the page takes seconds, and each query is so fast that the log of slow queries stays empty. Libraries that turn rows into objects do this in silence, when a loop touches `author.books`.

Two queries are enough: all authors, then all books of these authors, which are put together in memory. One query with a join works as well. It sends the name of an author once for each book, and needs a `LEFT JOIN`, or authors without books disappear.
--- js
function handle({ path }) {
    if(path !== '/authors') return { status: 404 };
    const authors = db.prepare('SELECT id, name FROM authors ORDER BY id').all().map(author => ({ ...author, books: [] }));
    const byId = new Map(authors.map(author => [author.id, author]));
    for(const { author_id, title } of db.prepare('SELECT author_id, title FROM books ORDER BY id').all()) byId.get(author_id).books.push(title);
    return { status: 200, body: authors };
}
--- py
def handle(request):
    if request["path"] != "/authors": return {"status": 404}
    authors = {row["id"]: {**dict(row), "books": []} for row in db.execute("SELECT id, name FROM authors ORDER BY id")}
    for row in db.execute("SELECT author_id, title FROM books ORDER BY id"):
        authors[row["author_id"]]["books"].append(row["title"])
    return {"status": 200, "body": list(authors.values())}
--- trap
for(const { author_id, title } of db.prepare('SELECT author_id, title FROM books ORDER BY id').all()) byId.get(author_id).books.push(title); => const ofAuthor = db.prepare('SELECT title FROM books WHERE author_id = ? ORDER BY id');\n    for(const author of authors) author.books = ofAuthor.all(author.id).map(({ title }) => title);
--- test
GET /authors
report
--- test
sql DELETE FROM books WHERE author_id = 2
GET /authors
report
--- test
sql DELETE FROM books
GET /authors
GET /authors
report
--- test
sql INSERT INTO authors VALUES (5, 'Ed'), (6, 'Flo'), (7, 'Gus')
sql INSERT INTO books VALUES (9, 7, 'Last'), (8, 7, 'First'), (7, 3, 'Middle')
GET /authors
GET /authors
report
=== All or Nothing | medium | Databases, Transactions, SQL
`POST /transfers` with `{"from": 1, "to": 2, "amount": 30}` moves money between two accounts. In this order:

1. If `amount` is not a whole number of at least 1, or `from` and `to` are the same, answer `422`.
2. If one of the accounts doesn't exist, answer `404`.
3. If `from` has too little, answer `409`.
4. Otherwise, take the money from one account, add it to the other, and add a row to `transfers`. Answer `201` with the balances: `{"from": 70, "to": 130}`.

The table `transfers` has a rule of its own: it takes no amount above 1,000. If the database refuses the row, answer `422`, and nothing may have changed. Only the answer `201` has a body.

`db` is the connection. It saves each statement at once, unless you begin a transaction.
--- schema
CREATE TABLE accounts (id INTEGER PRIMARY KEY, balance INTEGER NOT NULL CHECK (balance >= 0));
CREATE TABLE transfers (id INTEGER PRIMARY KEY, sender INTEGER NOT NULL, receiver INTEGER NOT NULL, amount INTEGER NOT NULL CHECK (amount <= 1000));
INSERT INTO accounts VALUES (1, 100), (2, 100), (3, 5000);
--- notes
Three statements belong together, so they go between `BEGIN` and `COMMIT`. If anything fails, `ROLLBACK` takes back what was done. Without it, the money would have moved and nobody could say why.

It is also important to catch the error at the right place: a transaction that stays open after an error blocks everybody else. With a server such as PostgreSQL, reading the balance first isn't enough, because two transfers can read the same one. `UPDATE … WHERE balance >= ?`, or `SELECT … FOR UPDATE`, closes this gap.
--- js
function transfer({ from, to, amount }) {
    const balanceOf = id => db.prepare('SELECT balance FROM accounts WHERE id = ?').get(id)?.balance;
    if(!Number.isInteger(amount) || amount < 1 || from === to) return { status: 422 };
    if(balanceOf(from) === undefined || balanceOf(to) === undefined) return { status: 404 };
    if(balanceOf(from) < amount) return { status: 409 };
    db.exec('BEGIN');
    try {
        db.prepare('UPDATE accounts SET balance = balance - ? WHERE id = ?').run(amount, from);
        db.prepare('UPDATE accounts SET balance = balance + ? WHERE id = ?').run(amount, to);
        db.prepare('INSERT INTO transfers (sender, receiver, amount) VALUES (?, ?, ?)').run(from, to, amount);
        db.exec('COMMIT');
    } catch {
        db.exec('ROLLBACK');
        return { status: 422 };
    }
    return { status: 201, body: { from: balanceOf(from), to: balanceOf(to) } };
}

const handle = ({ body }) => transfer(body);
--- py
import sqlite3

def balance_of(id):
    row = db.execute("SELECT balance FROM accounts WHERE id = ?", [id]).fetchone()
    return row and row["balance"]

def handle(request):
    sender, receiver, amount = (request["body"].get(field) for field in ("from", "to", "amount"))
    if type(amount) is not int or amount < 1 or sender == receiver: return {"status": 422}
    if balance_of(sender) is None or balance_of(receiver) is None: return {"status": 404}
    if balance_of(sender) < amount: return {"status": 409}
    db.execute("BEGIN")
    try:
        db.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", [amount, sender])
        db.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", [amount, receiver])
        db.execute("INSERT INTO transfers (sender, receiver, amount) VALUES (?, ?, ?)", [sender, receiver, amount])
        db.execute("COMMIT")
    except sqlite3.IntegrityError:
        db.execute("ROLLBACK")
        return {"status": 422}
    return {"status": 201, "body": {"from": balance_of(sender), "to": balance_of(receiver)}}
--- trap
db.exec('ROLLBACK'); => db.exec('COMMIT');
--- test
POST /transfers {"from": 1, "to": 2, "amount": 30}
POST /transfers {"from": 1, "to": 2, "amount": 71}
sql SELECT id, balance FROM accounts ORDER BY id
--- test
POST /transfers {"from": 3, "to": 1, "amount": 1500}
sql SELECT id, balance FROM accounts ORDER BY id
sql SELECT count(*) AS transfers FROM transfers
--- test
POST /transfers {"from": 1, "to": 1, "amount": 5}
POST /transfers {"from": 1, "to": 9, "amount": 5}
POST /transfers {"from": 9, "to": 1, "amount": 5}
POST /transfers {"from": 1, "to": 2, "amount": -5}
POST /transfers {"from": 1, "to": 2, "amount": "5"}
POST /transfers {"from": 1, "to": 2, "amount": 0.5}
sql SELECT id, balance FROM accounts ORDER BY id
--- test
POST /transfers {"from": 3, "to": 2, "amount": 1000}
POST /transfers {"from": 3, "to": 2, "amount": 1001}
POST /transfers {"from": 3, "to": 2, "amount": 4001}
POST /transfers {"from": 2, "to": 1, "amount": 1000}
sql SELECT id, balance FROM accounts ORDER BY id
sql SELECT sender, receiver, amount FROM transfers ORDER BY id
=== The Last Ticket | hard | Databases, Concurrency, SQL
`POST /tickets` with `{"user": "ada", "count": 2}` buys tickets for a concert. First call the given function `check(user)`, which asks another service whether the user is a robot. This takes a while, and many requests come at the same time. (In JavaScript, it returns a promise.)

- If it says `false`, answer `403`.
- If a user would have more than 4 tickets in all, answer `409` with `{"error": "too many"}`.
- If there aren't enough left, answer `409` with `{"error": "sold out"}`. Nobody gets only a part.
- Otherwise, answer `201` with `{"count": 2}`.

`GET /left` answers `200` with `{"left": 5}`. At no time may more tickets be sold than there are. `db` is the connection, and robots have a name that begins with `bot`.
--- schema
CREATE TABLE concert (tickets_left INTEGER NOT NULL);
CREATE TABLE sales (user TEXT NOT NULL, count INTEGER NOT NULL);
INSERT INTO concert VALUES (5);
--- js-given
globalThis.check = async user => {
    await new Promise(resolve => setTimeout(resolve, 150));
    return !user.startsWith('bot');
};
--- py-given
def check(user):
    import time
    time.sleep(0.15)
    return not user.startswith("bot")
--- notes
Whoever reads "1 left" before waiting, and sells after it, sells the last ticket to everybody who waited at the same time. So nothing that was read before the wait may be used after it.

The sale itself has to check and change in one step. Here, this is a statement that only changes the row if enough are left: `UPDATE concert SET tickets_left = tickets_left - ? WHERE tickets_left >= ?`. Whether it changed a row tells who was lucky. This also works with ten servers, where a lock in the memory of one would not.

In Python, each request has a thread of its own, so the check of the 4 tickets and the sale need a lock. In Node.js, nothing else runs between two lines without an `await`. With several servers, both would do it in a transaction that locks the row.
--- js
async function handle({ path, body }) {
    if(path === '/left') return { status: 200, body: { left: db.prepare('SELECT tickets_left FROM concert').get().tickets_left } };
    const { user, count } = body;
    if(!await check(user)) return { status: 403 };
    const { bought } = db.prepare('SELECT coalesce(sum(count), 0) AS bought FROM sales WHERE user = ?').get(user);
    if(bought + count > 4) return { status: 409, body: { error: 'too many' } };
    const { changes } = db.prepare('UPDATE concert SET tickets_left = tickets_left - ? WHERE tickets_left >= ?').run(count, count);
    if(!changes) return { status: 409, body: { error: 'sold out' } };
    db.prepare('INSERT INTO sales VALUES (?, ?)').run(user, count);
    return { status: 201, body: { count } };
}
--- py
import threading

lock = threading.Lock()

def handle(request):
    if request["path"] == "/left":
        return {"status": 200, "body": {"left": db.execute("SELECT tickets_left FROM concert").fetchone()[0]}}
    user, count = request["body"]["user"], request["body"]["count"]
    if not check(user): return {"status": 403}
    with lock:
        bought = db.execute("SELECT coalesce(sum(count), 0) FROM sales WHERE user = ?", [user]).fetchone()[0]
        if bought + count > 4: return {"status": 409, "body": {"error": "too many"}}
        sold = db.execute("UPDATE concert SET tickets_left = tickets_left - ? WHERE tickets_left >= ?", [count, count])
        if not sold.rowcount: return {"status": 409, "body": {"error": "sold out"}}
        db.execute("INSERT INTO sales VALUES (?, ?)", [user, count])
    return {"status": 201, "body": {"count": count}}
--- trap
if(!await check(user)) return { status: 403 };\n    const { bought } = db.prepare('SELECT coalesce(sum(count), 0) AS bought FROM sales WHERE user = ?').get(user); => const { bought } = db.prepare('SELECT coalesce(sum(count), 0) AS bought FROM sales WHERE user = ?').get(user);\n    if(!await check(user)) return { status: 403 };
--- test
POST /tickets {"user": "ada", "count": 2}
POST /tickets {"user": "bot7", "count": 1}
GET /left
--- test
together
  POST /tickets {"user": "ada", "count": 3}
  POST /tickets {"user": "bo", "count": 3}
GET /left
--- test
POST /tickets {"user": "ada", "count": 4}
together
  POST /tickets {"user": "bo", "count": 1}
  POST /tickets {"user": "cy", "count": 1}
  POST /tickets {"user": "di", "count": 1}
  POST /tickets {"user": "ada", "count": 1}
GET /left
sql SELECT sum(count) AS sold FROM sales
--- test
together
  POST /tickets {"user": "ada", "count": 3}
  POST /tickets {"user": "ada", "count": 3}
  POST /tickets {"user": "bot1", "count": 1}
GET /left
POST /tickets {"user": "bo", "count": 3}
POST /tickets {"user": "bo", "count": 2}
GET /left
=== Never Lose an Event | hard | Databases, Transactions, Messaging
Whenever an order is stored, other services have to hear of it. But the queue can be down, and the server can crash between the two steps. So write the event into the database first, together with the order.

- `POST /orders` with `{"item": "tea"}` stores the order and an event in `outbox` in **one** transaction. Answer `201` with `{"id": 1}`. If the database refuses one of them, answer `422` without a body, and store neither.
- `POST /relay` is called every second by a timer. It sends all events that weren't sent, oldest first, with the given function `publish(text)`, and remembers which were sent. If `publish` throws an error, stop, and keep this event and the later ones for the next time. Answer `200` with `{"sent": 2}`.

The text of an event is `order 1: tea`. `outbox` takes only texts with up to 20 characters. `db` is the connection. In the tests, `report` lists what was published, and `given.down` says after how many more events the queue breaks down.
--- schema
CREATE TABLE orders (id INTEGER PRIMARY KEY, item TEXT NOT NULL);
CREATE TABLE outbox (id INTEGER PRIMARY KEY, text TEXT NOT NULL CHECK (length(text) <= 20), sent INTEGER NOT NULL DEFAULT 0);
--- js-given
{
    const published = [];
    globalThis.given = {};
    globalThis.publish = text => {
        if(given.down === 0) throw new Error('The queue is down');
        if(given.down) given.down--;
        published.push(text);
    };
    globalThis.report = () => published;
}
--- py-given
_published = []
given = {}

def publish(text):
    if given.get("down") == 0: raise ConnectionError("The queue is down")
    if given.get("down"): given["down"] -= 1
    _published.append(text)

def report():
    return _published
--- notes
This is the *outbox* pattern. Database and queue can't share a transaction, so one of them has to be the truth, and that is the database: an order and its event are there together or not at all.

If the server crashes after `publish` and before the event is marked as sent, it is sent again. So events arrive **at least once**, and whoever gets them has to ignore those with a number that they know. To mark them first would be at most once, which loses some.

The relay stops at the first failure, because the next events of the same order should not overtake it. Instead of a timer, tools such as Debezium read the log of the database.
--- js
function handle({ path, body }) {
    if(path === '/orders') {
        db.exec('BEGIN');
        try {
            const id = Number(db.prepare('INSERT INTO orders (item) VALUES (?)').run(body.item).lastInsertRowid);
            db.prepare('INSERT INTO outbox (text) VALUES (?)').run(`order ${id}: ${body.item}`);
            db.exec('COMMIT');
            return { status: 201, body: { id } };
        } catch {
            db.exec('ROLLBACK');
            return { status: 422 };
        }
    }
    let sent = 0;
    for(const { id, text } of db.prepare('SELECT id, text FROM outbox WHERE sent = 0 ORDER BY id').all()) {
        try {
            publish(text);
        } catch {
            break;
        }
        db.prepare('UPDATE outbox SET sent = 1 WHERE id = ?').run(id);
        sent++;
    }
    return { status: 200, body: { sent } };
}
--- py
import sqlite3

def handle(request):
    if request["path"] == "/orders":
        item = request["body"]["item"]
        db.execute("BEGIN")
        try:
            id = db.execute("INSERT INTO orders (item) VALUES (?)", [item]).lastrowid
            db.execute("INSERT INTO outbox (text) VALUES (?)", [f"order {id}: {item}"])
            db.execute("COMMIT")
            return {"status": 201, "body": {"id": id}}
        except sqlite3.IntegrityError:
            db.execute("ROLLBACK")
            return {"status": 422}
    sent = 0
    for row in db.execute("SELECT id, text FROM outbox WHERE sent = 0 ORDER BY id").fetchall():
        try: publish(row["text"])
        except ConnectionError: break
        db.execute("UPDATE outbox SET sent = 1 WHERE id = ?", [row["id"]])
        sent += 1
    return {"status": 200, "body": {"sent": sent}}
--- trap
db.exec('ROLLBACK'); => db.exec('COMMIT');
--- test
POST /orders {"item": "tea"}
POST /orders {"item": "milk"}
POST /relay
POST /relay
report
--- test
given {"down": 0}
POST /orders {"item": "tea"}
POST /relay
report
given {}
POST /relay
report
--- test
POST /orders {"item": "a very long name of an item"}
sql SELECT count(*) AS orders FROM orders
POST /orders {"item": "tea"}
POST /orders {"item": null}
POST /relay
report
--- test
given {"down": 2}
POST /orders {"item": "a"}
POST /orders {"item": "b"}
POST /orders {"item": "c"}
POST /orders {"item": "d"}
POST /relay
POST /relay
report
given {"down": 1}
POST /relay
given {}
POST /orders {"item": "e"}
POST /relay
report
sql SELECT count(*) AS waiting FROM outbox WHERE sent = 0
=== Pay Only Once | hard | REST, Concurrency, Idempotency
A phone sends `POST /payments` with `{"amount": 20}`, loses its connection, and sends it again. The customer should pay only once. So each payment has a key, which stays the same for each try, in the header `Idempotency-Key`.

The given function `charge(amount)` takes the money and returns the id of the payment. This takes a while, and it throws an error if the bank refuses. (In JavaScript, it returns a promise.)

- Without a key, answer `400`.
- For a new key, charge and answer `201` with `{"id": 1, "amount": 20}`. If `charge` fails, answer `502`, and forget the key, so that another try can work.
- If the key was used with the same amount, answer the same again, with the header `Idempotent-Replayed: true`. Charge nothing.
- If the key was used with another amount, answer `422`.
- If the first request with this key isn't finished yet, answer `409`, whatever the amount is.

Answers other than `201` have no body. In the tests, `report` lists the amounts that were charged. The bank refuses the amount 13 once, and accepts it after that.
--- js-given
{
    const charged = [];
    let refused = false;
    globalThis.charge = async amount => {
        await new Promise(resolve => setTimeout(resolve, 200));
        if(amount === 13 && !refused) {
            refused = true;
            throw new Error('The bank said no');
        }
        return charged.push(amount);
    };
    globalThis.report = () => charged;
}
--- py-given
class _Bank:
    charged, refused = [], False

def charge(amount):
    import time
    time.sleep(0.2)
    if amount == 13 and not _Bank.refused:
        _Bank.refused = True
        raise ConnectionError("The bank said no")
    _Bank.charged.append(amount)
    return len(_Bank.charged)

def report():
    return _Bank.charged
--- notes
The key has to be written down **before** the money is taken, or two requests at the same time both find nothing. In a database, this is an `INSERT` with a unique key: only one of two can succeed.

The comparison of the amount finds programs that use a key for two different payments, which would be a mistake in them. Real services compare a hash of the whole body, and keep the keys for a day or so.

What about a server that crashes between charging and saving? Then the key stays "in progress", and somebody has to ask the bank. That is why banks take such keys themselves: pass yours on to them.
--- js
const payments = new Map();

async function handle({ headers, body: { amount } }) {
    const key = headers['idempotency-key'];
    if(!key) return { status: 400 };
    const known = payments.get(key);
    if(known) {
        if(!known.answer) return { status: 409 };
        if(known.amount !== amount) return { status: 422 };
        return { ...known.answer, headers: { 'Idempotent-Replayed': 'true' } };
    }
    const payment = { amount };
    payments.set(key, payment);
    try {
        payment.answer = { status: 201, body: { id: await charge(amount), amount } };
        return payment.answer;
    } catch {
        payments.delete(key);
        return { status: 502 };
    }
}
--- py
import threading

payments, lock = {}, threading.Lock()

def handle(request):
    key, amount = request["headers"].get("idempotency-key"), request["body"]["amount"]
    if not key: return {"status": 400}
    with lock:
        known = payments.get(key)
        if not known: payments[key] = {"amount": amount, "answer": None}
    if known:
        if not known["answer"]: return {"status": 409}
        if known["amount"] != amount: return {"status": 422}
        return {**known["answer"], "headers": {"Idempotent-Replayed": "true"}}
    try:
        answer = {"status": 201, "body": {"id": charge(amount), "amount": amount}}
    except ConnectionError:
        del payments[key]
        return {"status": 502}
    payments[key]["answer"] = answer
    return answer
--- trap
payments.set(key, payment);\n    try {\n        payment.answer = { status: 201, body: { id: await charge(amount), amount } }; => try {\n        payment.answer = { status: 201, body: { id: await charge(amount), amount } };\n        payments.set(key, payment);
--- test
POST /payments {"amount": 20} | Idempotency-Key: abc > Idempotent-Replayed
POST /payments {"amount": 20} | Idempotency-Key: abc > Idempotent-Replayed
POST /payments {"amount": 25} | Idempotency-Key: abc
report
--- test
together
  POST /payments {"amount": 20} | Idempotency-Key: abc
  POST /payments {"amount": 20} | Idempotency-Key: abc
report
--- test
POST /payments {"amount": 20}
POST /payments {"amount": 13} | Idempotency-Key: k
POST /payments {"amount": 13} | Idempotency-Key: k > Idempotent-Replayed
POST /payments {"amount": 13} | Idempotency-Key: k > Idempotent-Replayed
report
--- test
together
  POST /payments {"amount": 5} | Idempotency-Key: a
  POST /payments {"amount": 5} | Idempotency-Key: a
  POST /payments {"amount": 6} | Idempotency-Key: a
POST /payments {"amount": 5} | Idempotency-Key: a > Idempotent-Replayed
POST /payments {"amount": 5} | Idempotency-Key: b > Idempotent-Replayed
report
=== Remember It for a While | medium | Caching
`GET /products/7` answers `200` with the product that the given function `load(id)` finds, or `404` without a body if it returns nothing. Loading is slow, so remember the answer:

- A product for 60 seconds.
- That there is no such product for 10 seconds.

`PUT /products/7` with `{"price": 5}` stores the price with the given function `store(id, price)`, and answers `204`. After that, nobody may see the old one.

`now()` is the time in seconds. What was loaded at second 100 is used until second 159, and loaded again at 160. Ids are numbers. In the tests, `report` lists the ids that were loaded, and `wait 60` moves the time.
--- js-given
{
    const products = { 1: 10, 2: 20 }, loaded = [];
    globalThis.load = id => {
        loaded.push(id);
        return id in products ? { id, price: products[id] } : undefined;
    };
    globalThis.store = (id, price) => { products[id] = price; };
    globalThis.report = () => loaded;
}
--- py-given
_products, _loaded = {1: 10, 2: 20}, []

def load(id):
    _loaded.append(id)
    return {"id": id, "price": _products[id]} if id in _products else None

def store(id, price):
    _products[id] = price

def report():
    return _loaded
--- notes
Remembering what is *not* there is easily forgotten. Without it, requests for products that don't exist all reach the database, and that is a simple attack. It is shorter than the other, as the product could be added soon.

After a change, it is safer to **forget** the entry than to write the new value into the cache. If two changes come at the same time, the cache could end up with the first and the database with the second.

The order matters as well: first store, then forget. The other way around, a request between the two would bring back the old value.
--- js
const cache = new Map();

function handle({ method, path, body }) {
    const id = Number(path.split('/')[2]);
    if(method === 'PUT') {
        store(id, body.price);
        cache.delete(id);
        return { status: 204 };
    }
    if(!(cache.get(id)?.until > now())) {
        const product = load(id);
        cache.set(id, { product, until: now() + (product ? 60 : 10) });
    }
    const { product } = cache.get(id);
    return product ? { status: 200, body: product } : { status: 404 };
}
--- py
cache = {}

def handle(request):
    id = int(request["path"].split("/")[2])
    if request["method"] == "PUT":
        store(id, request["body"]["price"])
        cache.pop(id, None)
        return {"status": 204}
    if id not in cache or cache[id][1] <= now():
        product = load(id)
        cache[id] = (product, now() + (60 if product else 10))
    product = cache[id][0]
    return {"status": 200, "body": product} if product else {"status": 404}
--- trap
cache.delete(id); =>
--- test
GET /products/1
GET /products/1
PUT /products/1 {"price": 12}
GET /products/1
report
--- test
GET /products/9
GET /products/9
wait 10
GET /products/9
report
--- test
GET /products/1
wait 59
GET /products/1
wait 1
GET /products/1
GET /products/2
report
--- test
GET /products/5
PUT /products/5 {"price": 50}
GET /products/5
wait 9
GET /products/6
wait 9
GET /products/6
GET /products/5
wait 42
GET /products/5
report
