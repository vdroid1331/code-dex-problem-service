# Rate Limiter With Several Rules
medium | Strategy, Queue
class RequestLimiter()
rule(string path, string kind, int limit, int time) void
allow(string user, string path, int now) bool
left(string user, string path, int now) int

A server wants to protect itself from users who send too many requests. Write its rate limiter.

- `rule(path, kind, limit, time)`: a new rule for a path. There can be several for the same one, and then all of them count. These kinds exist:
  - `fixed`: at most `limit` requests in each window. The windows are `[0, time)`, `[time, 2 * time)`, and so on.
  - `sliding`: at most `limit` requests in any stretch of `time`. A request at 10 doesn't count any more at `10 + time`.
  - `bucket`: each user has a bucket with `limit` tokens, and every request takes one. Each `time` after the first token was taken from a full bucket, one comes back, until it is full again.
- `allow(user, path, now)`: return whether the request is allowed. It is if every rule of the path allows it, and only then does it count for these rules. Refused requests never count. A path without rules allows everything.
- `left(user, path, now)`: how many requests the user could still send right now, or `-1` for a path without rules.

Users don't share anything. All rules are made before the first request to their path, and times never go back.

## Sample
[]
rule login sliding 2 10
rule search fixed 3 10
rule search bucket 2 4
allow ann login 1
allow ann login 5
allow ann login 10
allow bob login 10
allow ann login 11
allow ann search 11
allow ann search 12
allow ann search 14
left ann search 15
allow ann search 15
allow ann search 19
left ann search 20
left ann home 20

## Checklist
- Each way to count is its own class with the same interface
- It is asked first whether all rules agree, and only then is the request counted
- A bucket is filled when somebody asks, and not by a timer
- What is stored for a user doesn't grow with the number of requests in all time
- The time is a parameter, so that tests don't have to wait
- It is clear what would have to be atomic with several servers

## Design
```mermaid
classDiagram
    class RequestLimiter {
        -Map~String, Rule[]~ rules
        +allow(user, path, now) bool
    }
    class Rule {
        +kind
        +limit
        +time
        +newCounter() Counter
    }
    class Counter {
        <<interface>>
        +left(now) int
        +take(now)
    }
    class FixedWindow
    class SlidingLog
    class TokenBucket
    RequestLimiter "1" *-- "*" Rule
    Rule ..> Counter : one for each user
    Counter <|.. FixedWindow
    Counter <|.. SlidingLog
    Counter <|.. TokenBucket
```

- **`left` and `take` are apart**, because a request may only be counted if every rule agrees. With a single `tryTake`, the first rule would count a request that the second one refuses.
- **Which kind is the best?** A fixed window needs one number, and lets twice the limit through around its border. A sliding log is exact, and stores every request. A bucket needs two numbers and allows short bursts.
- **Questions that often follow:** several servers (keep the counters in Redis, with a script that asks and takes at once), users who never come back (let their counters expire), and what the client is told (status 429 with `Retry-After`).

## Python
```python
from collections import deque


class Fixed:
    def __init__(self, limit, time):
        self.limit, self.time = limit, time
        self.window, self.used = 0, 0

    def left(self, now):
        return self.limit - (self.used if now // self.time == self.window else 0)

    def take(self, now):
        self.used = self.limit - self.left(now) + 1
        self.window = now // self.time


class Sliding:
    def __init__(self, limit, time):
        self.limit, self.time = limit, time
        self.taken = deque()

    def left(self, now):
        while self.taken and self.taken[0] + self.time <= now:
            self.taken.popleft()
        return self.limit - len(self.taken)

    def take(self, now):
        self.taken.append(now)


class Bucket:
    def __init__(self, limit, time):
        self.limit, self.time = limit, time
        self.tokens, self.since = limit, 0

    def left(self, now):
        back = (now - self.since) // self.time
        if self.tokens + back >= self.limit:
            self.tokens = self.limit
        else:
            self.tokens += back
            self.since += back * self.time
        return self.tokens

    def take(self, now):
        if self.left(now) == self.limit:
            self.since = now
        self.tokens -= 1


KINDS = {"fixed": Fixed, "sliding": Sliding, "bucket": Bucket}


class RequestLimiter:
    def __init__(self):
        self.rules, self.counters = {}, {}

    def rule(self, path, kind, limit, time):
        self.rules.setdefault(path, []).append((KINDS[kind], limit, time))

    def of(self, user, path):
        if (user, path) not in self.counters:
            self.counters[user, path] = [kind(limit, time) for kind, limit, time in self.rules.get(path, [])]
        return self.counters[user, path]

    def allow(self, user, path, now):
        counters = self.of(user, path)
        if any(counter.left(now) <= 0 for counter in counters):
            return False
        for counter in counters:
            counter.take(now)
        return True

    def left(self, user, path, now):
        return min((counter.left(now) for counter in self.of(user, path)), default=-1)
```

## Java
```java
/** What one rule knows about one user. */
interface Counter {
    int left(int now);
    /** Only if there is something left. */
    void take(int now);
}

class FixedWindow implements Counter {
    private final int limit, time;
    private int window = 0, used = 0;

    FixedWindow(int limit, int time) {
        this.limit = limit;
        this.time = time;
    }

    private void moveTo(int now) {
        if (now / time == window) return;
        window = now / time;
        used = 0;
    }

    public int left(int now) {
        moveTo(now);
        return limit - used;
    }

    public void take(int now) {
        moveTo(now);
        used++;
    }
}

class SlidingLog implements Counter {
    private final int limit, time;
    private final Deque<Integer> taken = new ArrayDeque<>();

    SlidingLog(int limit, int time) {
        this.limit = limit;
        this.time = time;
    }

    public int left(int now) {
        while (!taken.isEmpty() && taken.peek() <= now - time) taken.poll();
        return limit - taken.size();
    }

    public void take(int now) { taken.add(now); }
}

class TokenBucket implements Counter {
    private final int limit, time;
    private int tokens, since = 0;

    TokenBucket(int limit, int time) {
        this.limit = limit;
        this.time = time;
        tokens = limit;
    }

    private void fill(int now) {
        int back = (now - since) / time;
        tokens = Math.min(limit, tokens + back);
        since = tokens == limit ? now : since + back * time;
    }

    public int left(int now) {
        fill(now);
        return tokens;
    }

    public void take(int now) {
        fill(now);
        tokens--;
    }
}

record Rule(String kind, int limit, int time) {
    Counter newCounter() {
        return switch (kind) {
            case "fixed" -> new FixedWindow(limit, time);
            case "sliding" -> new SlidingLog(limit, time);
            default -> new TokenBucket(limit, time);
        };
    }
}

class RequestLimiter {
    private final Map<String, List<Rule>> rules = new HashMap<>();
    private final Map<String, Map<String, List<Counter>>> counters = new HashMap<>();

    public RequestLimiter() {}

    public void rule(String path, String kind, int limit, int time) { rules.computeIfAbsent(path, name -> new ArrayList<>()).add(new Rule(kind, limit, time)); }

    private List<Counter> countersOf(String user, String path) {
        return counters.computeIfAbsent(path, name -> new HashMap<>()).computeIfAbsent(user, name -> rules.getOrDefault(path, List.of()).stream().map(Rule::newCounter).toList());
    }

    public boolean allow(String user, String path, int now) {
        List<Counter> all = countersOf(user, path);
        if (all.stream().anyMatch(counter -> counter.left(now) == 0)) return false;
        all.forEach(counter -> counter.take(now));
        return true;
    }

    public int left(String user, String path, int now) { return countersOf(user, path).stream().mapToInt(counter -> counter.left(now)).min().orElse(-1); }
}
```

## Tests
```js
return [[1, 2, 40], [3, 4, 150], [6, 10, 500], [10, 20, 900]].map(([paths, users, count]) => {
    let now = 0;
    const rules = r.many(paths + 2, i => `rule path${i % paths} ${r.pick(['fixed', 'sliding', 'bucket'])} ${r.int(1, 5)} ${r.int(3, 30)}`);
    const where = () => `u${r.int(1, users)} path${r.int(0, r.chance(0.05) ? paths : paths - 1)}`, later = () => now += r.pick([0, 0, 1, 1, 2, users === 2 ? 5 : 1]);
    return [[], [...rules, ...callsOf(r, count, [[6, () => `allow ${where()} ${later()}`], [2, () => `left ${where()} ${later()}`]])]];
});
```
=====
# Logging Library
medium | Chain of Responsibility, Observer
class LoggingLibrary(string level)
level(string logger, string level) void
output(string name, string logger, string level, string format, int size) void
log(string logger, string level, string text, int time) string[]
read(string output) string[]

