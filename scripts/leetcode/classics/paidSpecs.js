// Problems that LeetCode sells and that auto.js can't describe, or whose promises it doesn't know, in the form of specs.js.
// Their statements are in paid/. broken has public solutions that are wrong, and don't get a vote.
const checkers = require('./checkers');
const { nested } = require('./companySpecs');
const { callsOf, chain, naryTree } = require('./random');

const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const letters = (r, length, from = 'abcdefghijklmnopqrstuvwxyz') => r.many(length, () => r.pick([...from])).join('');
/** Each size as often as the numbers of tests that build.js wants. */
const sizes = (list, make, times = 3) => range(times).flatMap(() => list.map(size => make(...[size].flat())));
/** The calls for each character of a text. */
const typed = text => [...text].map(char => `input ${char === ' ' ? '_' : char}`);
const swapped = text => [...text].map((char, i) => i % 2 ? char.toUpperCase() : char).join('');

/** An expression as a tree for minimum-flips-in-binary-tree-to-get-result, with about n nodes. */
function booleanTree(r, n) {
    const root = {};
    const open = [root];
    let count = 1;
    while(count < n) {
        const node = open.splice(r.int(0, open.length - 1), 1)[0];
        node.value = r.int(2, 5);
        for(const side of node.value === 5 ? [r.pick(['left', 'right'])] : ['left', 'right']) {
            open.push(node[side] = {});
            count++;
        }
    }
    for(const leaf of open) leaf.value = r.int(0, 1);
    const nodes = [root];
    for(const node of nodes) if(node) nodes.push(node.left ?? null, node.right ?? null);
    const values = nodes.map(node => node ? node.value : null);
    return values.slice(0, values.findLastIndex(value => value !== null) + 1);
}

/** An expression for evaluate-valid-expressions, and its value. */
function expression(r, depth) {
    if(depth === 0 || r.chance(0.1)) {
        const value = r.int(-20, 20);
        return [String(value), BigInt(value)];
    }
    const [[a, x], [b, y]] = [expression(r, depth - 1), expression(r, depth - 1)];
    const small = value => value < 1000000000n && value > -1000000000n;
    const names = ['add', 'sub', ...(small(x) && small(y) ? ['mul', 'mul'] : []), ...(y !== 0n && x % y === 0n ? ['div', 'div', 'div'] : [])];
    const name = r.pick(names);
    return [`${name}(${a},${b})`, { add: x + y, sub: x - y, mul: x * y, div: y === 0n ? 0n : x / y }[name]];
}

const weighted = (r, n, count, top, options = { tree: true }) => r.edges(n, count, options).map(([a, b]) => [Math.min(a, b), Math.max(a, b), r.int(1, top)]);
const values = (r, n, top) => r.searchTree(r.distinct(n, 0, top));

