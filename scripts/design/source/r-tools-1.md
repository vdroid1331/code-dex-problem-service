# Only a Pointer
easy | Git, Hash Table
class Repo()
commit(string message) int
branch(string name) bool
checkout(string name) bool
undo() string
log(int count) string[]
lost() int

Git looks like magic until one knows that a branch is only a name that points to a commit. Build the small part of it that shows this.

A commit has a message, and the commit before it. At the beginning there is no commit, and one branch, `main`, where you are.

- `commit(message)`: makes a commit after the one of your branch, and the branch points to the new one. Returns its number. Numbers begin with 1 and are never used again.
- `branch(name)`: a new branch that points to the same commit as yours. You stay where you are. Return `false` if the name exists.
- `checkout(name)`: goes to this branch. Return `false` if there is none.
- `undo()`: your branch points to the commit before, as with `git reset HEAD~1`. Returns the message of the commit it has left, or an empty text if there was no commit.
- `log(count)`: the messages of the last commits of your branch, the newest first, at most `count`.
- `lost()`: how many commits can't be reached from any branch any more.

## Sample
[]
commit start
branch login
commit prices
checkout login
commit form
log 5
undo
lost
checkout main
log 5

## Checklist
- A branch stores the number of one commit, and no list of commits
- Making a branch costs the same with ten commits and with a million
- A commit never changes after it was made

## Design
```mermaid
flowchart RL
    main([main]) --> c2[2 prices] --> c1[1 start]
    login([login]) --> c1
    c3[3 form] --> c1
    style c3 stroke-dasharray: 4 4
```

This is the sample after `undo`: `login` points to commit 1 again, and commit 3 is lost.

Two tables are enough: commits with their message and parent, and branches with the number of a commit. `branch` copies one number. That is why branches in Git cost nothing, and why `undo` doesn't delete anything.

A lost commit is still there. In Git, `git reflog` lists where the branch has pointed before, so after a wrong `git reset --hard` you can get it back with `git branch rescue <commit>`. Only after some weeks does the garbage collection remove what nobody points to, and it finds this as `lost` does: mark everything that can be reached, and count the rest.

## Java
```java
class Repo {
    private record Commit(String message, int parent) {}

    private final List<Commit> commits = new ArrayList<>(List.of(new Commit("", 0)));
    private final Map<String, Integer> branches = new HashMap<>(Map.of("main", 0));
    private String current = "main";

    public int commit(String message) {
        commits.add(new Commit(message, branches.get(current)));
        branches.put(current, commits.size() - 1);
        return commits.size() - 1;
    }

    public boolean branch(String name) {
        return branches.putIfAbsent(name, branches.get(current)) == null;
    }

    public boolean checkout(String name) {
        if (!branches.containsKey(name)) return false;
        current = name;
        return true;
    }

    public String undo() {
        Commit left = commits.get(branches.get(current));
        branches.put(current, left.parent());
        return left.message();
    }

    public String[] log(int count) {
        List<String> messages = new ArrayList<>();
        for (int at = branches.get(current); at != 0 && messages.size() < count; at = commits.get(at).parent()) {
            messages.add(commits.get(at).message());
        }
        return messages.toArray(new String[0]);
    }

    public int lost() {
        Set<Integer> reached = new HashSet<>();
        for (int at : branches.values()) {
            while (at != 0 && reached.add(at)) at = commits.get(at).parent();
        }
        return commits.size() - 1 - reached.size();
    }
}
```

## Python
```python
class Repo:
    def __init__(self):
        self.messages, self.parents = [''], [0]
        self.branches, self.current = {'main': 0}, 'main'

    def commit(self, message):
        self.messages.append(message)
        self.parents.append(self.branches[self.current])
        self.branches[self.current] = len(self.messages) - 1
        return len(self.messages) - 1

    def branch(self, name):
        if name in self.branches:
            return False
        self.branches[name] = self.branches[self.current]
        return True

    def checkout(self, name):
        if name in self.branches:
            self.current = name
            return True
        return False

    def undo(self):
        at = self.branches[self.current]
        self.branches[self.current] = self.parents[at]
        return self.messages[at]

    def history(self, at):
        while at:
            yield at
            at = self.parents[at]

    def log(self, count):
        return [self.messages[at] for at in self.history(self.branches[self.current])][:count]

    def lost(self):
        reached = {at for tip in self.branches.values() for at in self.history(tip)}
        return len(self.messages) - 1 - len(reached)
```