Write a library for logs. The levels are `debug`, `info`, `warn` and `error`, from the lowest to the highest. Loggers have names with dots, such as `app.db.pool`, and nobody has to create them. The parent of `app.db.pool` is `app.db`, and its parent is `app`. Above all of them is the logger `root`, which the constructor gives a level.

- `level(logger, level)`: sets the level of a logger. One without a level has that of its parent.
- `output(name, logger, level, format, size)`: a new output, such as a file or the console, that belongs to a logger and keeps its last `size` lines. It only takes messages of its own level or above. No name comes twice. In the format, `%t` stands for the time, `%l` for the level, `%n` for the name of the logger that was called, and `%m` for the text. The texts themselves have no `%`.
- `log(logger, level, text, time)`: if the level is below that of the logger that was called, nothing happens. Otherwise, the message goes to all outputs of this logger, of its parent, and so on up to `root`. The levels of these parents don't matter any more, but those of the outputs do. Return the names of the outputs that took it, in this order, and for one logger in the order in which they were made.
- `read(output)`: the lines that an output has, the oldest first. The output always exists.

## Sample
["info"]
output console root info %l:%m 2
output file app.db debug %t|%n|%m 3
log app.db debug connected 1
level app.db debug
log app.db debug connected 2
log app.db.pool debug full 3
log app info started 4
log app.db error lost 5
log application warn careful 6
read console
read file

## Checklist
- Levels have an order that is written once, and aren't compared as texts
- A logger finds its level through its parent, without copies that could get out of date
- Outputs are apart from loggers, and another kind (a file, a network) needs no change in `log`
- How a line looks is its own part, apart from where it goes
- A message that nobody wants costs almost nothing: no text is made for it
- Nothing is global, so that two tests can't disturb each other

## Design
```mermaid
classDiagram
    class Logger {
        -Logger parent
        -Level level
        -List~Output~ outputs
        +log(level, text)
        +effectiveLevel() Level
    }
    class Output {
        -Level level
        -Format format
        +write(record) bool
    }
    class Format {
        +apply(record) String
    }
    class Level {
        <<enumeration>>
        DEBUG
        INFO
        WARN
        ERROR
    }
    Logger --> Logger : parent
    Logger "1" *-- "*" Output
    Output --> Format
    Output --> Level
```

- **A chain up to the root.** Each logger passes a message on to its parent. Python's `logging` and Log4j work like this. Outputs are called handlers or appenders there.
- **Level, output and format are three independent things.** That makes every combination possible without a class for each.
- **Singleton** is often mentioned here. One registry for a program is handy, but pass it in where you can: a global one makes tests depend on each other.
- **Questions that often follow:** writing without making the program wait (a queue and one thread that writes), files that become too large, and logs as JSON for a search engine.

## Python
```python
from collections import deque

LEVELS = ["debug", "info", "warn", "error"]


class Output:
    def __init__(self, name, level, form, size):
        self.name, self.level, self.form = name, LEVELS.index(level), form
        self.lines = deque(maxlen=size)


class LoggingLibrary:
    def __init__(self, level):
        self.levels, self.outputs, self.names = {"root": LEVELS.index(level)}, {}, {}

    def chain(self, logger):
        while logger != "root":
            yield logger
            logger = logger.rpartition(".")[0] or "root"
        yield "root"

    def level(self, logger, level):
        self.levels[logger] = LEVELS.index(level)

    def output(self, name, logger, level, form, size):
        self.names[name] = Output(name, level, form, size)
        self.outputs.setdefault(logger, []).append(self.names[name])

    def log(self, logger, level, text, time):
        rank = LEVELS.index(level)
        if rank < next(self.levels[name] for name in self.chain(logger) if name in self.levels):
            return []
        took = [output for name in self.chain(logger) for output in self.outputs.get(name, []) if rank >= output.level]
        for output in took:
            output.lines.append(output.form.replace("%t", str(time)).replace("%l", level).replace("%n", logger).replace("%m", text))
        return [output.name for output in took]

    def read(self, output):
        return list(self.names[output].lines)
```

## Java
```java
enum Level {
    DEBUG, INFO, WARN, ERROR;

    static Level of(String name) { return valueOf(name.toUpperCase()); }
}

record Message(String logger, Level level, String text, int time) {}

class Output {
    final String name;
    private final Level level;
    private final String format;
    private final int size;
    final Deque<String> lines = new ArrayDeque<>();

    Output(String name, Level level, String format, int size) {
        this.name = name;
        this.level = level;
        this.format = format;
        this.size = size;
    }

    boolean write(Message message) {
        if (message.level().compareTo(level) < 0) return false;
        lines.add(format.replace("%t", "" + message.time()).replace("%l", message.level().name().toLowerCase()).replace("%n", message.logger()).replace("%m", message.text()));
        if (lines.size() > size) lines.poll();
        return true;
    }
}

class Logger {
    private final Logger parent;
    Level level; // that of the parent, if there is none
    final List<Output> outputs = new ArrayList<>();

    Logger(Logger parent) { this.parent = parent; }

    private Level effectiveLevel() { return level != null ? level : parent.effectiveLevel(); }

    List<String> log(Message message) {
        List<String> took = new ArrayList<>();
        if (message.level().compareTo(effectiveLevel()) >= 0) pass(message, took);
        return took;
    }

    private void pass(Message message, List<String> took) {
        for (Output output : outputs)
            if (output.write(message)) took.add(output.name);
        if (parent != null) parent.pass(message, took);
    }
}

class LoggingLibrary {
    private final Map<String, Logger> loggers = new HashMap<>();
    private final Map<String, Output> outputs = new HashMap<>();

    public LoggingLibrary(String level) {
        loggers.put("root", new Logger(null));
        level("root", level);
    }

    private Logger find(String name) {
        if (!loggers.containsKey(name)) {
            int dot = name.lastIndexOf('.');
            loggers.put(name, new Logger(find(dot < 0 ? "root" : name.substring(0, dot))));
        }
        return loggers.get(name);
    }

    public void level(String logger, String level) { find(logger).level = Level.of(level); }

    public void output(String name, String logger, String level, String format, int size) {
        outputs.put(name, new Output(name, Level.of(level), format, size));
        find(logger).outputs.add(outputs.get(name));
    }

    public String[] log(String logger, String level, String text, int time) { return find(logger).log(new Message(logger, Level.of(level), text, time)).toArray(new String[0]); }
    public String[] read(String output) { return outputs.get(output).lines.toArray(new String[0]); }
}
```

## Tests
```js
const LEVELS = ['debug', 'info', 'warn', 'error'];
return [[3, 2, 40], [8, 5, 120], [20, 10, 400], [60, 20, 800]].map(([n, outputs, count]) => {
    const names = ['app'];
    while(names.length < n) names.push(r.chance(0.2) ? `m${names.length}` : `${r.pick(names)}.${r.pick(['a', 'b', 'c', 'd'])}`);
    let time = 0;
    const logger = () => r.chance(0.1) ? 'root' : r.pick(names);
    return [[r.pick(LEVELS)], [...r.many(outputs, i => `output o${i} ${logger()} ${r.pick(LEVELS)} ${r.pick(['%m', '%l:%m', '%t-%n-%m', '[%t]%l/%n/%m', '%n%n'])} ${r.int(1, 6)}`), ...callsOf(r, count, [
        [1, () => `level ${logger()} ${r.pick(LEVELS)}`], [7, () => `log ${logger()} ${r.pick(LEVELS)} ${r.text(r.int(1, 8))} ${time += r.int(0, 3)}`], [2, () => `read o${r.int(0, outputs - 1)}`]
    ])]];
});
```
=====
# Cache With a Choice of Policies
medium | Strategy, Hash Table
class PolicyCache(int capacity, string policy)
put(int key, int value) int
get(int key) int
drop(int key) bool
policy(string policy) void
order() int[]

A cache keeps at most `capacity` entries. Which one has to go for a new one depends on the policy:

- `fifo`: the one that was added first
- `lru`: the one that hasn't been used for the longest time
- `lfu`: the one that was used the fewest times, and of several, the one that hasn't been used for the longest time

Adding an entry is its first use. After that, each `get` that finds it and each `put` that changes it is one more.

- `put(key, value)`: adds or changes an entry. A change doesn't count as added again. Return the key that had to go, or `-1`.
- `get(key)`: the value, or `-1`.
- `drop(key)`: removes an entry. Return whether it was there. If the key comes again, it is a new entry.
- `policy(policy)`: from now on, another policy decides. What is known about the entries stays.
- `order()`: all keys in the order in which they would have to go.

Keys and values aren't negative.

