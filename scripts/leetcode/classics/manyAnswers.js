// Checkers for problems of auto.js with several right answers, by slug. checkers.js has those of specs.js.
// Each is the body of check(): it returns whether `a`, the answer, is right. `_In` reads the input of the test.
const { custom, READ_TREE } = require('./customChecker');

const READER = `
class _In:
    def __init__(self, text):
        self.words = iter(text.split())
    def word(self):
        return next(self.words)
    def int(self):
        return int(next(self.words))
    def list(self):
        return [self.int() for _ in range(self.int())]
    def grid(self):
        return [self.list() for _ in range(self.int())]
    def strings(self):
        return [self.word() for _ in range(self.int())]

def _need(right):
    if not right:
        raise ValueError("not an answer")

def _ints(value):
    _need(type(value) is list and all(type(item) is int for item in value))
    return value

def _rows(value):
    _need(type(value) is list)
    return [_ints(row) for row in value]

def _strings(value):
    _need(type(value) is list and all(type(item) is str for item in value))
    return value

def _subsequence(part, whole):
    items = iter(whole)
    return all(item in items for item in part)
`;

const indent = code => code.trim().split('\n').map(line => `    ${line}`).join('\n');
const make = (parse, extra = '') => code => custom(`${READER}${extra}
def _check(input, expected, actual):
    given = _In(input)
    a = ${parse}
${indent(code)}
`);
const ints = make('_ints(json.loads(actual))');
const rows = make('_rows(json.loads(actual))');
const strings = make('_strings(json.loads(actual))');
const text = make('actual.strip()');
const number = make('int(actual)');
const tree = make('_tree(actual)', READ_TREE);

const none = 'if json.loads(expected) == []:\n    return a == []';

/** Any tree where the heights of the sides of each node differ by at most one. */
const BALANCED = `
def height(node, depth=0):
    _need(depth < 40)
    if node is None:
        return 0
    left, right = height(node[1], depth + 1), height(node[2], depth + 1)
    _need(abs(left - right) <= 1)
    return 1 + max(left, right)
height(a)
return _inorder(a) == sorted(values)`;

const PARITY_GROUPS = `
k = len(a)
_need(all(0 <= i < len(grid) for i in a) and all(x < y for x, y in zip(a, a[1:])))
return k > 0 and all(2 * sum(grid[i][j] for i in a) <= k for j in range(len(grid[0])))`;

const DIFFERENCES = `
nums, by_index, by_value = given.list(), given.int(), given.int()
if json.loads(expected) == [-1, -1]:
    return a == [-1, -1]
i, j = a
return 0 <= i < len(nums) and 0 <= j < len(nums) and abs(i - j) >= by_index and abs(nums[i] - nums[j]) >= by_value`;

const COUNT_PATHS = `
_need(len(a) == m and all(len(row) == n and set(row) <= set(".#") for row in a))
ways = [0] * (n + 1)
for i in range(m):
    for j in range(n):
        ways[j] = (1 if i == j == 0 else ways[j] + (ways[j - 1] if j else 0)) if a[i][j] == "." else 0
return ways[n - 1] == k`;

