# Only What Has to Be Built
medium | Build Tools, Topological Sort
class BuildPlan()
needs(string target, string source) bool
file(string name, int time) void
plan(string target) string[]
run(string target, int time) int

You have changed one file, and the build takes two seconds and not two minutes, because `make` knows what depends on it. Write this part.

A name that needs something is a *target*, and is made by a program. All others are files that people write. Each name has the time of its last change. It is 0 if nobody has said anything else.

- `needs(target, source)`: the target is made from `source`, among others. Return `false`, and change nothing, if this would be a circle, or if it was said already.
- `file(name, time)`: this file was changed at this time. It can also be a target, if somebody has written into it by hand.
- `plan(target)`: which targets have to be built to get this one, in this order. A target has to be built if its time is 0, if something it needs has to be built, or if something it needs has a later time. First comes what a target needs, in the order in which `needs` was called, and then the target itself. Each one occurs once.
- `run(target, time)`: builds all of them. They all have this time now. Returns how many there were.

If the name is no target, there is nothing to build.

## Sample
[]
needs app main
needs app list
needs main main.c
needs list list.c
file main.c 5
file list.c 6
plan app
run app 10
plan app
file list.c 12
plan app
needs list.c app

## Checklist
- Each name is looked at once, also if many targets need it
- A circle is refused when it is made, and not found while building
- Asking for the plan changes nothing

## Design
It is a graph, and the order is a depth-first search that adds a name *after* everything it needs: a topological order. The same search answers whether something is out of date, as this depends only on what was looked at before.

A new edge makes a circle exactly if one can already get from the source to the target. So `needs` looks for this way first.

Times are a weak spot of `make`: after `git checkout`, all files are new, and everything is built again although nothing is different. Newer tools such as Bazel or Turborepo compare a hash of the *contents* instead, and can even take the result from a colleague's computer.

## Java
```java
class BuildPlan {
    private final Map<String, Set<String>> needs = new HashMap<>();
    private final Map<String, Integer> times = new HashMap<>();

    public boolean needs(String target, String source) {
        if (leadsTo(source, target, new HashSet<>())) return false;
        return needs.computeIfAbsent(target, name -> new LinkedHashSet<>()).add(source);
    }

    private boolean leadsTo(String from, String to, Set<String> seen) {
        if (from.equals(to)) return true;
        if (!seen.add(from)) return false;
        for (String next : needs.getOrDefault(from, Set.of())) if (leadsTo(next, to, seen)) return true;
        return false;
    }

    public void file(String name, int time) {
        times.put(name, time);
    }

    private boolean visit(String name, Map<String, Boolean> isOld, List<String> order) {
        if (!needs.containsKey(name)) return false;
        Boolean known = isOld.get(name);
        if (known != null) return known;
        int time = times.getOrDefault(name, 0);
        boolean old = time == 0;
        for (String source : needs.get(name)) {
            old |= visit(source, isOld, order);
            old |= times.getOrDefault(source, 0) > time;
        }
        isOld.put(name, old);
        if (old) order.add(name);
        return old;
    }

    public String[] plan(String target) {
        List<String> order = new ArrayList<>();
        visit(target, new HashMap<>(), order);
        return order.toArray(new String[0]);
    }

    public int run(String target, int time) {
        String[] order = plan(target);
        for (String name : order) times.put(name, time);
        return order.length;
    }
}
```

## Python
```python
class BuildPlan:
    def __init__(self):
        self.sources, self.times = {}, {}

    def below(self, name):
        found, waiting = [], [name]
        while waiting:
            at = waiting.pop()
            if at not in found:
                found.append(at)
                waiting += self.sources.get(at, [])
        return found

    def needs(self, target, source):
        if target in self.below(source) or source in self.sources.get(target, []):
            return False
        self.sources.setdefault(target, []).append(source)
        return True

    def file(self, name, time):
        self.times[name] = time

    def order(self, name, done):
        for source in self.sources.get(name, []):
            if source not in done:
                self.order(source, done)
        done.append(name)
        return done

    def plan(self, target):
        old = []
        for name in self.order(target, []):
            time = self.times.get(name, 0)
            sources = self.sources.get(name)
            if sources and (not time or any(source in old or self.times.get(source, 0) > time for source in sources)):
                old.append(name)
        return old

    def run(self, target, time):
        names = self.plan(target)
        self.times.update(dict.fromkeys(names, time))
        return len(names)
```