## Sample
[3, "lru"]
put 1 10
put 2 20
put 3 30
get 1
get 1
get 2
order
policy lfu
order
policy fifo
order
put 4 40
get 1
policy lfu
put 5 50
drop 9

## Checklist
- The cache doesn't know the names of the policies, except where one is chosen
- A policy only says which entry goes. It doesn't store values
- Changing the policy loses nothing that is known about the entries
- `put` and `get` record a use with the same code
- It is clear which operations are fast, and what the price for the choice is
- An entry that is changed isn't thrown out to make room for itself

## Design
```mermaid
classDiagram
    class PolicyCache {
        -int capacity
        -Map~int, Entry~ entries
        -Policy policy
        +put(key, value) int
        +get(key) int
    }
    class Entry {
        +value
        +added
        +used
        +uses
    }
    class Policy {
        <<interface>>
        +compare(a, b) int
    }
    class Fifo
    class Lru
    class Lfu
    PolicyCache "1" *-- "*" Entry
    PolicyCache --> Policy
    Policy <|.. Fifo
    Policy <|.. Lru
    Policy <|.. Lfu
```

- **A policy is an order of the entries**, and the first one goes. Each entry remembers when it was added, when it was used last, and how often. So changing the policy is changing the comparison.
- **The price** is that the entries are sorted, for example in a tree: O(log n) for each use. A cache with only LRU does it in O(1) with a hash map and a linked list, and LFU can, too, with a list for each count. Interviewers like it when you offer the simple way first and name this one.
- **Questions that often follow:** entries that end after some time, several threads (a lock for each part of the keys), and writing through to a database.

## Python
```python
class PolicyCache:
    POLICIES = {
        "fifo": lambda entry: entry["added"],
        "lru": lambda entry: entry["used"],
        "lfu": lambda entry: (entry["uses"], entry["used"]),
    }

    def __init__(self, capacity, policy):
        self.capacity, self.rank = capacity, self.POLICIES[policy]
        self.entries, self.time = {}, 0

    def touch(self, key):
        self.time += 1
        entry = self.entries[key]
        entry["used"] = self.time
        entry["uses"] += 1

    def put(self, key, value):
        gone = -1
        if key not in self.entries:
            if len(self.entries) == self.capacity:
                gone = self.order()[0]
                del self.entries[gone]
            self.entries[key] = {"added": self.time, "uses": 0}
        self.entries[key]["value"] = value
        self.touch(key)
        return gone

    def get(self, key):
        if key not in self.entries:
            return -1
        self.touch(key)
        return self.entries[key]["value"]

    def drop(self, key):
        return self.entries.pop(key, None) is not None

    def policy(self, policy):
        self.rank = self.POLICIES[policy]

    def order(self):
        return sorted(self.entries, key=lambda key: self.rank(self.entries[key]))
```

## Java
```java
class Entry {
    final int key, added;
    int value, used, uses = 0;

    Entry(int key, int added) {
        this.key = key;
        this.added = added;
    }
}

/** The entry that has to go first is the smallest one. */
enum Policy implements Comparator<Entry> {
    FIFO(Comparator.comparingInt(entry -> entry.added)),
    LRU(Comparator.comparingInt(entry -> entry.used)),
    LFU(Comparator.<Entry>comparingInt(entry -> entry.uses).thenComparingInt(entry -> entry.used));

    private final Comparator<Entry> order;

    Policy(Comparator<Entry> order) { this.order = order; }

    static Policy of(String name) { return valueOf(name.toUpperCase()); }

    @Override
    public int compare(Entry a, Entry b) { return order.compare(a, b); }
}

class PolicyCache {
    private final int capacity;
    private final Map<Integer, Entry> entries = new HashMap<>();
    private TreeSet<Entry> sorted;
    private int time = 0;

    public PolicyCache(int capacity, String policy) {
        this.capacity = capacity;
        sorted = new TreeSet<>(Policy.of(policy));
    }

    /** An entry has to leave the tree before anything changes by which it is sorted. */
    private void touch(Entry entry) {
        sorted.remove(entry);
        entry.used = ++time;
        entry.uses++;
        sorted.add(entry);
    }

    public int put(int key, int value) {
        int gone = -1;
        if (!entries.containsKey(key)) {
            if (entries.size() == capacity) {
                gone = sorted.first().key;
                drop(gone);
            }
            entries.put(key, new Entry(key, ++time));
        }
        entries.get(key).value = value;
        touch(entries.get(key));
        return gone;
    }

    public int get(int key) {
        Entry entry = entries.get(key);
        if (entry == null) return -1;
        touch(entry);
        return entry.value;
    }

    public boolean drop(int key) {
        Entry entry = entries.remove(key);
        return entry != null && sorted.remove(entry);
    }

    public void policy(String policy) {
        sorted = new TreeSet<>(Policy.of(policy));
        sorted.addAll(entries.values());
    }

    public int[] order() { return sorted.stream().mapToInt(entry -> entry.key).toArray(); }
}
```

## Tests
```js
const POLICIES = ['fifo', 'lru', 'lfu'];
return [[1, 'lru', 20], [3, 'fifo', 60], [5, 'lfu', 200], [20, 'lru', 500], [60, 'lfu', 900]].map(([capacity, policy, count]) => {
    const key = () => r.int(0, Math.ceil(capacity * 1.6));
    return [[capacity, policy], callsOf(r, count, [[5, () => `put ${key()} ${r.int(0, 999)}`], [6, () => `get ${key()}`], [1, () => `drop ${key()}`], [1, () => `policy ${r.pick(POLICIES)}`], [1, () => 'order']])];
});
```
=====
# Scheduler for Jobs
hard | Topological Sort, Simulation
class JobScheduler(int workers)
add(string job, int priority, int minutes, string[] after) bool
run(int until) string[]
cancel(string job) string[]
state(string job) string

A scheduler has some workers, and each of them can do one job at a time. The time is 0 at first.

- `add(job, priority, minutes, after)`: a job that takes `minutes`, and can only start once all jobs in `after` are done. For a job that doesn't have to wait, it is `[none]`. Return `false`, and add nothing, if the job was there before, or if one of `after` is unknown or cancelled.
- `run(until)`: the time goes on to `until`. Return what happened, such as `5:start:build` and `9:end:build`. This includes what happens exactly at `until`. At each time, first all jobs end that are finished, in the order of their names. Then jobs start, as long as there is a free worker and a job that can start: the one with the highest priority, and of several, the one that was added first.
- `cancel(job)`: cancels a job that hasn't started, and all jobs that wait for it, directly or through others. Return their names, sorted by the alphabet. If there is no such job, or if it has started, return only `no`.
- `state(job)`: `waiting`, `running`, `done`, `cancelled` or `unknown`.

`until` never goes back. It can be the same as before, which starts jobs that were added in the meantime.

## Sample
[2]
add build 1 5 [none]
add lint 5 2 [none]
add test 1 4 [build]
add deploy 9 1 [test,lint]
add docs 2 3 [none]
run 4
state build
cancel docs
cancel test
state deploy
run 20
add late 1 1 [deploy]
add late 1 1 [build]
run 20
run 21

## Checklist
- A job has one state, and it is clear which changes are possible
- The time jumps from one event to the next, and isn't counted minute by minute
- A job knows how many others it still waits for, so that nobody searches all jobs again
- Which job starts next is decided in one place
- There can be no circle of jobs that wait for each other, and it is clear why
- Workers that do the work for real could be added without changing the rules

## Design
```mermaid
stateDiagram-v2
    [*] --> Waiting: add
    Waiting --> Running: all before it are done, and a worker is free
    Running --> Done: time is over
    Waiting --> Cancelled: cancel
```

```mermaid
classDiagram
    class JobScheduler {
        -Queue~Job~ ready
        -Queue~Job~ running
        +run(until) List
    }
    class Job {
        +priority
        +minutes
        -int open
        -List~Job~ next
        -State state
    }
    JobScheduler "1" *-- "*" Job
    Job --> Job : next
```

- **Two heaps.** One has the jobs that can start, by priority. The other has those that run, by their end. The next event is always the top of the second one.
- **No circles:** a job can only wait for jobs that were added before, so the graph has no cycle from the start. If all jobs came at once, you would need a topological sort to check this.
- **Questions that often follow:** jobs that fail and are tried again, jobs that come back every night, and a scheduler that survives a restart (store the jobs, and who took them until when).

