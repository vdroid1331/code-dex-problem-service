=== Not So Fast | medium | Rate Limiting, Sliding Window
Each customer has a key, which comes in the header `X-Api-Key`, and may send 3 requests in any 10 seconds.

- Without a key, answer `401`.
- If fewer than 3 requests of this key were accepted in the last 10 seconds, answer `200` with `{"ok": true}`, and the header `X-RateLimit-Remaining` with how many are left right now.
- Otherwise, answer `429` with the header `Retry-After`: after how many seconds a request will be accepted again. It doesn't count as a request.

`now()` is the time in whole seconds. A request at second 100 counts until second 109, and no longer at 110. `401` and `429` have no body. In the tests, `wait 5` moves the time.
--- notes
This is a *sliding log*: it is exact, and remembers each request. To count in fixed windows, such as each full minute, needs only one number, but lets through twice as many around the change of two windows. A *sliding window counter* estimates from two such numbers, and is what large services use.

`Retry-After` spares everybody: a program knows when it makes sense to come back, and doesn't try each second.

With several servers, the log is in Redis, where a script does the check and the change in one step. And clean up: keys that don't come back should not stay in memory for ever.
--- js
const log = new Map();

function handle({ headers }) {
    const key = headers['x-api-key'];
    if(!key) return { status: 401 };
    const times = (log.get(key) ?? []).filter(time => time > now() - 10);
    log.set(key, times);
    if(times.length >= 3) return { status: 429, headers: { 'Retry-After': String(times[0] + 10 - now()) } };
    times.push(now());
    return { status: 200, headers: { 'X-RateLimit-Remaining': String(3 - times.length) }, body: { ok: true } };
}
--- py
from collections import defaultdict, deque

log = defaultdict(deque)

def handle(request):
    key = request["headers"].get("x-api-key")
    if not key: return {"status": 401}
    times = log[key]
    while times and times[0] <= now() - 10: times.popleft()
    if len(times) >= 3: return {"status": 429, "headers": {"Retry-After": times[0] + 10 - now()}}
    times.append(now())
    return {"status": 200, "headers": {"X-RateLimit-Remaining": 3 - len(times)}, "body": {"ok": True}}
--- trap
time > now() - 10 => Math.floor(time / 10) === Math.floor(now() / 10)
--- test
GET / | X-Api-Key: a > X-RateLimit-Remaining
GET / | X-Api-Key: a > X-RateLimit-Remaining
GET / | X-Api-Key: a > X-RateLimit-Remaining
GET / | X-Api-Key: a > Retry-After
GET / | X-Api-Key: b > X-RateLimit-Remaining
--- test
GET /
GET / | X-Api-Key: a > X-RateLimit-Remaining
wait 9
GET / | X-Api-Key: a > X-RateLimit-Remaining
wait 1
GET / | X-Api-Key: a > X-RateLimit-Remaining
--- test
wait 7
GET / | X-Api-Key: a
wait 1
GET / | X-Api-Key: a
GET / | X-Api-Key: a
wait 3
GET / | X-Api-Key: a > Retry-After
wait 5
GET / | X-Api-Key: a > Retry-After
wait 1
GET / | X-Api-Key: a > X-RateLimit-Remaining
GET / | X-Api-Key: a > Retry-After
--- test
GET / | X-Api-Key: a
GET / | X-Api-Key: a
GET / | X-Api-Key: a
GET / | X-Api-Key: a > Retry-After
wait 5
GET / | X-Api-Key: a > Retry-After
GET / | X-Api-Key: a > Retry-After
wait 5
GET / | X-Api-Key: a > X-RateLimit-Remaining
GET / | X-Api-Key: b > X-RateLimit-Remaining
=== A Bucket of Tokens | medium | Rate Limiting, Simulation
Customers may send a few requests at once, but not all the time. So each key, from the header `X-Api-Key`, has a bucket with at most 10 tokens, which is full at the beginning. Every 2 seconds, one token is added, if there is room.

