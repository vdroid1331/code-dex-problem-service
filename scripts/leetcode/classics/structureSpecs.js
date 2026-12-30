// Problems with nodes, objects and threads of nodeKinds.js, moreSpecials.js and threads.js, in the form of moreSpecs.js.
const { custom } = require('./customChecker');
const { callsOf, chain, naryTree } = require('./random');

const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const sizes = (list, make, times = 3) => range(times).flatMap(() => list.map(size => make(...[size].flat())));
const text = value => JSON.stringify(value);
/** A tree in level order without the quotation marks around its values. */
const plainText = tree => `[${tree.map(value => value ?? 'null').join(',')}]`;

/** Whether a list of picks has each of `count` things about as often as the others. */
const EVENLY = `
def _evenly(picks, count):
    counts, mean = Counter(picks), len(picks) / count
    return len(counts) <= count and all(abs(n - mean) <= 7 * mean ** 0.5 + 7 for n in counts.values()) and (len(counts) == count or mean < 60)
`;
/** How often a random method is called. */
const often = (name, count) => range(count).map(() => name);

const checkers = {
    listPicks: custom(`${EVENLY}
def _check(input, expected, actual):
    lines = input.split("\\n")
    nums, picks = lines[1].split(), json.loads(actual)
    values = Counter(map(int, nums))
    if len(picks) != sum(line == "getRandom" for line in lines) or not all(type(pick) is int and pick in values for pick in picks):
        return False
    counts = Counter(picks)
    return all(abs(counts[value] - len(picks) * n / len(nums)) <= 7 * (len(picks) * n / len(nums)) ** 0.5 + 7 for value, n in values.items())
`),
    indexPicks: custom(`${EVENLY}
def _check(input, expected, actual):
    lines = input.split("\\n")
    calls = [int(line.split()[1]) for line in lines if line.startswith("pick")]
    nums = list(map(int, lines[1].split()))
    picks = json.loads(actual)
    if len(picks) != len(calls) or not all(type(pick) is int and 0 <= pick < len(nums) and nums[pick] == target for pick, target in zip(picks, calls)):
        return False
    return all(_evenly([pick for pick, other in zip(picks, calls) if other == target], nums.count(target)) for target in set(calls))
`),
    circlePoints: custom(`${EVENLY}
def _check(input, expected, actual):
    radius, x, y, count = map(float, input.split("\\n")[:4])
    points = json.loads(actual)
    if len(points) != count or not all(len(point) == 2 for point in points):
        return False
    points = [((a - x) / radius, (b - y) / radius) for a, b in points]
    if not all(a * a + b * b <= 1 + 1e-5 for a, b in points):
        return False
    # Four rings of the same area, each in four quarters
    parts = [(min(3, int((a * a + b * b) * 4)), a > 0, b > 0) for a, b in points]
    return (count < 50 or len(set(points)) > count / 2) and _evenly(parts, 16)
`),
    rectanglePoints: custom(`${EVENLY}
def _check(input, expected, actual):
    lines = input.split("\\n")
    rects = [list(map(int, line.split())) for line in lines if len(line.split()) == 4]
    points = json.loads(actual)
    if len(points) != sum(line == "pick" for line in lines):
        return False
    areas, found = [(c - a + 1) * (d - b + 1) for a, b, c, d in rects], Counter()
    for x, y in points:
        if type(x) is not int or type(y) is not int:
            return False
        at = next((i for i, (a, b, c, d) in enumerate(rects) if a <= x <= c and b <= y <= d), -1)
        if at < 0:
            return False
        found[at] += 1
    for i, area in enumerate(areas):
        mean = len(points) * area / sum(areas)
        if abs(found[i] - mean) > 7 * mean ** 0.5 + 7:
            return False
    return sum(areas) > 1000 or _evenly(list(map(tuple, points)), sum(areas))
`),
    flips: custom(`${EVENLY}
def _check(input, expected, actual):
    m, n, _, *calls = input.split("\\n")
    m, n, results = int(m), int(n), json.loads(actual)
    if len(calls) != len(results):
        return False
    used, firsts = set(), []
    for call, result in zip(calls, results):
        if call == "reset":
            if result is not None:
                return False
            used = set()
            continue
        i, j = result
        if type(i) is not int or type(j) is not int or not (0 <= i < m and 0 <= j < n) or (i, j) in used:
            return False
        if not used:
            firsts.append((i, j))
        used.add((i, j))
    return m * n > 100 or _evenly(firsts, m * n)
`),
    allowedPicks: custom(`${EVENLY}
def _check(input, expected, actual):
    lines = input.split("\\n")
    n, picks = int(lines[0]), json.loads(actual)
    blacklist = set(map(int, lines[2].split()))
    calls = sum(line == "pick" for line in lines)
    if len(picks) != calls or not all(type(pick) is int and 0 <= pick < n and pick not in blacklist for pick in picks):
        return False
    count = n - len(blacklist)
    # With many numbers, each tenth of them
    if count > 1000:
        return _evenly([pick * 10 // n for pick in picks], 10) if len(blacklist) * 1000 < n else len(set(picks)) > calls / 3
    return _evenly(picks, count)
`),
    // The leaves get other values, so that a tree that stands for something else gives something else
    sameExpression: custom(`
_PRIME = 2**61 - 1

def _apply(sign, a, b):
    return {"+": a + b, "-": a - b, "*": a * b, "/": a * pow(b, _PRIME - 2, _PRIME)}[sign] % _PRIME

def _parse(text):
    values, signs, count = [], [], 0
    def close(low):
        while signs and signs[-1] != "(" and (1 if signs[-1] in "+-" else 2) >= low:
            b, a = values.pop(), values.pop()
            values.append(_apply(signs.pop(), a, b))
    for c in text:
        if c.isdigit():
            count += 1
            values.append(pow(1000003, count * 7 + int(c), _PRIME))
        elif c == "(":
            signs.append(c)
        elif c == ")":
            close(1)
            signs.pop()
        else:
            close(1 if c in "+-" else 2)
            signs.append(c)
    close(1)
    return values[0]

def _check(input, expected, actual):
    items = [None if item.strip() == "null" else item.strip() for item in actual.strip()[1:-1].split(",")]
    nodes = [[item, None, None] if item else None for item in items]
    children = iter(nodes[1:])
    for node in nodes:
        if node:
            node[1], node[2] = next(children, None), next(children, None)
    seen, text = 0, []
    def value(node):
        nonlocal seen
        sign, left, right = node
        if sign.isdigit():
            if left or right or len(sign) != 1:
                raise ValueError
            seen += 1
            text.append(sign)
            return pow(1000003, seen * 7 + int(sign), _PRIME)
        a = value(left)
        text.append(sign)
        return _apply(sign, a, value(right))
    result = value(nodes[0])
    return "".join(text) == input.replace("(", "").replace(")", "").strip() and result == _parse(input.strip())
`),
    molecules: custom(`
def _check(input, expected, actual):
    actual = actual.strip()
    parts = [actual[i:i + 3] for i in range(0, len(actual), 3)]
    return len(actual) == len(input.strip()) and all(sorted(part) == ["H", "H", "O"] for part in parts)
`),
    meals: custom(`
def _check(input, expected, actual):
    n, owner, ready, meals = int(input), [None] * 5, {}, Counter()
    for who, fork, what in json.loads(actual):
        if fork:
            at = (who + fork - 1) % 5
        if what == 3:
            if fork or owner[who] != who or owner[(who + 1) % 5] != who or ready.get(who):
                return False
            ready[who] = True
            meals[who] += 1
        elif what == 1:
            if owner[at] is not None or ready.get(who):
                return False
            owner[at] = who
        else:
            if owner[at] != who or not ready.get(who):
                return False
            owner[at] = None
            if owner[who] != who and owner[(who + 1) % 5] != who:
                ready[who] = False
    return owner == [None] * 5 and all(meals[who] == n for who in range(5))
`),
    crossing: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    cars, directions = lines[1].split(), lines[3].split()
    road, left = "A", dict(zip(cars, directions))
    for event in actual.split(", "):
        kind, what = event.split()
        if kind == "green":
            if what == road:
                return False
            road = what
        elif ("B" if int(left.pop(what)) > 2 else "A") != road:
            return False
    return not left
`)
};

const TREES = [[3, 0], [7, 0], [12, 0.5], [40, 0], [200, 0], [1000, 0], [60, 1]]; // [nodes, how thin]

/** A quad tree for a grid of 2^depth in each direction, as the items of its nodes. */
function quadTree(r, depth, share) {
    const make = level => {
        if(level === 0 || r.chance(0.3)) return { leaf: 1, value: r.chance(share) ? 1 : 0 };
        const children = range(4).map(() => make(level - 1));
        return children.every(child => child.leaf && child.value === children[0].value) ? { leaf: 1, value: children[0].value } : { leaf: 0, value: 1, children };
    };
    const nodes = [make(depth)];
    for(const node of nodes) if(node) nodes.push(...(node.children ?? [null, null, null, null]));
    while(nodes.at(-1) === null) nodes.pop();
    return plainText(nodes.map(node => node && `[${node.leaf},${node.value}]`));
}

/** Lists of a multilevel list, where each has at most one list below it in the next level. */
function multilevel(r, levels, most) {
    const parts = [];
    let next = 1;
    let nulls = 0;
    for(let i = 0; i < levels; i++) {
        const length = r.int(1, most);
        parts.push(...range(nulls).map(() => null), ...range(length, next), ...(i < levels - 1 ? [null] : []));
        next += length;
        nulls = r.int(0, length - 1);
    }
    return plainText(parts);
}

function polynomial(r, terms, top) { return r.rising(terms, 0, top).reverse().map(power => [r.pick([-1, 1]) * r.int(1, 1000), power]); }

/** An expression with digits. Without a sign of its own for a part, that part is in brackets sometimes. */
function expression(r, digits, brackets) {
    if(digits === 1) return String(r.int(0, 9));
    const left = r.int(1, digits - 1);
    const part = count => {
        const inner = expression(r, count, brackets);
        return count > 1 && r.chance(brackets) ? `(${inner})` : inner;
    };
    return part(left) + r.pick('+-*/') + part(digits - left);
}

/** A tree with a sum of these letters. */
function sumTree(r, letters) {
    const build = part => part.length === 1 ? { value: part } : (at => ({ value: '+', left: build(part.slice(0, at)), right: build(part.slice(at)) }))(r.int(1, part.length - 1));
    const nodes = [build(letters)];
    for(const node of nodes) if(node) nodes.push(node.left ?? null, node.right ?? null);
    while(nodes.at(-1) === null) nodes.pop();
    return plainText(nodes.map(node => node && node.value));
}

function ropeTree(r, leaves) {
    const build = count => {
        if(count === 1) return { value: r.text(r.int(1, 50)) };
        const left = build(r.int(1, count - 1));
        const right = r.chance(0.1) ? undefined : build(count - r.int(1, count - 1));
        const length = node => node ? Number(node.value) || node.value.length : 0;
        return { value: String(length(left) + length(right)), left, right };
    };
    const root = build(leaves);
    const nodes = [root];
    for(const node of nodes) if(node) nodes.push(node.left ?? null, node.right ?? null);
    while(nodes.at(-1) === null) nodes.pop();
    return [plainText(nodes.map(node => node && node.value)), r.int(1, Number(root.value) || root.value.length)];
}

function nestedText(r, items, depth) {
    const make = (count, level) => range(count).map(() => level > 0 && r.chance(0.4) ? make(r.int(0, 4), level - 1) : r.int(-1000, 1000));
    return text(make(items, depth));
}

/** Tokens of a postfix expression whose divisions have no rest, and with small numbers. */
function postfix(r, count) {
    const build = n => {
        if(n === 1) {
            const value = r.int(1, r.pick([9, 100]));
            return { tokens: [String(value)], value };
        }
        const at = r.int(1, n - 1);
        const [a, b] = [build(at), build(n - at)];
        const signs = ['+', '-', ...(Math.abs(a.value * b.value) < 1e6 ? ['*', '*'] : []), ...(b.value !== 0 && a.value % b.value === 0 ? ['/', '/'] : [])];
        const sign = r.pick(signs);
        return { tokens: [...a.tokens, ...b.tokens, sign], value: { '+': a.value + b.value, '-': a.value - b.value, '*': a.value * b.value, '/': a.value / b.value }[sign] };
    };
    return build(count).tokens;
}

function website(r, pages, hosts) {
    const names = range(hosts).map(i => `http://${['news', 'shop', 'blog'][i]}.site${i}.com`);
    const urls = range(pages).map(i => i < hosts ? names[i] : `${r.chance(0.85) ? names[0] : r.pick(names)}/${r.text(3)}${i}`);
    const edges = [...range(pages - 1, 1).map(i => [r.int(Math.floor((i - 1) / 8), Math.max(0, Math.floor(i / 3))), i]), ...r.many(pages, () => [r.int(0, pages - 1), r.int(0, pages - 1)])];
    return [urls, edges, urls[0]];
}