## Python
```python
import heapq


class Job:
    def __init__(self, name, priority, minutes, number):
        self.name, self.minutes, self.rank = name, minutes, (-priority, number)
        self.state, self.open, self.next = "waiting", 0, []


class JobScheduler:
    def __init__(self, workers):
        self.free, self.time = workers, 0
        self.jobs, self.ready, self.running = {}, [], []

    def add(self, name, priority, minutes, after):
        before = [] if after == ["none"] else [self.jobs.get(other) for other in after]
        if name in self.jobs or any(job is None or job.state == "cancelled" for job in before):
            return False
        job = self.jobs[name] = Job(name, priority, minutes, len(self.jobs))
        for other in before:
            if other.state != "done":
                other.next.append(job)
                job.open += 1
        if not job.open:
            heapq.heappush(self.ready, (job.rank, name))
        return True

    def start(self, events):
        while self.free and self.ready:
            job = self.jobs[heapq.heappop(self.ready)[1]]
            if job.state != "waiting":
                continue
            job.state = "running"
            self.free -= 1
            heapq.heappush(self.running, (self.time + job.minutes, job.name))
            events.append(f"{self.time}:start:{job.name}")

    def run(self, until):
        events = []
        self.start(events)
        while self.running and self.running[0][0] <= until:
            self.time = self.running[0][0]
            while self.running and self.running[0][0] == self.time:
                job = self.jobs[heapq.heappop(self.running)[1]]
                job.state = "done"
                self.free += 1
                events.append(f"{self.time}:end:{job.name}")
                for other in job.next:
                    other.open -= 1
                    if not other.open and other.state == "waiting":
                        heapq.heappush(self.ready, (other.rank, other.name))
            self.start(events)
        self.time = until
        return events

    def cancel(self, name):
        if self.state(name) != "waiting":
            return ["no"]
        gone, stack = [], [self.jobs[name]]
        while stack:
            job = stack.pop()
            if job.state == "waiting":
                job.state = "cancelled"
                gone.append(job.name)
                stack += job.next
        return sorted(gone)

    def state(self, name):
        return self.jobs[name].state if name in self.jobs else "unknown"
```

## Java
```java
class Job {
    enum State { WAITING, RUNNING, DONE, CANCELLED }

    final String name;
    final int priority, minutes, number;
    State state = State.WAITING;
    /** How many jobs it still waits for. */
    int open = 0, end;
    final List<Job> next = new ArrayList<>();

    Job(String name, int priority, int minutes, int number) {
        this.name = name;
        this.priority = priority;
        this.minutes = minutes;
        this.number = number;
    }

    boolean isWaiting() { return state == State.WAITING; }
}

class JobScheduler {
    private final Map<String, Job> jobs = new HashMap<>();
    private final TreeSet<Job> ready = new TreeSet<>(Comparator.<Job>comparingInt(job -> -job.priority).thenComparingInt(job -> job.number));
    private final PriorityQueue<Job> running = new PriorityQueue<>(Comparator.<Job>comparingInt(job -> job.end).thenComparing(job -> job.name));
    private final int workers;
    private int time = 0;

    public JobScheduler(int workers) { this.workers = workers; }

    public boolean add(String name, int priority, int minutes, String[] after) {
        List<String> before = after[0].equals("none") ? List.of() : List.of(after);
        if (jobs.containsKey(name) || before.stream().anyMatch(other -> !jobs.containsKey(other) || jobs.get(other).state == Job.State.CANCELLED)) return false;
        Job job = new Job(name, priority, minutes, jobs.size());
        jobs.put(name, job);
        for (String other : before) {
            if (jobs.get(other).state == Job.State.DONE) continue;
            jobs.get(other).next.add(job);
            job.open++;
        }
        if (job.open == 0) ready.add(job);
        return true;
    }

    public String[] run(int until) {
        List<String> events = new ArrayList<>();
        start(events);
        while (!running.isEmpty() && running.peek().end <= until) {
            time = running.peek().end;
            while (!running.isEmpty() && running.peek().end == time) finish(running.poll(), events);
            start(events);
        }
        time = until;
        return events.toArray(new String[0]);
    }

    private void start(List<String> events) {
        while (running.size() < workers && !ready.isEmpty()) {
            Job job = ready.pollFirst();
            job.state = Job.State.RUNNING;
            job.end = time + job.minutes;
            running.add(job);
            events.add(time + ":start:" + job.name);
        }
    }

    private void finish(Job job, List<String> events) {
        job.state = Job.State.DONE;
        events.add(time + ":end:" + job.name);
        for (Job other : job.next)
            if (--other.open == 0 && other.isWaiting()) ready.add(other);
    }

    public String[] cancel(String name) {
        Job job = jobs.get(name);
        if (job == null || !job.isWaiting()) return new String[] {"no"};
        TreeSet<String> gone = new TreeSet<>();
        cancel(job, gone);
        return gone.toArray(new String[0]);
    }

    private void cancel(Job job, Set<String> gone) {
        if (!job.isWaiting()) return;
        job.state = Job.State.CANCELLED;
        ready.remove(job);
        gone.add(job.name);
        job.next.forEach(other -> cancel(other, gone));
    }

    public String state(String name) { return jobs.containsKey(name) ? jobs.get(name).state.name().toLowerCase() : "unknown"; }
}
```

## Tests
```js
return [[1, 30], [2, 100], [4, 400], [8, 800]].map(([workers, count]) => {
    let id = 0, now = 0;
    const recent = () => `j${r.int(Math.max(1, id - 12), id + (r.chance(0.05) ? 1 : 0))}`;
    return [[workers], [...callsOf(r, count, [
        [6, () => {
            const after = id === 0 || r.chance(0.35) ? ['none'] : [...new Set(r.many(r.int(1, 3), recent))];
            return `add j${r.chance(0.04) && id > 0 ? id : ++id} ${r.int(1, 5)} ${r.int(1, 9)} [${after}]`;
        }],
        [3, () => `run ${now += r.int(0, Math.ceil(18 / workers))}`], [1, () => id > 0 ? `cancel ${recent()}` : null], [2, () => id > 0 ? `state ${recent()}` : null]
    ]), `run ${now + 200}`]];
});
```
=====
# Message Broker
medium | Observer, Queue
class MessageBroker()
send(string topic, string text) int
read(string group, string topic, int count) string[]
move(string group, string topic, int number) bool
waiting(string group, string topic) int
trim(string topic, int keep) int

Programs send messages to topics, and others read them. Messages aren't gone once they are read: each topic is a log that only gets longer, and each group of readers remembers how far it has come. So several groups can read the same messages, each at its own speed.

- `send(topic, text)`: adds a message at the end. Return its number: 0 for the first one of a topic, then 1, and so on. A topic exists as soon as somebody sends to it.
- `read(group, topic, count)`: the next messages for this group, at most `count`. After that, the group is behind the last of them. A group begins with the oldest message.
- `move(group, topic, number)`: the next message for this group is the one with this number. It can also be the number that the next message will get. Return `false`, and change nothing, if there is no such message any more or yet, or no such topic.
- `waiting(group, topic)`: how many messages the group hasn't read. It is `0` for an unknown topic.
- `trim(topic, keep)`: removes the oldest messages, so that at most `keep` are left. Return how many were removed. The numbers of the others don't change. A group that hasn't read the removed ones goes on with the oldest that is left.

## Sample
[]
send orders a
send orders b
send orders c
read mail orders 2
waiting mail orders
waiting stats orders
read mail orders 5
trim orders 1
read stats orders 5
move stats orders 1
move mail orders 2
read mail orders 1
send orders d
move stats orders 4
waiting stats orders
waiting stats payments

## Checklist
- The topic stores messages, and a group stores only a position
- Sending doesn't depend on how many groups there are
- Numbers never change, also when old messages are removed
- Removing old messages doesn't touch the groups: a position that is too old is corrected when it is used
- Reading and moving share the rule about what a valid position is
- It is clear what happens to a message when a reader crashes after reading it

## Design
```mermaid
classDiagram
    class MessageBroker {
        -Map~String, Topic~ topics
        +send(topic, text) int
        +read(group, topic, count) List
    }
    class Topic {
        -List~String~ messages
        -int first
        -Map~String, int~ positions
        +add(text) int
        +read(group, count) List
        +trim(keep) int
    }
    MessageBroker "1" *-- "*" Topic
```

- **A log instead of a queue for each reader.** This is how Kafka works. A message is stored once, a new group costs one number, and a group can go back and read everything again after a mistake.
- **Observer, turned around:** readers aren't called, they ask. So a slow reader slows nobody down. Somebody who wants to be called can have that on top.
- **Questions that often follow:** at least once or at most once (move the position after or before the work), several readers in a group (split the topic into partitions, one for each reader), and messages that fail again and again.