A `GET` costs 1 token, and everything else 4. If the bucket has enough, take them and answer `200` with `{"left": 9}`. Otherwise, take none and answer `429` without a body, with the header `Retry-After`: after how many seconds there will be enough.

The 2 seconds of a key begin with its first request. When a bucket is full, they begin again with the next request that takes something. `now()` is the time in whole seconds, and every request has a key.
--- notes
There is no need for a timer that fills thousands of buckets. Store the number of tokens and since when they have been counted, and work out at the next request what was added since.

The rest of the time must not be lost: after 3 seconds, one token was added, and 1 second already counts for the next. Whoever sets the time to `now()` gives a busy customer fewer tokens than promised.

Compared with a window, a bucket allows short bursts and has an even rate in the long run. That fits how programs behave, so AWS and Stripe use it.
--- js
const SIZE = 10, EVERY = 2;
const buckets = new Map();

function handle({ method, headers }) {
    const key = headers['x-api-key'];
    const bucket = buckets.get(key) ?? { tokens: SIZE, since: now() };
    buckets.set(key, bucket);
    const added = Math.floor((now() - bucket.since) / EVERY);
    bucket.tokens = Math.min(SIZE, bucket.tokens + added);
    bucket.since = bucket.tokens === SIZE ? now() : bucket.since + added * EVERY;
    const cost = method === 'GET' ? 1 : 4;
    if(bucket.tokens < cost) {
        const wait = (cost - bucket.tokens) * EVERY - (now() - bucket.since);
        return { status: 429, headers: { 'Retry-After': String(wait) } };
    }
    bucket.tokens -= cost;
    return { status: 200, body: { left: bucket.tokens } };
}
--- py
SIZE, EVERY = 10, 2
buckets = {}

def handle(request):
    tokens, since = buckets.get(request["headers"]["x-api-key"], (SIZE, now()))
    added = (now() - since) // EVERY
    tokens = min(SIZE, tokens + added)
    since = now() if tokens == SIZE else since + added * EVERY
    cost = 1 if request["method"] == "GET" else 4
    enough = tokens >= cost
    if enough: tokens -= cost
    buckets[request["headers"]["x-api-key"]] = (tokens, since)
    if enough: return {"status": 200, "body": {"left": tokens}}
    return {"status": 429, "headers": {"Retry-After": (cost - tokens) * EVERY - (now() - since)}}
--- trap
bucket.since + added * EVERY => now()
--- test
POST / | X-Api-Key: a
POST / | X-Api-Key: a
POST / | X-Api-Key: a > Retry-After
GET / | X-Api-Key: a
wait 6
POST / | X-Api-Key: a
--- test
GET / | X-Api-Key: a
wait 100
GET / | X-Api-Key: a
GET / | X-Api-Key: b
--- test
POST / | X-Api-Key: a
POST / | X-Api-Key: a
wait 3
POST / | X-Api-Key: a > Retry-After
wait 1
POST / | X-Api-Key: a > Retry-After
GET / | X-Api-Key: a
wait 1
POST / | X-Api-Key: a > Retry-After
--- test
DELETE / | X-Api-Key: a
wait 1
PUT / | X-Api-Key: a
wait 1
GET / | X-Api-Key: a
wait 1
GET / | X-Api-Key: a
GET / | X-Api-Key: a
GET / | X-Api-Key: a > Retry-After
wait 1
GET / | X-Api-Key: a > Retry-After
wait 19
GET / | X-Api-Key: a
wait 1
POST / | X-Api-Key: a
=== Everybody at Once | hard | Caching, Concurrency
`GET /reports/sales` answers `200` with `{"text": "…"}`, which the given function `build(name)` makes. That is a lot of work and takes a while. (In JavaScript, it returns a promise.) So:

- Remember each report for 60 seconds from the moment when it is ready. `now()` is the time in seconds.
- If several requests need the same report while it is being built, build it only once. All of them wait for it, and get the same.
- Requests for other reports don't wait for it.
- If `build` throws an error, all who wait get `503` without a body. Remember nothing, so the next request tries again.