/** A connected region with about `count` cells. */
function blob(r, m, n, count) {
    const grid = r.grid(m, n, () => '0');
    const cells = [[r.int(0, m - 1), r.int(0, n - 1)]];
    grid[cells[0][0]][cells[0][1]] = '1';
    for(let step = 0; step < 20 * count && cells.length < count; step++) {
        const [i, j] = r.pick(cells);
        const [a, b] = r.pick([[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]);
        if(grid[a]?.[b] !== '0') continue;
        grid[a][b] = '1';
        cells.push([a, b]);
    }
    return [grid, ...r.pick(cells)];
}

/** A tree as "4(2(3)(1))(6)", where an only child is on the left. */
function treeText(r, n, top) {
    const value = String(r.int(-top, top));
    if(n <= 1) return value;
    const left = r.int(1, n - 1);
    return `${value}(${treeText(r, left, top)})${left < n - 1 ? `(${treeText(r, n - 1 - left, top)})` : ''}`;
}

/** Whether only one leaf is closest to the node with the value k, in a tree in level order. */
function hasOneClosest(levels, k) {
    const near = new Map(levels.filter(value => value !== null).map(value => [value, []]));
    const inside = new Set();
    let next = 1;
    for(const value of levels) {
        if(value === null) continue;
        for(const child of levels.slice(next, next += 2)) {
            if(child === null) continue;
            near.get(value).push(child);
            near.get(child).push(value);
            inside.add(value);
        }
    }
    const seen = new Set([k]);
    for(let level = [k]; level.length > 0; level = level.flatMap(value => near.get(value)).filter(value => !seen.has(value) && seen.add(value))) {
        const leaves = level.filter(value => !inside.has(value));
        if(leaves.length > 0) return leaves.length === 1;
    }
    return false;
}

const METHODS = [
    { slug: 'paint-fence', method: 'numWays(int n, int k) int', tests: r => [[1, 1], [2, 1], [3, 1], [50, 1], [1, 100000], [2, 46340], [31, 2], [44, 2], ...r.many(16, () => {
        const k = r.int(2, 9);
        return [r.int(3, Math.floor(20 / Math.log2(k + 1)) + 1), k];
    })] },
    { slug: 'smallest-rectangle-enclosing-black-pixels', method: 'minArea(char[][] image, int x, int y) int', tests: r => [[[['1']], 0, 0], [[['0', '1']], 0, 1], ...sizes([[3, 4, 4], [8, 9, 12], [30, 20, 60], [100, 100, 700], [1, 40, 9]], (m, n, count) => blob(r, m, n, count))] },
    { slug: 'sequence-reconstruction', method: 'sequenceReconstruction(int[] nums, int[][]~ sequences) bool', tests: r => [[[1], [[1]]], [[2, 1], [[2, 1]]], [[2, 1], [[1], [2]]], ...sizes([[3, 2], [6, 5], [40, 30], [900, 400]], (n, count) => {
        const nums = r.shuffle(range(n, 1));
        const pairs = nums.slice(1).map((value, i) => [nums[i], value]);
        const longer = r.many(count, () => {
            const from = r.int(0, n - 2);
            return nums.slice(from, from + r.int(2, 6)).filter((_, i) => i < 2 || r.chance(0.7));
        });
        const all = [...pairs, ...longer];
        if(r.chance(0.5)) all.splice(r.int(0, pairs.length - 1), 1);
        return [nums, r.shuffle([...new Map(all.map(list => [list.join(), list])).values()])];
    }, 4)] },
    { slug: 'construct-binary-tree-from-string', method: 'str2tree(string s) TreeNode', samples: [['4(2(3)(1))(6(5))'], ['4(2(3)(1))(6(5)(7))']], tests: r => [['7'], ['-4(-9)'], ['1(2(3(4)))'], ['1073741824(-1073741824)(0)'], ...sizes([[4, 9], [12, 100], [60, 1000], [900, 1000000]], (n, top) => [treeText(r, n, top)])] },
    { slug: 'faulty-sensor', method: 'badSensor(int[] sensor1, int[] sensor2) int', tests: r => [[[1], [1]], [[1], [2]], [[1, 2], [1, 3]], [[5, 5, 5], [5, 5, 5]], ...sizes([[4, 5], [10, 3], [40, 100], [100, 100]], (n, top) => {
        const right = r.ints(n, 1, top);
        const at = r.int(0, n - 1);
        let last;
        do last = r.int(1, top); while(last === right.at(-1));
        const wrong = r.chance(0.1) ? right : [...right.slice(0, at), ...right.slice(at + 1), last];
        return r.chance(0.5) ? [right, wrong] : [wrong, right];
    }, 5)] },
    { slug: 'minimum-cost-to-separate-sentence-into-rows', method: 'minimumCost(string sentence, int k) int', tests: r => [['a', 1], ['a', 5000], ['a b c', 1], ['ab cd', 5], ...sizes([[4, 5, 8], [12, 4, 10], [60, 8, 25], [500, 9, 80], [700, 5, 6]], (n, length, k) => [r.many(n, () => letters(r, r.int(1, length))).join(' '), k])] },
    { slug: 'remove-all-ones-with-row-and-column-flips-ii', method: 'removeOnes(int[][] grid) int', tests: r => [[[[0]]], [[[1]]], [[[1, 1, 1]]], [[[1, 0], [0, 1]]], ...sizes([[2, 3], [3, 3], [3, 4], [4, 3], [3, 5], [5, 3], [2, 7]], (m, n) => [r.grid(m, n, () => Number(r.chance(0.45)))])] },
    { slug: 'maximum-number-of-integers-to-choose-from-a-range-ii', broken: ['walkccc/2557.py'], method: 'maxCount(int[] banned, int n, long maxSum) int', tests: r => [[[1], 1, 5], [[1], 2, 2], [[2], 3, 3], [[1000000000], 1000000000, 1000000000000000], ...sizes([[3, 8, 20], [10, 40, 300], [300, 1000, 200000], [5000, 1000000, 90000000000], [9000, 1000000000, 1000000000000000]], (count, n, sum) => [r.ints(count, 1, n), n, r.int(1, sum)])] },
    { slug: 'beautiful-pairs', method: 'beautifulPair(int[] nums1, int[] nums2) int[]', tests: r => [[[1, 2], [2, 1]], [[1, 1, 1], [1, 1, 1]], [[0, 3, 0], [3, 0, 2]], ...sizes([4, 9, 40, 600, 5000], n => [r.ints(n, 0, n), r.ints(n, 0, n)])] },
    { slug: 'the-knights-tour', method: 'tourOfKnight(int m, int n, int r, int c) int[][]', checker: checkers.knightsTour, tests: r => [[1, 1, 0, 0], [3, 4, 0, 0], [4, 3, 0, 0], [4, 5, 0, 0], [5, 4, 4, 3], [3, 4, 2, 3], [4, 3, 3, 2], ...r.shuffle(range(25)).filter(at => (Math.floor(at / 5) + at % 5) % 2 === 0).slice(0, 12).map(at => [5, 5, Math.floor(at / 5), at % 5])] },
    { slug: 'the-wording-game', method: 'canAliceWin(string[] a, string[] b) bool', tests: r => [[['a'], ['b']], [['b'], ['a']], [['a', 'c'], ['b']], [['a'], ['aa', 'c']], ...sizes([[3, 2, 'abc'], [8, 3, 'abcd'], [60, 4, 'abcdefgh'], [900, 7, 'abcdefghijklmnopqrstuvwxyz']], (n, length, from) => {
        const words = r.distinctTexts(n + r.int(1, n), 1, length, from);
        return [words.slice(0, n).sort(), words.slice(n).sort()];
    }, 5)] },
    { slug: 'better-compression-of-string', method: 'betterCompression(string compressed) string', tests: r => [['a1'], ['b2a1'], ['z10000z10000'], ...sizes([[4, 9, 'abc'], [20, 30, 'abcxyz'], [300, 10000, 'abcdefghijklmnopqrstuvwxyz'], [6000, 10000, 'abcdefghijklmnopqrstuvwxyz']], (n, top, from) => [r.many(n, () => `${r.pick([...from])}${r.int(1, top)}`).join('')])] },
    { slug: 'brace-expansion', broken: ['walkccc/1087.cpp'], method: 'expand(string s) string[]', tests: r => [['a'], ['{b,a}'], ['abc'], ['{z,y}{x,w}'], ...sizes([2, 4, 6, 8], n => {
        let choices = 1;
        return [r.many(n, () => {
            const from = r.shuffle([...'abcdefgh']).slice(0, r.int(2, 4));
            if(r.chance(0.4) || choices * from.length > 600) return letters(r, r.int(1, 2));
            choices *= from.length;
            return `{${from}}`;
        }).join('').slice(0, 50)].map(text => text.replace(/\{[^}]*$/, 'z'));
    })] },
    { slug: 'winner-of-the-linked-list-game', method: 'gameResult(ListNode head) string', tests: r => [[[2, 1]], [[2, 5]], [[2, 1, 4, 5]], ...sizes([1, 2, 3, 6, 10, 50], n => [r.many(2 * n, i => 2 * r.int(1, 49) + i % 2)], 4)] },
    { slug: 'closest-leaf-in-a-binary-tree', method: 'findClosestLeaf(TreeNode root, int k) int', samples: [[[1], 1], [[1, 2, 3, 4, null, null, null, 5, null, 6], 2]], tests: r => [[[2, 1], 2], [[1, 2, null, 3], 1], ...sizes([5, 12, 60, 400, 1000], n => {
        for(;;) {
            const tree = r.tree(r.distinct(n, 1, 1000), r.pick([0, 0.4]));
            const known = tree.filter(value => value !== null);
            const k = r.shuffle(known).slice(0, 20).find(value => hasOneClosest(tree, value));
            if(k !== undefined) return [tree, k];
        }
    })] },
    { slug: 'shortest-path-to-get-food', method: 'getFood(char[][] grid) int', samples: [[[['X', 'X', 'X', 'X'], ['X', '*', 'O', 'X'], ['X', 'O', '#', 'X']]], [[['*', 'X', '#']]]], tests: r => [[[['*']]], [[['*', '#']]], [[['O', '*', 'O', 'O', '#']]], ...sizes([[4, 4, 0.2], [8, 10, 0.3], [30, 30, 0.35], [100, 80, 0.3], [150, 150, 0.35]], (m, n, blocked) => {
        const grid = r.grid(m, n, () => r.chance(blocked) ? 'X' : r.chance(3 / (m * n)) ? '#' : 'O');
        grid[r.int(0, m - 1)][r.int(0, n - 1)] = '#';
        const start = [r.int(0, m - 1), r.int(0, n - 1)];
        grid[start[0]][start[1]] = '*';
        return [grid];
    })] },
    { slug: 'number-of-spaces-cleaning-robot-cleaned', method: 'numberOfCleanRooms(int[][] room) int', samples: [[[[0, 0, 0], [1, 1, 0], [0, 0, 0]]], [[[0, 1, 0], [1, 0, 0]]]], tests: r => [[[[0]]], [[[0, 0]]], [[[0], [0]]], ...sizes([[3, 4, 0.1], [6, 6, 0.15], [20, 30, 0.05], [100, 100, 0.03], [150, 150, 0.01]], (m, n, blocked) => {
        const room = r.grid(m, n, () => Number(r.chance(blocked)));
        room[0][0] = 0;
        return [room];
    })] },
    { slug: 'line-reflection', method: 'isReflected(int[][] points) bool', tests: r => [[[[0, 0]]], [[[0, 0], [1, 0], [3, 0]]], [[[1, 1], [1, 1], [3, 1]]], [[[-100000000, 5], [100000000, 5]]], ...sizes([2, 5, 40, 500, 4000], n => {
        const line = r.int(-50, 50);
        const half = r.many(n, () => [r.int(-1000, 1000), r.int(-20, 20)]);
        const all = r.shuffle([...half, ...half.map(([x, y]) => [line - x, y])]);
        if(r.chance(0.45)) all[0] = [all[0][0], all[0][1] + 50];
        return [all];
    })] },
    { slug: 'find-anagram-mappings', method: 'anagramMappings(int[] nums1, int[] nums2) int[]', tests: r => [[[7], [7]], [[1, 0], [0, 1]], ...sizes([3, 8, 40, 100], n => {
        const nums = r.distinct(n, 0, 100000);
        return [nums, r.shuffle(nums)];
    })] },
    { slug: 'similar-rgb-color', method: 'similarRGB(string color) string', tests: r => [['#000000'], ['#ffffff'], ['#010ef1'], ['#808080'], ['#09195a'], ...r.many(15, () => [`#${letters(r, 6, '0123456789abcdef')}`])] },
    { slug: 'maximum-cost-of-trip-with-k-highways', method: 'maximumCost(int n, int[][] highways, int k) int', tests: r => [[2, [[0, 1, 0]], 1], [2, [[0, 1, 5]], 2], [15, weighted(r, 15, 50, 100), 50], ...sizes([[4, 4, 2], [6, 9, 4], [10, 20, 6], [13, 40, 8], [15, 50, 14]], (n, m, k) => [n, weighted(r, n, m, 100), k])] },
    { slug: 'linked-list-frequency', method: 'frequenciesOfElements(ListNode head) ListNode', checker: checkers.unordered, tests: r => [[[5]], [[2, 2, 2]], [[1, 2, 3]], ...sizes([[6, 3], [30, 6], [300, 40], [5000, 100000], [20000, 200]], (n, top) => [r.ints(n, 1, top)])] },
    { slug: 'sort-array-by-absolute-value', method: 'sortByAbsoluteValue(int[] nums) int[]', checker: checkers.byAbsoluteValue, tests: r => [[[0]], [[-1, 1]], [[-3, -2, -1]], [[100, -100, 0]], ...sizes([5, 12, 50, 100], n => [r.ints(n, -100, 100)])] },
    { slug: 'maximum-calories-burnt-from-jumps', method: 'maxCaloriesBurnt(int[] heights) long', tests: r => [[[1]], [[5, 5]], [[1, 100000]], [[3, 1, 2]], ...sizes([[4, 9], [15, 50], [400, 1000], [9000, 100000], [30000, 100000]], (n, top) => [r.ints(n, 1, top)])] },
    { slug: 'valid-subarrays-with-exactly-one-peak', method: 'validSubarrays(int[] nums, int k) long', tests: r => [[[1], 1], [[1, 2], 2], [[1, 3, 1], 1], [[1, 2, 3, 4], 4], [[2, 2, 2], 1], ...sizes([[6, 4], [30, 6], [400, 1000], [9000, 100000], [30000, 5]], (n, top) => [r.ints(n, -top, top), r.int(1, r.pick([3, n]))])] },
    { slug: 'minimum-operations-to-make-a-rotated-palindrome-ii', method: 'minOperations(string s) int', tests: r => [['ab'], ['aa'], ['az'], ['abc'], ['abcba'], ...sizes([5, 12, 40, 300, 1500], n => [r.chance(0.3) ? letters(r, n, 'ab') : letters(r, n)])] },
    { slug: 'split-bst', method: 'splitBST(TreeNode root, int target) TreeNode[]', tests: r => [[[5], 4], [[2, 1, 3], 0], [[2, 1, 3], 9], [chain(range(20, 5)), 12], ...sizes([3, 7, 15, 30, 50], n => [values(r, n, 1000), r.int(0, 1000)])] },
    { slug: 'diet-plan-performance', method: 'dietPlanPerformance(int[] calories, int k, int lower, int upper) int', tests: r => [[[0], 1, 0, 0], [[5, 5], 2, 11, 12], [[5, 5], 2, 1, 9], ...sizes([[6, 2, 20], [30, 5, 100], [500, 60, 20000], [9000, 3, 20000], [30000, 4000, 300]], (n, k, top) => {
        const middle = k * top / 2;
        return [r.ints(n, 0, top), k, Math.floor(middle * 0.9), Math.ceil(middle * r.pick([1, 1.1, 1.2]))];
    })] },
    { slug: 'median-of-a-binary-search-tree-level', method: 'levelMedian(TreeNode root, int level) int', tests: r => [[[4], 0], [[4], 1], [[2, 1, 3], 1], [[2, 1, 3], 2], ...sizes([[7, 2], [40, 5], [300, 8], [5000, 14], [20000, 12]], (n, level) => [r.searchTree(r.distinct(n, 1, 1000000)), r.int(0, level)])] },
    { slug: 'unique-email-groups', method: 'uniqueEmailGroups(string[] emails) int', tests: r => [[['a@b.com']], [['a.b@c.com', 'AB@C.com', 'ab+x@c.com']], [['a@b.com', 'a@B.b.com']], ...sizes([5, 20, 100, 1000], n => {
        const names = r.many(Math.ceil(n / r.pick([1, 2, 5])), () => [letters(r, r.int(1, 6), 'abc'), letters(r, r.int(1, 3), 'xy')]);
        return [r.many(n, () => {
            const [name, domain] = r.pick(names);
            const dotted = r.chance(0.5) ? [...name].join('.') : name;
            const local = `${r.chance(0.3) ? swapped(dotted) : dotted}${r.chance(0.3) ? `+${letters(r, 2, 'ab.+')}` : ''}`;
            return `${local}@${r.chance(0.3) ? domain.toUpperCase() : domain}.com`;
        })];
    })] },
    { slug: 'reverse-k-subarrays', method: 'reverseSubarrays(int[] nums, int k) int[]', tests: r => [[[1], 1], [[1, 2, 3], 3], [[1, 2, 3], 1], [[1, 2, 3, 4], 2], ...sizes([[3, 2], [4, 5], [10, 30], [40, 25], [5, 200]], (size, k) => [r.ints(size * k, 1, 1000), k])] },
    { slug: 'sort-threats-by-severity-and-exploitability', method: 'sortThreats(int[][] threats) int[][]', tests: r => [[[[1, 1, 1]]], [[[2, 1, 3], [1, 2, 1]]], [[[1, 1000000000, 1000000000], [2, 1000000000, 999999999]]], ...sizes([[5, 3], [30, 5], [400, 30], [5000, 1000000000]], (n, top) => [r.distinct(n, 1, 1000000).map(id => [id, r.int(1, top), r.int(1, top)])])] },
    { slug: 'find-kth-character-in-expanded-string', method: 'kthCharacter(string s, long k) char', tests: r => {
        const total = words => words.reduce((sum, { length }) => sum + length * (length + 1) / 2, words.length - 1);
        return [['a', 0], ['ab', 2], ...sizes([[2, 4], [5, 7], [40, 12], [300, 60], [3, 20000]], (n, length) => {
            const words = r.many(n, () => letters(r, r.int(1, length)));
            let k = r.int(0, total(words) - 1);
            // The judge would take a space for no answer
            while(k > 0 && words.some((_, i) => total(words.slice(0, i + 1)) === k)) k--;
            return [words.join(' '), k];
        })];
    } },
    { slug: 'evaluate-valid-expressions', method: 'evaluateExpression(string expression) long', tests: r => [['7'], ['-3'], ['add(2,-2)'], ['div(-6,3)'], ['mul(1000000000,1000000000)'], ...sizes([1, 2, 4, 7, 10], depth => [expression(r, depth)[0]])] },
    { slug: 'minimum-distance-excluding-one-maximum-weighted-edge', method: 'minCostExcludingMax(int n, int[][] edges) long', tests: r => [[2, [[0, 1, 5]]], [3, [[0, 1, 5], [1, 2, 5]]], [3, [[0, 1, 1], [1, 2, 1], [0, 2, 9]]], ...sizes([[5, 7, 9], [20, 40, 30], [300, 700, 1000], [4000, 9000, 50000], [9000, 9500, 50000]], (n, m, top) => [n, weighted(r, n, m, top)])] },
    { slug: 'minimum-cost-to-repair-edges-to-traverse-a-graph', method: 'minCost(int n, int[][] edges, int k) int', tests: r => [[2, [[0, 1, 3]], 1], [3, [[0, 1, 3]], 2], [3, [[0, 1, 3], [1, 2, 4]], 1], ...sizes([[5, 8, 3], [20, 50, 4], [300, 900, 6], [4000, 12000, 9], [6000, 7000, 6000]], (n, m, k) => [n, weighted(r, n, m, 1000000000), k])] },
    { slug: 'multiply-two-polynomials', method: 'multiply(int[] poly1, int[] poly2) long[]', tests: r => [[[3], [-2]], [[1, 1], [1, -1]], [[0, 0, 1], [0, 5]], ...sizes([[4, 3], [30, 50], [500, 300], [6000, 5000], [8000, 1]], (a, b) => [r.ints(a, -1000, 1000), [...r.ints(b - 1, -1000, 1000), 7]])] },
    { slug: 'unit-conversion-ii', method: 'queryConversions(int[][] conversions, int[][] queries) int[]', tests: r => [[[[0, 1, 1]], [[0, 0], [1, 0]]], [[[1, 0, 1000000000]], [[0, 1], [1, 0]]], ...sizes([[4, 5, 9], [30, 40, 100], [400, 600, 1000000000], [6000, 6000, 1000000000]], (n, q, top) => [r.edges(n, n - 1, { tree: true }).map(([a, b]) => [a, b, r.int(1, top)]), r.many(q, () => [r.int(0, n - 1), r.int(0, n - 1)])])] },
    { slug: 'minimum-time-to-visit-all-houses', method: 'minTotalTime(int[] forward, int[] backward, int[] queries) long', tests: r => [[[1, 5], [4, 2], [1]], [[1, 5], [4, 2], [1, 0]], ...sizes([[4, 3, 9], [20, 30, 50], [500, 400, 1000], [8000, 8000, 100000], [20, 20000, 100000]], (n, q, top) => {
        const queries = [];
        while(queries.length < q) {
            const next = r.int(0, n - 1);
            if(next !== (queries.at(-1) ?? 0)) queries.push(next);
        }
        return [r.ints(n, 1, top), r.ints(n, 1, top), queries];
    })] },
    { slug: 'minimum-flips-in-binary-tree-to-get-result', method: 'minimumFlips(TreeNode root, bool result) int', tests: r => [[[1], true], [[1], false], [[5, 0], false], [[5, null, 0], true], [[4, 1, 1], true], ...sizes([7, 40, 300, 3000, 9000], n => [booleanTree(r, n), r.chance(0.5)], 5)] },
    { slug: 'power-update-after-k-th-largest-insertion-i', method: 'powerUpdate(int[] nums, int p, int[][] queries) int[]~', tests: r => [[[1], 1, [[1, 1]]], [[5], 2, [[1, 2], [9, 1]]], ...sizes([[3, 4, 9], [20, 30, 50], [400, 300, 1000000], [6000, 5000, 1000000]], (n, q, top) => {
        let k = r.int(1, n + 1);
        return [r.ints(n, 1, top), r.int(2, 1000000), r.many(q, i => {
            k = Math.max(1, Math.min(n + i + 1, k + r.int(-9, 9)));
            return [r.int(1, top), k];
        })];
    })] },
    { slug: 'sort-array-using-prefix-reversals', method: 'sortArray(int[] nums, int[] pre) int', tests: r => [[[0], [1]], [[1, 0], [2]], [[1, 0], [1]], [[0, 1, 2], [3]], ...sizes([[3, 2], [5, 3], [7, 4], [8, 3], [8, 6]], (n, count) => [r.shuffle(range(n)), r.distinct(count, 1, n)])] },
    { slug: 'find-time-required-to-eliminate-bacterial-strains', method: 'minEliminationTime(int[] timeReq, int splitTime) long', tests: r => [[[1, 1], 1], [[1000000000, 1000000000], 1000000000], [[1, 100], 3], ...sizes([[3, 9], [20, 100], [500, 1000000000], [9000, 100000], [30000, 1000000000]], (n, top) => [r.ints(n, 1, top), r.int(1, Math.max(1, Math.floor(top / r.pick([1, 5, 50]))))])] },
    { slug: 'maximum-average-subarray-ii', method: 'findMaxAverage(int[] nums, int k) double', checker: checkers.float, tests: r => [[[5], 1], [[-1, -2], 2], [[-10000, 10000], 1], [[0, 0, 0], 2], ...sizes([[6, 3, 20], [40, 10, 100], [500, 7, 10000], [3000, 1000, 10000], [5000, 60, 10000]], (n, k, top) => [r.ints(n, -top, top), k])] },
    { slug: 'before-and-after-puzzle', method: 'beforeAndAfterPuzzles(string[] phrases) string[]~', tests: r => [[['a']], [['a', 'a']], [['a b', 'b a']], [['a a', 'a']], ...sizes([[4, 3, 2], [10, 4, 3], [40, 8, 4], [100, 30, 6]], (n, words, length) => {
        const known = r.many(words, () => letters(r, r.int(1, 5), 'abcde'));
        return [r.many(n, () => r.many(r.int(1, length), () => r.pick(known)).join(' '))];
    })] },
    { slug: 'permutations-iii', method: 'permute(int n) int[][]', tests: () => range(9, 1).map(n => [n]) },
    { slug: 'convert-number-words-to-digits', method: 'convertNumber(string s) string', tests: r => {
        const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
        return [['one'], ['on'], ['twone'], ['oneight'], ['xninex'], ['sevenine'], ...sizes([4, 12, 80, 900, 9000], n => [r.many(n, () => r.chance(0.7) ? r.pick(words) : r.chance(0.5) ? r.pick(words).slice(0, 3) : letters(r, 2)).join('')])];
    } },
    { slug: 'minimum-moves-to-reach-target-with-a-pawn', method: 'minMoves(int[] start, int[] target) int', tests: r => [[[2, 4], [4, 4]], [[2, 1], [2, 1]], [[8, 1], [8, 1]], [[7, 1], [1, 1]], [[8, 1], [2, 3]], [[8, 2], [7, 4]], ...r.many(20, () => [[r.int(2, 8), r.int(1, 8)], [r.int(1, 8), r.int(1, 8)]])] },
    { slug: 'ip-to-cidr', method: 'ipToCIDR(string ip, int n) string[]~', checker: checkers.unordered, tests: r => [['0.0.0.0', 1], ['0.0.0.1', 2], ['255.255.255.0', 256], ['10.0.255.255', 2], ['127.255.255.250', 1000], ...sizes([5, 40, 300, 1000], n => [[r.int(1, 250), r.int(0, 255), r.int(0, 255), r.pick([0, 128, r.int(0, 255)])].join('.'), r.int(1, n)])] },
    { slug: 'find-the-shortest-superstring-ii', method: 'shortestSuperstring(string s1, string s2) string', checker: checkers.shortestSuperstring, tests: r => [['a', 'a'], ['a', 'b'], ['abc', 'b'], ['aba', 'bab'], ...sizes([3, 8, 40, 100], n => {
        const [first, second] = [letters(r, r.int(1, n), 'ab'), letters(r, r.int(1, n), 'ab')];
        const shared = letters(r, Math.floor(n / 4), 'abc');
        return r.chance(0.5) ? [first, second] : r.chance(0.5) ? [(first + shared).slice(-n), (shared + second).slice(0, n)] : [(shared + second).slice(0, n), (first + shared).slice(-n)];
    })] },
    { slug: 'minimize-maximum-value-in-a-grid', method: 'minScore(int[][] grid) int[][]', checker: checkers.sameOrderGrid, tests: r => [[[[9]]], [[[2, 1]]], [[[1, 2], [3, 4]]], ...sizes([[2, 3], [5, 5], [20, 30], [1, 300], [80, 60]], (m, n) => {
        const all = r.distinct(m * n, 1, 1000000000);
        return [range(m).map(i => all.slice(i * n, i * n + n))];
    })] },
    { slug: 'minimum-unique-word-abbreviation', method: 'minAbbreviation(string target, string[] dictionary) string', checker: checkers.abbreviation, tests: r => [['a', []], ['apple', ['blade']], ['a', ['b']], ['aaaaa', ['aaaab', 'baaaa']], ...sizes([[4, 5], [7, 10], [10, 40], [12, 300], [14, 100]], (n, count) => {
        const target = letters(r, n, 'abcd');
        return [target, [...new Set(r.many(count, () => r.chance(0.8) ? target.replace(/./g, char => r.chance(0.25) ? r.pick([...'abcd']) : char) : letters(r, r.int(1, 20), 'abcd')))].filter(word => word !== target)];
    })] },
    { slug: 'encode-string-with-shortest-length', method: 'encode(string s) string', checker: checkers.encodedString, tests: r => [['aaa'], ['aaaaa'], ['a'], ['abababababab'], ['aabcaabcd'], ...sizes([4, 12, 40, 90, 140], n => {
        let text = '';
        while(text.length < n) text += letters(r, r.int(1, 4), 'ab').repeat(r.int(1, 9));
        return [(r.chance(0.4) ? text.slice(0, Math.ceil(n / 3)).repeat(3) : text).slice(0, n)];
    })] },
    { slug: 'color-the-triangle-red', method: 'colorRed(int n) int[][]', checker: checkers.redTriangle, tests: () => [1, 4, 5, 6, 7, 8, 9, 10, 13, 16, 19, 50, 55, 100].map(n => [n]) },
    { slug: 'sequential-grid-path-cover', method: 'findPath(int[][] grid, int k) int[][]~', checker: checkers.gridPath, tests: r => [[[[1]], 1], [[[0, 1]], 1], [[[1, 0, 2]], 2], [[[0, 1, 0]], 1], ...sizes([[2, 3, 2], [3, 3, 3], [4, 4, 3], [4, 5, 6], [5, 5, 5]], (m, n, k) => {
        // Goes to and fro, and then the way changes at random as in "backbite"
        let way = range(m * n).map(at => [Math.floor(at / n), Math.floor(at / n) % 2 ? n - 1 - at % n : at % n]);
        for(let step = 0; step < 200; step++) {
            if(r.chance(0.5)) way.reverse();
            const [i, j] = way[0];
            const [a, b] = r.pick([[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]);
            const at = way.findIndex(([x, y]) => x === a && y === b);
            if(at > 1) way = [...way.slice(0, at).reverse(), ...way.slice(at)];
        }
        const grid = r.grid(m, n, () => 0);
        const places = r.rising(k, 0, m * n - 1);
        if(r.chance(0.3)) places.reverse().push(places.shift());
        places.forEach((place, i) => { grid[way[place][0]][way[place][1]] = i + 1; });
        return [grid, k];
    })] },
    { slug: 'the-most-similar-path-in-a-graph', method: 'mostSimilar(int n, int[][] roads, string[] names, string[] targetPath) int[]~', checker: checkers.similarPath, tests: r => [[2, [[0, 1]], ['ABC', 'ABC'], ['ABC']], [2, [[0, 1]], ['ABC', 'XYZ'], ['ABC', 'ABC', 'ABC']], ...sizes([[4, 5, 5], [10, 20, 12], [40, 100, 40], [100, 300, 100]], (n, m, length) => {
        const known = r.many(Math.ceil(n / 2), () => letters(r, 3, 'ABCDEF'));
        return [n, r.edges(n, m, { tree: true }), r.many(n, () => r.pick(known)), r.many(length, () => r.pick([...known, 'ZZZ']))];
    })] },
    { slug: 'wiggle-sort', method: 'wiggleSort(int[] nums) void', checker: checkers.wiggle, tests: r => [[[1]], [[2, 1]], [[1, 1, 1]], [[3, 2, 1]], ...sizes([[4, 5], [15, 10], [300, 100], [8000, 10000]], (n, top) => [r.ints(n, 0, top)])] }
];

/** Trees for problems about nodes with any number of children. `make` returns n values. */
const NARY_SAMPLES = [['[1,null,3,2,4,null,5,6]'], ['[1,null,2,3,4,5,null,null,6,7,null,8,null,9,10,null,null,11,null,12,null,13,null,null,14]']];
const naryTrees = (r, make) => [naryTree(make(1)), naryTree(make(2)), naryTree(make(3), () => 0), naryTree(make(4)), naryTree(make(400)), naryTree(make(300), () => 0),
    ...sizes([[6, 3], [9, 9], [12, 4], [50, 5], [200, 2], [500, 500], [2000, 20], [8000, 100]], (n, reach) => naryTree(make(n), i => r.int(Math.max(0, i - reach), i - 1)))].map(tree => [tree]);

/** Trees, and `count` of their nodes. */
const pickNodes = (r, n, count) => {
    const values = r.distinct(n, -1000000000, 1000000000);
    return [r.tree(values, r.pick([0, 0.2, 0.5])), r.shuffle(values).slice(0, count)];
};

const website = (r, pages, links, hosts) => {
    const names = r.distinctTexts(hosts, 3, 6).map((name, i, all) => i % 3 === 2 ? `${name}.${all[i - 1]}.com` : `${name}.com`);
    const urls = [...new Set(range(pages).map(() => `http://${r.pick(names)}${r.chance(0.1) ? '' : `/${letters(r, r.int(1, 4), 'abc')}${r.chance(0.3) ? `/${r.int(1, 99)}` : ''}`}`))];
    return [urls, r.many(links, () => [r.int(0, urls.length - 1), r.int(0, urls.length - 1)]), r.pick(urls)];
};

const workTimes = (r, people, most, top) => JSON.stringify(range(people).map(() => {
    const times = r.rising(2 * r.int(1, most), 0, top);
    return range(times.length / 2).map(i => [times[2 * i], times[2 * i + 1]]);
}));

/** At least one item, and at most 50 at the top. */
const withoutEmpty = list => list.length === 0 ? [1] : list.slice(0, 50);

const SPECIALS = [
    { slug: 'reverse-words-in-a-string-ii', special: 'charWords', samples: [['the sky is blue'], ['a']], tests: r => [['a b'], ['ab'], ['Hello 2 you'], ...sizes([[2, 4], [3, 6], [5, 5], [20, 8], [200, 12], [2000, 9], [12000, 9]], (words, length) => [r.texts(words, 1, length, 'abcdefgXYZ0123456789').join(' ')])] },
    { slug: 'insert-into-a-sorted-circular-linked-list', special: 'circularList', samples: [[[3, 4, 1], 2], [[], 1], [[1], 0]], tests: r => [[[5], 5], [[3, 3, 3], 0], [[3, 3, 3], 3], [[3, 3, 3], 9], [[1, 3, 5], 1], [[3, 5, 1], 0], [[3, 5, 1], 6], [[-1000000, 1000000], 1000000], ...sizes([[4, 9], [10, 20], [100, 30], [1000, 1000000], [20000, 1000000]], (n, top) => {
        const values = r.sorted(n, -top, top);
        const start = r.int(0, n - 1);
        return [[...values.slice(start), ...values.slice(0, start)], r.int(-top, top)];
    })] },
    { slug: 'print-immutable-linked-list-in-reverse', special: 'immutableList', samples: [[[1, 2, 3, 4]], [[0, -4, -1, 3, -5]], [[-2, 0, 6, 4, 4, -6]]], tests: r => [[[7]], [[1, 1]], [[-1000, 1000]], ...sizes([3, 5, 8, 30, 200, 1000], n => [r.ints(n, -1000, 1000)])] },
    { slug: 'clone-n-ary-tree', special: 'cloneNary', samples: NARY_SAMPLES, tests: r => [['[]'], ...naryTrees(r, n => r.ints(n, 0, 10000))] },
    { slug: 'find-root-of-n-ary-tree', special: 'naryRoot', samples: NARY_SAMPLES, tests: r => naryTrees(r, n => r.distinct(n, 1, 100000)) },
    { slug: 'diameter-of-n-ary-tree', special: 'naryDiameter', samples: [['[1,null,3,2,4,null,5,6]'], ['[1,null,2,null,3,4,null,5,null,6]'], ['[1,null,2,3,4,5,null,null,6,7,null,8,null,9,10,null,null,11,null,12,null,13,null,null,14]']], tests: r => naryTrees(r, n => r.ints(n, 0, 10000)) },
    { slug: 'serialize-and-deserialize-n-ary-tree', special: 'serializeNary', samples: NARY_SAMPLES, tests: r => [['[]'], ...naryTrees(r, n => r.ints(n, 0, 10000))] },
    { slug: 'encode-n-ary-tree-to-binary-tree', special: 'encodeNary', samples: NARY_SAMPLES, tests: r => [['[]'], ...naryTrees(r, n => r.ints(n, 0, 10000))] },
    { slug: 'web-crawler', broken: ['walkccc/1236.cpp', 'walkccc/1236.java', 'walkccc/1236.py'], special: 'webCrawler', checker: checkers.unordered, samples: [
        [['http://news.yahoo.com', 'http://news.yahoo.com/news', 'http://news.yahoo.com/news/topics/', 'http://news.google.com', 'http://news.yahoo.com/us'], [[2, 0], [2, 1], [3, 2], [3, 1], [0, 4]], 'http://news.yahoo.com/news/topics/'],
        [['http://news.yahoo.com', 'http://news.yahoo.com/news', 'http://news.yahoo.com/news/topics/', 'http://news.google.com'], [[0, 2], [2, 1], [3, 2], [3, 1], [3, 0]], 'http://news.google.com']
    ], tests: r => [
        [['http://a.com'], [[0, 0]], 'http://a.com'], [['http://a.com', 'http://a.com/b', 'http://a.com.org/b', 'http://a.co/m'], [[0, 1], [0, 2], [0, 3], [1, 0], [2, 1]], 'http://a.com'],
        [['http://shop.com/a', 'http://shop.com', 'http://my-shop.com', 'http://my.shop.com', 'http://shop.com/b/c'], [[0, 1], [1, 2], [1, 3], [3, 4], [2, 4], [1, 0]], 'http://shop.com/a'],
        ...sizes([[5, 8, 2], [10, 25, 2], [20, 60, 3], [60, 200, 3], [300, 1200, 4], [900, 4000, 3]], (pages, links, hosts) => website(r, pages, links, hosts))
    ] },
    { slug: 'guess-the-majority-in-a-hidden-array', special: 'hiddenMajority', checker: checkers.majorityIndex, samples: [[[0, 0, 1, 0, 1, 1, 1, 1]], [[0, 0, 1, 1, 0]], [[1, 0, 1, 0, 1, 0, 1, 0]]], tests: r => [
        [[0, 0, 0, 0, 0]], [[1, 1, 1, 1, 0]], [[0, 1, 1, 1, 1]], [[1, 1, 0, 0, 0]], [[0, 0, 0, 1, 1, 1]], [[1, 1, 1, 0, 0, 0]], [[1, 0, 1, 0, 0, 1]],
        ...sizes([[5, 0.5], [6, 0.5], [7, 0.4], [8, 0.6], [30, 0.5], [101, 0.45], [1000, 0.55], [20000, 0.5]], (n, ones) => [r.many(n, () => Number(r.chance(ones)))]),
        ...[8, 40, 1000].map(n => [r.shuffle([...range(n / 2).map(() => 0), ...range(n / 2).map(() => 1)])])
    ] },
    { slug: 'lowest-common-ancestor-of-a-binary-tree-iv', special: 'commonAncestorOfAll', samples: [[[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], [4, 7]], [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], [1]], [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], [7, 6, 2, 4]]], tests: r => [
        [[1], [1]], [[1, 2, 3], [2, 3]], [[1, 2, 3], [3, 1]], [chain(range(300)), [299, 150, 200]],
        ...sizes([[7, 2], [12, 3], [40, 2], [200, 3], [1000, 2], [3000, 5], [3000, 1]], (n, count) => pickNodes(r, n, count))
    ] },
    { slug: 'lowest-common-ancestor-of-a-binary-tree-iii', special: 'parentTree', samples: [[[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 1], [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 4], [[1, 2], 1, 2]], tests: r => [
        [[1, null, 2], 2, 1], [[1, 2, 3], 2, 3], [chain(range(300)), 299, 150],
        ...sizes([7, 12, 40, 200, 1000, 4000], n => {
            const [tree, [p, q]] = pickNodes(r, n, 2);
            return [tree, p, q];
        }, 4)
    ] },
    { slug: 'lowest-common-ancestor-of-a-binary-tree-ii', special: 'commonAncestorOrNone', samples: [[[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 1], [[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], 5, 10]], tests: r => [
        [[1], 1, 2], [[1], 3, 2], [[1, 2, 3], 2, 3], [[1, 2], 2, 1], [chain(range(300)), 299, 150], [chain(range(300)), 299, 300],
        ...sizes([[7, 0], [12, 1], [12, 0], [40, 0], [200, 1], [200, 0], [3000, 0], [3000, 2]], (n, missing) => {
            const [nodes, [p, q]] = pickNodes(r, n, 2);
            return [nodes, missing > 1 ? 1000000001 - n : p, missing ? -999999999 + n : q];
        })
    ] },
    ...[['nested-list-weight-sum', 'nestedSum', true], ['nested-list-weight-sum-ii', 'nestedSumInverse', false]].map(([slug, special, hasEmpty]) => ({
        slug, special, samples: [['[[1,1],2,[1,1]]'], ['[1,[4,[6]]]']], tests: r => [['[5]'], ['[[7]]'], ['[[[-3]],1]'], [`${'['.repeat(50)}9${']'.repeat(50)}`],
            ...sizes([[4, 2], [6, 3], [8, 3], [12, 4], [30, 6], [100, 50], [400, 10]], (count, depth) => [JSON.stringify(withoutEmpty(nested(r, count, depth, { top: 100, hasEmpty })))])]
    })),
    { slug: 'closest-node-to-path-in-tree', method: 'closestNode(int n, int[][] edges, int[][] query) int[]', tests: r => [
        [1, [], [[0, 0, 0]]], [2, [[1, 0]], [[0, 0, 1], [0, 1, 1], [1, 1, 0]]],
        ...sizes([[5, 4], [8, 6], [15, 15], [60, 60], [300, 300], [1000, 1000]], (n, count) => [n, r.edges(n, n - 1, { tree: true }), r.many(count, () => r.ints(3, 0, n - 1))], 4)
    ] },
    { slug: 'employee-free-time', special: 'freeTime', samples: [['[[[1,2],[5,6]],[[1,3]],[[4,10]]]'], ['[[[1,3],[6,7]],[[2,4]],[[2,5],[9,12]]]']], tests: r => [
        ['[[[0,1]]]'], ['[[[1,2],[3,4]]]'], ['[[[1,2]],[[2,3]]]'], ['[[[1,9]],[[2,3],[4,5]]]'], ['[[[0,1],[99999999,100000000]]]'],
        ...sizes([[2, 2, 20], [3, 3, 40], [4, 3, 100], [10, 5, 1000], [30, 10, 100000], [50, 50, 100000000]], (people, most, top) => [workTimes(r, people, most, top)], 4)
    ] }
];

/** Calls of an iterator: next only as long as there is something left. */
function iterate(r, total, count) {
    let left = total;
    return callsOf(r, count, [[3, () => left > 0 ? (left--, 'next') : null], [1, () => 'hasNext']]);
}

const DESIGNS = [
    { slug: 'two-sum-iii-data-structure-design', className: 'TwoSum', init: '', calls: ['add(int number) void', 'find(int value) bool'], tests: r => [[10, 5], [60, 30], [600, 1000], [3000, 100000]].map(([count, top]) => {
        const added = [];
        return [callsOf(r, count, [[1, () => (added.push(r.int(-top, top)), `add ${added.at(-1)}`)], [1, () => `find ${added.length > 0 && r.chance(0.5) ? r.pick(added) + r.pick(added) : r.int(-2 * top, 2 * top)}`]])];
    }) },
    { slug: 'shortest-word-distance-ii', className: 'WordDistance', init: 'string[] wordsDict', calls: ['shortest(string word1, string word2) int'], tests: r => [[4, 2, 4], [30, 6, 30], [1000, 60, 500], [9000, 900, 2000]].map(([n, different, count]) => {
        const words = r.distinctTexts(different, 1, 5, 'abcdefg');
        return [r.shuffle([...words, ...r.many(n - different, () => r.pick(words))]), r.many(count, () => `shortest ${r.shuffle(words).slice(0, 2).join(' ')}`)];
    }) },
    { slug: 'flatten-2d-vector', className: 'Vector2D', init: 'int[][] vec', calls: ['next() int', 'hasNext() bool'], tests: r => [[0, 0, 2], [4, 3, 10], [30, 8, 100], [200, 40, 3000]].map(([n, length, count]) => {
        const vec = r.many(n, () => r.ints(r.chance(0.3) ? 0 : r.int(0, length), -500, 500));
        return [vec, iterate(r, vec.flat().length, count)];
    }) },
    { slug: 'zigzag-iterator', className: 'ZigzagIterator', init: 'int[]~ v1, int[]~ v2', calls: ['next() int', 'hasNext() bool'], samples: [[[1, 2], [3, 4, 5], ['next', 'hasNext', 'next', 'next', 'next', 'next', 'hasNext']]], tests: r => [[2, 4, 9], [0, 5, 8], [40, 30, 100], [1000, 700, 2300]].map(([a, b, count]) => [...r.shuffle([a, b]).map(n => r.ints(n, -1000000, 1000000)), iterate(r, a + b, count)]) },
    { slug: 'design-search-autocomplete-system', className: 'AutocompleteSystem', init: 'string[] sentences, int[] times', calls: ['input(char c) string[]~'], note: 'There, `_` stands for a space that is typed.',
        samples: [[['go home', 'good', 'gold', 'go'], [4, 2, 2, 1], typed('go go ')], [['a b', 'a'], [1, 2], typed('a#a#b#')]], tests: r => [[['a'], [1], typed('b#b#a')], ...sizes([[3, 2, 4], [8, 4, 10], [30, 8, 30], [100, 20, 100], [100, 100, 150]], (n, words, count) => {
            const some = r.texts(words, 1, 5, 'abc');
            const make = () => r.many(r.int(1, 4), () => r.pick(some)).join(' ');
            const sentences = [...new Set(r.many(n, make))];
            // Often one that is there already, so that it moves up
            return [sentences, r.ints(sentences.length, 1, r.pick([3, 50])), typed(r.many(count, () => `${r.chance(0.5) ? r.pick(sentences) : make()}#`).join('')).slice(0, 5000)];
        })] },
    { slug: 'unique-word-abbreviation', className: 'ValidWordAbbr', init: 'string[] dictionary', calls: ['isUnique(string word) bool'], tests: r => [[4, 4, 8], [20, 5, 60], [300, 9, 500], [5000, 14, 2000]].map(([n, length, count]) => {
        const words = r.texts(n, 1, length, 'abcde');
        return [words, r.many(count, () => {
            const word = r.pick(words);
            return `isUnique ${r.chance(0.4) ? word : r.chance(0.5) ? letters(r, r.int(1, length), 'abcde') : word.length > 2 ? `${word[0]}${letters(r, word.length - 2, 'abcde')}${word.at(-1)}` : word}`;
        })];
    }) },
    { slug: 'range-sum-query-2d-mutable', className: 'NumMatrix', init: 'int[][] matrix', calls: ['update(int row, int col, int val) void', 'sumRegion(int row1, int col1, int row2, int col2) int'], tests: r => [[1, 1, 8], [4, 5, 30], [30, 20, 400], [150, 120, 3000]].map(([m, n, count]) => [r.grid(m, n, () => r.int(-1000, 1000)), callsOf(r, count, [[1, () => `update ${r.int(0, m - 1)} ${r.int(0, n - 1)} ${r.int(-1000, 1000)}`], [1, () => {
        const [[a, c], [b, d]] = [m, n].map(size => r.sorted(2, 0, size - 1));
        return `sumRegion ${a} ${b} ${c} ${d}`;
    }]])]) },
    { slug: 'moving-average-from-data-stream', className: 'MovingAverage', init: 'int size', calls: ['next(int val) double'], checker: checkers.float, tests: r => [[1, 5], [4, 12], [100, 400], [1000, 4000]].map(([size, count]) => [size, r.many(count, () => `next ${r.int(-100000, 100000)}`)]) },
    { slug: 'design-tic-tac-toe', className: 'TicTacToe', init: 'int n', calls: ['move(int row, int col, int player) int'], tests: r => [2, 3, 4, 12, 50].map(n => {
        const lines = Array.from({ length: 3 }, () => new Int32Array(2 * n + 2));
        const calls = [];
        // Mostly on one line, so that somebody wins
        const kind = r.int(0, 3);
        const line = r.int(0, n - 1);
        const isOnLine = ([i, j]) => [i === line, j === line, i === j, i + j === n - 1][kind];
        const cells = r.shuffle(range(n * n).map(at => [Math.floor(at / n), at % n]));
        const [on, off] = [cells.filter(isOnLine), cells.filter(cell => !isOnLine(cell))];
        const winner = r.int(1, 2);
        for(let turn = 0; turn < n * n; turn++) {
            const player = turn % 2 + 1;
            const from = (player === winner || r.chance(0.01) ? on : off).length > 0 && !r.chance(0.05) ? (player === winner ? on : off) : on.length > 0 ? on : off;
            const [i, j] = from.pop();
            calls.push(`move ${i} ${j} ${player}`);
            const places = [i, n + j, ...(i === j ? [2 * n] : []), ...(i + j === n - 1 ? [2 * n + 1] : [])];
            if(places.some(place => ++lines[player][place] === n)) break;
        }
        return [n, calls];
    }) },
    { slug: 'design-snake-game', className: 'SnakeGame', init: 'int width, int height, int[][] food', calls: ['move(string direction) int'], tests: r => [[2, 2, 3, 10], [4, 3, 8, 40], [8, 8, 40, 500], [30, 20, 50, 3000], [10000, 10000, 5, 300]].map(([width, height, count, most]) => {
        const food = [];
        const body = [[0, 0]];
        const calls = [];
        const is = ([a, b]) => ([c, d]) => a === c && b === d;
        const next = () => {
            for(;;) {
                const place = [r.int(0, Math.min(height, 40) - 1), r.int(0, Math.min(width, 40) - 1)];
                if(!body.some(is(place))) return food.push(place);
                if(body.length >= width * height) return undefined;
            }
        };
        next();
        let eaten = 0;
        while(calls.length < most) {
            const [i, j] = body[0];
            const moves = Object.entries({ U: [i - 1, j], D: [i + 1, j], L: [i, j - 1], R: [i, j + 1] });
            const isSafe = ([, [a, b]]) => a >= 0 && b >= 0 && a < height && b < width && !body.slice(0, -1).some(is([a, b]));
            const far = ([, [a, b]]) => eaten < food.length ? Math.abs(a - food[eaten][0]) + Math.abs(b - food[eaten][1]) : 0;
            const safe = moves.filter(isSafe).sort((a, b) => far(a) - far(b));
            const [name, head] = safe.length > 0 && !r.chance(0.002) ? (r.chance(0.8) ? safe[0] : r.pick(safe)) : r.pick(moves);
            calls.push(`move ${name}`);
            if(!isSafe([name, head])) break;
            if(eaten < food.length && is(head)(food[eaten])) {
                eaten++;
                body.unshift(head);
                if(food.length < count && body.length < width * height) next();
            } else {
                body.pop();
                body.unshift(head);
            }
        }
        return [width, height, food, calls];
    }) },
    { slug: 'logger-rate-limiter', className: 'Logger', init: '', calls: ['shouldPrintMessage(int timestamp, string message) bool'], tests: r => [[10, 2, 4], [60, 5, 3], [600, 30, 2], [5000, 400, 1]].map(([count, different, step]) => {
        const words = r.distinctTexts(different, 1, 12);
        let time = r.int(0, 5);
        return [r.many(count, () => `shouldPrintMessage ${time += r.int(0, step)} ${r.pick(words)}`)];
    }) },
    { slug: 'design-hit-counter', className: 'HitCounter', init: '', calls: ['hit(int timestamp) void', 'getHits(int timestamp) int'], tests: r => [[10, 100], [60, 30], [300, 5], [300, 100], [300, 5000000]].map(([count, step]) => {
        let time = 1;
        return [callsOf(r, count, [[2, () => `hit ${time += r.int(0, step)}`], [1, () => `getHits ${time += r.pick([0, r.int(0, step)])}`]])];
    }) },
    { slug: 'design-phone-directory', className: 'PhoneDirectory', init: 'int maxNumbers', calls: ['get() int', 'check(int number) bool', 'release(int number) void'], checker: checkers.phoneDirectory, tests: r => [[1, 8], [4, 40], [50, 400], [2000, 5000]].map(([n, count]) => [n, callsOf(r, count, [[3, () => 'get'], [1, () => `check ${r.int(0, n - 1)}`], [2, () => `release ${r.int(0, n - 1)}`]])]) },
    { slug: 'design-in-memory-file-system', className: 'FileSystem', init: '', calls: ['ls(string path) string[]~', 'mkdir(string path) void', 'addContentToFile(string filePath, string content) void', 'readContentFromFile(string filePath) string'], tests: r => [[10, 2], [40, 3], [150, 4], [300, 6]].map(([count, letterCount]) => {
        const name = () => letters(r, r.int(1, 3), 'abcdef'.slice(0, letterCount));
        const folders = new Set(['']);
        const files = new Set();
        const folder = () => r.pick([...folders]);
        return [callsOf(r, count, [[3, () => `ls ${r.chance(0.3) && files.size > 0 ? r.pick([...files]) : folder() || '/'}`], [2, () => {
            const above = folder();
            const parts = r.many(r.int(1, 2), name);
            const paths = parts.map((_, i) => `${above}/${parts.slice(0, i + 1).join('/')}`);
            if(paths.at(-1).length > 90 || folders.has(paths.at(-1)) || paths.some(path => files.has(path))) return null;
            paths.forEach(path => folders.add(path));
            return `mkdir ${paths.at(-1)}`;
        }], [2, () => {
            const path = files.size > 0 && r.chance(0.5) ? r.pick([...files]) : `${folder()}/${name()}`;
            if(folders.has(path)) return null;
            files.add(path);
            return `addContentToFile ${path} ${letters(r, r.int(1, 10))}`;
        }], [2, () => files.size > 0 ? `readContentFromFile ${r.pick([...files])}` : null]])];
    }) },
    { slug: 'design-compressed-string-iterator', className: 'StringIterator', init: 'string compressedString', calls: ['next() char', 'hasNext() bool'], tests: r => [[1, 3, 8], [5, 4, 25], [40, 5, 100], [200, 30, 100], [3, 1000000000, 100]].map(([n, top, count]) => {
        const parts = r.many(n, () => [letters(r, 1, 'abcxyzABCXYZ'), r.int(1, top)]);
        return [parts.flat().join(''), iterate(r, parts.reduce((sum, [, times]) => sum + times, 0), count)];
    }) },
    { slug: 'design-excel-sum-formula', className: 'Excel', init: 'int height, char width', calls: ['set(int row, char column, int val) void', 'get(int row, char column) int', 'sum(int row, char column, string[] numbers) int'], tests: r => [[2, 2, 10], [4, 5, 40], [8, 8, 90], [26, 26, 100]].map(([height, width, count]) => {
        const letter = column => String.fromCharCode(64 + column);
        // A formula only uses cells above it, or before it in the same row, so none can use itself
        return [height, letter(width), callsOf(r, count, [[2, () => `set ${r.int(1, height)} ${letter(r.int(1, width))} ${r.int(-100, 100)}`], [2, () => `get ${r.int(1, height)} ${letter(r.int(1, width))}`], [1, () => {
            const [row, column] = [r.int(1, height), r.int(1, width)];
            if(row === 1 && column === 1) return null;
            return `sum ${row} ${letter(column)} [${r.many(r.int(1, 4), () => {
                if(row === 1 || (column > 1 && r.chance(0.3))) return `${letter(r.int(1, column - 1))}${row}`;
                const [[a, c], [b, d]] = [r.sorted(2, 1, row - 1), r.sorted(2, 1, width)];
                return r.chance(0.5) ? `${letter(b)}${a}` : `${letter(b)}${a}:${letter(d)}${c}`;
            })}]`;
        }]])];
    }) },
    { slug: 'design-log-storage-system', className: 'LogSystem', init: '', calls: ['put(int id, string timestamp) void', 'retrieve(string start, string end, string granularity) int[]~'], checker: checkers.unorderedResults, tests: r => [[8, 1], [40, 2], [200, 3], [500, 18]].map(([count, years]) => {
        const ids = r.shuffle(range(500, 1));
        const small = r.chance(0.5);
        const time = () => [r.int(2000, 1999 + years), r.int(1, small ? 2 : 12), r.int(1, small ? 3 : 28), r.int(0, 23), r.int(0, 59), r.int(0, 59)].map(part => String(part).padStart(2, '0')).join(':');
        return [callsOf(r, count, [[2, () => `put ${ids.pop()} ${time()}`], [1, () => `retrieve ${[time(), time()].sort().join(' ')} ${r.pick(['Year', 'Month', 'Day', 'Hour', 'Minute', 'Second'])}`]])];
    }) },
    { slug: 'max-stack', className: 'MaxStack', init: '', calls: ['push(int x) void', 'pop() int', 'top() int', 'peekMax() int', 'popMax() int'], tests: r => [[12, 3], [60, 9], [600, 100], [8000, 10000000]].map(([count, top]) => {
        let size = 0;
        const take = name => () => size > 0 ? (size--, name) : null;
        const look = name => () => size > 0 ? name : null;
        return [callsOf(r, count, [[5, () => (size++, `push ${r.int(-top, top)}`)], [1, take('pop')], [1, look('top')], [1, look('peekMax')], [2, take('popMax')]])];
    }) },
    { slug: 'design-file-system', className: 'FileSystem', init: '', calls: ['createPath(string path, int value) bool', 'get(string path) int'], tests: r => [[10, 'ab'], [60, 'ab'], [800, 'abc'], [5000, 'abcdefgh']].map(([count, from]) => {
        const known = [''];
        const path = () => `${r.chance(0.8) ? r.pick(known) : `/${letters(r, 2, from)}`}/${letters(r, r.int(1, 2), from)}`;
        return [callsOf(r, count, [[2, () => {
            const made = path();
            if(made.length < 90) known.push(made);
            return made.length < 100 ? `createPath ${made} ${r.int(1, 1000000000)}` : null;
        }], [1, () => `get ${known.length > 1 && r.chance(0.7) ? r.pick(known.slice(1)) : '/zz'}`]])];
    }) },
    { slug: 'design-a-leaderboard', className: 'Leaderboard', init: '', calls: ['addScore(int playerId, int score) void', 'top(int K) int', 'reset(int playerId) void'], tests: r => [[10, 3], [60, 10], [500, 60], [1000, 10000]].map(([count, top]) => {
        const players = new Set();
        return [callsOf(r, count, [[4, () => {
            const id = r.int(1, top);
            players.add(id);
            return `addScore ${id} ${r.int(1, 100)}`;
        }], [2, () => players.size > 0 ? `top ${r.int(1, players.size)}` : null], [1, () => {
            if(players.size === 0) return null;
            const id = r.pick([...players]);
            players.delete(id);
            return `reset ${id}`;
        }]])];
    }) },
    { slug: 'first-unique-number', className: 'FirstUnique', init: 'int[] nums', calls: ['showFirstUnique() int', 'add(int value) void'], tests: r => [[1, 8, 3], [5, 30, 12], [200, 500, 400], [6000, 5000, 7000]].map(([n, count, top]) => [r.ints(n, 1, top), callsOf(r, count, [[1, () => 'showFirstUnique'], [1, () => `add ${r.int(1, top)}`]])]) },
    { slug: 'design-a-file-sharing-system', className: 'FileSharing', init: 'int m', calls: ['join(int[]~ ownedChunks) int', 'leave(int userID) void', 'request(int userID, int chunkID) int[]~'], tests: r => [[2, 10], [4, 50], [30, 500], [2000, 3000]].map(([m, count]) => {
        const users = new Set();
        return [m, callsOf(r, count, [[2, () => {
            users.add(range(users.size + 1, 1).find(id => !users.has(id)));
            return `join [${r.distinct(r.int(0, Math.min(10, m)), 1, m)}]`;
        }], [1, () => {
            if(users.size === 0) return null;
            const id = r.pick([...users]);
            users.delete(id);
            return `leave ${id}`;
        }], [3, () => users.size > 0 ? `request ${r.pick([...users])} ${r.int(1, m)}` : null]])];
    }) },
    { slug: 'binary-search-tree-iterator-ii', className: 'BSTIterator', init: 'TreeNode root', calls: ['hasNext() bool', 'next() int', 'hasPrev() bool', 'prev() int'], tests: r => [[1, 6], [5, 25], [60, 300], [4000, 7000]].map(([n, count]) => {
        let at = -1;
        return [r.searchTree(r.distinct(n, 0, 1000000)), callsOf(r, count, [[4, () => at < n - 1 ? (at++, 'next') : null], [2, () => at > 0 ? (at--, 'prev') : null], [1, () => 'hasNext'], [1, () => 'hasPrev']])];
    }) },
    { slug: 'checking-existence-of-edge-length-limited-paths-ii', className: 'DistanceLimitedPathsExist', init: 'int n, int[][] edgeList', calls: ['query(int p, int q, int limit) bool'], tests: r => [[2, 0, 4, 5], [5, 7, 25, 9], [60, 100, 300, 50], [3000, 6000, 4000, 1000000000]].map(([n, m, count, top]) => [n, r.many(m, () => [...r.distinct(2, 0, n - 1), r.int(1, top)]), r.many(count, () => `query ${r.distinct(2, 0, n - 1).join(' ')} ${r.int(1, top)}`)]) },
    { slug: 'design-most-recently-used-queue', className: 'MRUQueue', init: 'int n', calls: ['fetch(int k) int'], tests: r => [[1, 3], [6, 15], [80, 300], [2000, 2000]].map(([n, count]) => [n, r.many(count, () => `fetch ${r.int(1, n)}`)]) },
    { slug: 'design-video-sharing-platform', className: 'VideoSharingPlatform', init: '', calls: ['upload(string video) int', 'remove(int videoId) void', 'watch(int videoId, int startMinute, int endMinute) string', 'like(int videoId) void', 'dislike(int videoId) void', 'getLikesAndDislikes(int videoId) int[]', 'getViews(int videoId) int'], tests: r => [[12, 2], [60, 4], [600, 20], [4000, 100]].map(([count, most]) => {
        const videos = new Map();
        const id = () => videos.size > 0 && r.chance(0.8) ? r.pick([...videos.keys()]) : r.int(0, most);
        return [callsOf(r, count, [[3, () => {
            const length = r.int(1, 12);
            videos.set(range(videos.size + 1).find(place => !videos.has(place)), length);
            return `upload ${letters(r, length, '0123456789')}`;
        }], [1, () => {
            const gone = id();
            videos.delete(gone);
            return `remove ${gone}`;
        }], [3, () => {
            const video = id();
            const start = r.int(0, (videos.get(video) ?? 5) - 1);
            return `watch ${video} ${start} ${start + r.int(1, 9)}`;
        }], [2, () => `like ${id()}`], [1, () => `dislike ${id()}`], [1, () => `getLikesAndDislikes ${id()}`], [1, () => `getViews ${id()}`]])];
    }) },
    { slug: 'design-a-todo-list', className: 'TodoList', init: '', calls: ['addTask(int userId, string taskDescription, int dueDate, string[]~ tags) int', 'getAllTasks(int userId) string[]~', 'getTasksForTag(int userId, string tag) string[]~', 'completeTask(int userId, int taskId) void'], tests: r => [[10, 1], [40, 2], [150, 4], [220, 30]].map(([count, users]) => {
        const dates = r.shuffle(range(100, 1));
        const tags = ['home', 'work', 'fun', 'later'];
        const owners = [];
        return [callsOf(r, count, [[3, () => {
            if(dates.length === 0) return null;
            owners.push(r.int(1, users));
            return `addTask ${owners.at(-1)} ${letters(r, r.int(1, 8))} ${dates.pop()} [${r.shuffle(tags).slice(0, r.int(1, 3))}]`;
        }], [1, () => `getAllTasks ${r.int(1, users)}`], [1, () => `getTasksForTag ${r.int(1, users)} ${r.pick(tags)}`], [1, () => {
            if(owners.length === 0) return null;
            const task = r.int(1, owners.length);
            return `completeTask ${r.chance(0.8) ? owners[task - 1] : r.int(1, users)} ${task}`;
        }]]).filter((call, i, calls) => calls.slice(0, i).filter(other => other.split(' ')[0] === call.split(' ')[0]).length < 100)];
    }) },
    { slug: 'design-an-array-statistics-tracker', className: 'StatisticsTracker', init: '', calls: ['addNumber(int number) void', 'removeFirstAddedNumber() void', 'getMean() int', 'getMedian() int', 'getMode() int'], tests: r => [[12, 3], [60, 9], [600, 40], [6000, 1000000000]].map(([count, top]) => {
        let size = 0;
        const look = name => () => size > 0 ? name : null;
        return [callsOf(r, count, [[4, () => (size++, `addNumber ${r.int(1, top)}`)], [2, () => size > 0 ? (size--, 'removeFirstAddedNumber') : null], [1, look('getMean')], [1, look('getMedian')], [1, look('getMode')]])];
    }) },
    { slug: 'design-a-3d-binary-matrix-with-efficient-layer-tracking', className: 'Matrix3D', init: 'int n', calls: ['setCell(int x, int y, int z) void', 'unsetCell(int x, int y, int z) void', 'largestMatrix() int'], tests: r => [[1, 8], [2, 40], [5, 600], [60, 6000]].map(([n, count]) => {
        const cell = () => r.ints(3, 0, n - 1).join(' ');
        return [n, callsOf(r, count, [[3, () => `setCell ${cell()}`], [2, () => `unsetCell ${cell()}`], [1, () => 'largestMatrix']])];
    }) },
    { slug: 'design-order-management-system', className: 'OrderManagementSystem', init: '', calls: ['addOrder(int orderId, string orderType, int price) void', 'modifyOrder(int orderId, int newPrice) void', 'cancelOrder(int orderId) void', 'getOrdersAtPrice(string orderType, int price) int[]'], checker: checkers.unorderedResults, tests: r => [[10, 2], [60, 3], [500, 10], [2000, 1000000000]].map(([count, top]) => {
        const ids = r.shuffle(range(2000, 1));
        const open = new Map();
        const type = () => r.pick(['buy', 'sell']);
        return [callsOf(r, count, [[4, () => {
            const id = ids.pop();
            open.set(id, r.int(1, top));
            return `addOrder ${id} ${type()} ${open.get(id)}`;
        }], [2, () => {
            if(open.size === 0) return null;
            const id = r.pick([...open.keys()]);
            open.set(id, r.int(1, top));
            return `modifyOrder ${id} ${open.get(id)}`;
        }], [1, () => {
            if(open.size === 0) return null;
            const id = r.pick([...open.keys()]);
            open.delete(id);
            return `cancelOrder ${id}`;
        }], [3, () => `getOrdersAtPrice ${type()} ${open.size > 0 && r.chance(0.8) ? r.pick([...open.values()]) : r.int(1, top)}`]])];
    }) }
];

// Four of each size, but only two of the largest
module.exports = [...METHODS, ...SPECIALS, ...require('./moreSpecs').sold, ...require('./structureSpecs').sold, ...DESIGNS.map(design => ({ ...design, tests: r => range(4).flatMap(i => i < 2 ? design.tests(r) : design.tests(r).slice(0, -1)) }))];