## Tests
```js
return [[6, 30], [15, 120], [30, 300]].map(([size, count]) => {
    let time = 1;
    const name = (from = 0) => `t${Math.min(size - 1, from + Math.floor(r.next() ** 2 * (size - from)))}`;
    const need = () => { const at = r.int(0, size - 2); return `needs t${at} ${r.chance(0.1) ? name() : name(at + 1)}`; };
    return [[], [...r.many(size * 2, need), ...callsOf(r, count, [[1, need], [4, () => `file ${name()} ${time += r.int(0, 2)}`], [4, () => `plan ${name()}`], [3, () => `run ${name()} ${time += r.int(0, 2)}`]])]];
});
```
=====
# Which Version Fits?
medium | Versions, Sorting
class Registry()
publish(string version) bool
yank(string version) bool
best(string rule) string
bump(string kind) string

`^1.4.2` is in every project, and few can say what it allows. Write the part of a registry for packages that decides which version is installed.

A version has three numbers, as `major.minor.patch`. They are compared as numbers, so `1.10.0` is newer than `1.9.0`.

- `publish(version)`: there is a new version. Return `false` if it was published before, even if it was taken back.
- `yank(version)`: takes it back, so nobody gets it any more. Return `false` if it isn't there or was taken back already.
- `best(rule)`: the highest version that fits and wasn't taken back, or `none`. A rule is one of these:
  - `1.4.2`: exactly this one.
  - `~1.4.2`: this one or a later patch: `1.4.x`.
  - `^1.4.2`: this one or later ones without changing the first number that isn't 0: `1.x.x`. So `^0.3.1` allows `0.3.x`, and `^0.0.5` only `0.0.5`.
  - `*`: all.
- `bump(kind)`: which number the next version should have: the highest one that was ever published, with one more for `major`, `minor` or `patch`. All numbers after it become 0. Without any versions, count from `0.0.0`. This publishes nothing.

## Sample
[]
publish 1.4.2
publish 1.10.0
publish 1.9.3
publish 2.0.0
best ^1.4.2
best ~1.4.2
yank 1.10.0
best ^1.4.2
best ^0.3.1
bump minor

## Checklist
- Versions are compared as numbers, and not as texts
- A number is never given twice, also after a version was taken back
- The rules for 0.x are written down in one place

## Design
Turn a version into three numbers once, when it comes in, and compare only those. `"1.10.0" < "1.9.0"` as a text is the classic mistake.

Each range is a lowest version, which is included, and a highest, which isn't: `^1.4.2` is `1.4.2` to `2.0.0`. Then there is only one comparison for all kinds, and a new one such as `>=1.2 <3` needs only a new pair.

The numbers are a promise: *patch* repairs, *minor* adds, *major* breaks something. Nobody checks whether it's kept. That's why there are lock files: they write down which version was really installed, so that it's the same one tomorrow and on the server. And a published version never changes: whoever needs a repair publishes a new one.

## Java
```java
class Registry {
    private record Version(int major, int minor, int patch) implements Comparable<Version> {
        static Version of(String text) {
            String[] parts = text.split("\\.");
            return new Version(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]), Integer.parseInt(parts[2]));
        }

        Version next(String kind) {
            return switch (kind) {
                case "major" -> new Version(major + 1, 0, 0);
                case "minor" -> new Version(major, minor + 1, 0);
                default -> new Version(major, minor, patch + 1);
            };
        }

        public int compareTo(Version other) {
            return Comparator.comparingInt(Version::major).thenComparingInt(Version::minor).thenComparingInt(Version::patch).compare(this, other);
        }

        public String toString() { return major + "." + minor + "." + patch; }
    }

    private final TreeSet<Version> published = new TreeSet<>();
    private final TreeSet<Version> usable = new TreeSet<>();

    public boolean publish(String text) {
        Version version = Version.of(text);
        if (!published.add(version)) return false;
        return usable.add(version);
    }

    public boolean yank(String version) {
        return usable.remove(Version.of(version));
    }

    public String best(String rule) {
        if (rule.equals("*")) return usable.isEmpty() ? "none" : usable.last().toString();
        char kind = rule.charAt(0);
        Version low = Version.of(kind == '~' || kind == '^' ? rule.substring(1) : rule);
        Version end = low.next(kind == '~' ? "minor" : kind != '^' || low.major() == 0 && low.minor() == 0 ? "patch" : low.major() == 0 ? "minor" : "major");
        Version found = usable.lower(end);
        return found == null || found.compareTo(low) < 0 ? "none" : found.toString();
    }

    public String bump(String kind) {
        return (published.isEmpty() ? new Version(0, 0, 0) : published.last()).next(kind).toString();
    }
}
```

