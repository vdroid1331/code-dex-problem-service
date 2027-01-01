# Leaderboard With Shared Ranks
medium | Sorting, Binary Search Tree
class RankBoard()
submit(string player, int score) bool
rank(string player) int
top(int count) string[]
around(string player, int count) string[]
page(int number, int size) string[]
remove(string player) bool

A game shows its best players. Only the best score of each player counts.

**The order:** higher scores come first. Of several players with the same score, the one who reached it first is ahead. **The rank:** players with the same score share it, and the next one skips as many. So 100, 90, 90 and 80 have the ranks 1, 2, 2 and 4.

- `submit(player, score)`: a new result. Return whether it is the best one of this player so far. If it isn't higher than before, nothing changes, and the player also doesn't move behind others with the same score.
- `rank(player)`: the rank, or `-1` for an unknown player.
- `top(count)`: the first players, such as `1:ann:900`, with the rank, the name and the score.
- `around(player, count)`: the same for a player and up to `count` of those directly before and after. It is empty for an unknown player.
- `page(number, size)`: the same for a page with `size` players. The first page has the number 1.
- `remove(player)`: return whether the player was there. Whoever comes back is new.

Adapted from [machine-coding-lab](https://github.com/AdityaMalu/machine-coding-lab) (MIT license). The tests are new.

## Sample
[]
submit ann 100
submit bob 90
submit cat 90
submit dan 80
top 4
submit bob 90
submit dan 90
rank dan
submit ann 50
around cat 1
page 2 3
remove ann
top 2
rank ann

## Checklist
- The order is written once, as a comparison, and all lists use it
- An entry isn't changed while it is in a sorted set: it is taken out, changed, and put back
- The shared rank is calculated in one place, and is no number that has to be corrected everywhere
- `top`, `around` and `page` use the same method for a part of the list
- What is faster, `submit` or `rank`, was a decision and not an accident

## Design
```mermaid
classDiagram
    class RankBoard {
        -Map~String, Entry~ players
        -SortedSet~Entry~ sorted
        +submit(player, score) bool
        +top(count) List
    }
    class Entry {
        +player
        +score
        +when
        +compareTo(other) int
    }
    RankBoard "1" *-- "*" Entry
```

- **Entries that can't change** avoid the classic mistake: if the score of an object changes inside a `TreeSet`, the set can't find it any more, and the player appears twice.
- **The rank** is 1 plus the number of players with a higher score. With a tree that knows the size of its parts, or Redis with `ZCOUNT`, that takes O(log n).
- **Questions that often follow:** millions of players (a sorted set in Redis), a board for each week (a new key for each one, which expires), and friends only.

## Python
```python
import bisect


class RankBoard:
    def __init__(self):
        self.entries, self.players, self.time = [], {}, 0  # sorted by (-score, when, player)

    def submit(self, player, score):
        if player in self.players and score <= -self.players[player][0]:
            return False
        self.remove(player)
        self.time += 1
        self.players[player] = (-score, self.time, player)
        bisect.insort(self.entries, self.players[player])
        return True

    def rank(self, player):
        return bisect.bisect_left(self.entries, (self.players[player][0],)) + 1 if player in self.players else -1

    def part(self, start, end):
        return [f"{self.rank(player)}:{player}:{-score}" for score, _, player in self.entries[max(0, start):end]]

    def top(self, count):
        return self.part(0, count)

    def around(self, player, count):
        if player not in self.players:
            return []
        at = bisect.bisect_left(self.entries, self.players[player])
        return self.part(at - count, at + count + 1)

    def page(self, number, size):
        return self.part((number - 1) * size, number * size)

    def remove(self, player):
        if player not in self.players:
            return False
        self.entries.remove(self.players.pop(player))
        return True
```

## Java
```java
/** It never changes. A better score is a new entry. */
record Entry(String player, int score, int when) implements Comparable<Entry> {
    private static final Comparator<Entry> ORDER = Comparator.<Entry>comparingInt(entry -> -entry.score).thenComparingInt(entry -> entry.when);

    public int compareTo(Entry other) { return ORDER.compare(this, other); }
}

class RankBoard {
    private final Map<String, Entry> players = new HashMap<>();
    private final TreeSet<Entry> sorted = new TreeSet<>();
    private int time = 0;

    public RankBoard() {}

    public boolean submit(String player, int score) {
        if (players.containsKey(player) && players.get(player).score() >= score) return false;
        remove(player);
        players.put(player, new Entry(player, score, ++time));
        return sorted.add(players.get(player));
    }

    private int rankOf(Entry entry) { return sorted.headSet(new Entry("", entry.score(), 0)).size() + 1; }

    /** All lists are made here. */
    private String[] part(int start, int count) {
        return sorted.stream().skip(Math.max(0, start)).limit(Math.max(0, count + Math.min(0, start))).map(entry -> rankOf(entry) + ":" + entry.player() + ":" + entry.score()).toArray(String[]::new);
    }

    public int rank(String player) { return players.containsKey(player) ? rankOf(players.get(player)) : -1; }
    public String[] top(int count) { return part(0, count); }
    public String[] page(int number, int size) { return part((number - 1) * size, size); }
    public String[] around(String player, int count) { return players.containsKey(player) ? part(sorted.headSet(players.get(player)).size() - count, 2 * count + 1) : new String[0]; }

    public boolean remove(String player) {
        Entry entry = players.remove(player);
        return entry != null && sorted.remove(entry);
    }
}
```

## Tests
```js
return [[4, 10, 40], [10, 15, 150], [50, 40, 500], [150, 1000, 800]].map(([players, scores, count]) => {
    const who = () => `p${r.int(1, players)}`;
    return [[], callsOf(r, count, [
        [8, () => `submit ${who()} ${r.int(0, scores)}`], [2, () => `rank ${who()}`], [1, () => `top ${r.int(1, 12)}`], [2, () => `around ${who()} ${r.int(0, 4)}`], [1, () => `page ${r.int(1, 4)} ${r.int(1, 8)}`], [1, () => `remove ${who()}`]
    ])];
});
```
=====
# Service for Short Links
medium | Hash Table, Object-Oriented Programming
class LinkShortener()
shorten(string url, int minutes, int time) string
alias(string url, string code, int minutes, int time) bool
resolve(string code, int time) string
visits(string code) int

Write a service that makes short links for long addresses.

- `shorten(url, minutes, time)`: return a code for this address. It works for `minutes`, or forever if that is 0. If there is a link for the same address that `shorten` made and that still works, return its code again, and change nothing. Otherwise, the code is the next number, written with the digits `0-9`, `A-Z`, `a-z` in this order, and with zeros in front so that it has 6 of them. The first number is 1, which is `000001`, 61 is `00000z`, and 62 is `000010`. If this code is taken by an alias, take the next number.
- `alias(url, code, minutes, time)`: a link with a code that somebody has chosen. Return `false` if this code was ever used, also if that link is over. `shorten` never returns such a code for the same address.
- `resolve(code, time)`: the address, or `none` if there is no such link, or if it is over. A link that was made at 10 for 5 minutes works at 14, and not at 15 any more.
- `visits(code)`: how often `resolve` found an address for this code, or `-1` if the code was never used.

Times never go back.

Adapted from [machine-coding-lab](https://github.com/AdityaMalu/machine-coding-lab) (MIT license). The tests are new.

## Sample
[]
shorten https://a.io/shoes 5 0
shorten https://a.io/shoes 9 4
alias https://a.io/shoes 000002 0 4
shorten https://a.io/hats 0 4
resolve 000001 4
resolve 000001 5
shorten https://a.io/shoes 0 5
resolve 000002 900
resolve nope 900
visits 000001
visits nope
alias https://a.io/x 000001 0 901

## Checklist
- Making a code is its own class or function, and another way to do it could replace it
- A link knows itself whether it still works
- Codes that were made and codes that were chosen can never collide
- Links that are over are found out when somebody asks, and no clock is needed
- It is clear why the code isn't simply a hash of the address

## Design
```mermaid
classDiagram
    class LinkShortener {
        -Map~String, Link~ byCode
        -Map~String, String~ codesByUrl
        +shorten(url, minutes, time) String
        +resolve(code, time) String
    }
    class Link {
        +url
        -until
        -visits
        +works(time) bool
    }
    class CodeMaker {
        <<interface>>
        +next() String
    }
    class Counter
    LinkShortener "1" *-- "*" Link
    LinkShortener --> CodeMaker
    CodeMaker <|.. Counter
```

- **A counter or a random code?** A counter never collides with itself and is short, but anybody can guess the next link. Random codes can't be guessed, and need a check whether they are taken. A hash of the address is long, and a short part of it collides.
- **Several servers** can't share a counter in memory. Give each one a range of numbers, for example 1 to 1000, and the next range when it is used up.
- **Questions that often follow:** status 301 or 302 (browsers remember a 301, and then visits aren't counted any more), and how to count visits without writing to the database each time.

## Python
```python
DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"


class Link:
    def __init__(self, url, minutes, time):
        self.url, self.until, self.visits = url, time + minutes if minutes else float("inf"), 0


class LinkShortener:
    def __init__(self):
        self.links, self.codes, self.number = {}, {}, 0

    def code(self):
        self.number += 1
        left, code = self.number, ""
        while left:
            left, digit = divmod(left, 62)
            code = DIGITS[digit] + code
        return code.rjust(6, "0")

    def shorten(self, url, minutes, time):
        if url in self.codes and time < self.links[self.codes[url]].until:
            return self.codes[url]
        code = self.code()
        while code in self.links:
            code = self.code()
        self.links[code], self.codes[url] = Link(url, minutes, time), code
        return code

    def alias(self, url, code, minutes, time):
        if code in self.links:
            return False
        self.links[code] = Link(url, minutes, time)
        return True

    def resolve(self, code, time):
        link = self.links.get(code)
        if not link or time >= link.until:
            return "none"
        link.visits += 1
        return link.url

    def visits(self, code):
        return self.links[code].visits if code in self.links else -1
```

## Java
```java
class Link {
    final String url;
    private final long until;
    int visits = 0;

    Link(String url, int minutes, int time) {
        this.url = url;
        until = minutes == 0 ? Long.MAX_VALUE : time + minutes;
    }

    boolean works(int time) { return time < until; }
}

interface CodeMaker {
    String next();
}

class CountingCodes implements CodeMaker {
    private static final String DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    private int number = 0;

    public String next() {
        StringBuilder code = new StringBuilder();
        for (int left = ++number; code.length() < 6; left /= DIGITS.length()) code.append(DIGITS.charAt(left % DIGITS.length()));
        return code.reverse().toString();
    }
}

class LinkShortener {
    private final CodeMaker codes = new CountingCodes();
    private final Map<String, Link> links = new HashMap<>();
    /** The last code that was made for each address. */
    private final Map<String, String> made = new HashMap<>();

    public LinkShortener() {}

    public String shorten(String url, int minutes, int time) {
        String known = made.get(url);
        if (known != null && links.get(known).works(time)) return known;
        String code = codes.next();
        while (!alias(url, code, minutes, time)) code = codes.next();
        made.put(url, code);
        return code;
    }

    public boolean alias(String url, String code, int minutes, int time) { return links.putIfAbsent(code, new Link(url, minutes, time)) == null; }

    public String resolve(String code, int time) {
        Link link = links.get(code);
        if (link == null || !link.works(time)) return "none";
        link.visits++;
        return link.url;
    }

    public int visits(String code) { return links.containsKey(code) ? links.get(code).visits : -1; }
}
```

## Tests
```js
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const code = number => `0000${DIGITS[Math.floor(number / 62)]}${DIGITS[number % 62]}`;
return [[3, 40], [10, 150], [60, 500], [400, 900]].map(([urls, count]) => {
    let time = 0, made = 1;
    const url = () => `https://a.io/${r.int(1, urls)}`, later = () => time += r.pick([0, 0, 1, 2, 5]), any = () => r.chance(0.15) ? r.pick(['sale', 'home', 'news']) : code(r.int(1, made));
    return [[], callsOf(r, count, [
        [4, () => { made = Math.min(made + (r.chance(0.7) ? 1 : 0), 3800); return `shorten ${url()} ${r.pick([0, 3, 10, 30])} ${later()}`; }],
        [1, () => `alias ${url()} ${r.chance(0.5) ? r.pick(['sale', 'home', 'news']) : code(made + r.int(0, 3))} ${r.pick([0, 20])} ${later()}`], [5, () => `resolve ${any()} ${later()}`], [2, () => `visits ${any()}`]
    ])];
});
```
=====
# Feature Flags for a Website
medium | Strategy, Hash Function
class FeatureFlags()
define(string flag, int percent, string[] variants, int[] weights) bool
rule(string flag, string group, string variant) bool
turn(string flag, string state) bool
join(string user, string group) void
evaluate(string flag, string user) string

A team wants to show new things to some users first, and to compare variants of them. The same user always has to see the same, on every server and after every restart, without a table of who sees what.

- `define(flag, percent, variants, weights)`: a new flag, which is on. `percent` of all users see one of the variants, and `weights[i]` percent of these see `variants[i]`. Return `false`, and make nothing, if `percent` isn't from 0 to 100, if there aren't as many weights as variants, if a weight is below 0, or if their sum isn't 100. If there is such a flag already, the new one replaces it, without the rules of the old one.
- `rule(flag, group, variant)`: everybody in this group sees this variant. Return `false` if there is no such flag.
- `turn(flag, state)`: turns it `on` or `off`. Return whether that is a change. It is `false` for an unknown flag.
- `join(user, group)`: the user belongs to the group from now on. A user can be in several.
- `evaluate(flag, user)`: what the user sees. This is the first of these:
  - `unknown` if there is no such flag, and `off` if it is off
  - the variant of the first rule, in the order in which they were made, whose group the user is in
  - `off` if `bucket(flag:user)` isn't below `percent`
  - with `b = bucket(flag:variant:user)`, the first variant where the sum of its weight and of those before it is larger than `b`

**`bucket(text)`** is a number from 0 to 99, made with the hash FNV-1a: begin with `h = 2166136261`. For each character, set `h` to `h` xor its code, and then to `h * 16777619`, of which only the lowest 32 bits are kept. At the end, `h`, as a number that isn't negative, modulo 100 is the bucket. In `flag:variant:user`, `variant` is this word itself.

Adapted from [machine-coding-lab](https://github.com/AdityaMalu/machine-coding-lab) (MIT license). The tests are new.

## Sample
[]
define cart 50 [blue,green] [30,70]
define cart 50 [blue,green] [30,60]
evaluate cart ann
evaluate cart bob
evaluate cart cat
evaluate cart dan
rule cart staff blue
join bob staff
evaluate cart bob
turn cart off
turn cart off
evaluate cart bob
evaluate home bob

## Checklist
- The order of the decisions can be read from top to bottom in one place
- The hash is its own function with no memory, and gives the same on every machine
- A flag is checked completely before it replaces the old one
- Two flags with the same percentage don't always choose the same users
- Who uses flags only asks `evaluate`, and doesn't know about groups and percentages

## Design
```mermaid
classDiagram
    class FeatureFlags {
        -Map~String, Flag~ flags
        -Map~String, String[]~ groups
        +evaluate(flag, user) String
    }
    class Flag {
        -bool isOn
        -List~Decision~ rules
        -int percent
        -variants
        +evaluate(user, groups) String
    }
    class Bucketing {
        <<utility>>
        +bucket(text) int
    }
    FeatureFlags "1" *-- "*" Flag
    Flag ..> Bucketing
```

- **A hash instead of a table.** Any server can calculate what a user sees, and nothing has to be stored or copied.
- **Why two different texts?** With the same bucket for both, everybody in the first 10 percent would also get the first variant, and the comparison would be worthless. The name of the flag is in there so that it isn't always the same users who get new things first.
- **More percent keeps those who are in.** A user with the bucket 7 is in at 10 percent, and still at 50.
- **Questions that often follow:** how the flags reach all servers (they ask every few seconds, or are told), and who cleans up flags that nobody needs any more.

## Python
```python
def bucket(text):
    value = 2166136261
    for char in text:
        value = ((value ^ ord(char)) * 16777619) & 0xFFFFFFFF
    return value % 100


class Flag:
    def __init__(self, name, percent, variants, weights):
        self.name, self.percent, self.variants, self.weights = name, percent, variants, weights
        self.is_on, self.rules = True, []

    def evaluate(self, user, groups):
        if not self.is_on:
            return "off"
        for group, variant in self.rules:
            if group in groups:
                return variant
        if bucket(f"{self.name}:{user}") >= self.percent:
            return "off"
        at = bucket(f"{self.name}:variant:{user}")
        for variant, weight in zip(self.variants, self.weights):
            at -= weight
            if at < 0:
                return variant


class FeatureFlags:
    def __init__(self):
        self.flags, self.groups = {}, {}

    def define(self, flag, percent, variants, weights):
        if not 0 <= percent <= 100 or len(variants) != len(weights) or min(weights, default=-1) < 0 or sum(weights) != 100:
            return False
        self.flags[flag] = Flag(flag, percent, variants, weights)
        return True

    def rule(self, flag, group, variant):
        if flag not in self.flags:
            return False
        self.flags[flag].rules.append((group, variant))
        return True

    def turn(self, flag, state):
        found = self.flags.get(flag)
        if not found or found.is_on == (state == "on"):
            return False
        found.is_on = state == "on"
        return True

    def join(self, user, group):
        self.groups.setdefault(user, set()).add(group)

    def evaluate(self, flag, user):
        return self.flags[flag].evaluate(user, self.groups.get(user, ())) if flag in self.flags else "unknown"
```

## Java
```java
class Bucketing {
    /** FNV-1a. An int overflows just as the hash wants it. */
    static int bucket(String text) {
        int hash = 0x811C9DC5;
        for (char letter : text.toCharArray()) hash = (hash ^ letter) * 0x01000193;
        return Integer.remainderUnsigned(hash, 100);
    }
}

record Rule(String group, String variant) {}

class Flag {
    private final String name;
    private final int percent;
    private final String[] variants;
    private final int[] weights;
    final List<Rule> rules = new ArrayList<>();
    boolean isOn = true;

    Flag(String name, int percent, String[] variants, int[] weights) {
        this.name = name;
        this.percent = percent;
        this.variants = variants;
        this.weights = weights;
    }

    boolean isValid() {
        return percent >= 0 && percent <= 100 && variants.length == weights.length && Arrays.stream(weights).allMatch(weight -> weight >= 0) && Arrays.stream(weights).sum() == 100;
    }

    String evaluate(String user, Set<String> groups) {
        if (!isOn) return "off";
        Optional<Rule> rule = rules.stream().filter(one -> groups.contains(one.group())).findFirst();
        if (rule.isPresent()) return rule.get().variant();
        return Bucketing.bucket(name + ":" + user) < percent ? variantFor(user) : "off";
    }

    private String variantFor(String user) {
        int bucket = Bucketing.bucket(name + ":variant:" + user), i = 0;
        for (int sum = weights[0]; sum <= bucket; sum += weights[i]) i++;
        return variants[i];
    }
}

class FeatureFlags {
    private final Map<String, Flag> flags = new HashMap<>();
    private final Map<String, Set<String>> groups = new HashMap<>();

    public FeatureFlags() {}

    public boolean define(String name, int percent, String[] variants, int[] weights) {
        Flag flag = new Flag(name, percent, variants, weights);
        if (flag.isValid()) flags.put(name, flag);
        return flag.isValid();
    }

    public boolean rule(String flag, String group, String variant) { return flags.containsKey(flag) && flags.get(flag).rules.add(new Rule(group, variant)); }

    public boolean turn(String name, String state) {
        Flag flag = flags.get(name);
        boolean isOn = state.equals("on");
        if (flag == null || flag.isOn == isOn) return false;
        flag.isOn = isOn;
        return true;
    }

    public void join(String user, String group) { groups.computeIfAbsent(user, name -> new HashSet<>()).add(group); }
    public String evaluate(String flag, String user) { return flags.containsKey(flag) ? flags.get(flag).evaluate(user, groups.getOrDefault(user, Set.of())) : "unknown"; }
}
```

## Tests
```js
return [[1, 5, 30], [3, 10, 150], [8, 40, 500], [20, 200, 900]].map(([flags, users, count]) => {
    const flag = () => `f${r.int(1, flags + (r.chance(0.04) ? 1 : 0))}`, user = () => `user${r.int(1, users)}`, group = () => r.pick(['staff', 'beta', 'india', 'paid']);
    const define = name => {
        const n = r.int(1, 4), cuts = [0, ...r.rising(n - 1, 1, 99), 100];
        const weights = cuts.slice(1).map((cut, i) => cut - cuts[i]);
        if(r.chance(0.15)) weights[0]++;
        if(r.chance(0.05)) weights.push(0);
        return `define ${name} ${r.chance(0.05) ? r.pick([-1, 101]) : r.pick([0, 10, 50, 80, 100])} [${['a', 'b', 'c', 'd'].slice(0, n)}] [${weights}]`;
    };
    return [[], [...r.many(flags, i => define(`f${i + 1}`)), ...callsOf(r, count, [
        [1, () => define(`f${r.int(1, flags)}`)], [1, () => `rule ${flag()} ${group()} ${r.pick(['a', 'b', 'special'])}`], [1, () => `turn ${flag()} ${r.pick(['on', 'on', 'off'])}`], [1, () => `join ${user()} ${group()}`], [12, () => `evaluate ${flag()} ${user()}`]
    ])]];
});
```
=====
# Comments With Replies
medium | Composite, Tree
class CommentThreads(int depth)
comment(string post, string author) int
reply(int id, string author) int
remove(int id, string user) string
thread(string post) string[]
count(string post) int

Under each post of a blog, people can write comments, and answer those of others. The texts don't matter here.

- `comment(post, author)`: a new comment. Return its id: 1 for the first comment or reply of all, then 2, and so on.
- `reply(id, author)`: a reply to a comment or to another reply. Return its id. Return `-1` if there is nothing with this id, if that was removed, or if the reply would be too deep: a comment has the depth 0, a reply to it 1, and so on up to `depth`.
- `remove(id, user)`: only the author can remove something. Return `unknown`, `forbidden` if it is somebody else, `gone` if it was removed already, or `ok`. What is removed still shows up in the thread as long as there is anything below it that wasn't removed.
- `thread(post)`: everything under a post, the oldest first, and the replies directly below what they answer. Each line has as many `>` as its depth, then the id, a `:` and the author, or `?` if it was removed: `1:ann`, `>3:?`, `>>4:bob`.
- `count(post)`: how many comments and replies of the post weren't removed.

Adapted from [machine-coding-lab](https://github.com/AdityaMalu/machine-coding-lab) (MIT license). The tests are new.

## Sample
[2]
comment news ann
comment news bob
reply 1 cat
reply 3 ann
reply 4 bob
thread news
remove 3 ann
remove 3 cat
thread news
count news
reply 3 dan
remove 4 ann
thread news
thread sport

## Checklist
- Comments and replies are the same type, and a thread is a tree of them
- A removed comment keeps its place, and its author isn't shown any more
- Who may do what is asked before anything changes, and in one place
- Making the lines is apart from storing the comments
- It is clear how this would look in a database, and how many queries a thread needs

## Design
```mermaid
classDiagram
    class CommentThreads {
        -Map~int, Comment~ comments
        -Map~String, Comment[]~ posts
        +reply(id, author) int
        +thread(post) List
    }
    class Comment {
        +id
        +author
        +depth
        -bool isRemoved
        -List~Comment~ replies
        +isVisible() bool
    }
    CommentThreads "1" *-- "*" Comment
    Comment "1" o-- "*" Comment : replies
```

- **Composite:** a comment contains comments. Whether it shows up, and how its part of the thread looks, is asked from top to bottom in the same way.
- **In a database**, each comment has the id of its parent and that of the post. One query gets all comments of a post, and the tree is made in memory. Asking for the replies of each comment would be one query for each of them, which is called the N+1 problem.
- **Questions that often follow:** pages for long threads (by the comments at the top), sorting by votes, and who is told about a reply.

## Python
```python
class Comment:
    def __init__(self, number, author, depth, post):
        self.number, self.author, self.depth, self.post = number, author, depth, post
        self.is_removed, self.replies = False, []

    def lines(self):
        below = [line for reply in self.replies for line in reply.lines()]
        if self.is_removed and not below:
            return []
        return [f"{'>' * self.depth}{self.number}:{'?' if self.is_removed else self.author}"] + below


class CommentThreads:
    def __init__(self, depth):
        self.depth, self.comments, self.posts = depth, [], {}

    def add(self, siblings, author, depth, post):
        comment = Comment(len(self.comments) + 1, author, depth, post)
        self.comments.append(comment)
        siblings.append(comment)
        return comment.number

    def find(self, number):
        return self.comments[number - 1] if 1 <= number <= len(self.comments) else None

    def comment(self, post, author):
        return self.add(self.posts.setdefault(post, []), author, 0, post)

    def reply(self, number, author):
        parent = self.find(number)
        if not parent or parent.is_removed or parent.depth == self.depth:
            return -1
        return self.add(parent.replies, author, parent.depth + 1, parent.post)

    def remove(self, number, user):
        comment = self.find(number)
        if not comment:
            return "unknown"
        if comment.author != user:
            return "forbidden"
        if comment.is_removed:
            return "gone"
        comment.is_removed = True
        return "ok"

    def thread(self, post):
        return [line for comment in self.posts.get(post, []) for line in comment.lines()]

    def count(self, post):
        return sum(comment.post == post and not comment.is_removed for comment in self.comments)
```

## Java
```java
class Comment {
    final int id, depth;
    final String author;
    boolean isRemoved = false;
    private final List<Comment> replies = new ArrayList<>();

    Comment(int id, String author, int depth) {
        this.id = id;
        this.author = author;
        this.depth = depth;
    }

    void add(Comment reply) { replies.add(reply); }

    /** As long as there is anything to see here or below. */
    private boolean isVisible() { return !isRemoved || replies.stream().anyMatch(Comment::isVisible); }

    /** This one and all below it. */
    Stream<Comment> all() { return Stream.concat(Stream.of(this), replies.stream().flatMap(Comment::all)); }
    Stream<Comment> visible() { return isVisible() ? Stream.concat(Stream.of(this), replies.stream().flatMap(Comment::visible)) : Stream.empty(); }
}

class CommentThreads {
    private final int maxDepth;
    private final Map<Integer, Comment> comments = new HashMap<>();
    private final Map<String, List<Comment>> posts = new HashMap<>();

    public CommentThreads(int depth) { maxDepth = depth; }

    private Comment create(String author, int depth) {
        Comment comment = new Comment(comments.size() + 1, author, depth);
        comments.put(comment.id, comment);
        return comment;
    }

    public int comment(String post, String author) {
        Comment comment = create(author, 0);
        posts.computeIfAbsent(post, name -> new ArrayList<>()).add(comment);
        return comment.id;
    }

    public int reply(int id, String author) {
        Comment parent = comments.get(id);
        if (parent == null || parent.isRemoved || parent.depth == maxDepth) return -1;
        Comment reply = create(author, parent.depth + 1);
        parent.add(reply);
        return reply.id;
    }

    public String remove(int id, String user) {
        Comment comment = comments.get(id);
        if (comment == null) return "unknown";
        if (!comment.author.equals(user)) return "forbidden";
        if (comment.isRemoved) return "gone";
        comment.isRemoved = true;
        return "ok";
    }

    private static String line(Comment comment) { return ">".repeat(comment.depth) + comment.id + ":" + (comment.isRemoved ? "?" : comment.author); }

    public String[] thread(String post) { return posts.getOrDefault(post, List.of()).stream().flatMap(Comment::visible).map(CommentThreads::line).toArray(String[]::new); }
    public int count(String post) { return (int) posts.getOrDefault(post, List.of()).stream().flatMap(Comment::all).filter(comment -> !comment.isRemoved).count(); }
}
```

## Tests
```js
return [[1, 2, 30], [3, 3, 120], [5, 6, 400], [8, 12, 700]].map(([depth, posts, count]) => {
    const authors = [], post = () => `t${r.int(1, posts)}`, who = () => r.pick(['ann', 'bob', 'cat']), id = () => r.int(Math.max(1, authors.length - 25), authors.length + (r.chance(0.05) ? 1 : 0));
    return [[depth], callsOf(r, count, [
        [2, () => { const author = who(); authors.push(author); return `comment ${post()} ${author}`; }], [6, () => { const author = who(), to = id(); if(authors.length === 0) return null; authors.push(author); return `reply ${to} ${author}`; }],
        [4, () => { const at = id(); return authors.length > 0 ? `remove ${at} ${r.chance(0.2) ? who() : authors[at - 1] ?? 'ann'}` : null; }], [2, () => `thread ${post()}`], [1, () => `count ${post()}`]
    ])];
});
```
=====
# Gate Against Forbidden Words
medium | Chain of Responsibility, Sliding Window
class ContentGate(int limit, int window, int block)
forbid(string phrase) bool
permit(string phrase) bool
submit(string user, string text, int time) string
strikes(string user, int time) int
pardon(string user) bool

Before a text is published, it goes through a gate. Somebody who tries forbidden words too often can't write for a while.

**Words** are made of letters and digits. Everything else separates them, and large and small letters are the same. A phrase has one or more words, and a text contains it if these words are in it directly after each other. So `free-money` is found in `get_FREE_money!`, but not in `freemoney` or `money-free`.

- `forbid(phrase)`: adds a phrase. Return `false` if one with the same words is there already.
- `permit(phrase)`: removes a phrase with these words. Return whether there was one.
- `submit(user, text, time)`: return the first of these that is true:
  - `blocked` if the user is blocked. This is no strike
  - `rejected` if the text contains a forbidden phrase. This is a strike for the user. With `limit` strikes that still count, the user is blocked until just before `time + block`, and has no strikes any more
  - `accepted` otherwise
- `strikes(user, time)`: how many strikes count. One from the time 10 doesn't any more at `10 + window`.
- `pardon(user)`: takes back all strikes, and the block. Return whether the user has ever had a strike since the beginning or the last pardon.

Every phrase has at least one word. Times never go back.

Adapted from [machine-coding-lab](https://github.com/AdityaMalu/machine-coding-lab) (MIT license). The tests are new.

## Sample
[2, 60, 100]
forbid free-money
forbid FREE_money!
submit ann get_Free...Money 0
submit ann freemoney 1
strikes ann 59
strikes ann 60
submit ann free+money 60
submit ann free+money 61
submit ann hello 160
submit ann hello 161
pardon ann
pardon ann
permit free_money
submit ann free+money 200

## Checklist
- The checks are a list that is gone through in order, and another one could be added
- Cutting a text into words happens in one place, for phrases and for texts
- Strikes and the block belong to an object for each user
- Strikes that are too old are dropped when somebody looks, and not by a clock
- `ContentGate` can be tested without waiting

## Design
```mermaid
classDiagram
    class ContentGate {
        +submit(user, text, time) String
    }
    class PhraseList {
        -Set~String[]~ phrases
        +isIn(text) bool
    }
    class Record {
        -Queue~int~ strikes
        -int blockedUntil
        +isBlocked(time) bool
        +strike(time)
    }
    ContentGate *-- PhraseList
    ContentGate "1" *-- "*" Record : one for each user
```

- **A chain of checks:** blocked, words, and later perhaps links, pictures or a model that recognizes insults. The first one that says no ends it, so cheap checks come first.
- **Many phrases:** comparing each one with the text is slow. Put the phrases into a hash set, and look up all runs of words with the lengths that exist. Or use Aho-Corasick, which finds all of them in one go.
- **Questions that often follow:** people who write `fr33`, and false alarms, because forbidden words are also parts of harmless sentences.

## Python
```python
import re


class ContentGate:
    def __init__(self, limit, window, block):
        self.limit, self.window, self.block = limit, window, block
        self.phrases, self.struck, self.until = set(), {}, {}

    def words(self, text):
        return tuple(re.findall("[a-z0-9]+", text.lower()))

    def forbid(self, phrase):
        words = self.words(phrase)
        is_new = words not in self.phrases
        self.phrases.add(words)
        return is_new

    def permit(self, phrase):
        words = self.words(phrase)
        was_there = words in self.phrases
        self.phrases.discard(words)
        return was_there

    def submit(self, user, text, time):
        if time < self.until.get(user, 0):
            return "blocked"
        words = self.words(text)
        if not any(words[i:i + len(phrase)] == phrase for phrase in self.phrases for i in range(len(words))):
            return "accepted"
        self.struck.setdefault(user, []).append(time)
        if self.strikes(user, time) >= self.limit:
            self.until[user], self.struck[user] = time + self.block, []
        return "rejected"

    def strikes(self, user, time):
        return sum(time - at < self.window for at in self.struck.get(user, []))

    def pardon(self, user):
        self.until.pop(user, None)
        return self.struck.pop(user, None) is not None
```

## Java
```java
class PhraseList {
    private final Set<List<String>> phrases = new HashSet<>();

    static List<String> words(String text) { return Arrays.stream(text.toLowerCase().split("[^a-z0-9]+")).filter(word -> !word.isEmpty()).toList(); }

    boolean add(String phrase) { return phrases.add(words(phrase)); }
    boolean remove(String phrase) { return phrases.remove(words(phrase)); }

    boolean isIn(String text) {
        List<String> words = words(text);
        for (int length : phrases.stream().mapToInt(List::size).distinct().toArray())
            for (int i = 0; i + length <= words.size(); i++)
                if (phrases.contains(words.subList(i, i + length))) return true;
        return false;
    }
}

/** What the gate knows about a user. */
class Conduct {
    private final Deque<Integer> strikes = new ArrayDeque<>();
    private int blockedUntil = 0;

    boolean isBlocked(int time) { return time < blockedUntil; }
    void strike(int time) { strikes.add(time); }

    int count(int time, int window) {
        while (!strikes.isEmpty() && strikes.peek() <= time - window) strikes.poll();
        return strikes.size();
    }

    void block(int until) {
        blockedUntil = until;
        strikes.clear();
    }
}

class ContentGate {
    private final int limit, window, block;
    private final PhraseList phrases = new PhraseList();
    private final Map<String, Conduct> users = new HashMap<>();

    public ContentGate(int limit, int window, int block) {
        this.limit = limit;
        this.window = window;
        this.block = block;
    }

    public boolean forbid(String phrase) { return phrases.add(phrase); }
    public boolean permit(String phrase) { return phrases.remove(phrase); }

    public String submit(String user, String text, int time) {
        if (users.containsKey(user) && users.get(user).isBlocked(time)) return "blocked";
        if (!phrases.isIn(text)) return "accepted";
        Conduct conduct = users.computeIfAbsent(user, name -> new Conduct());
        conduct.strike(time);
        if (conduct.count(time, window) >= limit) conduct.block(time + block);
        return "rejected";
    }

    public int strikes(String user, int time) { return users.containsKey(user) ? users.get(user).count(time, window) : 0; }
    public boolean pardon(String user) { return users.remove(user) != null; }
}
```

## Tests
```js
return [[2, 40], [4, 150], [10, 500], [30, 800]].map(([users, count]) => {
    const WORDS = ['free', 'money', 'win', 'now', 'a', '7'], some = (low, high) => r.many(r.int(low, high), () => { const word = r.pick(WORDS); return r.chance(0.2) ? word.toUpperCase() : word; });
    const glue = words => words.reduce((text, word) => text + r.pick(['-', '_', '...', '!', '-', r.chance(0.3) ? '' : '+']) + word);
    let time = 0;
    const user = () => `u${r.int(1, users)}`, later = () => time += r.pick([0, 1, 2, 5]);
    return [[r.int(2, 4), r.int(20, 200), r.int(10, 80)], callsOf(r, count, [
        [2, () => r.chance(0.3) ? `forbid ${glue(some(1, 3))}` : null], [2, () => r.chance(0.35) ? `permit ${glue(some(1, 2))}` : null], [9, () => `submit ${user()} ${glue(some(1, 6))} ${later()}`], [3, () => `strikes ${user()} ${later()}`], [1, () => `pardon ${user()}`]
    ])];
});
```