In the tests, `report` lists what was built, and how many were being built at the same time at most.
--- js-given
{
    const built = [];
    let running = 0, most = 0, fails = 1;
    globalThis.build = async name => {
        built.push(name);
        most = Math.max(most, ++running);
        await new Promise(resolve => setTimeout(resolve, 200));
        running--;
        if(name === 'broken' && fails-- > 0) throw new Error('No data');
        return `All about ${name}`;
    };
    globalThis.report = () => ({ built: built.sort(), atOnce: most });
}
--- py-given
class _Builder:
    built, running, most, fails = [], 0, 0, 1

def build(name):
    import time
    _Builder.built.append(name)
    _Builder.running += 1
    _Builder.most = max(_Builder.most, _Builder.running)
    time.sleep(0.2)
    _Builder.running -= 1
    if name == "broken" and _Builder.fails > 0:
        _Builder.fails -= 1
        raise RuntimeError("No data")
    return f"All about {name}"

def report():
    return {"built": sorted(_Builder.built), "atOnce": _Builder.most}
--- notes
When a popular entry of a cache runs out, a thousand requests find nothing at the same moment, and all do the same work. This *cache stampede* has brought down large sites.

The trick is to remember the work, and not only its result: whoever comes first stores a promise (in Python, a `Future`), and everybody else waits for it. This is also called *single flight*. Two things are easy to get wrong: an error must not stay in the cache, and one lock for everything would make all other reports wait as well.

With many servers, a lock in Redis does the same. Or the old report is shown a bit longer while one request builds the new one ("stale while revalidate").
--- js
const reports = new Map();

async function handle({ path }) {
    const name = path.split('/')[2];
    let entry = reports.get(name);
    if(!entry || entry.until <= now()) {
        entry = { until: Infinity, text: build(name) };
        reports.set(name, entry);
        entry.text.then(() => { entry.until = now() + 60; }, () => reports.delete(name));
    }
    try {
        return { status: 200, body: { text: await entry.text } };
    } catch {
        return { status: 503 };
    }
}
--- py
import threading
from concurrent.futures import Future

reports, lock = {}, threading.Lock()

def handle(request):
    name = request["path"].split("/")[2]
    with lock:
        entry = reports.get(name)
        is_first = not entry or entry["until"] <= now()
        if is_first: entry = reports[name] = {"until": float("inf"), "text": Future()}
    if is_first:
        try:
            text = build(name)
            entry["until"] = now() + 60
            entry["text"].set_result(text)
        except Exception as error:
            with lock: del reports[name]
            entry["text"].set_exception(error)
    try: return {"status": 200, "body": {"text": entry["text"].result()}}
    except Exception: return {"status": 503}
--- trap
entry = { until: Infinity, text: build(name) };\n        reports.set(name, entry); => entry = { until: Infinity, text: build(name) };\n        await entry.text.catch(() => {});\n        reports.set(name, entry);
--- test
together
  GET /reports/sales
  GET /reports/sales
  GET /reports/sales
report
--- test
GET /reports/sales
wait 59
GET /reports/sales
wait 1
GET /reports/sales
report
--- test
together
  GET /reports/broken
  GET /reports/broken
GET /reports/broken
GET /reports/broken
report
--- test
together
  GET /reports/a
  GET /reports/b
  GET /reports/a
  GET /reports/c
  GET /reports/b
wait 30
GET /reports/a
wait 30
together
  GET /reports/a
  GET /reports/a
report
=== Try Again, but Not for Ever | medium | Resilience, Simulation
`GET /price` needs another service, which the given function `ask()` calls. It returns an object with a `status`, and maybe a `price` or a `retryAfter` (in seconds).

- `200`: answer `200` with `{"price": …}`.
- `429`, `500` or `503`: it may work later. Wait and try again, with at most 4 tries in all.
- Anything else: another try would change nothing. Answer `502` at once.