## Tests
```js
return [[20, 3], [80, 5], [300, 8]].map(([count, names]) => {
    const name = () => r.chance(0.2) ? 'main' : `b${r.int(1, names)}`;
    return [[], callsOf(r, count, [[6, () => `commit m${r.int(1, 999)}`], [2, () => `branch ${name()}`], [3, () => `checkout ${name()}`], [2, () => 'undo'], [2, () => `log ${r.int(1, 9)}`], [1, () => 'lost']])];
});
```
=====
# Where the Ways Part
medium | Git, Graph
class CommitGraph()
commit(string id, string parent) bool
merge(string id, string first, string second) bool
isAncestor(string older, string newer) bool
base(string a, string b) string
ahead(string a, string b) int

Before Git merges two branches, it looks for the commit where they parted. The pull request page says "3 commits ahead". Both are questions to a graph, and you write the answers.

- `commit(id, parent)`: a new commit after `parent`. The parent `-` means that it's the first one. Return `false`, and add nothing, if the id exists or the parent doesn't.
- `merge(id, first, second)`: a new commit with two parents. The same rules, and both parents have to exist.
- `isAncestor(older, newer)`: can one get from `newer` back to `older`? A commit is its own ancestor here, as in Git.
- `base(a, b)`: the common ancestor that isn't an ancestor of another common ancestor. If there are several, take the one that was added last. Return `-` if there is none.
- `ahead(a, b)`: how many commits can be reached from `a`, with itself, but not from `b`.

Apart from `commit` and `merge`, all ids exist.

## Sample
[]
commit a -
commit b a
commit c b
commit d b
merge m c d
base c d
base m d
isAncestor a m
ahead c d
ahead m d

## Checklist
- Each commit is visited once, also if many ways lead to it
- Works with several first commits
- Uses that a commit is always added after its parents

## Design
```mermaid
flowchart RL
    d[d] --> b[b] --> a[a]
    c[c] --> b
    m[m: a merge] --> c
    m --> d
```

Both `a` and `b` are ancestors of `c` and `d`, but `a` is also one of `b`. So `b` is the base.

Parents are always added before their children. So if commits have numbers in this order, no ancestor can have a higher number than its descendant. Of all common ancestors, the one with the highest number therefore can't be an ancestor of another one: it is the answer to `base`, without comparing any pairs.

With `base` come the words that Git uses. If the base of two branches is the tip of one of them, the other can simply move on: a *fast-forward*. If not, Git compares both tips with the base, which is the merge of three versions.

Two merges across each other (criss-cross) have several bases. Git then first merges the bases with each other. Our rule, the newest one, is simpler, and a sign that one should ask in the interview what should happen.

## Java
```java
class CommitGraph {
    private final Map<String, Integer> numbers = new HashMap<>();
    private final List<String> ids = new ArrayList<>();
    private final List<int[]> parents = new ArrayList<>();

    public boolean commit(String id, String parent) {
        return parent.equals("-") ? add(id) : add(id, parent);
    }

    public boolean merge(String id, String first, String second) {
        return add(id, first, second);
    }

    private boolean add(String id, String... from) {
        if (numbers.containsKey(id)) return false;
        for (String parent : from) if (!numbers.containsKey(parent)) return false;
        parents.add(Arrays.stream(from).mapToInt(numbers::get).toArray());
        numbers.put(id, ids.size());
        ids.add(id);
        return true;
    }

    private BitSet reach(String id) {
        BitSet reached = new BitSet();
        int start = numbers.get(id);
        reached.set(start);
        for (int at = start; at >= 0; at = reached.previousSetBit(at - 1)) {
            for (int parent : parents.get(at)) reached.set(parent);
            if (at == 0) break;
        }
        return reached;
    }

    public boolean isAncestor(String older, String newer) {
        return reach(newer).get(numbers.get(older));
    }

    public String base(String a, String b) {
        BitSet common = reach(a);
        common.and(reach(b));
        return common.isEmpty() ? "-" : ids.get(common.length() - 1);
    }

    public int ahead(String a, String b) {
        BitSet own = reach(a);
        own.andNot(reach(b));
        return own.cardinality();
    }
}
```