## Python
```python
class Registry:
    def __init__(self):
        self.usable = {}

    def read(self, text):
        return tuple(int(part) for part in text.split('.'))

    def publish(self, version):
        if self.read(version) in self.usable:
            return False
        self.usable[self.read(version)] = True
        return True

    def yank(self, version):
        was = self.usable.get(self.read(version), False)
        if was:
            self.usable[self.read(version)] = False
        return was

    def best(self, rule):
        def fits(version):
            if rule == '*':
                return True
            wanted = self.read(rule.lstrip('^~'))
            if rule[0] == '~':
                same = 2
            elif rule[0] == '^':
                same = next((i + 1 for i, number in enumerate(wanted) if number), 3)
            else:
                same = 3
            return version[:same] == wanted[:same] and version >= wanted

        found = [version for version, usable in self.usable.items() if usable and fits(version)]
        return '.'.join(map(str, max(found))) if found else 'none'

    def bump(self, kind):
        major, minor, patch = max(self.usable, default=(0, 0, 0))
        if kind == 'major':
            return f'{major + 1}.0.0'
        if kind == 'minor':
            return f'{major}.{minor + 1}.0'
        return f'{major}.{minor}.{patch + 1}'
```

## Tests
```js
return [[20, 2], [100, 4], [300, 12]].map(([count, high]) => {
    const version = () => [r.chance(0.5) ? 0 : r.int(0, high), r.chance(0.4) ? 0 : r.int(0, high), r.int(0, high)].join('.');
    const range = () => r.chance(0.05) ? '*' : `${r.pick(['', '~', '^', '^', '^'])}${version()}`;
    return [[], ['best *', 'bump patch', ...callsOf(r, count, [[5, () => `publish ${version()}`], [2, () => `yank ${version()}`], [5, () => `best ${range()}`], [1, () => `bump ${r.pick(['major', 'minor', 'patch'])}`]])]];
});
```
=====
# One Error, a Thousand Times
easy | Debugging, Hash Table, Logs
class ErrorGroups()
report(string message) int
top(int count) string[]
resolve(string message) bool
isOpen(string message) bool
reopened() int

There were 40,000 errors tonight. But it's only three, as `order-1841-not-found` and `order-1842-not-found` are the same one. Write the part of an error tracker that sees this.

Two messages belong to the same group if they are equal after each run of digits was replaced by one `#`. So both from above are `order-#-not-found`.

- `report(message)`: this error has happened. Returns how often its group has happened up to now.
- `top(count)`: the `count` groups that have happened most, with `#`. If two have happened equally often, the one that came first is first. Resolved ones are left out.
- `resolve(message)`: somebody has repaired it. Return `false` if there is no such group, or if it's resolved already.
- `isOpen(message)`: whether the group of this message exists and isn't resolved.
- `reopened()`: how often a resolved group has happened again. The first error after `resolve` counts, and opens the group again. Its number goes on, and doesn't begin at 1.

## Sample
[]
report order-1841-not-found
report order-1842-not-found
report timeout-after-30s
top 5
resolve order-7-not-found
top 5
report order-9-not-found
reopened
isOpen order-1-not-found

## Checklist
- Each message becomes the name of its group in one place
- An error that comes back after the repair is noticed
- Knows what happens with too many groups

## Design
A table from the name of the group to its number and state is enough. For `top`, sort the open groups: there are few of them, even with millions of errors.

What belongs together is the difficult question. Real tools look at the *stack trace*, as the same message can come from two places, and a name or an address in the text has no digits. If too much is put together, a new error hides behind an old one. With too little, everybody gets a thousand mails.