Wait with the given function `pause(seconds)`: 1 second after the first try, 2 after the second, 4 after the third. If the service says `retryAfter`, wait that long instead. But nobody waits for more than 10 seconds: if `retryAfter` is larger, give up at once. Also give up after the last try, without a pause. Giving up means to answer `503` without a body.

In the tests, `given.answers` has what the service will say, and `report` lists the pauses.
--- js-given
{
    const pauses = [];
    globalThis.ask = () => given.answers.shift() ?? { status: 200, price: 1 };
    globalThis.pause = seconds => { pauses.push(seconds); now.clock += seconds; };
    globalThis.report = () => pauses;
}
--- py-given
_pauses = []

def ask():
    return given["answers"].pop(0) if given["answers"] else {"status": 200, "price": 1}

def pause(seconds):
    _pauses.append(seconds)
    now.clock += seconds

def report():
    return _pauses
--- notes
First decide *whether* a try makes sense. A `404` or `400` will be the same the next time. A request that changes something may only be repeated if the other side can tell that it is the same one.

The pauses double, so that a service in trouble gets time. In a real program, add some chance to them (*jitter*). Otherwise, all clients that failed together come back together.

And keep the sum in mind: three levels of services that each try 4 times make 64 requests out of one. So only one level should repeat.
--- js
const TRIES = 4;

function handle() {
    for(let attempt = 1; attempt <= TRIES; attempt++) {
        const { status, price, retryAfter } = ask();
        if(status === 200) return { status: 200, body: { price } };
        if(![429, 500, 503].includes(status)) return { status: 502 };
        const seconds = retryAfter ?? 2 ** (attempt - 1);
        if(attempt === TRIES || seconds > 10) break;
        pause(seconds);
    }
    return { status: 503 };
}
--- py
def handle(request):
    for attempt in range(4):
        answer = ask()
        if answer["status"] == 200: return {"status": 200, "body": {"price": answer["price"]}}
        if answer["status"] not in (429, 500, 503): return {"status": 502}
        seconds = answer.get("retryAfter", 2 ** attempt)
        if attempt == 3 or seconds > 10: break
        pause(seconds)
    return {"status": 503}
--- trap
attempt === TRIES || seconds > 10 => seconds > 10
--- test
given {"answers": [{"status": 500}, {"status": 503}, {"status": 200, "price": 7}]}
GET /price
report
--- test
given {"answers": [{"status": 404}]}
GET /price
report
given {"answers": [{"status": 429, "retryAfter": 5}, {"status": 200, "price": 3}]}
GET /price
report
--- test
given {"answers": [{"status": 500}, {"status": 500}, {"status": 500}, {"status": 500}, {"status": 200, "price": 9}]}
GET /price
report
GET /price
--- test
given {"answers": [{"status": 429, "retryAfter": 11}]}
GET /price
given {"answers": [{"status": 503, "retryAfter": 10}, {"status": 500}, {"status": 400}]}
GET /price
given {"answers": [{"status": 429, "retryAfter": 0}, {"status": 429}, {"status": 429}, {"status": 429, "retryAfter": 1}]}
GET /price
report
=== The Fuse | hard | Resilience, State Machine
`GET /price` needs another service, which the given function `ask()` calls. It returns a price, or throws an error. If it is broken, asking again and again only makes things worse. So build a *circuit breaker*:

- **Closed**, as at the beginning: ask. Answer `200` with `{"price": 5}`, or `502` after an error. After 3 errors in a row, it opens.
- **Open**: answer `503` with the header `Retry-After` at once, and don't ask. This lasts for 30 seconds from the last error. `Retry-After` says how many of them are left.
- After that, the next request is a **trial**. If it works, answer `200`, and it is closed again, with no errors counted. If not, answer `502`, and it is open for another 30 seconds.

`GET /state` answers `200` with `{"state": "closed"}`, `"open"`, or `"trial"` if the 30 seconds are over and nobody has asked yet.