## Python
```python
class CommitGraph:
    def __init__(self):
        self.parents = {}

    def add(self, id, parents):
        if id in self.parents or any(parent not in self.parents for parent in parents):
            return False
        self.parents[id] = parents
        return True

    def commit(self, id, parent):
        return self.add(id, [] if parent == '-' else [parent])

    def merge(self, id, first, second):
        return self.add(id, [first, second])

    def reach(self, id):
        seen, stack = {id}, [id]
        while stack:
            for parent in self.parents[stack.pop()]:
                if parent not in seen:
                    seen.add(parent)
                    stack.append(parent)
        return seen

    def isAncestor(self, older, newer):
        return older in self.reach(newer)

    def base(self, a, b):
        common = self.reach(a) & self.reach(b)
        best = [id for id in common if not any(id != other and self.isAncestor(id, other) for other in common)]
        order = list(self.parents)
        return max(best, key=order.index, default='-')

    def ahead(self, a, b):
        return len(self.reach(a) - self.reach(b))
```

## Tests
```js
return [[12, 15], [40, 40], [70, 60]].map(([size, asked]) => {
    const ids = [];
    const near = () => ids[Math.max(0, ids.length - 1 - r.int(0, 7))];
    const build = r.many(size, i => {
        const id = r.chance(0.05) && ids.length > 0 ? r.pick(ids) : `c${i}`;
        if(i === 0 || r.chance(0.04)) { if(!ids.includes(id)) ids.push(id); return `commit ${id} -`; }
        if(r.chance(0.05)) return `commit x${i} nobody`;
        const call = r.chance(0.3) ? `merge ${id} ${near()} ${near()}` : `commit ${id} ${near()}`;
        if(!ids.includes(id)) ids.push(id);
        return call;
    });
    const two = () => `${r.pick(ids)} ${r.pick(ids)}`;
    return [[], [...build, ...callsOf(r, asked, [[2, () => `isAncestor ${two()}`], [4, () => `base ${two()}`], [2, () => `ahead ${two()}`]])]];
});
```
=====
# The Commit That Broke It
medium | Git, Debugging, Binary Search
class Bisect(int good, int bad)
next() int
works(int commit) bool
fails(int commit) bool
skip(int commit) void
suspects() int

It worked in the last release, and now it doesn't. In between are hundreds of commits. `git bisect` asks about one in the middle, and after ten answers, you know who to ask.

Commits have numbers in their order. `good` works and `bad` doesn't. One commit in between has broken it, and everything after it is broken as well.

- `next()`: which commit to try now: the one between the last that works and the first that fails that is nearest to their middle, `(good + bad) / 2`, rounded down. Skipped ones are left out. If two are equally near, take the smaller one. Return `-1` if there is nothing left to try.
- `works(commit)`: somebody has tried it, and it works. So everything before it works, too. If this contradicts what you know, as it isn't before the first that fails, change nothing and return `false`.
- `fails(commit)`: the same for one that doesn't work. Return `false` if it isn't after the last that works.
- `skip(commit)`: this one can't be tried, perhaps because it doesn't compile.
- `suspects()`: how many commits could still be the one that broke it.

## Sample
[100, 108]
next
works 104
next
skip 106
next
fails 105
next
suspects

## Checklist
- Halves what is left with each answer
- Contradictions are noticed, and don't make the answer wrong
- Skipped commits stay suspects

## Design
Two numbers are the whole state: the last commit that works, and the first that fails. What is between them is unknown, and the first that fails is itself a suspect: so there are `bad - good` of them.

From 1,000 commits, ten tries are enough. So it's often faster than reading, also when you have no idea of the code. And `git bisect run ./test.sh` does all of it while you get a coffee.

It only works with small commits that compile. Skipped ones can hide the answer: at the end, several suspects can be left. This is a good reason not to commit "half done, doesn't build yet" to the main branch.