module.exports = {
    'gray-code': ints(`
n = given.int()
return a[0] == 0 and sorted(a) == list(range(2 ** n)) and all(bin(x ^ y).count("1") == 1 for x, y in zip(a, a[1:] + a[:1]))`),
    'beautiful-arrangement-ii': ints(`
n, k = given.int(), given.int()
return sorted(a) == list(range(1, n + 1)) and len({abs(x - y) for x, y in zip(a, a[1:])}) == k`),
    'cracking-the-safe': text(`
n, k = given.int(), given.int()
return len(a) == k ** n + n - 1 and set(a) <= set("0123456789"[:k]) and len({a[i:i + n] for i in range(k ** n)}) == k ** n`),
    'custom-sort-string': text(`
order, s = given.word(), given.word()
places = [order.index(char) for char in a if char in order]
return sorted(a) == sorted(s) and places == sorted(places)`),
    'split-array-into-fibonacci-sequence': ints(`
${none}
return len(a) >= 3 and all(0 <= x < 2 ** 31 for x in a) and "".join(map(str, a)) == given.word() and all(x + y == z for x, y, z in zip(a, a[1:], a[2:]))`),
    'construct-binary-tree-from-preorder-and-postorder-traversal': tree(`
before, after = given.list(), given.list()
first, last = [], []
def walk(node, depth):
    _need(depth <= 100)
    if node:
        first.append(node[0])
        walk(node[1], depth + 1)
        walk(node[2], depth + 1)
        last.append(node[0])
walk(a, 0)
return first == before and last == after`),
    'sort-array-by-parity': ints(`
return sorted(a) == sorted(given.list()) and all(x % 2 <= y % 2 for x, y in zip(a, a[1:]))`),
    'sort-array-by-parity-ii': ints(`
return sorted(a) == sorted(given.list()) and all(x % 2 == i % 2 for i, x in enumerate(a))`),
    'three-equal-parts': ints(`
arr = given.list()
if json.loads(expected) == [-1, -1]:
    return a == [-1, -1]
i, j = a
_need(0 <= i and i + 1 < j < len(arr))
parts = ["".join(map(str, part)).lstrip("0") for part in (arr[:i + 1], arr[i + 1:j], arr[j:])]
return parts[0] == parts[1] == parts[2]`),
    'beautiful-array': ints(`
n = given.int()
_need(sorted(a) == list(range(1, n + 1)))
place = {x: i for i, x in enumerate(a)}
return not any(place[x] < place[(x + y) // 2] < place[y] for x in a for y in range(2 - x % 2, n + 1, 2) if x != y)`),
    'di-string-match': ints(`
s = given.word()
return sorted(a) == list(range(len(s) + 1)) and all((x < y) == (char == "I") for x, y, char in zip(a, a[1:], s))`),
    'find-the-shortest-superstring': text(`
return len(a) == len(expected.strip()) and all(word in a for word in given.strings())`),
    'pancake-sorting': ints(`
arr = given.list()
_need(len(a) <= 10 * len(arr) and all(1 <= k <= len(arr) for k in a))
for k in a:
    arr[:k] = arr[:k][::-1]
return arr == sorted(arr)`),
    'string-without-aaa-or-bbb': text(`
x, y = given.int(), given.int()
return a.count("a") == x and a.count("b") == y and len(a) == x + y and "aaa" not in a and "bbb" not in a`),
    'flower-planting-with-no-adjacent': ints(`
n, paths = given.int(), given.grid()
return len(a) == n and all(1 <= x <= 4 for x in a) and all(a[x - 1] != a[y - 1] for x, y in paths)`),
    'longest-duplicate-substring': text(`
s = given.word()
return len(a) == len(expected.strip()) and (a == "" or (a in s and s.find(a, s.find(a) + 1) != -1))`),
    'distant-barcodes': ints(`
return sorted(a) == sorted(given.list()) and all(x != y for x, y in zip(a, a[1:]))`),
    'maximum-nesting-depth-of-two-valid-parentheses-strings': ints(`
seq = given.word()
_need(len(a) == len(seq) and set(a) <= {0, 1})
def deepest(parts):
    depth = most = 0
    for char, part in zip(seq, a):
        if part in parts:
            depth += 1 if char == "(" else -1
            _need(depth >= 0)
            most = max(most, depth)
    _need(depth == 0)
    return most
return max(deepest({0}), deepest({1})) == (deepest({0, 1}) + 1) // 2`),
    // What is removed starts and ends where the sum so far is the same
    'remove-zero-sum-consecutive-nodes-from-linked-list': ints(`
nums = given.list()
sums = [0]
for x in nums:
    sums.append(sums[-1] + x)
at, seen, total = 0, {0}, 0
for x in a:
    at = next((i for i in range(at, len(nums)) if sums[i] == total and nums[i] == x), None)
    _need(at is not None)
    at += 1
    total += x
    _need(total not in seen)
    seen.add(total)
return sums[-1] == total`),
    'reconstruct-a-2-row-binary-matrix': rows(`
upper, lower, columns = given.int(), given.int(), given.list()
${none}
return len(a) == 2 and len(a[0]) == len(a[1]) == len(columns) and set(a[0] + a[1]) <= {0, 1} and sum(a[0]) == upper and sum(a[1]) == lower and [x + y for x, y in zip(*a)] == columns`),
    'group-the-people-given-the-group-size-they-belong-to': rows(`
sizes = given.list()
return sorted(x for group in a for x in group) == list(range(len(sizes))) and all(sizes[x] == len(group) for group in a for x in group)`),
    'find-n-unique-integers-sum-up-to-zero': ints(`
return len(a) == len(set(a)) == given.int() and sum(a) == 0`),
    'convert-integer-to-the-sum-of-two-no-zero-integers': ints(`
return len(a) == 2 and min(a) > 0 and sum(a) == given.int() and "0" not in str(a[0]) + str(a[1])`),
    'generate-a-string-with-characters-that-have-odd-counts': text(`
return len(a) == given.int() and set(a) <= set("abcdefghijklmnopqrstuvwxyz") and all(count % 2 for count in Counter(a).values())`),
    'balance-a-binary-search-tree': tree(`
values = [int(word) for word in input.split()[1:] if word != "null"]${BALANCED}`),
    'convert-sorted-list-to-binary-search-tree': tree(`
values = given.list()${BALANCED}`),
    'replace-all-s-to-avoid-consecutive-repeating-characters': text(`
s = given.word()
return len(a) == len(s) and all(x == y or y == "?" for x, y in zip(a, s)) and all("a" <= x <= "z" for x in a) and all(x != y for x, y in zip(a, a[1:]))`),
    'restore-the-array-from-adjacent-pairs': ints(`
right = json.loads(expected)
return a == right or a == right[::-1]`),
    'array-with-elements-not-equal-to-average-of-neighbors': ints(`
return sorted(a) == sorted(given.list()) and all(x + z != 2 * y for x, y, z in zip(a, a[1:], a[2:]))`),
    'find-unique-binary-string': text(`
nums = given.strings()
return len(a) == len(nums) and set(a) <= set("01") and a not in nums`),
    'find-array-given-subset-sums': ints(`
n, sums = given.int(), given.list()
found = [0]
_need(len(a) == n)
for x in a:
    found += [x + y for y in found]
return sorted(found) == sorted(sums)`),
    'find-missing-observations': ints(`
rolls, mean, n = given.list(), given.int(), given.int()
${none}
return len(a) == n and all(1 <= x <= 6 for x in a) and sum(a) + sum(rolls) == mean * (n + len(rolls))`),
    'valid-arrangement-of-pairs': rows(`
return sorted(a) == sorted(given.grid()) and all(x[1] == y[0] for x, y in zip(a, a[1:]))`),
    'find-subsequence-of-length-k-with-the-largest-sum': ints(`
nums, k = given.list(), given.int()
return len(a) == k and _subsequence(a, nums) and sum(a) == sum(sorted(nums)[-k:])`),
    'recover-the-original-array': ints(`
nums = given.list()
k = min(a) - min(nums)
return k > 0 and sorted([x - k for x in a] + [x + k for x in a]) == sorted(nums)`),
    'maximum-points-in-an-archery-competition': ints(`
arrows, alice = given.int(), given.list()
score = lambda bob: sum(i for i in range(12) if bob[i] > alice[i])
return len(a) == 12 and min(a) >= 0 and sum(a) == arrows and score(a) == score(json.loads(expected))`),
    'subarray-with-elements-greater-than-varying-threshold': number(`
nums, threshold = given.list(), given.int()
if int(expected) == -1:
    return a == -1
_need(a > 0)
run = 0
for x in nums:
    run = run + 1 if x * a > threshold else 0
    if run == a:
        return True
return False`),
    'convert-an-array-into-a-2d-array-with-conditions': rows(`
nums = given.list()
return sorted(x for row in a for x in row) == sorted(nums) and all(len(set(row)) == len(row) > 0 for row in a) and len(a) == max(Counter(nums).values())`),
    'modify-graph-edge-weights': rows(`
n, edges, source, target, wanted = given.int(), given.grid(), given.int(), given.int(), given.int()
${none}
weights = {frozenset(edge[:2]): edge[2] for edge in edges}
_need(len(a) == len(edges) and {frozenset(edge[:2]) for edge in a} == set(weights))
near = [[] for _ in range(n)]
for x, y, weight in a:
    old = weights[frozenset((x, y))]
    _need(1 <= weight <= 2 * 10 ** 9 if old == -1 else weight == old)
    near[x].append((y, weight))
    near[y].append((x, weight))
away = {source: 0}
open_nodes = set(range(n))
while open_nodes:
    node = min(open_nodes, key=lambda x: away.get(x, 10 ** 18))
    open_nodes.remove(node)
    for other, weight in near[node]:
        away[other] = min(away.get(other, 10 ** 18), away.get(node, 10 ** 18) + weight)
return away[target] == wanted`),
    'find-a-good-subset-of-the-matrix': ints(`
grid = given.grid()
${none}${PARITY_GROUPS}`),
    'neither-minimum-nor-maximum': number(`
nums = given.list()
return a == -1 if len(nums) < 3 else a in nums and min(nums) < a < max(nums)`),
    'longest-unequal-adjacent-groups-subsequence-i': strings(`
words, groups = given.strings(), given.list()
group = dict(zip(words, groups))
return len(a) == len(json.loads(expected)) and _subsequence(a, words) and all(group[x] != group[y] for x, y in zip(a, a[1:]))`),
    'longest-unequal-adjacent-groups-subsequence-ii': strings(`
words, groups = given.strings(), given.list()
group = dict(zip(words, groups))
near = lambda x, y: len(x) == len(y) and sum(p != q for p, q in zip(x, y)) == 1
return len(a) == len(json.loads(expected)) and _subsequence(a, words) and all(group[x] != group[y] and near(x, y) for x, y in zip(a, a[1:]))`),
    'find-indices-with-index-and-value-difference-i': ints(DIFFERENCES),
    'find-indices-with-index-and-value-difference-ii': ints(DIFFERENCES),
    'divide-array-into-arrays-with-max-difference': rows(`
nums, k = given.list(), given.int()
${none}
return sorted(x for row in a for x in row) == sorted(nums) and all(len(row) == 3 and max(row) - min(row) <= k for row in a)`),
    'construct-2d-grid-matching-graph-layout': rows(`
n, edges = given.int(), given.grid()
_need(sorted(x for row in a for x in row) == list(range(n)) and len({len(row) for row in a}) == 1)
found = {frozenset(pair) for row in a for pair in zip(row, row[1:])} | {frozenset(pair) for above, below in zip(a, a[1:]) for pair in zip(above, below)}
return found == {frozenset(edge) for edge in edges}`),
    'balanced-k-factor-decomposition': ints(`
n, k = given.int(), given.int()
product = 1
for x in a:
    product *= x
best = json.loads(expected)
return len(a) == k and min(a) > 0 and product == n and max(a) - min(a) == max(best) - min(best)`),
    'generate-schedule': rows(`
n = given.int()
${none}
return sorted(a) == [[x, y] for x in range(n) for y in range(n) if x != y] and all(not set(x) & set(y) for x, y in zip(a, a[1:]))`),
    'majority-frequency-characters': text(`
return sorted(a) == sorted(expected.strip())`),
    'create-grid-with-exactly-one-path': strings(`
m, n, k = given.int(), given.int(), 1${COUNT_PATHS}`),
    'create-grid-with-exactly-k-paths-i': strings(`
m, n, k = given.int(), given.int(), given.int()
${none}${COUNT_PATHS}`),
    'create-grid-with-exactly-k-paths-ii': strings(`
k = given.int()
m, n = len(a), len(a[0])
_need(m <= 25 and n <= 25)${COUNT_PATHS}`),
    'rearrange-string-to-avoid-character-pair': text(`
s, x, y = given.word(), given.word(), given.word()
return sorted(a) == sorted(s) and x not in a[:a.rfind(y) + 1]`),
    'maximum-product-pair-with-target-sum': ints(`
nums, target = given.list(), given.int()
best = json.loads(expected)
if best == [-1, -1]:
    return a == best
i, j = a
return min(a) >= 0 and nums[i] > nums[j] and nums[i] + nums[j] == target and nums[i] * nums[j] == nums[best[0]] * nums[best[1]]`),
    'prime-subset-selection-i': ints(`
n, s = given.int(), given.int()
return len(a) == len(json.loads(expected)) and all(x < y for x, y in zip(a, a[1:])) and sum(a) <= s and all(2 <= x <= n and all(x % d for d in range(2, int(x ** 0.5) + 1)) for x in a)`),
    'valid-prefix-sum-rearrangement': ints(`
nums, k = given.list(), given.int()
${none}
total, sums = 0, set()
for x in a:
    total += x
    sums.add(total)
return sorted(a) == sorted(nums) and k not in sums`),
    'reformat-the-string': text(`
if expected.strip() == "":
    return a == ""
return sorted(a) == sorted(given.word()) and all(x.isdigit() != y.isdigit() for x, y in zip(a, a[1:]))`),
    'find-valid-matrix-given-row-and-column-sums': rows(`
by_row, by_column = given.list(), given.list()
return len(a) == len(by_row) and all(len(row) == len(by_column) and min(row) >= 0 for row in a) and [sum(row) for row in a] == by_row and [sum(column) for column in zip(*a)] == by_column`),
    'maximum-split-of-positive-even-integers': ints(`
return len(a) == len(set(a)) == len(json.loads(expected)) and all(x > 0 and x % 2 == 0 for x in a) and (a == [] or sum(a) == given.int())`),
    'stamping-the-sequence': ints(`
stamp, target = given.word(), given.word()
${none}
_need(len(a) <= 10 * len(target))
s = ["?"] * len(target)
for i in a:
    _need(0 <= i <= len(target) - len(stamp))
    s[i:i + len(stamp)] = stamp
return "".join(s) == target`),
    'wiggle-sort-ii': ints(`
return sorted(a) == sorted(given.list()) and all(x < y if i % 2 == 0 else x > y for i, (x, y) in enumerate(zip(a, a[1:])))`)
};