`now()` is the time in seconds. `502` and `503` have no body. In the tests, `given.works` says whether the service works, and `report` is how often it was asked.
--- js-given
{
    let asked = 0;
    globalThis.ask = () => {
        asked++;
        if(!given.works) throw new Error('No answer');
        return 5;
    };
    globalThis.report = () => asked;
}
--- py-given
class _Service:
    asked = 0

def ask():
    _Service.asked += 1
    if not given["works"]: raise ConnectionError("No answer")
    return 5

def report():
    return _Service.asked
--- notes
A service that doesn't answer is worse than one that says no: every request waits for its timeout, all connections are taken, and soon your own server is the next that is down. The fuse turns waiting into a quick answer, and gives the other side time to recover.

Two numbers are enough: the errors in a row, and the time of the last one. The state follows from them, so it can't contradict them. Only errors **in a row** count here. Libraries often use a share of the last requests instead.

If many requests come after the 30 seconds, only one should be the trial. Here, `ask` is done before the next request begins. With real waiting, the state needs to remember that a trial is running.
--- js
let errors = 0, lastError = -Infinity;

function state() {
    if(errors < 3) return 'closed';
    return now() - lastError < 30 ? 'open' : 'trial';
}

function handle({ path }) {
    if(path === '/state') return { status: 200, body: { state: state() } };
    if(state() === 'open') return { status: 503, headers: { 'Retry-After': String(lastError + 30 - now()) } };
    try {
        const price = ask();
        errors = 0;
        return { status: 200, body: { price } };
    } catch {
        errors++;
        lastError = now();
        return { status: 502 };
    }
}
--- py
errors, last_error = 0, 0

def state():
    if errors < 3: return "closed"
    return "open" if now() - last_error < 30 else "trial"

def handle(request):
    global errors, last_error
    if request["path"] == "/state": return {"status": 200, "body": {"state": state()}}
    if state() == "open": return {"status": 503, "headers": {"Retry-After": last_error + 30 - now()}}
    try:
        price = ask()
        errors = 0
        return {"status": 200, "body": {"price": price}}
    except ConnectionError:
        errors, last_error = errors + 1, now()
        return {"status": 502}
--- trap
        errors = 0;\n =>
--- test
given {"works": false}
GET /price
GET /price
GET /price
GET /price > Retry-After
GET /state
report
--- test
given {"works": true}
GET /price
given {"works": false}
GET /price
GET /price
given {"works": true}
GET /price
given {"works": false}
GET /price
GET /state
--- test
given {"works": false}
GET /price
wait 20
GET /price
wait 20
GET /price
wait 29
GET /price > Retry-After
wait 1
GET /state
GET /price
GET /state
GET /price > Retry-After
report
--- test
given {"works": false}
GET /price
GET /price
GET /price
given {"works": true}
GET /price > Retry-After
wait 45
GET /price
GET /state
given {"works": false}
GET /price
GET /price
GET /state
GET /price
GET /state
report
=== One Page, Three Services | medium | Concurrency, Resilience
`GET /home/ada` puts a page together from three services. The given functions `profile(user)`, `orders(user)` and `offers(user)` ask them. Each takes a while, and throws an error if its service is down. (In JavaScript, they return promises.)

Ask all three **at the same time**, and answer `200` with `{"profile": …, "orders": …, "offers": …, "missing": []}`.

- Without the profile, the page makes no sense: answer `502` without a body.
- If one of the others fails, set it to `null` and add its name to `missing`, which is sorted by the alphabet.

In the tests, `given.down` lists the services that are down, and `report` is how many were asked at the same time at most.
--- js-given
{
    let running = 0, most = 0;
    for(const name of ['profile', 'orders', 'offers']) globalThis[name] = async user => {
        most = Math.max(most, ++running);
        await new Promise(resolve => setTimeout(resolve, 200));
        running--;
        if(given.down.includes(name)) throw new Error(`${name} is down`);
        return name === 'profile' ? { name: user } : [`${name} of ${user}`];
    };
    globalThis.report = () => most;
}
--- py-given
class _Services:
    running = most = 0