## Java
```java
class Bisect {
    private int good;
    private int bad;
    private final Set<Integer> skipped = new HashSet<>();

    public Bisect(int good, int bad) {
        this.good = good;
        this.bad = bad;
    }

    public int next() {
        int middle = (good + bad) / 2;
        for (int away = 0; away < bad - good; away++) {
            if (canTry(middle - away)) return middle - away;
            if (canTry(middle + away)) return middle + away;
        }
        return -1;
    }

    private boolean canTry(int commit) {
        return commit > good && commit < bad && !skipped.contains(commit);
    }

    public boolean works(int commit) {
        if (commit >= bad) return false;
        good = Math.max(good, commit);
        return true;
    }

    public boolean fails(int commit) {
        if (commit <= good) return false;
        bad = Math.min(bad, commit);
        return true;
    }

    public void skip(int commit) {
        skipped.add(commit);
    }

    public int suspects() {
        return bad - good;
    }
}
```

## Python
```python
class Bisect:
    def __init__(self, good, bad):
        self.good, self.bad, self.skipped = good, bad, set()

    def next(self):
        middle = (self.good + self.bad) // 2
        left = set(range(self.good + 1, self.bad)) - self.skipped
        return min(left, key=lambda commit: (abs(commit - middle), commit), default=-1)

    def works(self, commit):
        if commit < self.bad:
            self.good = max(self.good, commit)
            return True
        return False

    def fails(self, commit):
        if commit > self.good:
            self.bad = min(self.bad, commit)
            return True
        return False

    def skip(self, commit):
        self.skipped.add(commit)

    def suspects(self):
        return self.bad - self.good
```

## Tests
```js
return [[10, 30, 0.2], [0, 1000, 0.1], [500, 4000, 0.3], [1, 2, 0]].map(([good, bad, skips]) => {
    let [low, high] = [good, bad];
    const culprit = r.int(good + 1, bad);
    const calls = ['next', 'suspects'];
    for(let i = 0; i < 25; i++) {
        const middle = Math.floor((low + high) / 2);
        const commit = Math.max(0, Math.min(bad + 2, middle + r.int(-2, 2)));
        if(r.chance(skips)) calls.push(`skip ${middle}`);
        else if(r.chance(0.25)) calls.push(r.chance(0.5) ? `works ${high + r.int(0, 2)}` : `fails ${Math.max(0, low - r.int(0, 2))}`);
        else if(commit < culprit) { calls.push(`works ${commit}`); low = Math.max(low, commit); }
        else { calls.push(`fails ${commit}`); high = Math.min(high, commit); }
        calls.push('next');
        if(r.chance(0.4)) calls.push('suspects');
    }
    return [[good, bad], calls];
});
```
=====
# Red and Green Lines
medium | Git, Dynamic Programming
class Diff(string[] before, string[] after)
kept() int
added() int
removed() int
show() string[]
blocks() int

Every review begins with the red and green lines. Write the program that finds them: what stayed, what is gone, and what is new, with as few changes as possible.

- `kept()`: the largest number of lines that can stay, in the same order.
- `added()` and `removed()`: how many lines are new, and how many are gone, if so many stay.
- `show()`: all lines, each with a sign in front: `=` stayed, `-` gone, `+` new.
- `blocks()`: how many groups of changes there are. Between two groups, at least one line has stayed.

There can be several ways. So go through both files from the top. If the two lines are equal, this line stays. Otherwise, remove the line of the old file if just as many lines can still stay without it, and if not, add the one of the new file. If one file is at its end, the rest of the other one is added or removed.

A line is a text without spaces. There are at most 300 in each file.

## Sample
[["open", "read", "close"], ["open", "check", "read", "print", "close"]]
show
kept
added
removed
blocks

## Sample
[["a", "b", "c"], ["x", "b", "y"]]
show
blocks

## Checklist
- The table is made once, and not for each method
- Knows what it costs: time and memory grow with the product of both lengths
- Equal lines at the beginning and the end need no table

## Design
This is the *longest common subsequence*. `keep[i][j]` says how many lines can stay of what comes after line `i` of the old file and line `j` of the new one. The table is filled from the end, and then the way through it is walked from the beginning.