## Python
```python
class Topic:
    def __init__(self):
        self.messages, self.first, self.positions = [], 0, {}

    def end(self):
        return self.first + len(self.messages)

    def position(self, group):
        return max(self.first, self.positions.get(group, 0))


class MessageBroker:
    def __init__(self):
        self.topics = {}

    def send(self, topic, text):
        log = self.topics.setdefault(topic, Topic())
        log.messages.append(text)
        return log.end() - 1

    def read(self, group, topic, count):
        log = self.topics.get(topic)
        if not log:
            return []
        start = log.position(group)
        found = log.messages[start - log.first:][:count]
        log.positions[group] = start + len(found)
        return found

    def move(self, group, topic, number):
        log = self.topics.get(topic)
        if not log or not log.first <= number <= log.end():
            return False
        log.positions[group] = number
        return True

    def waiting(self, group, topic):
        log = self.topics.get(topic)
        return log.end() - log.position(group) if log else 0

    def trim(self, topic, keep):
        log = self.topics.get(topic)
        removed = max(0, len(log.messages) - keep) if log else 0
        if removed:
            del log.messages[:removed]
            log.first += removed
        return removed
```

## Java
```java
class Topic {
    private final List<String> messages = new ArrayList<>();
    /** The number of the oldest message that is left. */
    private int first = 0;
    private final Map<String, Integer> positions = new HashMap<>();

    private int end() { return first + messages.size(); }
    private int positionOf(String group) { return Math.max(first, positions.getOrDefault(group, 0)); }

    int add(String text) {
        messages.add(text);
        return end() - 1;
    }

    List<String> read(String group, int count) {
        int from = positionOf(group), to = Math.min(end(), from + count);
        positions.put(group, to);
        return List.copyOf(messages.subList(from - first, to - first));
    }

    boolean move(String group, int number) {
        if (number < first || number > end()) return false;
        positions.put(group, number);
        return true;
    }

    int waiting(String group) { return end() - positionOf(group); }

    int trim(int keep) {
        int removed = Math.max(0, messages.size() - keep);
        messages.subList(0, removed).clear();
        first += removed;
        return removed;
    }
}

class MessageBroker {
    private final Map<String, Topic> topics = new HashMap<>();

    public MessageBroker() {}

    private Topic find(String name) { return topics.getOrDefault(name, new Topic()); }

    public int send(String topic, String text) { return topics.computeIfAbsent(topic, name -> new Topic()).add(text); }
    public String[] read(String group, String topic, int count) { return find(topic).read(group, count).toArray(new String[0]); }
    public boolean move(String group, String topic, int number) { return topics.containsKey(topic) && topics.get(topic).move(group, number); }
    public int waiting(String group, String topic) { return find(topic).waiting(group); }
    public int trim(String topic, int keep) { return find(topic).trim(keep); }
}
```

## Tests
```js
return [[1, 2, 30], [2, 3, 120], [5, 6, 500], [10, 12, 900]].map(([topics, groups, count]) => {
    const sent = {}, topic = () => `t${r.int(1, topics + (r.chance(0.04) ? 1 : 0))}`, group = () => `g${r.int(1, groups)}`;
    return [[], callsOf(r, count, [
        [6, () => { const name = `t${r.int(1, topics)}`; sent[name] = (sent[name] ?? 0) + 1; return `send ${name} ${r.text(r.int(1, 6))}`; }], [4, () => `read ${group()} ${topic()} ${r.int(1, 6)}`],
        [1, () => { const name = topic(); return `move ${group()} ${name} ${r.int(Math.max(0, (sent[name] ?? 0) - 12), (sent[name] ?? 0) + 1)}`; }], [2, () => `waiting ${group()} ${topic()}`], [1, () => `trim ${topic()} ${r.int(0, 15)}`]
    ])];
});
```
=====
# Store With Transactions
medium | Command, Stack
class TransactionStore()
set(string key, string value) void
get(string key) string
remove(string key) bool
count(string value) int
begin() int
commit() bool
rollback() bool

Write a store for keys and values that can take changes back.

- `set(key, value)`, and `get(key)`, which returns `none` if there is no such key.
- `remove(key)`: return whether the key was there.
- `count(value)`: how many keys have this value.
- `begin()`: begins a transaction. There can be one inside another. Return how many are open now.
- `commit()`: ends the transaction that began last, and keeps its changes. If it was inside another one, they now belong to that one, and can still be taken back with it. Return `false` if no transaction is open.
- `rollback()`: ends the transaction that began last, and takes all its changes back. Return `false` if no transaction is open.

What is changed in a transaction can be seen at once by `get` and `count`.

## Sample
[]
set a x
begin
set a y
set b y
count y
begin
remove a
get a
commit
get a
count y
rollback
get a
count x
get b
commit

## Checklist
- A transaction stores what changed, and not a copy of the whole store
- `count` doesn't go through all keys
- There is one method that changes a value and keeps the count right, and all others use it
- `commit` of an inner transaction gives its changes to the outer one
- That a key wasn't there before is stored, too, and isn't mixed up with a value
- The outermost `commit` leaves nothing behind in memory

## Design
```mermaid
classDiagram
    class TransactionStore {
        -Map~String, String~ values
        -Map~String, int~ counts
        -Stack~Transaction~ open
        +set(key, value)
        +commit() bool
        +rollback() bool
    }
    class Transaction {
        -Map~String, String?~ before
        +remember(key, value)
        +undo(store)
    }
    TransactionStore "1" *-- "*" Transaction
```

- **Write at once, and remember how it was.** Each transaction knows the old value of every key that it changed first. `rollback` writes these back. Databases call this an undo log.
- **The other way** is to collect the new values, and write them on `commit`. Then `rollback` is free, but every `get` has to look through all open transactions.
- **`commit` inside another transaction** hands over the old values, but only for keys that the outer one doesn't know yet: its own are older.
- **Questions that often follow:** several users at the same time (who sees what: isolation), and what is left after a crash (a log on disk, written before the change).

## Python
```python
from collections import Counter


class TransactionStore:
    def __init__(self):
        self.values, self.counts, self.open = {}, Counter(), []

    def write(self, key, value):
        """None removes the key. Returns what was there before."""
        before = self.values.pop(key, None)
        if before is not None:
            self.counts[before] -= 1
        if value is not None:
            self.values[key] = value
            self.counts[value] += 1
        return before

    def change(self, key, value):
        before = self.write(key, value)
        if self.open:
            self.open[-1].setdefault(key, before)
        return before

    def set(self, key, value):
        self.change(key, value)

    def get(self, key):
        return self.values.get(key, "none")

    def remove(self, key):
        return self.change(key, None) is not None

    def count(self, value):
        return self.counts[value]

    def begin(self):
        self.open.append({})
        return len(self.open)

    def commit(self):
        if not self.open:
            return False
        done = self.open.pop()
        if self.open:
            self.open[-1] = {**done, **self.open[-1]}
        return True

    def rollback(self):
        if not self.open:
            return False
        for key, before in self.open.pop().items():
            self.write(key, before)
        return True
```

## Java
```java
/** What the keys that it changed had before. Empty for those that weren't there. */
class Transaction {
    final Map<String, Optional<String>> before = new HashMap<>();

    /** Only the first change of a key counts. */
    void remember(String key, Optional<String> value) { before.putIfAbsent(key, value); }
}

class TransactionStore {
    private final Map<String, String> values = new HashMap<>();
    private final Map<String, Integer> counts = new HashMap<>();
    private final Deque<Transaction> open = new ArrayDeque<>();

    public TransactionStore() {}

    /** The one place where something changes. Returns what was there before. */
    private Optional<String> write(String key, Optional<String> value) {
        Optional<String> before = Optional.ofNullable(values.remove(key));
        before.ifPresent(old -> counts.merge(old, -1, Integer::sum));
        value.ifPresent(now -> {
            values.put(key, now);
            counts.merge(now, 1, Integer::sum);
        });
        return before;
    }

    private Optional<String> change(String key, Optional<String> value) {
        Optional<String> before = write(key, value);
        if (!open.isEmpty()) open.peek().remember(key, before);
        return before;
    }

    public void set(String key, String value) { change(key, Optional.of(value)); }
    public String get(String key) { return values.getOrDefault(key, "none"); }
    public boolean remove(String key) { return change(key, Optional.empty()).isPresent(); }
    public int count(String value) { return counts.getOrDefault(value, 0); }

    public int begin() {
        open.push(new Transaction());
        return open.size();
    }

    public boolean commit() {
        if (open.isEmpty()) return false;
        Transaction done = open.pop();
        if (!open.isEmpty()) done.before.forEach(open.peek()::remember);
        return true;
    }

    public boolean rollback() {
        if (open.isEmpty()) return false;
        open.pop().before.forEach(this::write);
        return true;
    }
}
```