"It's back" is the most valuable message of such a tool: either the repair was wrong, or nobody has written a test for it.

## Java
```java
class ErrorGroups {
    private static class Group {
        final String name;
        int count;
        boolean isOpen;

        Group(String name) { this.name = name; }
    }

    private final Map<String, Group> groups = new LinkedHashMap<>();
    private int reopened;

    private static String nameOf(String message) {
        return message.replaceAll("[0-9]+", "#");
    }

    public int report(String message) {
        Group group = groups.computeIfAbsent(nameOf(message), Group::new);
        if (group.count > 0 && !group.isOpen) reopened++;
        group.isOpen = true;
        return ++group.count;
    }

    public String[] top(int count) {
        return groups.values().stream().filter(group -> group.isOpen)
            .sorted(Comparator.comparingInt((Group group) -> -group.count)).limit(count).map(group -> group.name).toArray(String[]::new);
    }

    public boolean resolve(String message) {
        if (!isOpen(message)) return false;
        groups.get(nameOf(message)).isOpen = false;
        return true;
    }

    public boolean isOpen(String message) {
        Group group = groups.get(nameOf(message));
        return group != null && group.isOpen;
    }

    public int reopened() { return reopened; }
}
```

## Python
```python
class ErrorGroups:
    def __init__(self):
        self.counts, self.resolved, self.back = {}, set(), 0

    def name(self, message):
        name = ''
        for c in message:
            if not c.isdigit():
                name += c
            elif name[-1:] != '#':
                name += '#'
        return name

    def report(self, message):
        name = self.name(message)
        self.back += name in self.resolved
        self.resolved.discard(name)
        self.counts[name] = self.counts.get(name, 0) + 1
        return self.counts[name]

    def top(self, count):
        open_ones = [name for name in self.counts if name not in self.resolved]
        return sorted(open_ones, key=lambda name: -self.counts[name])[:count]

    def isOpen(self, message):
        return self.name(message) in self.counts.keys() - self.resolved

    def resolve(self, message):
        if self.isOpen(message):
            self.resolved.add(self.name(message))
            return True
        return False

    def reopened(self):
        return self.back
```

## Tests
```js
return [[25, 2], [120, 5], [400, 12]].map(([count, kinds]) => {
    const message = () => `${r.pick(['order', 'user', 'page'])}-${r.int(1, 9999)}-${'abcdefghijkl'[r.int(0, kinds - 1)]}${r.chance(0.3) ? r.int(1, 99) : ''}`;
    return [[], callsOf(r, count, [[6, () => `report ${message()}`], [1, () => `top ${r.int(1, 6)}`], [2, () => `resolve ${message()}`], [1, () => `isOpen ${message()}`], [0.5, () => 'reopened']])];
});
```
=====
# A Stand-In That Remembers
medium | Testing, Queue
class Mock()
prepare(string call, string answer) void
call(string name) string
count(string name) int
isBefore(string first, string second) bool
unused() string[]

A test for "sends one mail after the payment" should send no mail. So it gets a stand-in for the mail service, which gives prepared answers, and remembers what it was asked. Write such a stand-in, as Mockito or Jest have it.

A call is a text such as `pay(20)`. Two calls are the same if their texts are equal.

- `prepare(call, answer)`: the next answer to this call. If there are several, they are given in this order, one for each call. The last one stays, and is given from then on. If another one is prepared after that, the next call gets the new one.
- `call(name)`: the code that is tested makes this call. Returns the answer, or `none` if nothing was ever prepared for it.
- `count(name)`: how often this call was made.
- `isBefore(first, second)`: whether both calls were made, and the first time of `first` was before the first time of `second`.
- `unused()`: the calls for which something was prepared, and that were never made, in the order in which they were prepared first.

## Sample
[]
prepare pay(20) declined
prepare pay(20) paid
prepare refund(20) ok
call pay(20)
call pay(20)
call pay(20)
call mail(ann)
count pay(20)
isBefore pay(20) mail(ann)
unused

## Checklist
- Also remembers calls that nobody has prepared
- "Was it called?" and "in which order?" can be asked afterwards
- Each test gets a new stand-in