If both lines are equal, keeping them is never worse than anything else, so no comparison is needed there.

For two files with 10,000 lines, the table has 100 million fields. So real tools leave out equal lines at both ends first, and use the algorithm of Myers, whose time depends on the number of *differences*. And the smallest diff isn't always the one that people understand best: `git diff --patience` prefers lines that occur only once, instead of matching braces that have nothing to do with each other.

## Java
```java
class Diff {
    private final List<String> lines = new ArrayList<>();
    private final Map<Character, Integer> counts = new HashMap<>();
    private int blocks;

    public Diff(String[] before, String[] after) {
        int n = before.length, m = after.length;
        int[][] keep = new int[n + 1][m + 1];
        for (int i = n - 1; i >= 0; i--) {
            for (int j = m - 1; j >= 0; j--) {
                keep[i][j] = before[i].equals(after[j]) ? 1 + keep[i + 1][j + 1] : Math.max(keep[i + 1][j], keep[i][j + 1]);
            }
        }
        int i = 0, j = 0;
        while (i < n || j < m) {
            if (i < n && j < m && before[i].equals(after[j])) {
                add('=', before[i++]);
                j++;
            } else if (j == m || i < n && keep[i + 1][j] == keep[i][j]) {
                add('-', before[i++]);
            } else {
                add('+', after[j++]);
            }
        }
    }

    private void add(char sign, String line) {
        if (sign != '=' && (lines.isEmpty() || lines.get(lines.size() - 1).charAt(0) == '=')) blocks++;
        lines.add(sign + line);
        counts.merge(sign, 1, Integer::sum);
    }

    public int kept() { return counts.getOrDefault('=', 0); }

    public int added() { return counts.getOrDefault('+', 0); }

    public int removed() { return counts.getOrDefault('-', 0); }

    public String[] show() { return lines.toArray(new String[0]); }

    public int blocks() { return blocks; }
}
```

## Python
```python
from functools import lru_cache
import re
import sys

sys.setrecursionlimit(10000)

class Diff:
    def __init__(self, before, after):
        @lru_cache(None)
        def keep(i, j):
            if i == len(before) or j == len(after):
                return 0
            if before[i] == after[j]:
                return 1 + keep(i + 1, j + 1)
            return max(keep(i + 1, j), keep(i, j + 1))

        self.before, self.after, self.most = before, after, keep(0, 0)
        i = j = 0
        self.lines = []
        while i < len(before) and j < len(after):
            if before[i] == after[j]:
                self.lines.append('=' + before[i])
                i, j = i + 1, j + 1
            elif keep(i + 1, j) >= keep(i, j + 1):
                self.lines.append('-' + before[i])
                i += 1
            else:
                self.lines.append('+' + after[j])
                j += 1
        self.lines += ['-' + line for line in before[i:]] + ['+' + line for line in after[j:]]

    def kept(self):
        return self.most

    def added(self):
        return len(self.after) - self.most

    def removed(self):
        return len(self.before) - self.most

    def show(self):
        return self.lines

    def blocks(self):
        return len(re.findall(r'[-+]+', ''.join(line[0] for line in self.lines)))
```

## Tests
```js
const ask = ['show', 'kept', 'added', 'removed', 'blocks'];
return [[6, 4, 0.5], [15, 5, 0.3], [40, 30, 0.2], [200, 60, 0.15], [300, 300, 0.05]].map(([size, words, changes]) => {
    const line = () => `l${r.int(1, words)}`;
    const before = r.many(size, line);
    const after = before.flatMap(old => r.chance(changes) ? r.pick([[], [line()], [old, line()]]) : [old]).slice(0, 300);
    return [[before, after], ask];
}).concat([[[['a', 'b'], ['c']], ask], [[['a'], ['a']], ask]]);
```
=====
# Two People, One File
medium | Git, Simulation
class MergedFile(string[] base)
mine(int line, string text) bool
theirs(int line, string text) bool
conflicts() int[]
take(int line, string side) bool
result() string[]

Two people have changed the same file, and nobody is wrong. Git compares both with the version they have begun with, and only asks if it has to. Do the same, line by line.

Lines are numbered from 0, as in `base`. The text `-` means that a line was deleted.