## Tests
```js
return [[3, 2, 40], [6, 4, 150], [15, 8, 500], [60, 20, 900]].map(([keys, values, count]) => {
    const key = () => `k${r.int(1, keys)}`, value = () => `v${r.int(1, values)}`;
    return [[], callsOf(r, count, [[6, () => `set ${key()} ${value()}`], [3, () => `get ${key()}`], [2, () => `remove ${key()}`], [2, () => `count ${value()}`], [2, () => 'begin'], [1, () => 'commit'], [1, () => 'rollback']])];
});
```
=====
# Shell Over a File System
medium | Composite, Tree
class FileShell()
cd(string path) string
mkdir(string path) bool
write(string path, string text) int
read(string path) string
list(string path) string[]
size(string path) int
remove(string path) bool

Write the file system of a small shell. At first, there is only the folder `/`, and you are in it.

A path that begins with `/` starts there, and any other one where you are. Its parts are separated by `/`. The part `.` is the same folder, and `..` the one above. Above `/` is `/` itself. Each part but the last one has to be a folder that exists, also before a `..`.

- `cd(path)`: goes into a folder. Return the whole path of where you are after that. If there is no such folder, you stay where you are.
- `mkdir(path)`: makes one folder. Return `false` if there is something with this name already, or if the folder in which it should be doesn't exist.
- `write(path, text)`: adds the text to the end of a file, and makes the file if it doesn't exist. Return how long it is now, or `-1` if that isn't possible because the path is a folder or its folder doesn't exist.
- `read(path)`: the text of a file, or `none`.
- `list(path)`: the names in a folder, sorted by the alphabet, and for a folder with `/` at the end. For a file, it is only its name. It is empty if there is nothing with this path.
- `size(path)`: the length of a file, or of all files in a folder and in all folders inside it. It is `-1` if there is nothing with this path.
- `remove(path)`: removes a file, or a folder with everything in it. Return `false` if there is no such thing, or if it is `/`, the folder where you are, or one that this is in.

For `mkdir` and `write`, the last part is always a name, and not `.` or `..`.

## Sample
[]
mkdir /home
mkdir /home/ann/docs
mkdir home/ann
cd home/ann
write a.txt hello
write a.txt you
mkdir docs
write docs/b.txt hi
list .
size /home
read ../ann/a.txt
cd docs/../../..
list home
cd home/ann/docs
remove ../../ann
remove ../a.txt
size /

## Checklist
- Files and folders have a common type, and `size` works without asking which one it is
- A path is turned into a node in one method, which all others use
- Where you are is a node, and not a text that has to be split again each time
- "Nothing there" is handled in the same way everywhere
- Whether a folder can be removed follows from the tree, and not from comparing the beginnings of paths
- Links or rights could be added to the nodes without changing how paths work

## Design
```mermaid
classDiagram
    class FileShell {
        -Folder root
        -Folder current
        -find(path) Optional~Node~
    }
    class Node {
        <<abstract>>
        +name
        +Folder parent
        +size() int
    }
    class TextFile {
        -text
    }
    class Folder {
        -Map~String, Node~ children
    }
    FileShell --> Folder
    Node <|-- TextFile
    Node <|-- Folder
    Folder "1" o-- "*" Node
```

- **Composite:** a folder is a node that contains nodes. Its size is the sum of theirs, and nobody has to know how deep the tree is.
- **Each node knows its parent.** That gives `..`, the whole path of a folder, and the check whether you are inside what should be removed.
- **Questions that often follow:** searching by name or size (a method that takes a condition), sizes of large trees (store the sum in each folder, and pass changes up), and links (then the tree becomes a graph).

## Python
```python
class Node:
    def __init__(self, name, parent, is_folder):
        self.name, self.parent = name, parent or self
        self.text, self.children = "", {} if is_folder else None

    def size(self):
        return len(self.text) if self.children is None else sum(child.size() for child in self.children.values())


class FileShell:
    def __init__(self):
        self.root = self.here = Node("", None, True)

    def walk(self, start, parts):
        node = start
        for part in parts:
            if node is None or node.children is None:
                return None
            node = node if part == "." else node.parent if part == ".." else node.children.get(part)
        return node

    def find(self, path):
        return self.walk(self.root if path.startswith("/") else self.here, [part for part in path.split("/") if part])

    def split(self, path):
        """The folder in which the last part is, and the last part."""
        before, _, name = path.rpartition("/")
        folder = self.find(before + "/" if path.startswith("/") else before or ".")
        return (folder if folder and folder.children is not None else None), name

    def cd(self, path):
        node = self.find(path)
        if node and node.children is not None:
            self.here = node
        names, node = [], self.here
        while node is not self.root:
            names.append(node.name)
            node = node.parent
        return "/" + "/".join(reversed(names))

    def mkdir(self, path):
        folder, name = self.split(path)
        if not folder or name in folder.children:
            return False
        folder.children[name] = Node(name, folder, True)
        return True

    def write(self, path, text):
        folder, name = self.split(path)
        if not folder:
            return -1
        file = folder.children.setdefault(name, Node(name, folder, False))
        if file.children is not None:
            return -1
        file.text += text
        return len(file.text)

    def read(self, path):
        node = self.find(path)
        return node.text if node and node.children is None else "none"

    def list(self, path):
        node = self.find(path)
        if not node:
            return []
        if node.children is None:
            return [node.name]
        return [name if node.children[name].children is None else name + "/" for name in sorted(node.children)]

    def size(self, path):
        node = self.find(path)
        return node.size() if node else -1

    def remove(self, path):
        node = self.find(path)
        above = self.here
        while node and above is not node and above is not self.root:
            above = above.parent
        if not node or above is node or node is self.root:
            return False
        del node.parent.children[node.name]
        return True
```

## Java
```java
abstract class Node {
    final String name;
    final Folder parent; // none for the root

    Node(String name, Folder parent) {
        this.name = name;
        this.parent = parent;
    }

    abstract int size();
    /** What a list of its folder shows. */
    abstract String label();
}

class TextFile extends Node {
    final StringBuilder text = new StringBuilder();

    TextFile(String name, Folder parent) { super(name, parent); }

    int size() { return text.length(); }
    String label() { return name; }
}

class Folder extends Node {
    final TreeMap<String, Node> children = new TreeMap<>();

    Folder(String name, Folder parent) { super(name, parent); }

    int size() { return children.values().stream().mapToInt(Node::size).sum(); }
    String label() { return name + "/"; }
    String path() { return parent == null ? "" : parent.path() + "/" + name; }
    boolean isInside(Node other) { return this == other || (parent != null && parent.isInside(other)); }
}

class FileShell {
    private final Folder root = new Folder("", null);
    private Folder current = root;

    public FileShell() {}

    private Optional<Node> find(String path) {
        Node node = path.startsWith("/") ? root : current;
        for (String part : path.split("/")) {
            if (part.isEmpty()) continue;
            if (!(node instanceof Folder folder)) return Optional.empty();
            node = switch (part) {
                case "." -> folder;
                case ".." -> folder.parent == null ? folder : folder.parent;
                default -> folder.children.get(part);
            };
        }
        return Optional.ofNullable(node);
    }

    private Optional<Folder> findFolder(String path) { return find(path).filter(Folder.class::isInstance).map(Folder.class::cast); }
    private Optional<Folder> folderOf(String path) { return findFolder(path.contains("/") ? path.substring(0, path.lastIndexOf('/') + 1) : "."); }
    private String nameOf(String path) { return path.substring(path.lastIndexOf('/') + 1); }

    public String cd(String path) {
        findFolder(path).ifPresent(folder -> current = folder);
        return current == root ? "/" : current.path();
    }

    public boolean mkdir(String path) {
        return folderOf(path).map(folder -> folder.children.putIfAbsent(nameOf(path), new Folder(nameOf(path), folder)) == null).orElse(false);
    }

    public int write(String path, String text) {
        Optional<Node> file = folderOf(path).map(folder -> folder.children.computeIfAbsent(nameOf(path), name -> new TextFile(name, folder)));
        if (file.isEmpty() || !(file.get() instanceof TextFile found)) return -1;
        found.text.append(text);
        return found.size();
    }

    public String read(String path) { return find(path).filter(TextFile.class::isInstance).map(file -> ((TextFile) file).text.toString()).orElse("none"); }

    public String[] list(String path) {
        return find(path).map(node -> node instanceof Folder folder ? folder.children.values().stream().map(Node::label).toArray(String[]::new) : new String[] {node.name}).orElse(new String[0]);
    }

    public int size(String path) { return find(path).map(Node::size).orElse(-1); }

    public boolean remove(String path) {
        Optional<Node> node = find(path).filter(found -> found != root && !current.isInside(found));
        node.ifPresent(found -> found.parent.children.remove(found.name));
        return node.isPresent();
    }
}
```