def _service(name):
    def ask(user):
        import time
        _Services.running += 1
        _Services.most = max(_Services.most, _Services.running)
        time.sleep(0.2)
        _Services.running -= 1
        if name in given["down"]: raise ConnectionError(f"{name} is down")
        return {"name": user} if name == "profile" else [f"{name} of {user}"]
    return ask
profile, orders, offers = (_service(name) for name in ("profile", "orders", "offers"))

def report():
    return _Services.most
--- notes
One after the other, the times add up. At the same time, the page takes as long as the slowest service.

`Promise.all` fails as soon as one does, and then the other results are lost. `Promise.allSettled` waits for all and tells how each went. In Python, a pool of threads gives a `Future` for each, whose error only appears when somebody asks for its result.

What may be missing is a question for the product, and not for the code: a shop without recommendations still sells. In real life, add a timeout for each service, or the slowest decides again.
--- js
async function handle({ path }) {
    const user = path.split('/')[2];
    const names = ['profile', 'orders', 'offers'];
    const results = await Promise.allSettled([profile(user), orders(user), offers(user)]);
    if(results[0].status === 'rejected') return { status: 502 };
    const body = Object.fromEntries(names.map((name, i) => [name, results[i].value ?? null]));
    const missing = names.filter((_, i) => results[i].status === 'rejected').sort();
    return { status: 200, body: { ...body, missing } };
}
--- py
from concurrent.futures import ThreadPoolExecutor

def handle(request):
    user = request["path"].split("/")[2]
    with ThreadPoolExecutor(3) as pool:
        asked = {"profile": pool.submit(profile, user), "orders": pool.submit(orders, user), "offers": pool.submit(offers, user)}
    if asked["profile"].exception(): return {"status": 502}
    missing = sorted(name for name, future in asked.items() if future.exception())
    return {"status": 200, "body": {**{name: None if name in missing else future.result() for name, future in asked.items()}, "missing": missing}}
--- trap
await Promise.allSettled([profile(user), orders(user), offers(user)]) => [...await Promise.allSettled([profile(user)]), ...await Promise.allSettled([orders(user)]), ...await Promise.allSettled([offers(user)])]
--- test
given {"down": []}
GET /home/ada
report
--- test
given {"down": ["orders"]}
GET /home/bo
given {"down": ["profile"]}
GET /home/bo
--- test
given {"down": ["orders", "offers"]}
GET /home/cy
report
--- test
given {"down": ["profile", "offers"]}
GET /home/di
given {"down": ["offers"]}
GET /home/di
report
=== Work for Later | hard | Queues, Resilience
Some work takes too long for one request. So it is stored as a job, and workers fetch it. Workers can crash at any time.

| Request | Answer |
|---|---|
| `POST /jobs` with `{"task": "…"}` | `202` with `{"id": 1}` |
| `POST /jobs/next`, from a worker | `200` with `{"id": 1, "task": "…", "attempt": 1}`, or `204` if there is nothing to do |
| `POST /jobs/1/done` with `{"attempt": 1}` | `204` |
| `GET /jobs/1` | `200` with `{"state": "…"}`, or `404` |

- A worker gets the oldest job (the one with the smallest id) that is `waiting`. It is `running` for 30 seconds then. `attempt` counts how often it was given to a worker.
- If it isn't done after 30 seconds, the worker is thought to be dead: the job is `waiting` again. After the third attempt, it is `failed` instead, and nobody gets it any more.
- `done` only counts from the worker that has the job now: if the job isn't `running`, or `attempt` is another one, answer `409` and change nothing. After it, the job is `done`.

`now()` is the time in seconds. A job that was given at second 100 is running until second 129.
--- notes
The worker gets the job for a while, and not for ever. This *visibility timeout* is how Amazon SQS works. If a worker is only slow and not dead, two have the same job, so the work itself has to be safe to repeat.

The number of the attempt keeps the slow worker from ending a job that somebody else has by now. Such a number that only grows is a *fencing token*.