- `mine(line, text)`: in my version, this line now has this text. A later call for the same line replaces the one before. Return `false` if there is no such line.
- `theirs(line, text)`: the same for their version.
- `conflicts()`: the lines where a person has to decide: both have changed them, and in different ways. Those that were decided aren't there any more.
- `take(line, side)`: a person decides for `mine` or `theirs`. Return `false` if there is no conflict on this line.
- `result()`: the lines of the merged file, without deleted ones. For a line with an open conflict, there is a `?`.

If only one side has changed a line, this change is taken. If both have made the same change, it's taken once. Who changes a line back to the text in `base` has changed nothing. Each new call of `mine` or `theirs` for a line throws away the decision about it.

## Sample
[["title", "price", "button", "footer"]]
mine 1 price-with-tax
theirs 1 price-in-euros
theirs 2 big-button
mine 3 -
theirs 3 -
conflicts
result
take 1 theirs
take 2 mine
result

## Checklist
- Compares with the common beginning, and not only the two versions with each other
- The same change on both sides is no conflict
- A change on one side and a deletion on the other is one

## Design
Two versions alone can't say who has changed something: if one has the line and the other doesn't, was it added or deleted? Only the third version, the *base*, answers this. So a merge always needs three.

For each line there are four cases: nobody, only I, only they, or both. Calculate the answer from the three versions each time, instead of keeping a list of conflicts up to date. Only the decisions of people have to be stored.

No conflict doesn't mean that it works: if I rename a function, and they call it with the old name in another file, Git merges without a question, and the build fails. So the tests have to run on the merged version, and not only on both branches.

## Java
```java
class MergedFile {
    private final String[] base;
    private final String[] mine;
    private final String[] theirs;
    private final Map<Integer, String> decided = new HashMap<>();

    public MergedFile(String[] base) {
        this.base = base;
        mine = base.clone();
        theirs = base.clone();
    }

    public boolean mine(int line, String text) { return change(mine, line, text); }

    public boolean theirs(int line, String text) { return change(theirs, line, text); }

    private boolean change(String[] version, int line, String text) {
        if (line < 0 || line >= base.length) return false;
        version[line] = text;
        decided.remove(line);
        return true;
    }

    private String merged(int line) {
        if (decided.containsKey(line)) return decided.get(line);
        if (mine[line].equals(theirs[line]) || theirs[line].equals(base[line])) return mine[line];
        return mine[line].equals(base[line]) ? theirs[line] : null;
    }

    public int[] conflicts() {
        return IntStream.range(0, base.length).filter(line -> merged(line) == null).toArray();
    }

    public boolean take(int line, String side) {
        if (line < 0 || line >= base.length || merged(line) != null) return false;
        decided.put(line, side.equals("mine") ? mine[line] : theirs[line]);
        return true;
    }

    public String[] result() {
        List<String> lines = new ArrayList<>();
        for (int line = 0; line < base.length; line++) {
            String text = merged(line);
            if (text == null) lines.add("?");
            else if (!text.equals("-")) lines.add(text);
        }
        return lines.toArray(new String[0]);
    }
}
```

## Python
```python
class MergedFile:
    def __init__(self, base):
        self.base = base
        self.changes = {'mine': {}, 'theirs': {}}
        self.decided = {}

    def change(self, side, line, text):
        if not 0 <= line < len(self.base):
            return False
        self.changes[side].pop(line, None)
        if text != self.base[line]:
            self.changes[side][line] = text
        self.decided.pop(line, None)
        return True

    def mine(self, line, text):
        return self.change('mine', line, text)

    def theirs(self, line, text):
        return self.change('theirs', line, text)

    def conflicts(self):
        mine, theirs = self.changes['mine'], self.changes['theirs']
        return sorted(line for line in mine.keys() & theirs.keys() if mine[line] != theirs[line] and line not in self.decided)

    def take(self, line, side):
        if line not in self.conflicts():
            return False
        self.decided[line] = self.changes[side][line]
        return True

    def result(self):
        lines = {**dict(enumerate(self.base)), **self.changes['mine'], **self.changes['theirs'], **self.decided, **{line: '?' for line in self.conflicts()}}
        return [lines[line] for line in range(len(self.base)) if lines[line] != '-']
```