## Tests
```js
return [[2, 2, 40], [3, 3, 150], [4, 4, 500], [6, 4, 900]].map(([folders, files, count]) => {
    const folder = () => `d${r.int(1, folders)}`, file = () => `f${r.int(1, files)}`, way = last => {
        const parts = r.many(r.int(0, 3), () => r.chance(0.2) ? '..' : r.chance(0.08) ? '.' : folder());
        return `${r.chance(0.4) ? '/' : ''}${[...parts, last].join('/')}`;
    };
    const any = () => r.pick([way(folder()), way(file()), '/', '.', '..']);
    return [[], [...r.many(folders, i => `mkdir /d${i + 1}`), ...callsOf(r, count, [
        [3, () => `cd ${r.chance(0.3) ? '..' : way(folder())}`], [7, () => `mkdir ${way(r.chance(0.06) ? file() : folder())}`], [6, () => `write ${way(r.chance(0.06) ? folder() : file())} ${r.text(r.int(1, 6))}`],
        [2, () => `read ${way(file())}`], [2, () => `list ${any()}`], [2, () => `size ${any()}`], [1, () => `remove ${any()}`]
    ])]];
});
```
=====
# Text Editor With Undo
medium | Command, Stack
class UndoEditor()
type(string text) int
erase(int count) int
move(int by) int
undo() bool
redo() bool
show(int count) string[]

Write the heart of a text editor. There is a text, which is empty at first, and a cursor in it.

- `type(text)`: puts the text where the cursor is, and moves the cursor behind it. Return how long the whole text is now.
- `erase(count)`: removes up to `count` characters to the left of the cursor. Return how many it were.
- `move(by)`: moves the cursor to the right, or to the left if `by` is negative, but not past the ends. Return where it is: the number of characters to its left.
- `undo()`: takes the last step back. The text and the cursor are as they were before it. Return `false` if there is none.
- `redo()`: does the last step again that was taken back. The text and the cursor are as they were after it. Return `false` if there is none. Each `type` and each `erase` that removes something clears what could be done again.
- `show(count)`: up to `count` characters to the left and up to `count` to the right of the cursor, as two texts.

**Steps.** Each `erase` that removes something is a step. Several `type` in a row are one step together. Any other call between them except `show`, also one that changes nothing, begins a new one. Moving the cursor is no step, and doesn't clear anything.

## Sample
[]
type hello
type you
move -3
type _
show 5
undo
show 9
undo
undo
redo
show 9
redo
redo
move -2
erase 3
redo
undo
show 20

## Checklist
- Each change is an object that can do and undo itself
- A step stores what changed, and not a copy of the whole text
- Undo and redo are the same thing with two stacks, and not two separate pieces of code
- That typing is put together into one step is a decision in one place
- The text with its cursor is a class that knows nothing of undo
- Another change, such as replacing, would be one new class

## Design
```mermaid
classDiagram
    class UndoEditor {
        -Stack~Edit~ done
        -Stack~Edit~ undone
        +type(text) int
        +undo() bool
    }
    class Buffer {
        -text
        -int cursor
        +insert(at, text)
        +remove(at, count) String
    }
    class Edit {
        <<interface>>
        +apply(buffer)
        +revert(buffer)
    }
    class Insert {
        +at
        +text
    }
    class Erase {
        +at
        +text
    }
    UndoEditor *-- Buffer
    UndoEditor "1" o-- "*" Edit
    Edit <|.. Insert
    Edit <|.. Erase
```

- **Command:** every change is an object with `apply` and `revert`. Two stacks are then all that undo and redo need.
- **Memento** is the other way: store the whole text before each step. That is simpler, and fine for small things, but not for a large file.
- **Questions that often follow:** very long texts (a gap buffer, a rope or a piece table instead of one string), and several people who write at the same time.

## Python
```python
class UndoEditor:
    def __init__(self):
        self.text, self.cursor = "", 0
        self.done, self.undone = [], []  # [at, removed, added, cursor before]
        self.is_typing = False

    def replace(self, at, removed, added):
        self.text = self.text[:at] + added + self.text[at + len(removed):]
        self.cursor = at + len(added)

    def type(self, text):
        if self.is_typing:
            self.done[-1][2] += text
        else:
            self.done.append([self.cursor, "", text, self.cursor])
        self.replace(self.cursor, "", text)
        self.is_typing, self.undone = True, []
        return len(self.text)

    def erase(self, count):
        self.is_typing = False
        at = max(0, self.cursor - count)
        removed = self.text[at:self.cursor]
        if removed:
            self.done.append([at, removed, "", self.cursor])
            self.undone = []
            self.replace(at, removed, "")
        return len(removed)

    def move(self, by):
        self.is_typing = False
        self.cursor = min(len(self.text), max(0, self.cursor + by))
        return self.cursor

    def undo(self):
        self.is_typing = False
        if not self.done:
            return False
        step = self.done.pop()
        self.undone.append(step)
        at, removed, added, cursor = step
        self.replace(at, added, removed)
        self.cursor = cursor
        return True

    def redo(self):
        self.is_typing = False
        if not self.undone:
            return False
        step = self.undone.pop()
        self.done.append(step)
        self.replace(*step[:3])
        return True

    def show(self, count):
        return [self.text[max(0, self.cursor - count):self.cursor], self.text[self.cursor:self.cursor + count]]
```

## Java
```java
/** The text and its cursor, without a history. */
class Buffer {
    private final StringBuilder text = new StringBuilder();
    private int cursor = 0;

    int length() { return text.length(); }
    int cursor() { return cursor; }

    int moveTo(int position) { return cursor = Math.min(length(), Math.max(0, position)); }

    void insert(int at, String added) {
        text.insert(at, added);
        cursor = at + added.length();
    }

    void remove(int at, int count) {
        text.delete(at, at + count);
        cursor = at;
    }

    String part(int from, int to) { return text.substring(Math.max(0, from), Math.min(length(), to)); }
}

interface Edit {
    void apply(Buffer buffer);
    void revert(Buffer buffer);
}

class Insert implements Edit {
    private final int at;
    private String text = "";

    Insert(int at) { this.at = at; }

    void add(String more) { text += more; }
    public void apply(Buffer buffer) { buffer.insert(at, text); }
    public void revert(Buffer buffer) { buffer.remove(at, text.length()); }
}

/** To the left of the cursor. */
record Erase(int at, String text) implements Edit {
    public void apply(Buffer buffer) { buffer.remove(at, text.length()); }
    public void revert(Buffer buffer) { buffer.insert(at, text); }
}

class UndoEditor {
    private final Buffer buffer = new Buffer();
    private final Deque<Edit> done = new ArrayDeque<>(), undone = new ArrayDeque<>();
    private Insert typing; // the step to which more can be added

    public UndoEditor() {}

    public int type(String text) {
        if (typing == null) {
            typing = new Insert(buffer.cursor());
            done.push(typing);
        }
        typing.add(text);
        undone.clear();
        buffer.insert(buffer.cursor(), text);
        return buffer.length();
    }

    public int erase(int count) {
        typing = null;
        String removed = buffer.part(buffer.cursor() - count, buffer.cursor());
        if (removed.isEmpty()) return 0;
        Edit edit = new Erase(buffer.cursor() - removed.length(), removed);
        edit.apply(buffer);
        done.push(edit);
        undone.clear();
        return removed.length();
    }

    public int move(int by) {
        typing = null;
        return buffer.moveTo(buffer.cursor() + by);
    }

    public boolean undo() {
        typing = null;
        if (done.isEmpty()) return false;
        undone.push(done.pop());
        undone.peek().revert(buffer);
        return true;
    }

    public boolean redo() {
        typing = null;
        if (undone.isEmpty()) return false;
        done.push(undone.pop());
        done.peek().apply(buffer);
        return true;
    }

    public String[] show(int count) { return new String[] {buffer.part(buffer.cursor() - count, buffer.cursor()), buffer.part(buffer.cursor(), buffer.cursor() + count)}; }
}
```

## Tests
```js
return [30, 100, 400, 900].map(count => [[], callsOf(r, count, [
    [7, () => `type ${r.text(r.int(1, 7))}`], [3, () => `erase ${r.int(0, 9)}`], [3, () => `move ${r.int(-12, 10)}`], [3, () => 'undo'], [2, () => 'redo'], [3, () => `show ${r.int(1, 15)}`]
])]);
```
=====
# Notification Service
medium | Strategy, Chain of Responsibility
class NotificationService(string[] channels, int again)
prefer(string user, string[] channels) void
quiet(string user, int start, int until) void
fail(string channel) bool
repair(string channel) bool
send(string user, string text, string kind, int time) string
tick(int time) string[]