## Design
Two things are stored, and don't belong together: what to answer, and what happened. The first is a queue for each call, whose last element stays. The second is a list of all calls, from which `count` and `isBefore` follow.

Books call this a *stub* if it only gives answers, a *spy* if it only remembers, and a *mock* if the test checks the calls. Most need less than they think: a stand-in with a real list in memory (a *fake*) survives a change of the code, while a test that checks each call breaks with it.

So use them for what is slow, costs money, or can't be undone: mails, payments, the clock. And if a test has five of them, the class that it tests probably does too much. `unused` finds the opposite: preparations nobody needs any more, which tell the reader something wrong.

## Java
```java
class Mock {
    private final Map<String, Deque<String>> answers = new LinkedHashMap<>();
    private final Set<String> staying = new HashSet<>();
    private final Map<String, Integer> counts = new HashMap<>();
    private final Map<String, Integer> firsts = new HashMap<>();

    public void prepare(String call, String answer) {
        Deque<String> queue = answers.computeIfAbsent(call, name -> new ArrayDeque<>());
        if (staying.remove(call)) queue.clear();
        queue.add(answer);
    }

    public String call(String name) {
        firsts.putIfAbsent(name, firsts.size());
        counts.merge(name, 1, Integer::sum);
        Deque<String> queue = answers.get(name);
        if (queue == null) return "none";
        if (queue.size() > 1) return queue.poll();
        staying.add(name);
        return queue.peek();
    }

    public int count(String name) { return counts.getOrDefault(name, 0); }

    public boolean isBefore(String first, String second) {
        return firsts.containsKey(first) && firsts.containsKey(second) && firsts.get(first) < firsts.get(second);
    }

    public String[] unused() {
        return answers.keySet().stream().filter(name -> count(name) == 0).toArray(String[]::new);
    }
}
```

## Python
```python
class Mock:
    def __init__(self):
        self.answers, self.given, self.calls = {}, {}, []

    def prepare(self, call, answer):
        self.answers.setdefault(call, []).append(answer)

    def call(self, name):
        self.calls.append(name)
        answers = self.answers.get(name)
        if not answers:
            return 'none'
        at = self.given.get(name, 0)
        if at < len(answers):
            self.given[name] = at + 1
        return answers[min(at, len(answers) - 1)]

    def count(self, name):
        return self.calls.count(name)

    def isBefore(self, first, second):
        if first not in self.calls or second not in self.calls:
            return False
        return self.calls.index(first) < self.calls.index(second)

    def unused(self):
        return [name for name in self.answers if name not in self.calls]
```

## Tests
```js
return [[20, 3], [80, 8], [300, 25]].map(([count, kinds]) => {
    const name = () => `${r.pick(['pay', 'mail', 'get'])}(${r.int(1, kinds)})`;
    return [[], callsOf(r, count, [[3, () => `prepare ${name()} a${r.int(1, 99)}`], [5, () => `call ${name()}`], [1, () => `count ${name()}`], [1, () => `isBefore ${name()} ${name()}`], [1, () => 'unused']])];
});
```
=====
# Red, Then Green, Nothing Changed
easy | Testing, Hash Table
class TestRuns()
record(string test, string commit, string result) void
status(string test) string
brokenSince(string test) string
flaky() string[]

"Just run it again." If a test fails and then passes with the same code, nobody believes it any more, and one day it's right and ignored. Find such tests.

- `record(test, commit, result)`: this test ran on this commit. The result is `pass` or `fail`. Runs come in their order, and the same commit can come back later.
- `status(test)`: `unknown` if it has never run, `flaky` if it has both passed and failed on one and the same commit, and otherwise `passing` or `failing` after its last run.
- `brokenSince(test)`: if its last run has failed, the commit with which the current row of failures began, and `-` otherwise. This doesn't ask whether it's flaky.
- `flaky()`: the names of all flaky tests, in the order in which they ran for the first time.

## Sample
[]
record login c1 pass
record login c2 fail
record login c3 fail
status login
brokenSince login
record upload c3 fail
record upload c3 pass
status upload
brokenSince upload
flaky

## Checklist
- Different results on different commits are normal, and not flaky
- Each run is handled at once, without going through all older ones
- The answer leads to a person or a commit, and not only to a color