## Tests
```js
return [[4, 20], [10, 60], [40, 200]].map(([size, count]) => {
    const base = r.many(size, i => `l${i}`);
    const change = () => {
        const line = r.int(0, size);
        return `${line} ${r.pick(['-', 'x', 'y', base[line] ?? 'z'])}`;
    };
    return [[base], callsOf(r, count, [[5, () => `mine ${change()}`], [5, () => `theirs ${change()}`], [3, () => `take ${r.int(0, size)} ${r.pick(['mine', 'theirs'])}`], [2, () => 'conflicts'], [2, () => 'result']])];
});
```
=====
# What Git Doesn't See
hard | Git, String Matching
class IgnoreRules(string[] rules)
add(string rule) void
rule(string path) int
isIgnored(string path) bool

`node_modules` with 40,000 files is in the repository again. Write what decides about it: the rules of a `.gitignore`.

A path is that of a file, such as `src/app/main.js`. Rules are numbered from 0, and `add` puts one at the end.

- A rule without `/` fits to a file or folder with this name, wherever it is: `*.log`, `build`.
- A rule with a `/` at the beginning or in the middle fits only from the top: `/todo.txt`, `docs/draft`.
- A `/` at the end means: only folders. It doesn't count for the rule above, so `build/` is for folders called `build` everywhere.
- `*` is for any number of characters, also none, and `?` for exactly one. Neither is ever a `/`.
- `**` as a part of its own is for any number of folders, also none: `docs/**/draft`. It is never the last part.
- A `!` in front takes back what a rule before has ignored.

The **last** rule that fits decides. First, the folders on the way are decided, from the top. If one is ignored, everything in it is, and no rule can bring back a file in it. Then the file itself is decided.

- `isIgnored(path)`: whether the file is ignored.
- `rule(path)`: the number of the rule that decided: the one that ignored the first folder on the way, or otherwise the last one that fits to the file itself. Return `-1` if there is none.

## Sample
[["*.log", "!keep.log", "build/", "/todo.txt"]]
isIgnored server/error.log
isIgnored server/keep.log
rule server/keep.log
isIgnored app/build/keep.log
rule app/build/keep.log
isIgnored notes/todo.txt
rule notes/todo.txt
add docs/**/draft
isIgnored docs/draft
isIgnored docs/a/b/draft/one.md

## Checklist
- Each rule is read once, and not for each file again
- Folders are decided from the top, and an ignored one ends the search
- Special characters of regular expressions in file names, such as the point, have no meaning

## Design
Make a small object of each rule: does it take back, is it only for folders, and a pattern. Then the method for a path is short: for each folder from the top, and then the file, find the last rule that fits.

A pattern can become a regular expression, if everything else in it is escaped: otherwise `a.js` also ignores `abjs`. Or compare part by part, where only `**` may take several. Our two solutions do it in these two ways.

That an ignored folder is never opened isn't only strict, it's the reason why Git is fast: it doesn't look at the 40,000 files. Who wants to keep one file of a folder has to write `folder/*` and then `!folder/file`.

And what Git already knows isn't ignored by any rule. Files that were committed by accident have to be removed with `git rm --cached` first. This is the real reason for most questions about "gitignore doesn't work".