An app tells its users what is new. It can do this over the `channels`, such as `push`, `mail` and `sms`, which are all working at first. Times are in minutes from 0 on, and a day has 1440 of them.

- `prefer(user, channels)`: the channels that the user wants, the best one first. Without this, it is all of them in the order of the constructor.
- `quiet(user, start, until)`: the user doesn't want to be disturbed each day from the minute `start` until just before `until`. If `start` is larger than `until`, this goes over midnight. They are never the same.
- `fail(channel)` and `repair(channel)`: a channel stops working, or works again. Return whether that is a change. The channel always exists.
- `send(user, text, kind, time)`: return the first of these that is true. The kind is `urgent` or `normal`.
  - `repeated` if the user got the same text less than `again` minutes ago, or if it is waiting for this user already
  - `later` if it is a quiet time for the user and the kind is `normal`. The message now waits
  - the first channel that the user wants and that is working. The user gets the message
  - `later` if none is working. The message now waits
- `tick(time)`: tries all messages that wait, in the order in which they began to wait. Each one is sent if it isn't a quiet time for its user and a channel is working. Return those that were sent, such as `mail:ann:hello`. The others go on waiting. For a message that waits, the kind doesn't matter any more.

Times never go back.

## Sample
[["push", "mail", "sms"], 60]
prefer ann [mail,push]
quiet ann 1320 420
send ann hello normal 600
send ann hello normal 659
send ann hello urgent 660
send ann night normal 1400
send ann fire urgent 1401
fail mail
send ann water urgent 1402
fail push
send ann air urgent 1403
send bob air normal 1403
repair mail
tick 1800
tick 1860
send ann night normal 1900

## Checklist
- A channel is an interface with one method to send, and a new one changes no other code
- What a user wants is its own class, which knows whether it is a quiet time
- The reasons not to send are checks in a row, and another one could be put between them
- `send` and `tick` send in the same way, with the same code
- Quiet times over midnight are one condition in one place
- A message that can't be sent is never lost

## Design
```mermaid
classDiagram
    class NotificationService {
        -List~Message~ waiting
        +send(user, text, kind, time) String
        +tick(time) List
    }
    class Preferences {
        +channels
        -quietFrom
        -quietUntil
        +isQuiet(time) bool
    }
    class Channel {
        <<interface>>
        +isWorking() bool
        +send(user, text)
    }
    class Push
    class Mail
    class Sms
    NotificationService --> Preferences : one for each user
    NotificationService "1" o-- "*" Channel
    Channel <|.. Push
    Channel <|.. Mail
    Channel <|.. Sms
```

- **The first channel that works gets the message.** That is a chain of responsibility. Which ones are in it, and in which order, is up to the user.
- **Channels are behind an interface**, because each provider has its own way to send. An adapter for each of them hides this.
- **Questions that often follow:** millions of messages at once (a queue for each channel, so that a slow provider only slows itself), trying again with longer and longer breaks, and how to make sure that nobody gets a message twice.

## Python
```python
class NotificationService:
    DAY = 1440

    def __init__(self, channels, again):
        self.channels, self.again, self.broken = channels, again, set()
        self.wanted, self.hours = {}, {}
        self.sent, self.waiting = {}, {}  # (user, text): time, and (user, text) in their order

    def prefer(self, user, channels):
        self.wanted[user] = channels

    def quiet(self, user, start, end):
        self.hours[user] = (start, end)

    def fail(self, channel):
        changes = channel not in self.broken
        self.broken.add(channel)
        return changes

    def repair(self, channel):
        changes = channel in self.broken
        self.broken.discard(channel)
        return changes

    def is_quiet(self, user, time):
        if user not in self.hours:
            return False
        start, end = self.hours[user]
        return (time - start) % self.DAY < (end - start) % self.DAY

    def deliver(self, user, text, time):
        channel = next((name for name in self.wanted.get(user, self.channels) if name not in self.broken), None)
        if channel:
            self.sent[user, text] = time
        return channel

    def send(self, user, text, kind, time):
        key = (user, text)
        if key in self.waiting or (key in self.sent and time - self.sent[key] < self.again):
            return "repeated"
        channel = None
        if kind == "urgent" or not self.is_quiet(user, time):
            channel = self.deliver(user, text, time)
        if not channel:
            self.waiting[key] = True
        return channel or "later"

    def tick(self, time):
        lines = []
        for user, text in list(self.waiting):
            channel = None if self.is_quiet(user, time) else self.deliver(user, text, time)
            if channel:
                del self.waiting[user, text]
                lines.append(f"{channel}:{user}:{text}")
        return lines
```

## Java
```java
/** In a real service, each one has its own class that talks to a provider. */
class Channel {
    final String name;
    private boolean isWorking = true;

    Channel(String name) { this.name = name; }

    boolean isWorking() { return isWorking; }

    /** Returns whether this is a change. */
    boolean setWorking(boolean now) {
        boolean changes = isWorking != now;
        isWorking = now;
        return changes;
    }
}

class Preferences {
    private static final int DAY = 1440;
    List<Channel> channels;
    private int quietFrom = 0, quietUntil = 0;

    Preferences(List<Channel> channels) { this.channels = channels; }

    void setQuiet(int from, int until) {
        quietFrom = from;
        quietUntil = until;
    }

    boolean isQuiet(int time) {
        int minute = time % DAY;
        if (quietFrom <= quietUntil) return minute >= quietFrom && minute < quietUntil;
        return minute >= quietFrom || minute < quietUntil;
    }
}

record Message(String user, String text) {}

class NotificationService {
    private final Map<String, Channel> channels = new LinkedHashMap<>();
    private final Map<String, Preferences> users = new HashMap<>();
    private final Map<Message, Integer> sent = new HashMap<>();
    private final Set<Message> waiting = new LinkedHashSet<>();
    private final int again;

    public NotificationService(String[] channels, int again) {
        for (String name : channels) this.channels.put(name, new Channel(name));
        this.again = again;
    }

    private Preferences preferencesOf(String user) { return users.computeIfAbsent(user, name -> new Preferences(List.copyOf(channels.values()))); }

    public void prefer(String user, String[] names) { preferencesOf(user).channels = Arrays.stream(names).map(channels::get).toList(); }
    public void quiet(String user, int from, int until) { preferencesOf(user).setQuiet(from, until); }
    public boolean fail(String channel) { return channels.get(channel).setWorking(false); }
    public boolean repair(String channel) { return channels.get(channel).setWorking(true); }

    private boolean isRepeated(Message message, int time) {
        return waiting.contains(message) || (sent.containsKey(message) && time - sent.get(message) < again);
    }

    /** Over the first channel that works. */
    private Optional<Channel> deliver(Message message, int time) {
        Optional<Channel> channel = preferencesOf(message.user()).channels.stream().filter(Channel::isWorking).findFirst();
        if (channel.isPresent()) sent.put(message, time);
        return channel;
    }

    public String send(String user, String text, String kind, int time) {
        Message message = new Message(user, text);
        if (isRepeated(message, time)) return "repeated";
        boolean canDisturb = kind.equals("urgent") || !preferencesOf(user).isQuiet(time);
        Optional<Channel> channel = canDisturb ? deliver(message, time) : Optional.empty();
        if (channel.isEmpty()) waiting.add(message);
        return channel.map(found -> found.name).orElse("later");
    }

    public String[] tick(int time) {
        List<String> lines = new ArrayList<>();
        for (Message message : List.copyOf(waiting)) {
            if (preferencesOf(message.user()).isQuiet(time)) continue;
            deliver(message, time).ifPresent(channel -> {
                waiting.remove(message);
                lines.add(channel.name + ":" + message.user() + ":" + message.text());
            });
        }
        return lines.toArray(new String[0]);
    }
}
```

## Tests
```js
return [[2, 2, 40], [3, 4, 150], [4, 10, 500], [5, 25, 900]].map(([n, users, count]) => {
    const channels = ['push', 'mail', 'sms', 'chat', 'phone'].slice(0, n);
    let time = 0;
    const user = () => `u${r.int(1, users)}`, later = () => time += r.pick([0, 1, 5, 20, 60, 200]);
    return [[channels, r.int(30, 400)], callsOf(r, count, [
        [1, () => `prefer ${user()} [${r.shuffle(channels).slice(0, r.int(1, n))}]`], [1, () => `quiet ${user()} ${r.distinct(2, 0, 1439).join(' ')}`],
        [2, () => `fail ${r.pick(channels)}`], [2, () => `repair ${r.pick(channels)}`], [9, () => `send ${user()} m${r.int(1, 4)} ${r.pick(['urgent', 'normal', 'normal'])} ${later()}`], [2, () => `tick ${later()}`]
    ])];
});
```