const quote = lines => `[${lines.map(line => `"${line}"`).join(',')}]`;

const free = [
    { slug: 'peeking-iterator', className: 'PeekingIterator', change: 'iterator', init: 'int[] nums', calls: ['peek() int', 'next() int', 'hasNext() bool'], samples: [[[1, 2, 3], ['next', 'peek', 'next', 'next', 'hasNext']]], tests: r => [
        [[5], ['hasNext', 'peek', 'hasNext', 'peek', 'next', 'hasNext']], [[1, 1], ['peek', 'next', 'hasNext', 'next', 'hasNext']], [[4, 9], ['next', 'next', 'hasNext']],
        ...sizes([3, 8, 20, 100, 400], n => {
            const calls = [];
            for(let left = n; left > 0;) {
                const call = r.pick(['peek', 'next', 'hasNext']);
                calls.push(call);
                if(call === 'next') left--;
            }
            return [r.ints(n, 1, 1000), [...calls, 'hasNext']];
        }, 4)] },
    { slug: 'flatten-nested-list-iterator', special: 'nestedIterator', samples: [['[[1,1],2,[1,1]]'], ['[1,[4,[6]]]']], tests: r => [['[]'], ['[[]]'], ['[[],[[]],3,[[],[]]]'], ['[0]'], ['[[[[[-7]]]]]'], [`${'['.repeat(50)}8${']'.repeat(50)}`], ...sizes([[3, 2], [8, 3], [30, 4], [100, 5], [500, 3]], (n, depth) => [nestedText(r, n, depth)], 4)] },
    { slug: 'linked-list-random-node', className: 'Solution', init: 'ListNode head', calls: ['getRandom() int'], checker: checkers.listPicks, samples: [[[1, 2, 3], ['getRandom', 'getRandom', 'getRandom', 'getRandom', 'getRandom']]], tests: r => [
        [[7], often('getRandom', 3)], [[4, 4], often('getRandom', 5)], [[1, 2], often('getRandom', 3000)], ...sizes([3, 5, 10, 30, 100], n => [r.ints(n, -100, 100), often('getRandom', 3000)])] },
    { slug: 'random-pick-index', className: 'Solution', init: 'int[] nums', calls: ['pick(int target) int'], checker: checkers.indexPicks, samples: [[[1, 2, 3, 3, 3], ['pick 3', 'pick 1', 'pick 3']]], tests: r => [
        [[7], often('pick 7', 3)], [[1, 2], ['pick 1', 'pick 2', 'pick 1']], [[4, 4], often('pick 4', 3000)], ...sizes([[3, 1], [6, 2], [20, 3], [100, 10], [300, 5]], (n, top) => {
            const nums = r.ints(n, 1, top);
            return [nums, r.many(3000, () => `pick ${r.pick(nums)}`)];
        })] },
    { slug: 'generate-random-point-in-a-circle', className: 'Solution', init: 'double radius, double x_center, double y_center', calls: ['randPoint() double[]'], checker: checkers.circlePoints, samples: [[1.0, 0.0, 0.0, often('randPoint', 3)]], tests: r => [
        [1.0, 0.0, 0.0, often('randPoint', 2000)], [10.0, 5.0, -7.5, often('randPoint', 2000)], [0.01, -73839.1, -3289891.3, often('randPoint', 5)], [100000000.0, 0.0, 0.0, often('randPoint', 2000)],
        ...sizes([3, 50, 1000, 2000, 2000], count => [r.int(1, 1000) / 8, r.int(-1000, 1000) / 4, r.int(-1000, 1000) / 4, often('randPoint', count)])] },
    { slug: 'random-point-in-non-overlapping-rectangles', className: 'Solution', init: 'int[][] rects', calls: ['pick() int[]'], checker: checkers.rectanglePoints, samples: [[[[-2, -2, 1, 1], [2, 2, 4, 6]], often('pick', 5)]], tests: r => [
        [[[0, 0, 1, 1]], often('pick', 2000)], [[[-5, -5, 2, -4]], often('pick', 4000)], [[[0, 0, 1, 1], [100, 100, 1100, 1100]], often('pick', 3000)],
        ...sizes([[2, 4], [5, 10], [20, 6], [100, 30], [100, 1500]], (count, size) => {
            const places = r.distinct(count, 0, 399).map(at => [at % 20, Math.floor(at / 20)]);
            return [places.map(([i, j]) => [i, j].map(k => k * 2000 - 20000)).map(([x, y]) => [x, y, x + r.int(1, size), y + r.int(1, size)]), often('pick', 3000)];
        })] },
    { slug: 'random-flip-matrix', className: 'Solution', init: 'int m, int n', calls: ['flip() int[]', 'reset() void'], checker: checkers.flips, samples: [[3, 1, ['flip', 'flip', 'flip', 'reset', 'flip']]], tests: r => [
        [1, 1, ['flip', 'reset', 'flip']], [10000, 10000, [...often('flip', 900), 'reset', ...often('flip', 99)]], [1, 2, range(1000).map(i => ['flip', 'reset'][i % 2])], [2, 2, range(1000).map(i => ['flip', 'flip', 'flip', 'flip', 'reset'][i % 5])],
        ...sizes([[2, 3], [5, 4], [30, 30], [1000, 2000]], (m, n) => {
            let left = m * n;
            return [m, n, range(1000).map(() => {
                if(left === 0 || r.chance(0.3)) {
                    left = m * n;
                    return 'reset';
                }
                left--;
                return 'flip';
            })];
        }, 4)] },
    { slug: 'random-pick-with-blacklist', className: 'Solution', init: 'int n, int[] blacklist', calls: ['pick() int'], checker: checkers.allowedPicks, samples: [[7, [2, 3, 5], often('pick', 7)]], tests: r => [
        [1, [], often('pick', 3)], [2, [0], often('pick', 5)], [4, [0, 1], often('pick', 2000)], [1000000000, [], often('pick', 3000)], [1000000000, [0, 999999999, 5], often('pick', 3000)], [30001, range(30000), often('pick', 20)], [30000, range(29990, 10), often('pick', 3000)],
        ...sizes([[5, 3], [10, 4], [50, 25], [1000, 950], [1000000, 20000]], (n, count) => [n, r.distinct(count, 0, n - 1), often('pick', 3000)])] },
    { slug: 'encode-and-decode-tinyurl', special: 'shortUrls', samples: [['https://leetcode.com/problems/design-tinyurl']], tests: r => [['http://a'], ['https://tinyurl.com/4e9iAk'], ['http://a.com/?x=1&y=2#top'], ['http://127.0.0.1:8080/a%20b/+c'], ...sizes([10, 30, 100, 1000, 9980], n => [`http${r.pick(['', 's'])}://${r.text(3)}.com/${r.text(n, 'abcdefgh0123456789/-_?=&.')}`])] },
    { slug: 'complete-binary-tree-inserter', className: 'CBTInserter', change: 'treeResult', init: 'TreeNode root', calls: ['insert(int val) int', 'get_root() TreeNode'], samples: [[[1, 2], ['insert 3', 'insert 4', 'get_root']]], tests: r => [
        [[0], ['get_root', 'insert 0', 'get_root', 'insert 0', 'get_root']], [[1, 2, 3], ['insert 4', 'insert 5', 'insert 6', 'insert 7', 'insert 8', 'get_root']],
        ...sizes([[3, 5], [6, 10], [31, 40], [300, 500], [1000, 1000]], (n, count) => [r.ints(n, 0, 5000), [...callsOf(r, count, [[60, () => `insert ${r.int(0, 5000)}`], [1, () => 'get_root']]), 'get_root']], 4)] },
    { slug: 'flatten-a-multilevel-doubly-linked-list', special: 'multilevelList', samples: [['[1,2,3,4,5,6,null,null,null,7,8,9,10,null,null,11,12]'], ['[1,2,null,3]'], ['[]']], tests: r => [['[5]'], ['[1,2,3]'], ['[1,null,2,null,3]'], ['[1,2,null,null,3,4,null,null,5]'], ...sizes([[2, 3], [3, 6], [5, 10], [20, 30], [30, 30], [200, 2]], (levels, most) => [multilevel(r, levels, most)], 4)] },
    { slug: 'serialize-and-deserialize-bst', special: 'serializeTree', samples: [[[2, 1, 3]], [[]]], tests: r => [[[0]], [[10000, 0]], [chain(range(500).reverse())], [chain(range(500), () => 'right')], ...sizes([4, 10, 50, 300, 2000, 10000], n => [r.searchTree(r.distinct(n, 0, 10000))])] },
    { slug: 'logical-or-of-two-binary-grids-represented-as-quad-trees', special: 'quadTreeOr', samples: [['[[0,1],[1,1],[1,1],[1,0],[1,0]]', '[[0,1],[1,1],[0,1],[1,1],[1,0],null,null,null,null,[1,0],[1,0],[1,1],[1,1]]'], ['[[1,0]]', '[[1,0]]']], tests: r => [
        ['[[1,1]]', '[[1,0]]'], ['[[1,0]]', '[[0,1],[1,0],[1,1],[1,1],[1,0]]'], ['[[0,1],[1,0],[1,1],[1,1],[1,0]]', '[[0,1],[1,1],[1,0],[1,0],[1,1]]'], ...sizes([1, 2, 3, 4, 6, 7], depth => [quadTree(r, depth, r.pick([0.3, 0.6])), quadTree(r, depth, r.pick([0.3, 0.6]))], 4)] },
    { slug: 'print-binary-tree', special: 'printTree', samples: [[[1, 2]], [[1, 2, 3, null, 4]]], tests: r => [[[0]], [[-99, null, 99]], [chain(range(8))], [chain(range(10), i => i % 2 ? 'left' : 'right')], ...sizes([3, 5, 8, 14], n => {
        for(;;) {
            const tree = r.tree(r.ints(n, -99, 99));
            if(tree.length < 600) return [tree];
        }
    }, 5)] },
    { slug: 'employee-importance', special: 'employees', samples: [['[[1,5,[2,3]],[2,3,[]],[3,3,[]]]', 1], ['[[1,2,[5]],[5,-3,[]]]', 5]], tests: r => [['[[7,0,[]]]', 7], ['[[2,-100,[1]],[1,100,[]]]', 2], ...sizes([3, 6, 20, 100, 700, 2000], n => {
        const ids = r.distinct(n, 1, 2000);
        const below = ids.map(() => []);
        for(let i = 1; i < n; i++) below[r.int(Math.max(0, i - 6), i - 1)].push(ids[i]);
        return [text(r.shuffle(ids.map((id, i) => [id, r.int(-100, 100), below[i]]))), ids[r.int(0, Math.min(n - 1, 3))]];
    }, 4)] },
    { slug: 'find-a-corresponding-node-of-a-binary-tree-in-a-clone-of-that-tree', special: 'nodeInCopy', samples: [[[7, 4, 3, null, null, 6, 19], 3], [[7], 7], [[8, null, 6, null, 5, null, 4, null, 3, null, 2, null, 1], 4]], tests: r => [[[1, 2], 1], [[1, 2, 3], 2], ...sizes(TREES, (n, thin) => {
        const values = r.distinct(n, 1, 10000);
        return [r.tree(values, thin), r.pick(values)];
    })] },

    { slug: 'print-in-order', special: 'printInOrder', samples: [[[1, 2, 3]], [[1, 3, 2]]], tests: () => [[[2, 1, 3]], [[2, 3, 1]], [[3, 1, 2]], [[3, 2, 1]]] },
    { slug: 'print-foobar-alternately', special: 'fooBar', samples: [[1], [2]], tests: () => [3, 4, 5, 10, 17, 50, 100, 250, 500, 999, 1000].map(n => [n]) },
    { slug: 'print-zero-even-odd', special: 'zeroEvenOdd', samples: [[2], [5]], tests: () => [1, 3, 4, 6, 10, 17, 50, 99, 250, 500, 999, 1000].map(n => [n]) },
    { slug: 'building-h2o', special: 'water', checker: checkers.molecules, samples: [['HOH'], ['OOHHHH']], tests: r => [['HHO'], ['OHH'], ['HHHHHHOOO'], ['OOOHHHHHH'], ...[4, 5, 8, 12, 16, 20, 20, 20].map(n => [r.shuffle([...'HHO'.repeat(n)]).join('')])] },
    { slug: 'fizz-buzz-multithreaded', special: 'fizzBuzz', samples: [[15], [5]], tests: () => [1, 2, 3, 4, 6, 14, 16, 30, 31, 45, 50].map(n => [n]) },
    { slug: 'the-dining-philosophers', special: 'philosophers', checker: checkers.meals, samples: [[1]], tests: () => [2, 3, 4, 5, 7, 10, 20, 30, 45, 59, 60].map(n => [n]) },

    { slug: 'longest-absolute-file-path', special: 'pathTree', samples: [['dir\\n\\tsubdir1\\n\\tsubdir2\\n\\t\\tfile.ext'], ['dir\\n\\tsubdir1\\n\\t\\tfile1.ext\\n\\t\\tsubsubdir1\\n\\tsubdir2\\n\\t\\tsubsubdir2\\n\\t\\t\\tfile2.ext'], ['a']], tests: r => [
        ['a.b'], ['a\\nb.txt'], ['a\\n\\tb\\n\\t\\tc'], ['file1.txt\\nfile2.txt\\nlongfile.txt'], ['a b\\n\\tc d.e f\\n\\tg'], ['a\\n\\tb\\n\\t\\tx.y\\nc\\n\\tlong.txt'],
        ...sizes([4, 10, 40, 200, 500], n => {
            const lines = [];
            let [depth, isFile] = [-1, false];
            for(let i = 0; i < n; i++) {
                depth = i === 0 ? 0 : r.int(0, Math.min(12, isFile ? depth : depth + 1));
                isFile = r.chance(0.3);
                lines.push('\\t'.repeat(depth) + r.text(r.int(1, 6), 'abcXYZ019') + (isFile ? `.${r.text(3)}` : ''));
            }
            return [lines.join('\\n')];
        }, 4)] },
    { slug: 'remove-comments', special: 'sourceLines', samples: [[quote(['/*Test program */', 'int main()', '{ ', '  // variable declaration ', 'int a, b, c;', '/* This is a test', '   multiline  ', '   comment for ', '   testing */', 'a = b + c;', '}'])], [quote(['a/*comment', 'line', 'more_comment*/b'])]], tests: r => [
        [quote(['a //b'])], [quote(['/*/ a */ b'])], [quote(['a/*/b//*c', 'blank', 'd/*/e*//f'])], [quote(['a//*b//*c', 'blank', 'd//*e/*/f'])], [quote(['// all', 'x'])], [quote(['x = 4 / 2 * 3;', '', 'y'])], [quote(['a/**/b/* */c', '//*', 'd'])],
        ...sizes([3, 8, 30, 100], n => {
            const pieces = ['a', ' ', 'x = 1;', '/', '*', '//', '/*', '*/', 'b*c', ' /* ', '*/ '];
            const lines = r.many(n - 1, () => r.many(r.int(0, 7), () => r.pick(pieces)).join(''));
            return [quote([...lines, '*/ end */ //'])];
        }, 6)].filter(([source]) => {
        // Every comment has to end
        const joined = source.slice(2, -2).split('","').join('\n');
        return !joined.replace(/\/\/.*|\/\*[^]*?\*\//g, '').includes('/*');
    }) },
    { slug: 'valid-tic-tac-toe-state', special: 'boardWithSpaces', samples: [['O  ', '   ', '   '], ['XOX', ' X ', '   '], ['XOX', 'O O', 'XOX']].map(rows => [quote(rows)]), tests: r => [['   ', '   ', '   '], ['XXX', '   ', 'OOO'], ['XXX', 'OO ', '   '], ['XXX', 'OOX', 'OOX'], ['XXX', 'XOO', 'OOX'], ['OOO', 'XX ', 'X  '], ['OXX', 'XOX', 'OXO'], ['XOX', 'XOX', 'XOX'], ['OXO', 'XOX', 'OXO'], ...r.many(12, i => {
        // A game that goes on until somebody has won, or with one square changed after it
        const cells = [...'         '];
        const wins = side => [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].some(line => line.every(at => cells[at] === side));
        r.shuffle(range(9)).slice(0, r.int(3, 9)).forEach((at, turn) => { if(!wins('X') && !wins('O')) cells[at] = 'XO'[turn % 2]; });
        if(i % 3 === 2) cells[r.int(0, 8)] = r.pick('XO ');
        return [0, 3, 6].map(from => cells.slice(from, from + 3).join(''));
    })].map(rows => [quote(rows)]) },
    { slug: 'check-if-word-can-be-placed-in-crossword', special: 'crossword', samples: [[quote(['# #', '  #', '#c ']), 'abc'], [quote([' #a', ' #c', ' #a']), 'ac'], [quote(['# #', '  #', '# c']), 'ca']], tests: r => [
        [quote([' ']), 'a'], [quote(['#']), 'a'], [quote(['   ']), 'ab'], [quote(['  #']), 'ab'], [quote(['c a']), 'abc'], [quote(['a', 'b']), 'ba'],
        ...sizes([[3, 4], [6, 6], [20, 30], [150, 200], [400, 500]], (rows, columns) => {
            const board = r.grid(rows, columns, () => r.pick('######ab     '));
            const word = r.text(r.int(2, r.pick([4, 6])), 'ab');
            return [quote(board.map(row => row.join(''))), word];
        }, 4)] },
    { slug: 'count-valid-word-occurrences', special: 'wordChunks', samples: [[quote(['hello wor', 'ld hello']), ['hello', 'world', 'wor']], [quote(['a-b a--b ', 'a-', 'b']), ['a-b', 'a', 'b']], [quote(['-cat dog- mouse']), ['cat', 'dog', 'mouse', 'cat-dog']]], tests: r => [
        [quote(['a']), ['a']], [quote([' ']), ['a']], [quote(['-', '-', 'a', '-', 'b', ' ']), ['a-b', 'a']], [quote(['a-', '-b-c']), ['b-c', 'a', 'a-b']],
        ...sizes([5, 20, 100, 1000, 20000], n => {
            const words = r.distinctTexts(Math.min(8, n), 1, 3, 'abc');
            const joined = r.many(n, () => r.pick(words) + r.pick([' ', '-', ' ', '--', ' -', '- '])).join('');
            const cuts = [0, ...r.sorted(r.int(1, Math.min(n, 1000)), 1, joined.length - 1), joined.length].filter((cut, i, all) => cut !== all[i - 1]);
            return [quote(cuts.slice(1).map((cut, i) => joined.slice(cuts[i], cut))), r.many(Math.min(n, 1000), () => r.many(r.pick([1, 1, 2, 3]), () => r.pick(words)).join('-'))];
        }, 4)] }
];

const twoNodes = (r, n, thin, top = 100000) => {
    const values = r.distinct(n, 1, top);
    return [r.tree(values, thin), values];
};
const CITY = ['http://news.yahoo.com', 'http://news.yahoo.com/news', 'http://news.yahoo.com/news/topics/', 'http://news.google.com', 'http://news.yahoo.com/us'];

const sold = [
    { slug: 'convert-binary-search-tree-to-sorted-doubly-linked-list', special: 'toDoublyList', samples: [['[4,2,5,1,3]'], ['[2,1,3]'], ['[]']], tests: r => [['[1]'], ['[1,null,2]'], [plainText(chain(range(300).reverse()))], ...sizes([5, 12, 40, 300, 2000], n => [plainText(r.searchTree(r.distinct(n, -1000, 1000)))])] },
    { slug: 'inorder-successor-in-bst-ii', special: 'successorByParent', samples: [['[2,1,3]', 1], ['[5,3,6,2,4,null,null,1]', 6]], tests: r => [['[1]', 1], ['[1,null,2]', 1], ['[2,1]', 1], ['[5,3,6,2,4,null,null,1]', 4], [plainText(chain(range(300), () => 'right')), 299], ...sizes([5, 12, 40, 300, 3000], n => {
        const values = r.distinct(n, -100000, 100000);
        return [plainText(r.searchTree(values)), r.pick(values)];
    }, 4)] },
    { slug: 'clone-binary-tree-with-random-pointer', special: 'randomTree', samples: [['[[1,null],null,[4,3],[7,0]]'], ['[[1,4],null,[1,0],null,[1,5],[1,5]]'], ['[]']], tests: r => [['[[1,0]]'], ['[[1,null]]'], ['[[1,1],[1,0]]'], ...sizes([3, 8, 30, 200, 1000], n => {
        const tree = r.tree(r.ints(n, 1, r.pick([3, 1000000])), r.pick([0, 0.5]));
        const places = tree.flatMap((value, i) => value === null ? [] : [i]);
        return [plainText(tree.map(value => value === null ? null : `[${value},${r.chance(0.2) ? 'null' : r.pick(places)}]`))];
    }, 4)] },
    { slug: 'move-sub-tree-of-n-ary-tree', special: 'moveSubtree', samples: [['[1,null,2,3,null,4,5,null,6,null,7,8]', 4, 1], ['[1,null,2,3,null,4,5,null,6,null,7,8]', 7, 4], ['[1,null,2,3,null,4,5,null,6,null,7,8]', 3, 8]], tests: r => [
        ['[1,null,2,3,null,4]', 1, 4], ['[1,null,2]', 1, 2], ['[1,null,2]', 2, 1], ['[1,null,2,3,4,null,5,6,null,7]', 2, 5], ['[1,null,2,3,4,null,null,5,6]', 3, 6],
        ...sizes([[4, 3], [8, 3], [20, 2], [100, 4], [1000, 6]], (n, most) => {
            const values = r.shuffle(range(n, 1));
            return [naryTree(values, i => r.int(Math.max(0, i - most), i - 1)), ...r.shuffle(values).slice(0, 2)];
        }, 5)] },
    { slug: 'build-binary-expression-tree-from-infix-expression', special: 'expressionTree', checker: checkers.sameExpression, samples: [['3*4-2*5'], ['2-3/(5*2)+1'], ['1+2+3+4+5']], tests: r => [['7'], ['1-2-3'], ['1-(2-3)'], ['8/4/2'], ['8/(4/2)'], ['(5)'], ['((1+2))*3'], ['1+2*3-4/5'], ['(1+2)*(3-4)/(5+6)'], ...sizes([3, 6, 12, 20, 25], n => [expression(r, n, r.pick([0.2, 0.5]))], 4)].filter(([s]) => s.length <= 100) },
    { slug: 'find-nearest-right-node-in-binary-tree', special: 'nearestRight', samples: [[[1, 2, 3, null, 4, 5, 6], 4], [[3, null, 4, 2], 2]], tests: r => [[[1], 1], [[1, 2, 3], 2], [[1, 2, 3], 3], [[1, 2, 3, 4, null, null, 5], 4], ...sizes([...TREES, [5000, 0]], (n, thin) => {
        const [tree, values] = twoNodes(r, n, thin);
        return [tree, r.pick(values)];
    })] },
    { slug: 'check-if-two-expression-trees-are-equivalent', special: 'equalExpressions', samples: [['[x]', '[x]'], ['[+,a,+,null,null,b,c]', '[+,+,a,b,c]'], ['[+,a,+,null,null,b,c]', '[+,+,a,b,d]']], tests: r => [['[a]', '[b]'], ['[+,a,a]', '[+,a,b]'], ['[+,b,a]', '[+,a,b]'], ...sizes([3, 5, 20, 200, 2000], n => {
        const letters = r.text(n, r.pick(['ab', 'abcdefghijklmnopqrstuvwxyz']));
        const other = r.shuffle([...letters]);
        if(r.chance(0.5)) other[r.int(0, n - 1)] = r.pick('abz');
        return [sumTree(r, letters), sumTree(r, other.join(''))];
    }, 5)] },
    { slug: 'add-two-polynomials-represented-as-linked-lists', special: 'polynomials', samples: [[[[1, 1]], [[1, 0]]], [[[2, 2], [4, 1], [3, 0]], [[3, 2], [-4, 1], [-1, 0]]], [[[1, 2]], [[-1, 2]]]], tests: r => [[[], []], [[], [[5, 3]]], [[[7, 1000000000]], []], ...sizes([[3, 5], [10, 15], [100, 150], [1000, 1000000000], [5000, 9000]], (n, top) => {
        const first = polynomial(r, n, top);
        return [first, r.chance(0.5) ? polynomial(r, r.int(1, n), top) : first.map(([value, power]) => [r.chance(0.5) ? -value : r.int(1, 9), power])];
    }, 4)] },
    { slug: 'correct-a-binary-tree', special: 'wrongPointer', samples: [[[1, 2, 3], 2, 3], [[8, 3, 1, 7, null, 9, 4, 2, null, null, null, 5, 6], 7, 4]], tests: r => [[[1, 2, 3, null, null, 4], 2, 3], [[1, 2, 3, 4, null, 5, 6], 4, 6], ...sizes([6, 12, 40, 200, 1000, 3000], n => {
        for(;;) {
            const [tree] = twoNodes(r, n, 0);
            // The places of the nodes of each level, and those without a right child
            const levels = [[0]];
            const right = new Map();
            let next = 1;
            while(next < tree.length) {
                const row = [];
                for(const at of levels.at(-1)) {
                    if(next < tree.length && tree[next] !== null) row.push(next);
                    if(tree[next + 1] !== null && next + 1 < tree.length) {
                        row.push(next + 1);
                        right.set(at, next + 1);
                    }
                    next += 2;
                }
                levels.push(row);
            }
            const pairs = levels.flatMap(row => row.slice(0, -1).flatMap((at, i) => right.has(at) ? [] : [[at, r.pick(row.slice(i + 1))]]));
            if(pairs.length > 0) return [tree, ...r.pick(pairs).map(at => tree[at])];
        }
    }, 4)] },
    { slug: 'change-the-root-of-a-binary-tree', special: 'rerootTree', samples: [['[3,5,1,6,2,0,8,null,null,7,4]', 7], ['[3,5,1,6,2,0,8,null,null,7,4]', 0]], tests: r => [['[1,2]', 2], ['[1,null,2]', 2], ['[1,2,3]', 3], ['[1,2,null,3,null,4]', 4], ...sizes([5, 9, 20, 60, 100], n => {
        const [tree] = twoNodes(r, n, r.pick([0, 0.6]));
        const inner = new Set();
        const places = tree.flatMap((value, i) => value === null ? [] : [i]);
        for(let child = 1; child < tree.length; child++) if(tree[child] !== null) inner.add(places[Math.floor((child - 1) / 2)]);
        return [plainText(tree), tree[r.pick(places.filter(at => !inner.has(at)))]];
    }, 4)] },
    { slug: 'split-a-circular-linked-list', special: 'splitCircle', samples: [[[1, 5, 7]], [[2, 6, 1, 5]]], tests: r => [[[1, 1]], [[1, 2, 3, 4, 5]], ...sizes([3, 4, 9, 100, 1001, 20000], n => [r.ints(n, 1, 1000000000)])] },
    { slug: 'extract-kth-character-from-the-rope-tree', special: 'ropeTree', samples: [['[10,4,abcpoe,g,rta]', 6], ['[12,6,6,abc,efg,hij,klm]', 3], ['[ropetree]', 8]], tests: r => [['[a]', 1], ['[3,abc]', 3], ['[2,a,b]', 2], ['[2,a,b]', 1], ...sizes([2, 4, 10, 50, 200], n => ropeTree(r, n), 4)] },
    { slug: 'convert-doubly-linked-list-to-array-i', special: 'listToArray', samples: [[[1, 2, 3, 4, 3, 2, 1]], [[2, 2, 2, 2, 2]], [[3, 2, 3, 2, 3, 2]]], tests: r => [[[7]], [[1, 2]], ...sizes([3, 5, 20, 49, 50], n => [r.ints(n, 1, 50)])] },
    { slug: 'convert-doubly-linked-list-to-array-ii', special: 'listToArrayFromAny', samples: [[[1, 2, 3, 4, 5], 5], [[4, 5, 6, 7, 8], 8]], tests: r => [[[7], 7], [[1, 2], 1], [[1, 2], 2], ...sizes([3, 5, 20, 300, 500], n => {
        const values = r.distinct(n, 1, 1000);
        return [values, r.pick(values)];
    })] },
    { slug: 'dot-product-of-two-sparse-vectors', special: 'sparseVectors', samples: [[[1, 0, 0, 2, 3], [0, 3, 0, 4, 0]], [[0, 1, 0, 0, 0], [0, 0, 0, 0, 2]], [[0, 1, 0, 0, 2, 0, 0], [1, 0, 0, 0, 3, 0, 4]]], tests: r => [[[0], [0]], [[9], [8]], [[100, 100], [100, 100]], ...sizes([5, 20, 300, 5000, 100000], n => range(2).map(() => {
        const share = r.pick([0.01, 0.1, 0.5]);
        return r.many(n, () => r.chance(share) ? r.int(1, 100) : 0);
    }))] },
    { slug: 'design-an-expression-tree-with-evaluate-function', special: 'treeBuilder', samples: [[['3', '4', '+', '2', '*', '7', '/']], [['4', '5', '2', '7', '+', '-', '*']]], tests: r => [[['5']], [['1', '2', '-']], [['8', '2', '/']], [['100000', '3', '+']], ...sizes([3, 5, 10, 30, 49], n => [postfix(r, n)], 4)] },
    { slug: 'design-bounded-blocking-queue', broken: ['doocs/Solution.cpp'], special: 'blockingQueue', samples: [[1, 1, 2, [1, 0, 2, 3, 4], 3], [3, 4, 3, [1, 0, 2, 3], 3]], tests: r => [[1, 1, 1, [7], 1], [1, 1, 1, [7], 0], [1, 1, 1, [1, 2, 3, 4, 5], 5], [1, 1, 30, range(20), 0], [8, 8, 1, range(20), 20], ...sizes([[1, 1], [2, 1], [1, 4], [5, 5], [8, 8]], (producers, consumers) => {
        const items = r.ints(r.int(5, 20), 0, 20);
        const capacity = r.int(1, 10);
        return [producers, consumers, capacity, items, r.int(Math.max(0, items.length - capacity), items.length)];
    })] },
    { slug: 'web-crawler-multithreaded', broken: ['walkccc/1242.cpp'], special: 'slowCrawler', checker: { type: 'unordered' }, samples: [[CITY, [[2, 0], [2, 1], [3, 2], [3, 1], [0, 4]], CITY[2]], [CITY.slice(0, 4), [[0, 2], [2, 1], [3, 2], [3, 1], [3, 0]], CITY[3]]], tests: r => [
        [['http://a.com'], [[0, 0]], 'http://a.com'], [['http://a.com', 'http://a.com/b', 'http://a.com.org/b', 'http://a.co/m'], [[0, 1], [0, 2], [0, 3], [1, 0], [2, 1]], 'http://a.com'],
        ...sizes([[6, 2], [20, 2], [60, 3], [100, 2], [150, 1]], (pages, hosts) => website(r, pages, hosts), 2)] },
    { slug: 'traffic-light-controlled-intersection', special: 'trafficLight', checker: checkers.crossing, samples: [[[1, 3, 5, 2, 4], [2, 1, 2, 4, 3], [10, 20, 30, 40, 50]], [[1, 2, 3, 4, 5], [2, 4, 3, 3, 1], [10, 20, 30, 40, 40]]], tests: r => [[[1], [1], [0]], [[1], [3], [0]], [[1, 2], [4, 1], [0, 0]], ...sizes([3, 6, 12, 20], n => {
        const step = r.pick([0, 5, 20]);
        return [r.shuffle(range(n, 1)), r.ints(n, 1, 4), range(n).map(i => i * step)];
    })] }
];

module.exports = { free, sold, checkers };