## Java
```java
class IgnoreRules {
    private record Rule(boolean takesBack, boolean onlyFolders, java.util.regex.Pattern pattern) {}

    private final List<Rule> rules = new ArrayList<>();

    public IgnoreRules(String[] rules) {
        for (String rule : rules) add(rule);
    }

    public void add(String text) {
        boolean takesBack = text.startsWith("!");
        if (takesBack) text = text.substring(1);
        boolean onlyFolders = text.endsWith("/");
        if (onlyFolders) text = text.substring(0, text.length() - 1);
        StringBuilder regex = new StringBuilder(text.contains("/") ? "" : "(.*/)?");
        if (text.startsWith("/")) text = text.substring(1);
        String[] parts = text.split("/");
        for (int i = 0; i < parts.length; i++) {
            if (parts[i].equals("**")) {
                regex.append("(.*/)?");
                continue;
            }
            for (char c : parts[i].toCharArray()) {
                regex.append(c == '*' ? "[^/]*" : c == '?' ? "[^/]" : java.util.regex.Pattern.quote(String.valueOf(c)));
            }
            if (i < parts.length - 1) regex.append('/');
        }
        rules.add(new Rule(takesBack, onlyFolders, java.util.regex.Pattern.compile(regex.toString())));
    }

    private int last(String path, boolean isFolder) {
        for (int i = rules.size() - 1; i >= 0; i--) {
            Rule rule = rules.get(i);
            if ((isFolder || !rule.onlyFolders()) && rule.pattern().matcher(path).matches()) return i;
        }
        return -1;
    }

    public int rule(String path) {
        for (int at = path.indexOf('/'); at >= 0; at = path.indexOf('/', at + 1)) {
            int found = last(path.substring(0, at), true);
            if (found >= 0 && !rules.get(found).takesBack()) return found;
        }
        return last(path, false);
    }

    public boolean isIgnored(String path) {
        int found = rule(path);
        return found >= 0 && !rules.get(found).takesBack();
    }
}
```

## Python
```python
class IgnoreRules:
    def __init__(self, rules):
        self.rules = []
        for rule in rules:
            self.add(rule)

    def add(self, rule):
        takes_back = rule[0] == '!'
        rule = rule[takes_back:]
        only_folders = rule[-1] == '/'
        rule = rule.rstrip('/')
        parts = rule.lstrip('/').split('/') if '/' in rule else ['**', rule]
        self.rules.append((takes_back, only_folders, parts))

    def same(self, pattern, name):
        fits = [True] + [False] * len(name)
        for c in pattern:
            if c == '*':
                for i in range(1, len(fits)):
                    fits[i] = fits[i] or fits[i - 1]
            else:
                fits = [False] + [fits[i] and c in ('?', name[i]) for i in range(len(name))]
        return fits[-1]

    def fits(self, parts, names):
        if not parts:
            return not names
        if parts[0] == '**':
            return any(self.fits(parts[1:], names[i:]) for i in range(len(names) + 1))
        return bool(names) and self.same(parts[0], names[0]) and self.fits(parts[1:], names[1:])

    def rule(self, path):
        names = path.split('/')
        for depth in range(1, len(names) + 1):
            is_folder = depth < len(names)
            found = max((i for i, (_, only_folders, parts) in enumerate(self.rules)
                         if (is_folder or not only_folders) and self.fits(parts, names[:depth])), default=-1)
            if not is_folder or found >= 0 and not self.rules[found][0]:
                return found

    def isIgnored(self, path):
        found = self.rule(path)
        return found >= 0 and not self.rules[found][0]
```

## Tests
```js
const names = ['src', 'docs', 'build', 'a', 'b', 'a.js', 'b.log', 'keep.log', 'draft', 'main.js'];
const parts = [...names, '*', '*.log', '*.js', 'a*', '?', 'b?ild', 'm*n.js', 'k*.l*g', '??.js', 'abjs'];
const makeRule = () => {
    const middle = r.many(r.pick([1, 1, 2, 2, 3]), () => r.pick(parts));
    if(middle.length > 1 && r.chance(0.3)) middle.splice(r.int(0, middle.length - 1), 0, '**');
    return `${r.chance(0.25) ? '!' : ''}${r.chance(0.2) && middle[0] !== '**' ? '/' : ''}${middle.join('/')}${r.chance(0.25) ? '/' : ''}`;
};
const path = () => r.many(r.int(1, 4), () => r.pick(names)).join('/');
return [[['*.js', '!a.js'], ['a.js', 'abjs', 'src/main.js', 'src/a.js', 'a.js/b.log']].map((list, i) => i === 0 ? [list] : list.flatMap(name => [`isIgnored ${name}`, `rule ${name}`, 'add abjs'])),
    ...[[2, 40], [5, 120], [12, 300]].map(([count, asked]) => [[r.many(count, makeRule)], callsOf(r, asked, [[6, () => `isIgnored ${path()}`], [5, () => `rule ${path()}`], [count < 6 ? 0.5 : 0.1, () => `add ${makeRule()}`]])])];
```