## Design
For each test, remember four things: on which commits it has passed, on which it has failed, where the current row of failures began, and whether it's flaky. Everything is updated when a run comes in.

Flaky tests nearly always have one of a few causes: they wait for a fixed time instead of for an event, they depend on the order or on data of other tests, they use the real clock or chance, or there is a race condition. The last one is in the product, and not in the test. So "just run it again" can hide a mistake that users will have.

What helps: take such a test out of the ones that stop a release, with a ticket and a name next to it, and repair it within days. Retrying automatically without writing it down is the way to a hundred of them.

## Java
```java
class TestRuns {
    private static class Runs {
        final Map<String, String> results = new HashMap<>();
        boolean isFlaky;
        String brokenSince = "-";
    }

    private final Map<String, Runs> tests = new LinkedHashMap<>();

    public void record(String test, String commit, String result) {
        Runs runs = tests.computeIfAbsent(test, name -> new Runs());
        String before = runs.results.putIfAbsent(commit, result);
        if (before != null && !before.equals(result)) runs.isFlaky = true;
        if (result.equals("pass")) runs.brokenSince = "-";
        else if (runs.brokenSince.equals("-")) runs.brokenSince = commit;
    }

    public String status(String test) {
        Runs runs = tests.get(test);
        if (runs == null) return "unknown";
        if (runs.isFlaky) return "flaky";
        return runs.brokenSince.equals("-") ? "passing" : "failing";
    }

    public String brokenSince(String test) {
        return tests.containsKey(test) ? tests.get(test).brokenSince : "-";
    }

    public String[] flaky() {
        return tests.keySet().stream().filter(name -> tests.get(name).isFlaky).toArray(String[]::new);
    }
}
```

## Python
```python
class TestRuns:
    def __init__(self):
        self.runs = {}

    def record(self, test, commit, result):
        self.runs.setdefault(test, []).append((commit, result))

    def status(self, test):
        if test not in self.runs:
            return 'unknown'
        runs = set(self.runs[test])
        if len({commit for commit, _ in runs}) < len(runs):
            return 'flaky'
        return self.runs[test][-1][1] + 'ing' if self.runs[test][-1][1] == 'pass' else 'failing'

    def brokenSince(self, test):
        since = '-'
        for commit, result in reversed(self.runs.get(test, [])):
            if result == 'pass':
                break
            since = commit
        return since

    def flaky(self):
        return [test for test in self.runs if self.status(test) == 'flaky']
```

## Tests
```js
return [[25, 3], [100, 8], [400, 30]].map(([count, tests]) => {
    let commit = 1;
    const broken = new Set();
    const test = () => `t${r.int(1, tests)}`;
    const record = () => {
        if(r.chance(0.3)) { commit++; if(r.chance(0.5)) broken.add(test()); else if(broken.size > 0) broken.delete(r.pick([...broken])); }
        const name = test();
        const fails = broken.has(name) !== (Number(name.slice(1)) % 4 === 0 && r.chance(0.3));
        return `record ${name} c${Math.max(1, commit - (r.chance(0.1) ? 1 : 0))} ${fails ? 'fail' : 'pass'}`;
    };
    return [[], callsOf(r, count, [[7, record], [2, () => `status ${test()}`], [2, () => `brokenSince ${test()}`], [0.5, () => 'flaky']])];
});
```
=====
# Lines Nobody Has Tested
medium | Testing, Intervals
class Coverage(int lines)
ran(int first, int last) int
changed(int first, int last) void
percent() int
isCovered(int first, int last) bool
missing() string[]

"Our coverage is 80%." Which lines are the other 20? Write the part that remembers which lines have run in the tests.

The file has the lines 1 to `lines`. All ranges include both ends.

- `ran(first, last)`: a test has run these lines. Returns how many of them had not run before.
- `changed(first, last)`: somebody has changed these lines, so they have to run again.
- `percent()`: how many percent of all lines have run, rounded down.
- `isCovered(first, last)`: whether all of these lines have run.
- `missing()`: the lines that haven't run, as ranges from the top: `4-9`, and `12` for a single line. Ranges that touch are one.

A file has up to 1,000,000 lines, as some are generated. So don't store each one for itself.

## Sample
[20]
ran 1 5
ran 4 8
ran 12 20
percent
missing
isCovered 2 8
isCovered 8 12
changed 3 3
missing