Without a limit, a job that crashes every worker would go round for ever: a *poison message*. Most systems put it into a *dead letter queue*, where a person looks at it.

No timer is needed: the state follows from the time of the last attempt.
--- js
const jobs = [];

function stateOf({ attempt, since, isDone }) {
    if(isDone) return 'done';
    if(attempt > 0 && now() - since < 30) return 'running';
    return attempt < 3 ? 'waiting' : 'failed';
}

function handle({ method, path, body }) {
    if(path === '/jobs') {
        jobs.push({ id: jobs.length + 1, task: body.task, attempt: 0 });
        return { status: 202, body: { id: jobs.length } };
    }
    if(path === '/jobs/next') {
        const job = jobs.find(job => stateOf(job) === 'waiting');
        if(!job) return { status: 204 };
        job.attempt++;
        job.since = now();
        return { status: 200, body: { id: job.id, task: job.task, attempt: job.attempt } };
    }
    const job = jobs[Number(path.split('/')[2]) - 1];
    if(!job) return { status: 404 };
    if(method === 'GET') return { status: 200, body: { state: stateOf(job) } };
    if(stateOf(job) !== 'running' || job.attempt !== body.attempt) return { status: 409 };
    job.isDone = true;
    return { status: 204 };
}
--- py
jobs = {}

def state_of(job):
    if job["done"]: return "done"
    if job["attempt"] and now() - job["since"] < 30: return "running"
    return "waiting" if job["attempt"] < 3 else "failed"

def handle(request):
    path, body = request["path"], request["body"]
    if path == "/jobs":
        id = len(jobs) + 1
        jobs[id] = {"task": body["task"], "attempt": 0, "since": 0, "done": False}
        return {"status": 202, "body": {"id": id}}
    if path == "/jobs/next":
        id = next((id for id, job in jobs.items() if state_of(job) == "waiting"), None)
        if not id: return {"status": 204}
        jobs[id]["attempt"] += 1
        jobs[id]["since"] = now()
        return {"status": 200, "body": {"id": id, "task": jobs[id]["task"], "attempt": jobs[id]["attempt"]}}
    job = jobs.get(int(path.split("/")[2]))
    if not job: return {"status": 404}
    if request["method"] == "GET": return {"status": 200, "body": {"state": state_of(job)}}
    if state_of(job) != "running" or job["attempt"] != body["attempt"]: return {"status": 409}
    job["done"] = True
    return {"status": 204}
--- trap
 || job.attempt !== body.attempt =>
--- test
POST /jobs {"task": "resize"}
GET /jobs/1
POST /jobs/next
GET /jobs/1
POST /jobs/1/done {"attempt": 1}
GET /jobs/1
POST /jobs/next
--- test
POST /jobs {"task": "a"}
POST /jobs {"task": "b"}
POST /jobs/next
wait 30
POST /jobs/next
POST /jobs/1/done {"attempt": 1}
POST /jobs/1/done {"attempt": 2}
--- test
POST /jobs {"task": "poison"}
POST /jobs/next
wait 29
POST /jobs/next
wait 1
POST /jobs/next
wait 30
POST /jobs/next
GET /jobs/1
wait 30
GET /jobs/1
POST /jobs/next
POST /jobs/1/done {"attempt": 3}
GET /jobs/2
--- test
POST /jobs/next
POST /jobs {"task": "a"}
POST /jobs {"task": "b"}
POST /jobs {"task": "c"}
POST /jobs/next
wait 10
POST /jobs/next
POST /jobs/2/done {"attempt": 1}
POST /jobs/3/done {"attempt": 0}
wait 20
POST /jobs/1/done {"attempt": 1}
GET /jobs/1
POST /jobs/next
POST /jobs/next
POST /jobs/next
POST /jobs/3/done {"attempt": 1}
POST /jobs/1/done {"attempt": 2}
GET /jobs/1
POST /jobs/1/done {"attempt": 2}