## Checklist
- Stores ranges, and not lines
- Ranges that touch or overlap become one
- Removing a part from the middle of a range leaves two

## Design
Keep the ranges that have run sorted by their beginning, and never let two of them touch. Then `missing` is what is between them, and `isCovered` has to look at only one range.

Both changes are the same step: cut the range out of everything that is there. For `changed`, this is all. For `ran`, put it in again as a whole, together with its neighbors.

Coverage says what was *run*, and not what was checked. A test without any assertion can reach 100%. So the low numbers are the useful ones: they show where nobody has looked. Better than a goal for the whole project is a look at the lines a pull request has changed. And who wants to know whether tests find mistakes changes the code on purpose, and looks whether one of them fails: *mutation testing*.

## Java
```java
class Coverage {
    private final int lines;
    private final TreeMap<Integer, Integer> ranges = new TreeMap<>();
    private int covered;

    public Coverage(int lines) { this.lines = lines; }

    public int ran(int first, int last) {
        int before = covered;
        changed(first, last);
        Map.Entry<Integer, Integer> left = ranges.floorEntry(first);
        int start = first, end = last;
        if (left != null && left.getValue() == first - 1) start = left.getKey();
        if (ranges.containsKey(last + 1)) end = ranges.remove(last + 1);
        ranges.put(start, end);
        covered += last - first + 1;
        return covered - before;
    }

    public void changed(int first, int last) {
        Map.Entry<Integer, Integer> range = ranges.floorEntry(last);
        while (range != null && range.getValue() >= first) {
            int start = range.getKey(), end = range.getValue();
            ranges.remove(start);
            covered -= Math.min(end, last) - Math.max(start, first) + 1;
            if (start < first) ranges.put(start, first - 1);
            if (end > last) ranges.put(last + 1, end);
            range = ranges.floorEntry(Math.min(last, start - 1));
        }
    }

    public int percent() { return (int) (100L * covered / lines); }

    public boolean isCovered(int first, int last) {
        Map.Entry<Integer, Integer> range = ranges.floorEntry(first);
        return range != null && range.getValue() >= last;
    }

    public String[] missing() {
        List<String> found = new ArrayList<>();
        int next = 1;
        for (Map.Entry<Integer, Integer> range : ranges.entrySet()) {
            add(found, next, range.getKey() - 1);
            next = range.getValue() + 1;
        }
        add(found, next, lines);
        return found.toArray(new String[0]);
    }

    private static void add(List<String> found, int first, int last) {
        if (first == last) found.add("" + first);
        else if (first < last) found.add(first + "-" + last);
    }
}
```

## Python
```python
class Coverage:
    def __init__(self, lines):
        self.lines = lines
        self.open = [(1, lines)]

    def count(self):
        return sum(last - first + 1 for first, last in self.open)

    def ran(self, first, last):
        before = self.count()
        left = []
        for a, b in self.open:
            left += [(x, y) for x, y in ((a, min(b, first - 1)), (max(a, last + 1), b)) if x <= y]
        self.open = left
        return before - self.count()

    def changed(self, first, last):
        touching = [(a, b) for a, b in self.open if a <= last + 1 and b >= first - 1]
        rest = [pair for pair in self.open if pair not in touching]
        touching.append((first, last))
        self.open = sorted(rest + [(min(a for a, _ in touching), max(b for _, b in touching))])

    def percent(self):
        return 100 * (self.lines - self.count()) // self.lines

    def isCovered(self, first, last):
        return not any(a <= last and b >= first for a, b in self.open)

    def missing(self):
        return [str(a) if a == b else f'{a}-{b}' for a, b in self.open]
```

## Tests
```js
return [[12, 25, 5], [200, 120, 30], [1000000, 300, 40000]].map(([lines, count, longest]) => {
    const range = () => { const first = r.int(1, lines); return `${first} ${Math.min(lines, first + r.int(0, longest))}`; };
    return [[lines], ['percent', 'missing', ...callsOf(r, count, [[5, () => `ran ${range()}`], [3, () => `changed ${range()}`], [1, () => 'percent'], [2, () => `isCovered ${range()}`], [1, () => 'missing']])]];
});
```
