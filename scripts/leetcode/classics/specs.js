// The problems that convert.js can't convert: classes, methods that change their argument, special
// nodes, answers with several right forms, and those that the datasets lack. Their statements come
// from doocs, or from own.js where LeetCode sells them.
//
// method   "name(type name, ...) returns", as adapters.js reads it. Or className, init and calls. Or special
// checker  how answers are compared, if not as text
// samples  the arguments of the examples, where the statement doesn't have them in a form that build.js reads
// tests    makes the arguments of the hidden tests. They keep to the constraints of the problem
const checkers = require('./checkers');
const { callsOf, chain, naryTree } = require('./random');

const MAX = 2147483647;
const MIN = -2147483648;
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const sides = i => i % 2 ? 'left' : 'right';
const repeat = (n, value) => Array.from({ length: n }, () => value);

/** For a queue or stack that may only be read while it has items. */
function sized(r, count, { add, take, look, any = [] }, share = 0.5) {
    let size = 0;
    return callsOf(r, count, [
        [share, () => (size++, `${add} ${r.int(1, 9)}`)],
        [0.25, () => size > 0 ? (size--, take) : null],
        [0.25, () => size > 0 ? look : null],
        ...any.map(name => [0.1, () => name])
    ]);
}

const sudoku = (r, given) => {
    const base = range(9).map(i => range(9).map(j => (i * 3 + Math.floor(i / 3) + j) % 9 + 1));
    const names = r.shuffle(range(9, 1));
    const lines = () => r.shuffle([0, 1, 2]).flatMap(block => r.shuffle([0, 1, 2]).map(i => block * 3 + i));
    const [rows, columns] = [lines(), lines()];
    const board = rows.map(i => columns.map(j => String(names[base[i][j] - 1])));
    // Takes numbers away as long as there is only one solution
    let left = 81;
    for(const at of r.shuffle(range(81))) {
        if(left <= given) break;
        const [i, j] = [Math.floor(at / 9), at % 9];
        const value = board[i][j];
        board[i][j] = '.';
        if(countSudoku(board.map(row => [...row])) !== 1) board[i][j] = value;
        else left--;
    }
    return board;
};
function countSudoku(board, limit = 2) {
    let best = null;
    for(let i = 0; i < 9; i++) for(let j = 0; j < 9; j++) {
        if(board[i][j] !== '.') continue;
        const free = '123456789'.split('').filter(value => range(9).every(k => board[i][k] !== value && board[k][j] !== value
            && board[Math.floor(i / 3) * 3 + Math.floor(k / 3)][Math.floor(j / 3) * 3 + k % 3] !== value));
        if(!best || free.length < best.free.length) best = { i, j, free };
    }
    if(!best) return 1;
    let found = 0;
    for(const value of best.free) {
        board[best.i][best.j] = value;
        found += countSudoku(board, limit - found);
        if(found >= limit) break;
    }
    board[best.i][best.j] = '.';
    return found;
}

const binaryGrid = (r, rows, columns, ones) => r.grid(rows, columns, () => Number(r.chance(ones)));

const graph = (r, n, extra) => {
    const lists = range(n).map(() => []);
    for(const [a, b] of r.edges(n, n - 1 + extra, { tree: true })) {
        lists[a].push(b + 1);
        lists[b].push(a + 1);
    }
    return lists;
};

const swapped = (r, n) => {
    const values = r.rising(n, -5000, 5000);
    const [a, b] = r.distinct(2, 0, n - 1);
    const other = new Map([[values[a], values[b]], [values[b], values[a]]]);
    return r.searchTree(r.shuffle(values)).map(value => other.get(value) ?? value);
};

const NARY_SAMPLES = [['[1,null,3,2,4,null,5,6]'], ['[1,null,2,3,4,5,null,null,6,7,null,8,null,9,10,null,null,11,null,12,null,13,null,null,14]']];
const naryTrees = r => [naryTree([1]), naryTree([1, 2]), naryTree(range(6), () => 0), naryTree(range(400), i => i - 1), ...[[10, 3], [50, 5], [200, 2], [500, 500], [1000, 20], [3000, 4], [8000, 100]].map(([n, reach]) => naryTree(r.ints(n, 0, 10000), i => r.int(Math.max(0, i - reach), i - 1)))].map(tree => [tree]);

/** How many guesses it takes to find the secret when each one leaves as few words as possible. */
function guessesFor(secret, words) {
    const same = (a, b) => [...a].filter((char, i) => char === b[i]).length;
    const worst = word => Math.max(...Object.values(Object.groupBy(words, other => same(word, other))).map(({ length }) => length));
    for(let count = 1; ; count++) {
        const best = words.reduce((a, b) => worst(b) < worst(a) ? b : a);
        if(best === secret) return count;
        words = words.filter(word => word !== best && same(word, best) === same(secret, best));
    }
}

const mountain = (r, up, down, step = 5) => {
    const items = [r.int(0, 20)];
    for(let i = 0; i < up; i++) items.push(items.at(-1) + r.int(1, step));
    const falling = [items.at(-1)];
    for(let i = 0; i < down; i++) falling.push(falling.at(-1) - r.int(1, step));
    const least = Math.min(...falling, 0);
    return [...items, ...falling.slice(1)].map(item => item - least);
};

const accounts = (r, people, each) => {
    const list = [];
    for(let p = 0; p < people; p++) {
        const name = r.pick(['John', 'Mary', 'Alex', 'Kim', 'Sam']);
        const mails = range(r.int(1, 8)).map(i => `${r.text(3)}${p}x${i}@mail.com`);
        for(let i = 0; i < r.int(1, each); i++) list.push([name, ...r.shuffle(mails).slice(0, r.int(1, mails.length))]);
    }
    return r.shuffle(list);
};

const wordsOnBoard = (r, board, count, length) => range(count).map(() => {
    let [i, j] = [r.int(0, board.length - 1), r.int(0, board[0].length - 1)];
    const seen = new Set();
    let word = '';
    while(word.length < length) {
        word += board[i][j];
        seen.add(`${i} ${j}`);
        const next = [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => board[a]?.[b] && !seen.has(`${a} ${b}`));
        if(next.length === 0) break;
        [i, j] = r.pick(next);
    }
    return word;
});
const unique = items => [...new Set(items)];

const intervals = (r, n, limit, long) => r.many(n, () => {
    const start = r.int(0, limit - 1);
    return [start, r.int(start + 1, Math.min(limit, start + long))];
});

const combination = { checker: checkers.unorderedLists };
const cycles = r => [
    [[], -1], [[1], -1], [[1], 0], [[1, 2], 0], [[1, 2], 1], [[1, 1, 1, 1], -1], [[1, 1, 1, 1], 2], [[-100000, 100000], -1],
    ...[5, 50, 1000, 10000].flatMap(n => [[r.ints(n, -100000, 100000), -1], [r.ints(n, -9, 9), r.int(0, n - 1)], [r.ints(n, -9, 9), n - 1]])
];
const ancestors = (r, make) => [5, 10, 40, 200, 1000, 4000].flatMap(n => r.many(2, () => {
    const values = r.distinct(n, -1000000, 1000000);
    return [make(values), ...r.shuffle(values).slice(0, 2)];
}));

const SPECS = [
    // In place
    { slug: 'rotate-array', method: 'rotate(int[] nums, int k) void', tests: r => [[[1], 0], [[1], 5], [[1, 2], 1], [[1, 2], 2], [[1, 2], 3], [[MIN, MAX, 0], 100000], [[1, 2, 3], 0], ...[6, 10, 100, 1000, 9999, 20000].flatMap(n => [[r.ints(n, -1000, 1000), r.int(0, n)], [r.ints(Math.min(n, 200), -9, 9), r.int(n, 100000)]])] },
    // Up to 10 is allowed, but the judge stops a program that prints more than 1 MB, as the answers for 9 and 10 do
    { slug: 'fill-a-special-grid', method: 'specialGrid(int n) int[][]', tests: () => range(9).slice(3).map(n => [n]) },
    { slug: 'rotate-image', method: 'rotate(int[][] matrix) void', tests: r => [[[[1]]], [[[1, 2], [3, 4]]], ...[2, 3, 4, 5, 6, 7, 10, 13, 19, 20, 20].map(n => [r.grid(n, n, () => r.int(-1000, 1000))]), [range(20).map(i => range(20, i * 20))]] },
    { slug: 'move-zeroes', method: 'moveZeroes(int[] nums) void', tests: r => [[[1]], [[0, 0]], [[1, 2, 3]], [[0, 0, 1]], [[1, 0, 0]], [[MIN, 0, MAX]], ...[10, 50, 500, 5000, 10000, 10000].map((n, i) => [r.ints(n, 0, [1, 3, 9][i % 3]).map(x => r.chance(0.2) ? -x : x).map(x => x || 0)]), [repeat(10000, 0)]] },
    { slug: 'sort-colors', method: 'sortColors(int[] nums) void', tests: r => [[[0]], [[1]], [[2]], [[2, 0]], [[1, 0]], [[2, 1, 0]], [[1, 1, 1]], [[0, 1, 2]], [[2, 2, 0, 0]], ...[5, 10, 50, 100, 299, 300].map(n => [r.ints(n, 0, 2)]), [r.ints(300, 0, 1)], [r.ints(300, 1, 2)], [[...repeat(150, 2), ...repeat(150, 0)]]] },
    { slug: 'set-matrix-zeroes', method: 'setZeroes(int[][] matrix) void', tests: r => [[[[0]]], [[[5]]], [[[1, 0]]], [[[1], [0]]], [[[0, 1], [1, 1]]], [[[1, 1], [1, 0]]], [[[MIN, MAX], [0, 1]]], [[[1, 0, 3]]], [[[1, 2, 3], [0, 5, 6], [7, 8, 9]]], ...[[3, 7], [10, 10], [30, 4], [60, 60], [80, 80]].flatMap(([m, n]) => [0.5, 2].map(share => [r.grid(m, n, () => r.chance(share / Math.max(m, n)) ? 0 : r.int(1, 99))]))] },
    { slug: 'next-permutation', method: 'nextPermutation(int[] nums) void', tests: r => [[[1]], [[1, 2]], [[2, 1]], [[1, 1]], [[1, 3, 2]], [[2, 3, 1]], [[5, 4, 7, 5, 3, 2]], [[2, 2, 0, 4, 3, 1]], [[0, 100, 100]], [range(100, 1)], [range(100).reverse()], [[1, ...range(99, 1).reverse()]], ...[4, 7, 20, 100].map(n => [r.ints(n, 0, 9)]), [[...r.ints(60, 0, 100), ...r.sorted(40, 0, 100).reverse()]]] },
    { slug: 'surrounded-regions', method: 'solve(char[][] board) void', tests: r => [[[['X']]], [[['O']]], [[['O', 'O'], ['O', 'O']]], [[['X', 'X', 'X'], ['X', 'O', 'X'], ['X', 'X', 'X']]], [[['X', 'O', 'X'], ['X', 'O', 'X'], ['X', 'X', 'X']]], [[['O', 'X', 'O', 'O', 'X', 'O']]], ...[[4, 4, 0.5], [6, 9, 0.6], [20, 20, 0.5], [40, 25, 0.55], [60, 60, 0.45], [70, 70, 0.6], [70, 70, 0.3]].map(([m, n, o]) => [r.grid(m, n, () => r.chance(o) ? 'O' : 'X')]), [r.grid(30, 30, (i, j) => i % 29 && j % 29 ? 'O' : 'X')]] },
    { slug: 'game-of-life', method: 'gameOfLife(int[][] board) void', tests: r => [[[[0]]], [[[1]]], [[[1, 1], [1, 0]]], [[[1, 1], [1, 1]]], [[[1, 1, 1]]], [[[1], [1], [1]]], [[[0, 0, 0], [1, 1, 1], [0, 0, 0]]], ...[[3, 5], [10, 10], [25, 25], [25, 1], [25, 24]].flatMap(([m, n]) => [0.3, 0.6].map(p => [binaryGrid(r, m, n, p)]))] },
    { slug: 'reverse-string', method: 'reverseString(char[] s) void', tests: r => [[['a']], [['a', 'b']], [['A', '!', '9']], [['"', '\\', '\'']], ...[4, 5, 26, 100, 1001, 10000].flatMap(n => [[[...r.text(n)]], [[...r.text(n, 'aAbB01#$%')]]])] },
    { slug: 'merge-sorted-array', method: 'merge(int[] nums1, int m, int[] nums2, int n) void', tests: r => [[[0, 0], 0, [1, 2], 2], [[2, 0], 1, [1], 1], [[1, 2], 2, [], 0], [[4, 5, 6, 0, 0, 0], 3, [1, 2, 3], 3], [[-1000000000, 0], 1, [1000000000], 1], ...[[5, 3], [1, 40], [40, 1], [50, 50], [100, 100], [120, 80], [0, 200], [199, 1]].map(([m, n]) => [[...r.sorted(m, -50, 50), ...repeat(n, 0)], m, r.sorted(n, -50, 50), n])] },
    { slug: 'walls-and-gates', method: 'wallsAndGates(int[][] rooms) void', samples: [[[[MAX, 0], [-1, MAX]]], [[[MAX, MAX, MAX], [-1, -1, MAX], [0, MAX, MAX]]]], tests: r => [[[[0]]], [[[-1]]], [[[MAX]]], [[[MAX, -1, 0]]], [[[0, MAX, MAX, MAX]]], ...[[5, 5], [10, 20], [40, 40], [50, 50]].flatMap(([m, n]) => [0.02, 0.2].map(gates => [r.grid(m, n, () => r.chance(0.25) ? -1 : r.chance(gates) ? 0 : MAX)])), [r.grid(50, 50, (i, j) => i + j ? MAX : 0)]] },
    { slug: 'sudoku-solver', method: 'solveSudoku(char[][] board) void', tests: r => [50, 40, 36, 32, 30, 30, 28, 28, 27, 26].map(given => [sudoku(r, given)]) },
    { slug: 'flatten-binary-tree-to-linked-list', method: 'flatten(TreeNode root) void', tests: r => [[[]], [[0]], [[1, 2]], [[1, null, 2]], [[1, 2, 3]], [chain(range(200, -100))], [chain(r.ints(200, -100, 100), sides)], ...[7, 20, 100, 500, 1000, 1500].map(n => [r.tree(r.ints(n, -100, 100), 0.3)])] },
    { slug: 'recover-binary-search-tree', method: 'recoverTree(TreeNode root) void', tests: r => [[[1, 2]], [[2, null, 1]], [[2, 3, 1]], [[MAX, null, MIN]], ...[3, 4, 6, 10, 20, 60, 200, 500, 1000].map(n => [swapped(r, n)])] },
    { slug: 'reorder-list', method: 'reorderList(ListNode head) void', tests: r => [[[1]], [[1, 2]], [[1, 2, 3]], [[1000, 1, 1000, 1]], ...[6, 7, 20, 101, 1000, 9999, 10000].map(n => [r.ints(n, 1, 1000)])] },
    { slug: 'remove-element', method: 'removeElement(int[] nums, int val) count', checker: checkers.unordered, samples: [[[3, 2, 2, 3], 3], [[0, 1, 2, 2, 3, 0, 4, 2], 2]], tests: r => [[[], 0], [[1], 1], [[1], 2], [[3, 3], 3], [[2, 2, 3], 2], [[3, 2, 2], 2], [[4, 5], 4], [range(50), 100], ...[10, 40, 100, 100, 100].map((n, i) => [r.ints(n, 0, [3, 5, 50, 1, 9][i]), r.int(0, 3)])] },
    { slug: 'remove-duplicates-from-sorted-array', method: 'removeDuplicates(int[] nums) count', samples: [[[1, 1, 2]], [[0, 0, 1, 1, 1, 2, 2, 3, 3, 4]]], tests: r => [[[1]], [[1, 1]], [[1, 2]], [[-100, 100]], [repeat(1000, 7)], [range(201, -100)], ...[5, 20, 100, 1000, 10000, 30000].flatMap(n => [[r.sorted(n, -100, 100)], [r.sorted(Math.min(n, 500), -3, 3)]])] },
    { slug: 'remove-duplicates-from-sorted-array-ii', method: 'removeDuplicates(int[] nums) count', samples: [[[1, 1, 1, 2, 2, 3]], [[0, 0, 1, 1, 1, 1, 2, 3, 3]]], tests: r => [[[1]], [[1, 1]], [[1, 1, 1]], [[1, 2, 3]], [[-10000, -10000, -10000, 10000]], [repeat(1000, 7)], ...[5, 20, 100, 1000, 10000, 30000].flatMap(n => [[r.sorted(n, -100, 100)], [r.sorted(Math.min(n, 9000), -10000, 10000)]])] },
    { slug: 'string-compression', method: 'compress(char[] chars) count', samples: [[['a', 'a', 'b', 'b', 'c', 'c', 'c']], [['a']], [['a', ...repeat(12, 'b')]]], tests: r => [[['a', 'b', 'c']], [['a', 'a']], [repeat(10, 'z')], [repeat(100, 'z')], [repeat(2000, 'q')], [['1', '1', '1', '2']], [['a', 'a', 'a', 'b', 'a', 'a']], ...[20, 100, 500, 1999, 2000, 2000].map((n, i) => [range(n).map(() => r.pick('aB3#')).sort(i % 2 ? undefined : () => 0)]), [r.many(60, () => repeat(r.int(1, 30), r.pick('abcXY09$'))).flat()]] },

    // Any order, or several right answers
    { slug: '4sum', method: 'fourSum(int[] nums, int target) int[][]~', ...combination, tests: r => [[[0], 0], [[1, 2, 3], 6], [[0, 0, 0, 0], 0], [[0, 0, 0, 0], 1], [[1000000000, 1000000000, 1000000000, 1000000000], -294967296], [[-1000000000, -1000000000, -1000000000, -1000000000], 294967296], [[1, -2, -5, -4, -3, 3, 3, 5], -11], ...[10, 20, 40, 60, 100, 200].map((n, i) => [r.ints(n, -[5, 9, 20, 60, 300, 100000][i], [5, 9, 20, 60, 300, 100000][i]), r.int(-10, 10)]), [repeat(200, 2), 8]] },
    { slug: 'combination-sum', method: 'combinationSum(int[] candidates, int target) int[][]~', ...combination, tests: r => [[[2], 1], [[2], 40], [[40], 40], [[3, 5, 8], 11], [[7, 3, 2], 18], [[2, 3], 1], [[8, 7, 4, 3], 11], ...[[4, 20], [6, 25], [8, 30], [5, 35], [12, 28], [30, 24]].map(([n, target]) => [r.distinct(n, 2, n === 30 ? 40 : 25), target])] },
    { slug: 'combination-sum-ii', method: 'combinationSum2(int[] candidates, int target) int[][]~', ...combination, tests: r => [[[1], 1], [[1], 2], [[2, 2, 2], 4], [repeat(100, 1), 30], [[1, 1], 1], [[50], 30], ...[[5, 8], [10, 12], [20, 15], [30, 20], [60, 18], [100, 22]].map(([n, target]) => [r.ints(n, n > 50 ? 5 : 1, 30), target])] },
    { slug: 'combination-sum-iii', method: 'combinationSum3(int k, int n) int[][]~', ...combination, tests: () => [[2, 3], [2, 17], [2, 18], [3, 6], [3, 15], [4, 20], [5, 25], [6, 30], [7, 35], [8, 36], [8, 40], [9, 44], [9, 45], [9, 60], [4, 10], [2, 1]] },
    { slug: 'combinations', method: 'combine(int n, int k) int[][]~', ...combination, tests: () => [[2, 1], [2, 2], [3, 2], [5, 1], [5, 3], [5, 5], [7, 4], [8, 3], [10, 5], [12, 2], [12, 10], [20, 1], [20, 2], [20, 19], [20, 20], [13, 4]] },
    { slug: 'subsets', method: 'subsets(int[] nums) int[][]~', ...combination, tests: r => [[[-10]], [[1, 2]], [[10, -10]], [[3, 1, 2]], [[-1, 1, 2]], ...[4, 5, 6, 7, 8, 9, 10, 10].map(n => [r.distinct(n, -10, 10)])] },
    { slug: 'subsets-ii', method: 'subsetsWithDup(int[] nums) int[][]~', ...combination, tests: r => [[[1, 1]], [[-10]], [[2, 1, 2]], [[4, 4, 4, 1, 4]], [repeat(10, 5)], ...[4, 5, 6, 7, 8, 9, 10, 10].map((n, i) => [r.ints(n, -(i % 3) * 5, 3)])] },
    { slug: 'permutations', method: 'permute(int[] nums) int[][]~', checker: checkers.unordered, tests: r => [[[-10]], [[10, -10]], [[5, 4]], ...[3, 3, 4, 4, 5, 5, 6, 6].map(n => [r.distinct(n, -10, 10)])] },
    { slug: 'permutations-ii', method: 'permuteUnique(int[] nums) int[][]~', checker: checkers.unordered, tests: r => [[[1]], [[1, 1]], [[-10, 10]], [[2, 1, 2]], [repeat(8, 3)], [[1, 1, 1, 1, 2, 2, 2, 2]], ...[4, 5, 6, 6, 7, 8].map((n, i) => [r.ints(n, -1, i % 3)]), [[-10, 10, 0, 1, 2, 3]]] },
    { slug: 'group-anagrams', method: 'groupAnagrams(string[] strs) string[][]~', ...combination, tests: r => [[['', '']], [['a', 'a']], [['ab', 'ba', 'abc']], [['bdddddddddd', 'bbbbbbbbbbc']], [['ac', 'c']], [['aab', 'abb', 'bab', 'baa']], ...[10, 50, 200, 1000, 2000].map((n, i) => [r.texts(n, 1, 3 + i, 'abc')]), [r.many(300, () => r.shuffle([...'listenaaabbbccc']).join(''))], [r.texts(100, 90, 100)]] },
    { slug: 'accounts-merge', method: 'accountsMerge(string[][]~ accounts) string[][]~', checker: checkers.unordered, tests: r => [[[['John', 'a@mail.com']]], [[['John', 'a@mail.com'], ['John', 'a@mail.com']]], [[['Al', 'b@m.co', 'a@m.co'], ['Al', 'c@m.co', 'b@m.co'], ['Al', 'c@m.co', 'd@m.co']]], [range(100).map(i => ['Kim', `m${i}@m.co`, `m${i + 1}@m.co`])], ...[3, 8, 20, 60, 120, 200].map(n => [accounts(r, n, 5)])] },
    { slug: 'pacific-atlantic-water-flow', method: 'pacificAtlantic(int[][] heights) int[][]~', checker: checkers.unordered, tests: r => [[[[1, 1], [1, 1]]], [[[1, 2, 3]]], [[[3], [1], [2]]], [[[0, 100000], [100000, 0]]], [[[10, 10, 10], [10, 1, 10], [10, 10, 10]]], ...[[3, 3, 3], [5, 8, 9], [10, 10, 4], [30, 30, 6], [50, 50, 3], [60, 60, 100000]].map(([m, n, top]) => [r.grid(m, n, () => r.int(0, top))]), [r.grid(40, 40, (i, j) => i + j)]] },
    { slug: 'k-closest-points-to-origin', method: 'kClosest(int[][] points, int k) int[][]', checker: checkers.unordered, tests: r => [[[[0, 1], [1, 0]], 2], [[[0, 0]], 1], [[[10000, 10000], [-10000, 9999]], 1], ...[[5, 2], [20, 7], [100, 100], [1000, 1], [5000, 2500], [10000, 100]].map(([n, k]) => {
        const seen = new Set(); // or several answers would be right
        const points = [];
        while(points.length < n) {
            const point = [r.int(-10000, 10000), r.int(-10000, 10000)];
            const far = point[0] ** 2 + point[1] ** 2;
            if(!seen.has(far) && seen.add(far)) points.push(point);
        }
        return [points, k];
    })] },
    { slug: 'top-k-frequent-elements', method: 'topKFrequent(int[] nums, int k) int[]', checker: checkers.unordered, tests: r => [[[1, 2], 2], [[-1, -1], 1], [[3, 0, 1, 0], 1], [[4, 1, -1, 2, -1, 2, 3], 2], [[5, 5, 5, 5, 1, 1, 1, 2, 2, 3], 3], ...[3, 5, 10, 40, 100, 150].map(n => {
        const values = r.distinct(n, -10000, 10000); // each with its own count, so that the answer is unique
        return [r.shuffle(values.flatMap((value, i) => repeat(i + 1, value))), r.int(1, n)];
    })] },
    { slug: 'majority-element-ii', method: 'majorityElement(int[] nums) int[]~', checker: checkers.unordered, tests: r => [[[1, 2, 3]], [[2, 2]], [[1, 1, 1, 2, 2, 3, 3, 3]], [[2, 1, 1, 3, 1, 4, 5, 6]], [[0, 0, 0]], [[-1000000000, 1000000000, 1000000000]], [[4, 2, 1, 1]], ...[50, 1000, 10000, 20000].flatMap(n => [[r.ints(n, 1, 3)], [r.shuffle([...repeat(Math.floor(n / 3) + 1, 7), ...r.ints(n - Math.floor(n / 3) - 1, 8, 1000)])]])] },
    { slug: 'all-paths-from-source-to-target', method: 'allPathsSourceTarget(int[][] graph) int[][]~', checker: checkers.unordered, tests: r => [[[[], []]], [[[1], []]], [[[2], [], [1]]], [[[1, 2, 3], [2], [3], []]], [range(10).map(i => range(9 - i, i + 1))], ...[5, 8, 10, 12, 14, 15].map(n => {
        const lists = range(n).map(() => []);
        for(const [a, b] of r.acyclic(n, n * 2)) lists[a].push(b);
        return [lists];
    })] },
    { slug: 'n-queens', method: 'solveNQueens(int n) string[][]~', checker: checkers.unordered, tests: () => [[2], [3], [5], [6], [7], [8], [9]] },
    { slug: 'word-ladder-ii', method: 'findLadders(string beginWord, string endWord, string[]~ wordList) string[][]~', checker: checkers.unordered, tests: r => [['a', 'c', ['a', 'b', 'c']], ['hot', 'dog', ['hot', 'dog']], ['hot', 'dog', ['hot', 'dog', 'dot']], ['red', 'tax', ['ted', 'tex', 'red', 'tax', 'tad', 'den', 'rex', 'pee']], ...[[2, 30, 'abcdef'], [3, 60, 'abcd'], [4, 100, 'abc'], [5, 200, 'abc'], [4, 200, 'abcd'], [5, 243, 'abc'], [3, 500, 'abcdefghi']].map(([length, n, letters]) => {
        const words = r.distinctTexts(Math.min(n, letters.length ** length), length, length, letters);
        return [words[0], words.at(-1), r.shuffle(words.slice(1))];
    })] },
    { slug: 'word-search-ii', method: 'findWords(char[][] board, string[] words) string[]~', checker: checkers.unordered, tests: r => [[[['a']], ['a']], [[['a', 'a']], ['aaa']], [[['a', 'b'], ['c', 'd']], ['abdc', 'abcd', 'acdb', 'a']], [r.grid(12, 12, () => 'a'), ['a', 'aa', 'aaaa', 'aaaaaaaaab', 'aaaaaaaaaa']], ...[[3, 3, 10], [4, 6, 40], [8, 8, 200], [12, 12, 400], [12, 12, 1000]].map(([m, n, count]) => {
        const board = r.grid(m, n, () => r.pick('abcde'));
        return [board, r.shuffle(unique([...wordsOnBoard(r, board, count / 2, r.int(3, 7)), ...r.texts(count / 2, 2, 8, 'abcde')]))];
    })] },
    { slug: 'expression-add-operators', method: 'addOperators(string num, int target) string[]~', checker: checkers.unordered, tests: r => [['105', 5], ['00', 0], ['0', 0], ['1', 2], ['1000000009', 9], ['2147483648', MIN], ['3456237490', 9191], ['999999999', 81], ['2147483647', MAX], ...[4, 5, 6, 7, 8, 8].map(n => [r.text(n, '0123456789'), r.int(-20, 60)])] },
    { slug: 'unique-binary-search-trees-ii', method: 'generateTrees(int n) TreeNode[]~', checker: checkers.unordered, tests: () => [[2], [4], [5], [6], [7], [8]] },
    { slug: 'find-the-difference-of-two-arrays', method: 'findDifference(int[] nums1, int[] nums2) int[][]~', checker: checkers.listsOfUnordered, tests: r => [[[1], [1]], [[1], [2]], [[-1000, 1000], [1000]], [[1, 1, 1], [1, 2, 2]], ...[5, 20, 100, 1000, 1000].map((n, i) => [r.ints(n, -[5, 20, 90, 1000, 300][i], [5, 20, 90, 1000, 300][i]), r.ints(r.int(1, n), -[5, 20, 90, 1000, 300][i], 90)])] },
    { slug: 'critical-connections-in-a-network', method: 'criticalConnections(int n, int[][]~ connections) int[][]~', ...combination, tests: r => [[3, [[0, 1], [1, 2]]], [3, [[0, 1], [1, 2], [2, 0]]], [6, [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 5], [5, 3]]], ...[[10, 1], [50, 5], [300, 40], [1000, 100], [2000, 1500], [3000, 200]].map(([n, extra]) => [n, r.edges(n, n - 1 + extra, { tree: true })])] },
    { slug: 'find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree', method: 'findCriticalAndPseudoCriticalEdges(int n, int[][] edges) int[][]~', checker: checkers.listsOfUnordered, tests: r => [[2, [[0, 1, 5]]], [3, [[0, 1, 1], [1, 2, 1], [0, 2, 1]]], ...[[4, 2, 3], [6, 5, 4], [10, 15, 5], [30, 40, 10], [60, 80, 9], [100, 101, 30], [100, 60, 1000]].map(([n, extra, top]) => [n, r.edges(n, n - 1 + extra, { tree: true }).map(([a, b]) => [Math.min(a, b), Math.max(a, b), r.int(1, top)])])] },
    { slug: 'find-k-pairs-with-smallest-sums', method: 'kSmallestPairs(int[] nums1, int[] nums2, int k) int[][]~', checker: checkers.smallestPairs, tests: r => [[[1], [1], 1], [[1, 1, 2], [1, 2, 3], 9], [[-1000000000], [-1000000000, 1000000000], 2], [[1, 2, 4], [-1, 1, 2], 9], ...[[5, 5, 10], [20, 30, 50], [100, 100, 1000], [1000, 1000, 1000], [3000, 5, 2000], [2, 5000, 3000]].map(([m, n, k]) => [r.sorted(m, -1000, 1000), r.sorted(n, -1000, 1000), k])] },
    { slug: 'course-schedule-ii', method: 'findOrder(int numCourses, int[][] prerequisites) int[]', checker: checkers.courseOrder, tests: r => [[1, []], [3, []], [2, [[0, 1], [1, 0]]], [3, [[1, 0], [1, 2], [0, 1]]], [4, [[0, 1], [3, 1], [1, 3], [3, 2]]], ...[[5, 5], [20, 40], [100, 200], [500, 2000], [2000, 5000]].map(([n, count]) => [n, r.acyclic(n, count).map(([a, b]) => [b, a])]), [100, [...range(99).map(i => [i + 1, i]), [0, 99]]], [2000, range(1999).map(i => [i, i + 1])]] },
    { slug: 'alien-dictionary', method: 'alienOrder(string[] words) string', checker: checkers.alienOrder, samples: [[['ba', 'bc', 'ac', 'cab']], [['x', 'y', 'x']]], tests: r => [[['z']], [['abc', 'ab']], [['ab', 'abc']], [['z', 'z']], [['ab', 'adc']], [['zy', 'zx']], [['aa', 'abb', 'aba']], ...[[5, 4], [10, 6], [40, 10], [100, 26], [100, 26]].map(([n, letters]) => {
        const order = r.shuffle([...'abcdefghijklmnopqrstuvwxyz'].slice(0, letters)).join('');
        const key = word => [...word].map(letter => String.fromCharCode(97 + order.indexOf(letter))).join('');
        return [r.texts(n, 1, 6, order).sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)];
    }), [r.texts(20, 2, 4, 'abcd')]] },
    { slug: 'build-a-matrix-with-conditions', method: 'buildMatrix(int k, int[][] rowConditions, int[][] colConditions) int[][]', checker: checkers.matrixWithConditions, tests: r => [[2, [[1, 2]], [[2, 1]]], [2, [[1, 2], [2, 1]], [[1, 2]]], [3, [[1, 2], [1, 2]], [[3, 1]]], ...[[4, 4], [8, 10], [20, 40], [50, 200], [80, 500]].map(([k, count]) => [k, ...range(2).map(() => r.acyclic(k, count).map(([a, b]) => [a + 1, b + 1]))]), [30, r.acyclic(30, 40).map(([a, b]) => [a + 1, b + 1]), [...range(29).map(i => [i + 1, i + 2]), [30, 1]]]] },
    { slug: 'reorganize-string', method: 'reorganizeString(string s) string', checker: checkers.noNeighbors, tests: r => [['a'], ['aa'], ['ab'], ['aabb'], ['aaabb'], ['aaaabb'], ['vvvlo'], ['abbabbaaab'], ...[10, 50, 200, 500, 500].map((n, i) => [r.text(n, ['ab', 'abc', 'abcde', 'abcdefghijklmnopqrstuvwxyz', 'aabc'][i])]), [r.shuffle([...'a'.repeat(250), ...'b'.repeat(100), ...'c'.repeat(149)]).join('')], [r.shuffle([...'a'.repeat(251), ...'bcde'.repeat(62), 'b']).join('')]] },
    { slug: 'longest-happy-string', method: 'longestDiverseString(int a, int b, int c) string', checker: checkers.happyString, tests: r => [[1, 0, 0], [0, 0, 3], [2, 2, 1], [0, 8, 11], [100, 100, 100], [100, 0, 0], [0, 100, 49], [100, 1, 1], [4, 42, 7], ...r.many(6, () => [r.int(0, 100), r.int(0, 100), r.int(1, 100)])] },
    { slug: 'sort-characters-by-frequency', method: 'frequencySort(string s) string', checker: checkers.byFrequency, tests: r => [['a'], ['ab'], ['aA'], ['112233'], ['loveleetcode'], ['zzzzz'], ...[10, 100, 1000, 10000, 50000].map((n, i) => [r.text(n, i % 2 ? 'aaabbcABC001' : 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')])] },
    { slug: 'sort-items-by-groups-respecting-dependencies', method: 'sortItems(int n, int m, int[] group, int[][]~ beforeItems) int[]', checker: checkers.groupedOrder, tests: r => [[1, 1, [-1], [[]]], [2, 1, [0, 0], [[1], [0]]], [3, 1, [0, -1, 0], [[], [0], [1]]], ...[[5, 2], [10, 3], [40, 8], [200, 20], [1000, 100], [2000, 1]].map(([n, m]) => {
        // Items follow a hidden order in which the groups are together
        const group = r.many(n, () => r.chance(0.2) ? -1 : r.int(0, m - 1));
        const key = group.map((g, i) => g === -1 ? m + i : g);
        const places = new Map(r.shuffle(unique(key)).map((g, i) => [g, i]));
        const order = r.shuffle(range(n)).sort((a, b) => places.get(key[a]) - places.get(key[b]));
        const before = range(n).map(() => []);
        for(let i = 1; i < n; i++) before[order[i]] = unique(r.ints(r.int(0, 3), 0, i - 1)).map(j => order[j]);
        return [n, m, group, before];
    })] },
    { slug: 'convert-sorted-array-to-binary-search-tree', method: 'sortedArrayToBST(int[] nums) TreeNode', checker: checkers.balancedTree, tests: r => [[[0]], [[1, 2]], [[-10000, 0, 10000]], [[1, 2, 3, 4]], ...[6, 7, 8, 31, 100, 1000, 5000, 10000].map(n => [r.rising(n, -10000, 10000)])] },
    { slug: 'insert-into-a-binary-search-tree', method: 'insertIntoBST(TreeNode root, int val) TreeNode', checker: checkers.searchTree, tests: r => [[[], 5], [[1], 2], [[2], 1], [[5, null, 14, 10, 77, null, null, null, 95], 4], [[-100000000], 100000000], [chain(range(300, 1), () => 'right'), 0], [chain(range(300, 1), () => 'right'), 1000], ...[5, 20, 100, 1000, 5000].map(n => {
        const [val, ...values] = r.distinct(n + 1, -100000, 100000);
        return [r.searchTree(values), val];
    })] },
    { slug: 'largest-divisible-subset', method: 'largestDivisibleSubset(int[] nums) int[]~', checker: checkers.divisibleSubset, tests: r => [[[1]], [[3]], [[2, 3]], [[4, 8, 10, 240]], [[3, 4, 16, 8]], [[5, 9, 18, 54, 108, 540, 90, 180, 360, 720]], [range(30).map(i => 2 ** i)], [[2000000000, 1000000000, 500000000]], ...[20, 100, 500, 1000].map(n => [r.distinct(n, 1, n * 5)])] },
    { slug: 'shortest-common-supersequence', method: 'shortestCommonSupersequence(string str1, string str2) string', checker: checkers.supersequence, tests: r => [['a', 'a'], ['a', 'b'], ['abc', 'def'], ['abc', 'ac'], ['bbbaaaba', 'bbababbb'], ...[[5, 8], [20, 20], [100, 60], [300, 300], [1000, 1000]].map(([m, n], i) => [r.text(m, i % 2 ? 'ab' : 'abcdef'), r.text(n, i % 2 ? 'ab' : 'abcdef')])] },

    // Decimals
    { slug: 'average-of-levels-in-binary-tree', method: 'averageOfLevels(TreeNode root) double[]~', checker: checkers.float, tests: r => [[[1]], [[MAX, MAX, MAX]], [[MIN, MIN, MIN]], [[MAX, MIN, MAX, MAX]], [[-1, null, 2]], [chain(r.ints(100, -99, 99), sides)], ...[5, 20, 100, 1000, 5000, 10000].map(n => [r.tree(r.ints(n, -100000, 100000))])] },
    { slug: 'average-salary-excluding-the-minimum-and-maximum-salary', method: 'average(int[] salary) double', checker: checkers.float, tests: r => [[[1000, 1000000, 2000]], [[6000, 5000, 4000, 3000, 2000, 1000]], [[8000, 9000, 2000, 3000, 6000, 1000]], ...[4, 5, 10, 30, 70, 99, 100, 100].map(n => [r.distinct(n, 1000, 1000000)])] },
    { slug: 'maximum-average-subarray-i', method: 'findMaxAverage(int[] nums, int k) double', checker: checkers.float, tests: r => [[[5], 1], [[-1], 1], [[0, 4, 0, 3, 2], 1], [[-10000, 10000], 2], [[9, 7, 3, 5, 6, 2, 0, 8, 1, 9], 6], [[-6662, 5432, -8558, -8935, 8731, -3083, 4115, 9931, -4006, -3284, -3024, 1714, -2825, -2374, -2750, -959, 6516, 9356, 8040, -2169, -9490, -3068, 6299, 7823, -9767, 5751, -7897, 6680, -1293, -3486, -6785, 6337, -9158, -4183, 6240, -2846, -2588, -5458, -9576, -1501, -908, -5477, 7596, -8863, -4088, 7922, 8231, -4928, 7636, -3994, -243, -1327, 8425, -3468, -4218, -364, 4257, 5690, 1035, 6217, 8880, 4127, -6299, -1831, 2854, -4498, -6983, -677, 2216, -1938, 3348, 4099, 3591, 9076, 942, 4571, -4200, 7271, -6920, -1886, 662, 7844, 3658, -6562, -2106, -296, -3280, 8909, -8352, -9413, 3513, 1352, -8825], 90], ...[10, 100, 1000, 10000, 20000].map(n => [r.ints(n, -10000, 10000), r.int(1, n)])] },
    { slug: 'median-of-two-sorted-arrays', method: 'findMedianSortedArrays(int[] nums1, int[] nums2) double', checker: checkers.float, tests: r => [[[], [1]], [[2], []], [[], [2, 3]], [[0, 0], [0, 0]], [[1, 2], [3, 4, 5]], [[3, 4, 5], [1, 2]], [[1000000], [-1000000]], [[1, 1, 1, 1], [1, 1]], ...[[3, 5], [10, 1], [1, 30], [100, 100], [999, 1000], [1000, 1000], [1000, 0], [1, 1000]].map(([m, n]) => [r.sorted(m, -1000000, 1000000), r.sorted(n, -1000000, 1000000)])] },
    { slug: 'powx-n', method: 'myPow(double x, int n) double', checker: checkers.float, tests: () => [[0.00001, MAX], [1, MAX], [1, MIN], [-1, MIN], [-1, MAX], [2, -3], [-2, 3], [-2, -3], [0, 5], [99.5, 1], [5, 0], [0.5, 10], [1.00001, 123456], [0.44894, -5], [34.00515, -3], [2, 13], [-2.5, 9], [1.5, -20], [2, MIN], [0.9999, 50000]] },
    { slug: 'evaluate-division', method: 'calcEquation(string[][]~ equations, double[] values, string[][]~ queries) double[]', checker: checkers.float, tests: r => [[[['a', 'b']], [1], [['b', 'a'], ['a', 'a'], ['c', 'c']]], [[['a', 'b'], ['c', 'd']], [2, 4], [['a', 'c'], ['b', 'd'], ['d', 'c']]], ...[[5, 5], [8, 12], [15, 20], [20, 20], [20, 20]].map(([n, count], i) => {
        const names = r.distinctTexts(n + 1, 1, 5, 'abcxyz123');
        const sizes = names.map(() => r.pick([0.5, 1, 2, 4, 5, 8])); // so that the equations agree
        const pairs = range(n).map(j => i === 4 && j % 4 === 0 ? [j + 1, j + 1] : [j + 1, r.int(0, j)]);
        const query = () => [r.pick([...names, 'q']), r.pick(names)];
        return [pairs.map(([a, b]) => [names[a], names[b]]), pairs.map(([a, b]) => sizes[a] / sizes[b]), r.many(count, query)];
    })] },
    { slug: 'minimize-max-distance-to-gas-station', method: 'minmaxGasDist(int[] stations, int k) double', checker: checkers.float, samples: [[[0, 2, 4, 6, 8, 10, 12, 14, 16, 24], 3], [[3, 6, 12, 19, 33, 44, 67, 72, 89, 95], 2]], tests: r => [[range(10, 1), 1], [range(10).map(i => i * 100), 1000], [[...range(9), 100000000], 1000000], ...[[10, 5], [20, 100], [100, 40], [500, 1000], [2000, 5000]].map(([n, k]) => [r.rising(n, 0, 1000000), k])] },

    // Plain ones that the datasets lack
    { slug: 'armstrong-number', method: 'isArmstrong(int n) bool', samples: [[371], [100]], tests: r => [[1], [9], [10], [153], [370], [407], [1634], [8208], [9474], [9475], [54748], [92727], [93084], [548834], [1741725], [9926315], [24678050], [88593477], [88593478], [100000000], ...r.many(5, () => [r.int(100, 99999999)])] },
    { slug: 'baseball-game', method: 'calPoints(string[] operations) int', samples: [[['5', '2', 'C', 'D', '+']], [['5', '-2', '4', 'C', 'D', '9', '+', '+']], [['1', 'C']]], tests: r => [[['1']], [['-30000']], [['5', 'D']], [['5', 'C']], [['1', '2', '+', 'C', 'D']], ...[10, 50, 200, 1000].map(n => {
        let size = 0;
        let doubled = 0; // keeps the numbers small
        return [callsOf(r, n, [
            [5, () => (size++, doubled = 0, String(r.int(-300, 300)))],
            [1, () => size > 0 && doubled < 8 ? (size++, doubled++, 'D') : null],
            [1, () => size > 1 && doubled < 8 ? (size++, doubled++, '+') : null],
            [2, () => size > 0 ? (size--, 'C') : null]
        ])];
    })] },
    { slug: 'basic-calculator', method: 'calculate(string s) int', tests: r => {
        const part = depth => r.chance(depth > 5 ? 0 : 0.35) ? `(${sum(depth + 1)})` : String(r.int(0, 999));
        const sum = depth => `${r.chance(0.15) ? '-' : ''}${part(depth)}${r.many(r.int(0, 3), () => `${r.pick([' + ', '-', '+', ' - '])}${part(depth)}`).join('')}`;
        return [['0'], ['2147483647'], ['-(1)'], [' 7 '], ['1-(     -2)'], ['- (3 + (4 + 5))'], ['(1)'], ['2-4-(8+2-6+(8+4-(1)+8-10))'], ['-2+ 1'], ['   (  3 ) '], ...r.many(8, () => [r.many(r.int(1, 12), () => `(${sum(1)})`).join('+')]), [`${'('.repeat(500)}1${')'.repeat(500)}`]];
    } },
    { slug: 'boundary-of-binary-tree', method: 'boundaryOfBinaryTree(TreeNode root) int[]~', samples: [[[5, 3, 8, 1, 4, null, 9, null, null, 6]], [[7, null, 2, 5, 6]]], tests: r => [[[1]], [[1, 2]], [[1, null, 2]], [[1, 2, 3]], [[1, 2, null, 3, 4]], [chain(range(50, 1))], [chain(range(50, 1), () => 'right')], [chain(range(60, 1), sides)], ...[8, 15, 40, 200, 1000, 3000].map(n => [r.tree(r.ints(n, -1000, 1000), 0.2)])] },
    { slug: 'buildings-with-an-ocean-view', method: 'findBuildings(int[] heights) int[]', samples: [[[5, 3, 4, 1, 2]], [[1, 2, 3]]], tests: r => [[[1]], [[2, 2, 2, 2]], [[1000000000, 1]], [[3, 1, 3]], [range(200, 1).reverse()], ...[5, 20, 100, 1000, 10000, 20000].map(n => [r.ints(n, 1, 1000000000)]), [r.ints(5000, 1, 5)]] },
    { slug: 'connecting-cities-with-minimum-cost', method: 'minimumCost(int n, int[][] connections) int', samples: [[4, [[1, 2, 3], [2, 3, 1], [1, 3, 2], [3, 4, 7]]], [4, [[1, 2, 3], [3, 4, 4]]]], tests: r => [[2, [[1, 2, 0]]], [2, [[1, 2, 5], [2, 1, 3]]], [3, [[1, 2, 100000]]], ...[[5, 3], [30, 60], [200, 400], [1000, 3000], [3000, 2000]].map(([n, extra]) => [n, r.edges(n, n - 1 + extra, { tree: true, from: 1 }).map(([a, b]) => [a, b, r.int(0, 100000)])]), [1000, r.edges(999, 2500, { tree: true, from: 1 }).map(([a, b]) => [a, b, r.int(0, 100)])]] },
    { slug: 'decode-ways', method: 'numDecodings(string s) int', tests: r => [['0'], ['1'], ['10'], ['27'], ['100'], ['2101'], ['1201234'], ['230'], ['301'], ['11106'], ['1'.repeat(44)], ['12'.repeat(20)], ['9'.repeat(100)], ['10'.repeat(50)], [`${'3'.repeat(60)}${'1'.repeat(40)}`], ...[5, 10, 30, 80].map(n => [r.text(n, '1234567')]), [r.text(100, '3456789012')]] },
    { slug: 'find-smallest-letter-greater-than-target', method: 'nextGreatestLetter(char[] letters, char target) char', tests: r => [[['a', 'b'], 'z'], [['a', 'b'], 'a'], [['a', 'b'], 'b'], [['e', 'e', 'e', 'k', 'q'], 'e'], [['c', 'f', 'j'], 'd'], [['c', 'f', 'j'], 'g'], [['c', 'f', 'j'], 'j'], ...[5, 30, 1000, 10000].flatMap(n => r.many(2, () => [['a', 'z', ...r.text(n)].sort().slice(r.int(0, 1)), r.text(1)]))] },
    { slug: 'find-the-difference', method: 'findTheDifference(string s, string t) char', tests: r => [['a', 'aa'], ['ae', 'aea'], ['z', 'zy'], ...[5, 20, 100, 500, 999, 1000].map((n, i) => {
        const s = r.text(n, i % 2 ? 'ab' : undefined);
        return [s, r.shuffle([...s, r.text(1)]).join('')];
    })] },
    { slug: 'find-the-duplicate-number', method: 'findDuplicate(int[] nums) int', tests: r => [[[1, 1]], [[2, 2, 2]], [[1, 1, 2]], [[2, 5, 9, 6, 9, 3, 8, 9, 7, 1]], [repeat(1000, 500)], ...[5, 20, 100, 1000, 10000, 20000].flatMap(n => {
        const extra = r.int(1, n);
        const times = r.int(1, Math.ceil(n / 3));
        const others = r.shuffle(range(n, 1).filter(x => x !== extra)).slice(0, n - times);
        return [[r.shuffle([...others, ...repeat(times + 1, extra)])]];
    })] },
    { slug: 'graph-valid-tree', method: 'validTree(int n, int[][] edges) bool', samples: [[4, [[0, 1], [2, 1], [1, 3]]], [4, [[0, 1], [1, 2], [2, 0], [2, 3]]]], tests: r => [[1, []], [2, []], [2, [[1, 0]]], [4, [[0, 1], [1, 2], [2, 0]]], [4, [[0, 1], [2, 3]]], ...[10, 100, 1000, 2000].flatMap(n => [[n, r.edges(n, n - 1, { tree: true })], [n, r.edges(n, n, { tree: true })], [n, r.edges(n, n - 1)]])] },
    { slug: 'isomorphic-strings', method: 'isIsomorphic(string s, string t) bool', tests: r => [['a', 'a'], ['ab', 'aa'], ['badc', 'baba'], ['bbbaaaba', 'aaabbbba'], ['13', '42'], ['a!b', '#$#'], ['aba', 'baa'], ...[10, 100, 5000, 20000].flatMap(n => {
        const s = r.text(n);
        const letters = r.shuffle([...'abcdefghijklmnopqrstuvwxyz']);
        const t = [...s].map(letter => letters[letter.charCodeAt(0) - 97]).join('');
        return [[s, t], [s, t.slice(0, -1) + (t.at(-1) === 'a' ? 'b' : 'a')]];
    })] },
    { slug: 'largest-bst-subtree', method: 'largestBSTSubtree(TreeNode root) int', samples: [[[9, 4, 7, 2, 6, null, 8]], [[3, 1, 4]]], tests: r => [[[]], [[1]], [[1, 2, 3]], [[2, 2, 2]], [[3, 2, 4, null, null, 1]], [[1, null, 2, null, 3]], [[5, 3, 8, 1, 6]], ...[10, 100, 1000, 3000].flatMap(n => {
        const tree = r.searchTree(r.distinct(n, -10000, 10000));
        const broken = [...tree];
        for(let i = 0; i < 3; i++) if(broken[r.int(0, 8)] !== undefined) broken[0] = -10000 + i;
        return [[tree], [broken], [r.tree(r.ints(n, -100, 100))]];
    })] },
    { slug: 'largest-color-value-in-a-directed-graph', method: 'largestPathValue(string colors, int[][] edges) int', tests: r => [['a', []], ['ab', [[0, 1], [1, 0]]], ['aaa', [[0, 1], [1, 2]]], ['abc', []], ...[[6, 8, 'ab'], [50, 100, 'abc'], [500, 1500, 'abcdefghijklmnopqrstuvwxyz'], [3000, 6000, 'aabc']].map(([n, count, letters]) => [r.text(n, letters), r.acyclic(n, count)]), ['ab'.repeat(500), range(999).map(i => [i, i + 1])], [r.text(300), [...r.acyclic(300, 400), [0, 0]]], ['abcd'.repeat(25), [...range(99).map(i => [i, i + 1]), [99, 50]]]] },
    { slug: 'length-of-last-word', method: 'lengthOfLastWord(string s) int', tests: r => [['a'], ['a '], [' a'], ['  ab  cd   '], ['Today is a nice day'], ['a'.repeat(10000)], [`x${' '.repeat(5000)}`], ...[5, 50, 500, 2000].map(n => [r.many(n, () => r.text(r.int(1, 9), 'abcXYZ')).join(' '.repeat(r.int(1, 3))) + ' '.repeat(r.int(0, 4))])] },
    { slug: 'longest-substring-with-at-most-k-distinct-characters', method: 'lengthOfLongestSubstringKDistinct(string s, int k) int', samples: [['abbacca', 2], ['xyz', 1]], tests: r => [['a', 0], ['a', 1], ['aa', 1], ['abc', 50], ['aAbB', 2], ...[[10, 2, 'abc'], [100, 3, 'abcdef'], [1000, 5, 'abcdefghij'], [20000, 10, 'abcdefghijklmnopqrstuvwxyz'], [20000, 1, 'ab'], [20000, 0, 'ab'], [5000, 26, 'abcdefghijklmnopqrstuvwxyz']].map(([n, k, letters]) => [r.text(n, letters), k])] },
    { slug: 'longest-word-with-all-prefixes', method: 'longestWord(string[] words) string', samples: [[['c', 'co', 'cod', 'code', 'cope', 'd']], [['b', 'a', 'ab', 'bc']]], tests: r => [[['a']], [['abc']], [['b', 'a']], [['ab', 'bc', 'c']], [['w', 'wo', 'wor', 'worl', 'world', 'banana']], ...[20, 100, 500, 2000].flatMap(n => {
        const words = r.distinctTexts(4, 1, 1, 'abcdef');
        while(words.length < n) words.push(r.pick(words) + r.text(1, 'abc'));
        return [[r.shuffle(unique(words))], [r.shuffle(unique(words)).slice(0, Math.ceil(n * 0.8))]];
    }), [range(300, 1).map(n => 'a'.repeat(n))]] },
    { slug: 'maximum-level-sum-of-a-binary-tree', method: 'maxLevelSum(TreeNode root) int', samples: [[[1, 7, 0, 7, -8]], [[989, null, 10250, 98693, -89388, null, null, null, -32127]]], tests: r => [[[1]], [[-1]], [[-100, -200, -300, -20, -5, -10]], [[1, 1, 0]], [[0, null, 5]], [chain(r.ints(200, -100, 100), sides)], ...[10, 100, 1000, 5000, 10000].map(n => [r.tree(r.ints(n, -100000, 100000))])] },
    { slug: 'maximum-size-subarray-sum-equals-k', method: 'maxSubArrayLen(int[] nums, int k) int', samples: [[[2, -1, 1, 2, -2, 4], 3], [[1, 2, 3], 7]], tests: r => [[[1], 1], [[1], 0], [[0], 0], [[0, 0, 0], 0], [[1, -1, 1, -1], 0], [[-10000], -10000], ...[[10, 3, 2], [100, 5, 10], [1000, 10, 30], [10000, 100, 500], [20000, 1, 0], [20000, 10000, 12345]].map(([n, top, k]) => [r.ints(n, -top, top), k]), [r.ints(20000, 1, 3), 20000]] },
    { slug: 'median-of-a-row-wise-sorted-matrix', method: 'matrixMedian(int[][] grid) int', samples: [[[[1, 4, 9], [2, 2, 5], [3, 7, 8]]], [[[2, 6, 6]]]], tests: r => [[[[5]]], [[[1], [3], [2]]], [[[1, 1, 1], [1, 1, 1], [1000000, 1000000, 1000000]]], ...[[3, 5, 9], [9, 9, 50], [1, 101, 1000000], [101, 1, 1000000], [51, 51, 1000000], [101, 99, 5]].map(([m, n, top]) => [r.many(m, () => r.sorted(n, 1, top))])] },
    { slug: 'meeting-rooms', method: 'canAttendMeetings(int[][] intervals) bool', samples: [[[[9, 12], [1, 4], [4, 8]]], [[[2, 6], [5, 7]]]], tests: r => [[[]], [[[0, 1000000]]], [[[1, 5], [1, 5]]], [[[5, 8], [6, 7]]], [[[1, 2], [2, 3]]], ...[10, 100, 1000, 5000].flatMap(n => {
        const points = r.rising(2 * n, 0, 1000000);
        const apart = r.shuffle(range(n).map(i => [points[2 * i], points[2 * i + 1]]));
        return [[apart], [r.shuffle([...apart, [points[n], points[n] + 1]])], [intervals(r, n, 1000000, 10)]];
    })] },
    { slug: 'meeting-rooms-ii', method: 'minMeetingRooms(int[][] intervals) int', samples: [[[[1, 6], [2, 4], [4, 9], [5, 7]]], [[[3, 5], [5, 8]]]], tests: r => [[[[0, 1]]], [[[1, 5], [1, 5], [1, 5]]], [[[13, 15], [1, 13]]], [[[9, 10], [4, 9], [4, 17]]], ...[[10, 30, 10], [100, 500, 60], [1000, 100000, 5000], [5000, 1000000, 100], [5000, 1000000, 900000], [5000, 50, 10]].map(([n, limit, long]) => [intervals(r, n, limit, long)])] },
    { slug: 'merge-k-sorted-lists', method: 'mergeKLists(ListNode[] lists) ListNode', tests: r => [[[[1]]], [[[], [1]]], [[[], [], []]], [[[-10000], [10000], [0]]], [[[1, 1], [1, 1]]], ...[[3, 5], [10, 20], [100, 50], [500, 10], [2, 500], [5000, 1]].map(([k, n]) => [r.many(k, () => r.sorted(r.int(0, n), -10000, 10000))])] },
    { slug: 'minimum-cost-to-connect-sticks', method: 'connectSticks(int[] sticks) int', samples: [[[4, 1, 6, 2]], [[8]]], tests: r => [[[1, 1]], [[10000, 10000]], [[1, 8, 3, 5]], [range(100, 1)], [repeat(1000, 1)], ...[5, 20, 100, 1000, 5000, 10000].map(n => [r.ints(n, 1, 10000)])] },
    { slug: 'minimum-window-subsequence', method: 'minWindow(string s1, string s2) string', samples: [['xaybzacb', 'ab'], ['abc', 'ca']], tests: r => [['a', 'a'], ['a', 'b'], ['a', 'aa'], ['abab', 'ab'], ['fgrqsqsnodwmxzkzxwqegkndaa', 'kzed'], ...[[20, 3, 'abc'], [200, 5, 'abcd'], [2000, 20, 'abc'], [5000, 50, 'ab'], [10000, 100, 'abc'], [10000, 6, 'abcdefghijkl'], [3000, 100, 'abcdefghijklmnopqrstuvwxyz']].map(([m, n, letters]) => [r.text(m, letters), r.text(n, letters)])] },
    { slug: 'number-of-connected-components-in-an-undirected-graph', method: 'countComponents(int n, int[][] edges) int', samples: [[6, [[0, 2], [2, 4], [1, 5]]], [4, [[0, 1], [1, 2], [2, 3], [3, 0]]]], tests: r => [[2, [[0, 1]]], [3, [[1, 0]]], ...[[10, 5], [10, 20], [100, 60], [1000, 700], [2000, 500], [2000, 1900], [2000, 5000]].map(([n, count]) => [n, r.edges(n, count)]), [2000, r.edges(2000, 1999, { tree: true })]] },
    { slug: 'number-of-distinct-islands', method: 'numDistinctIslands(int[][] grid) int', samples: [[[[1, 0, 1, 1], [1, 0, 0, 0], [0, 0, 1, 0], [1, 1, 0, 1]]], [[[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]]]], tests: r => [[[[0]]], [[[1]]], [[[1, 0, 1]]], [[[1, 1, 0], [0, 0, 1], [1, 0, 1]]], [repeat(50, repeat(50, 1))], ...[[5, 5], [10, 20], [30, 30], [50, 50]].flatMap(([m, n]) => [0.35, 0.55].map(p => [binaryGrid(r, m, n, p)]))] },
    { slug: 'number-of-distinct-substrings-in-a-string', method: 'countDistinct(string s) int', samples: [['abab'], ['zzz']], tests: r => [['a'], ['ab'], ['abcdefg'], ['a'.repeat(500)], ['ab'.repeat(250)], ...[5, 20, 100, 300, 500, 500].map((n, i) => [r.text(n, i % 2 ? 'ab' : undefined)])] },
    { slug: 'number-of-islands-ii', method: 'numIslands2(int m, int n, int[][] positions) int[]~', samples: [[2, 3, [[0, 0], [0, 2], [0, 1], [1, 1]]], [1, 1, [[0, 0]]]], tests: r => [[1, 2, [[0, 1], [0, 0]]], [3, 3, [[0, 0], [0, 1], [1, 2], [1, 2]]], [2, 2, [[0, 0], [1, 1], [0, 1], [1, 0]]], ...[[5, 5, 20], [10, 30, 200], [1, 1000, 800], [100, 100, 3000], [50, 40, 5000]].map(([m, n, count]) => [m, n, r.many(count, () => [r.int(0, m - 1), r.int(0, n - 1)])])] },
    { slug: 'plus-one-linked-list', method: 'plusOne(ListNode head) ListNode', samples: [[[4, 0, 9]], [[9, 9]]], tests: r => [[[0]], [[9]], [[1, 9, 9]], [[8, 9, 9, 9]], [repeat(100, 9)], ...[3, 10, 50, 99, 100].map(n => [[r.int(1, 9), ...r.ints(n - 1, 0, 9)]]), [[...r.ints(50, 1, 8), ...repeat(50, 9)]]] },
    { slug: 'reverse-bits', method: 'reverseBits(int n) int', tests: r => [[0], [2], [4], [65536], [1073741824], [2147483646], [1431655764], ...r.many(8, () => [r.int(1, 1073741822) * 2])] },
    { slug: 'reverse-words-in-a-string', method: 'reverseWords(string s) string', tests: r => [['a'], [' a '], ['a b'], ['  Bob    Loves  Alice   '], ['1 2 3'], ['word'.repeat(100)], ...[5, 50, 500, 1500].map(n => [' '.repeat(r.int(0, 3)) + r.many(n, () => r.text(r.int(1, 6), 'abcXYZ019') + ' '.repeat(r.int(1, 3))).join('').slice(0, r.chance(0.5) ? -1 : undefined)])] },
    { slug: 'string-to-integer-atoi', method: 'myAtoi(string s) int', tests: r => [[''], [' '], ['+'], ['-'], ['+-12'], ['-+12'], ['  -0012a42'], ['2147483647'], ['2147483648'], ['-2147483648'], ['-2147483649'], ['91283472332'], ['-91283472332'], ['20000000000000000000'], ['3.14159'], ['.1'], ['+1'], ['00000-42a1234'], ['   +0 123'], [`${'0'.repeat(190)}12345`], ['9'.repeat(200)], ['words and 987'], ...r.many(4, () => [r.pick(['', ' ', '-', ' +']) + r.text(r.int(1, 12), '0123456789') + r.text(3, 'ab.-+')])] },
    { slug: 'text-justification', method: 'fullJustify(string[] words, int maxWidth) string[]~', tests: r => [[['a'], 1], [['a'], 5], [['a', 'b'], 1], [['a', 'b', 'c'], 3], [['Listen', 'to', 'many,', 'speak', 'to', 'a', 'few.'], 6], ...[[10, 12], [40, 20], [100, 30], [300, 100], [300, 20], [300, 25]].map(([n, width]) => [r.texts(n, 1, Math.min(width, 12), 'abcdeXYZ,.'), width])] },
    { slug: 'transpose-matrix', method: 'transpose(int[][] matrix) int[][]', tests: r => [[[[1]]], [[[1, 2, 3]]], [[[1], [2]]], [[[-1000000000, 1000000000]]], ...[[2, 3], [5, 5], [30, 7], [1, 1000], [1000, 1], [100, 100]].map(([m, n]) => [r.grid(m, n, () => r.int(-1000000000, 1000000000))])] },
    { slug: 'two-sum-less-than-k', method: 'twoSumLessThanK(int[] nums, int k) int', samples: [[[5, 11, 8, 20], 17], [[9, 7], 16]], tests: r => [[[1], 100], [[1, 1], 2], [[1, 1], 3], [[1000, 1000], 2000], [[254, 914, 110, 900, 147, 441, 209, 122, 571, 942, 136, 350, 160, 127, 178, 839, 201, 386, 462, 45, 735, 467, 153, 415, 875, 282, 204, 534, 639, 994], 200], ...[5, 20, 60, 100, 100, 100].map(n => [r.ints(n, 1, 1000), r.int(1, 2000)])] },
    { slug: 'valid-palindrome', method: 'isPalindrome(string s) bool', tests: r => [[' '], ['a'], ['0P'], ['a.'], ['.,'], ['ab_a'], ['`l;`` 1o1 ??;l`'], ['A1b2B1a'], ...[10, 100, 5000, 20000].flatMap(n => {
        const half = r.text(n, 'abcXYZ09 ,.:');
        return [[`a${half}${[...half.toLowerCase()].reverse().join('')}A`], [`a${half}b${[...half].reverse().join('')}cA`]];
    })] },

    // Special nodes and APIs
    { slug: 'lowest-common-ancestor-of-a-binary-search-tree', special: 'commonAncestor', tests: r => [[[2, 1], 2, 1], [[2, 1, 3], 1, 3], [chain(range(200, 1).reverse()), 1, 200], ...ancestors(r, values => r.searchTree(values))] },
    { slug: 'lowest-common-ancestor-of-a-binary-tree', special: 'commonAncestor', tests: r => [[[1, 2, 3], 2, 3], [[1, null, 2], 2, 1], [chain(range(300), sides), 150, 299], ...ancestors(r, values => r.tree(values, 0.2))] },
    { slug: 'all-nodes-distance-k-in-binary-tree', special: 'distanceK', checker: checkers.unordered, tests: r => [[[1], 1, 0], [[0, 1, null, 3, 2], 2, 1], [[0, 2, 1, null, null, 3], 3, 3], [[1, 2, 3], 2, 1000], [chain(range(300), sides), 100, 100], ...[10, 50, 200, 500].flatMap(n => [2, 5].map(k => [r.tree(r.distinct(n, 0, 500)), null, k]))].map(([tree, target, k]) => [tree, target ?? r.pick(tree.filter(x => x !== null)), k]) },
    { slug: 'inorder-successor-in-bst', special: 'inorderSuccessor', samples: [[[5, 2, 8, 1, 3], 3], [[4, 2], 4]], tests: r => [[[1], 1], [[2, 1, 3], 3], [[2, 1, 3], 2], [[5, 3, 6, 2, 4, null, null, 1], 6], [chain(range(200, 1).reverse()), 100], ...[10, 100, 1000, 3000].flatMap(n => {
        const values = r.distinct(n, -100000, 100000);
        return [[r.searchTree(values), r.pick(values)], [r.searchTree(values), Math.max(...values)], [r.searchTree(values), r.pick(values)]];
    })] },
    { slug: 'n-ary-tree-level-order-traversal', special: 'naryLevelOrder', samples: NARY_SAMPLES, tests: r => [['[]'], ...naryTrees(r)] },
    { slug: 'maximum-depth-of-n-ary-tree', special: 'naryDepth', samples: NARY_SAMPLES, tests: r => [['[]'], ...naryTrees(r)] },
    { slug: 'n-ary-tree-preorder-traversal', special: 'naryPreorder', samples: NARY_SAMPLES, tests: r => [['[]'], ...naryTrees(r)] },
    { slug: 'n-ary-tree-postorder-traversal', special: 'naryPostorder', samples: NARY_SAMPLES, tests: r => [['[]'], ...naryTrees(r)] },
    { slug: 'populating-next-right-pointers-in-each-node', special: 'nextPointers', tests: r => [[[0]], [[-1, 0, 1]], ...range(11, 2).map(levels => [r.ints(2 ** levels - 1, -1000, 1000)])] },
    { slug: 'guess-the-word', special: 'guessWord', tests: r => [['aaaaaa', ['aaaaaa'], 10], ...[[10, 'abc'], [20, 'abcd'], [40, 'abcde'], [60, 'abcdef'], [80, 'abcdef'], [100, 'abcd'], [100, 'abcde'], [100, 'abcdef'], [100, 'abcdefgh'], [100, 'abcdefghij'], [100, 'abcdefghijklmnopqrstuvwxyz']].map(([n, letters]) => {
        const words = r.distinctTexts(n, 6, 6, letters);
        const secret = r.pick(words);
        // Some more guesses than a careful solution needs
        return [secret, words, Math.min(30, Math.max(10, guessesFor(secret, words) + 5))];
    })] },
    { slug: 'linked-list-cycle', special: 'hasCycle', tests: cycles },
    { slug: 'linked-list-cycle-ii', special: 'detectCycle', samples: [[[3, 2, 0, -4], 1], [[1, 2], 0], [[1], -1]], tests: cycles },
    { slug: 'intersection-of-two-linked-lists', special: 'intersection', samples: [[[4, 1, 8, 4, 5], [5, 6, 1, 8, 4, 5], 2, 3], [[1, 9, 1, 2, 4], [3, 2, 4], 3, 1], [[2, 6, 4], [1, 5], 3, 2]], tests: r => [[[1], [1], 0, 0], [[1], [1], 1, 1], [[1, 2], [2], 1, 0], [[1, 1, 1], [1, 1], 2, 1], [[7, 7], [7, 7], 2, 2], ...[[3, 5, 4], [100, 1, 50], [0, 200, 100], [5000, 4000, 3000], [5000, 6000, 0]].map(([a, b, shared]) => {
        const end = r.ints(shared, 1, 9);
        const first = [...r.ints(a, 1, 9), ...end];
        const second = [...r.ints(b, 1, 9), ...end];
        return [first, second, a, b];
    })] },
    { slug: 'delete-node-in-a-linked-list', special: 'deleteNode', tests: r => [[[1, 2], 1], [[0, 1, 2], 1], [[-1000, 1000], -1000], [[-3, 5, -99], -3], ...[5, 20, 100, 500, 1000, 1000].map(n => {
        const values = r.distinct(n, -1000, 1000);
        return [values, values[r.int(0, n - 2)]];
    })] },
    { slug: 'clone-graph', special: 'cloneGraph', tests: r => [[[[2], [1]]], [[[2, 3], [1, 3], [1, 2]]], ...[[4, 0], [6, 4], [10, 20], [30, 10], [60, 100], [100, 0], [100, 300], [15, 100]].map(([n, extra]) => [graph(r, n, extra)])] },
    { slug: 'copy-list-with-random-pointer', special: 'copyRandomList', tests: r => [[[]], [[[1, -1]]], [[[1, 0]]], [[[3, -1], [3, 0], [3, -1]]], [[[-10000, 1], [10000, 0]]], ...[5, 20, 100, 500, 1000].flatMap(n => [n, 2].map(top => [r.many(n, () => [r.int(-10000, 10000), r.chance(0.2) ? -1 : r.int(0, top - 1)])]))] },
    { slug: 'construct-quad-tree', special: 'quadTree', tests: r => [[[[1]]], [[[0]]], [[[1, 1], [1, 1]]], [[[1, 0], [0, 0]]], ...[4, 8, 16, 32, 64].flatMap(n => [[r.grid(n, n, () => r.int(0, 1))], [r.grid(n, n, (i, j) => Number(i * 2 < n || j * 4 < n))]]), [r.grid(64, 64, () => 1)]] },
    { slug: 'populating-next-right-pointers-in-each-node-ii', special: 'nextPointers', tests: r => [[[]], [[0]], [[1, 2]], [[1, null, 2]], [[1, 2, 3, 4, null, null, 5]], [[3, 9, 20, null, null, 15, 7]], [[1, 2, 3, 4, 5, null, 6, 7, null, null, null, null, 8]], [chain(r.ints(200, -100, 100), sides)], ...[10, 50, 200, 1000, 3000, 6000].map(n => [r.tree(r.ints(n, -100, 100), 0.1)])] },
    { slug: 'guess-number-higher-or-lower', special: 'guessNumber', tests: r => [[1, 1], [2, 1], [2, 2], [2, 1], [3, 2], [MAX, 1], [MAX, MAX], [MAX, 1702766719], [2126753390, 1702766719], ...[10, 100, 10000, 1000000000, MAX, MAX].map(n => [n, r.int(1, n)])] },
    { slug: 'first-bad-version', special: 'firstBadVersion', tests: r => [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [MAX, 1], [MAX, MAX], [2126753390, 1702766719], ...[10, 100, 10000, 1000000000, MAX, MAX].map(n => [n, r.int(1, n)])] },
    { slug: 'find-the-celebrity', special: 'celebrity', samples: [[[[1, 0, 1], [0, 1, 1], [0, 0, 1]]], [[[1, 1], [1, 1]]]], tests: r => [[[[1, 0], [0, 1]]], [[[1, 1], [0, 1]]], [[[1, 0], [1, 1]]], ...[5, 10, 30, 60, 100].flatMap(n => {
        const make = change => {
            const star = r.pick([0, n - 1, r.int(0, n - 1)]);
            const known = r.grid(n, n, (i, j) => Number(i === j || j === star || (i !== star && r.chance(0.5))));
            if(change === 1) known[star][(star + 1) % n] = 1;
            if(change === 2) known[(star + n - 1) % n][star] = 0;
            return [known];
        };
        return [make(0), make(0), make(1), make(2)];
    })] },
    { slug: 'find-in-mountain-array', special: 'mountainArray', samples: [[[1, 2, 3, 4, 5, 3, 1], 3], [[0, 1, 2, 4, 2, 1], 3]], tests: r => [[[0, 1, 0], 1], [[0, 1, 0], 0], [[1, 5, 2], 2], [[1, 5, 2], 7], [[1, 2, 5, 1], 1], ...[[5, 5], [1, 100], [100, 1], [500, 500], [3000, 6900], [9000, 900]].flatMap(([up, down]) => {
        const items = mountain(r, up, down);
        return [[items, items.at(-r.int(1, down))], [items, items[r.int(0, up)]], [items, r.int(0, Math.max(...items) + 2)]];
    })] },
    { slug: 'search-in-a-sorted-array-of-unknown-size', special: 'unknownSize', samples: [[[-7, -2, 4, 10, 11], 10], [[-7, -2, 4, 10, 11], 5]], tests: r => [[[5], 5], [[5], -5], [[2, 5], 2], [[2, 5], 5], [[-10000, 10000], 10000], [[1, 2, 3], 10000], ...[10, 100, 1000, 5000, 10000].flatMap(n => {
        const items = r.rising(n, -10000, 10000);
        return [[items, r.pick(items)], [items, r.pick([items[0], items.at(-1)])], [items, r.int(-10000, 10000)]];
    })] },
    { slug: 'find-the-index-of-the-large-integer', special: 'largeInteger', samples: [[[3, 3, 3, 8, 3]], [[1, 1, 2]]], tests: r => [[[1, 2]], [[2, 1]], [[6, 6, 12]], [[100, 99, 99]], ...[4, 7, 16, 33, 100, 1023, 10000, 20000, 30001].map(n => {
        const [small, large] = r.rising(2, 1, 100);
        const at = r.pick([0, n - 1, r.int(0, n - 1)]);
        return [range(n).map(i => i === at ? large : small)];
    })] },
    { slug: 'serialize-and-deserialize-binary-tree', special: 'serializeTree', tests: r => [[[1]], [[1, 2]], [[1, null, 2]], [[-1000, 1000, -1]], [[1, 1, 1, null, 1]], [chain(r.ints(300, -1000, 1000), sides)], [chain(r.ints(300, -9, 9), () => 'right')], ...[10, 100, 1000, 5000, 10000].map(n => [r.tree(r.ints(n, -1000, 1000), 0.05)])] },
    { slug: 'encode-and-decode-strings', special: 'encodeStrings', samples: [[['code', 'dex']], [['', '#', 'a b']]], tests: r => [[['']], [['', '']], [['a']], [['4#ab', '#', '12']], [['a,b', 'c', '', ',']], [['0', '00', '1/a', '//']], [['\\n', '"x"', 'null']], [repeat(200, '')], ...[5, 50, 200].flatMap(n => [[r.texts(n, 0, 20, 'ab#/:,;0123\\"|')], [r.texts(n, 0, 200)]])] },

    // Classes
    { slug: 'lru-cache', className: 'LRUCache', init: 'int capacity', calls: ['get(int key) int', 'put(int key, int value) void'], tests: r => [[1, ['get 0', 'put 0 0', 'get 0', 'put 1 1', 'get 0', 'get 1']], [2, ['put 2 1', 'put 1 1', 'put 2 3', 'put 4 1', 'get 1', 'get 2']], ...[[2, 20, 4], [3, 60, 6], [10, 300, 15], [100, 2000, 150], [3000, 5000, 4000], [500, 8000, 700]].map(([size, count, keys]) => [size, callsOf(r, count, [[1, () => `get ${r.int(0, keys)}`], [1, () => `put ${r.int(0, keys)} ${r.int(0, 100000)}`]])])] },
    { slug: 'lfu-cache', className: 'LFUCache', init: 'int capacity', calls: ['get(int key) int', 'put(int key, int value) void'], tests: r => [[1, ['put 0 0', 'get 0', 'put 1 1', 'get 0', 'get 1']], [2, ['put 3 1', 'put 2 1', 'put 2 2', 'put 4 4', 'get 2', 'get 3', 'get 4']], ...[[2, 20, 4], [3, 60, 6], [10, 300, 15], [100, 2000, 150], [3000, 5000, 4000], [500, 8000, 700]].map(([size, count, keys]) => [size, callsOf(r, count, [[1, () => `get ${r.int(0, keys)}`], [1, () => `put ${r.int(0, keys)} ${r.int(0, 100000)}`]])])] },
    { slug: 'min-stack', className: 'MinStack', init: '', calls: ['push(int val) void', 'pop() void', 'top() int', 'getMin() int'], tests: r => {
        const run = (count, top) => {
            let size = 0;
            return [callsOf(r, count, [[5, () => (size++, `push ${r.int(-top, top)}`)], [3, () => size > 0 ? (size--, 'pop') : null], [2, () => size > 0 ? 'top' : null], [3, () => size > 0 ? 'getMin' : null]])];
        };
        return [[['push 1', 'getMin', 'top', 'pop']], [['push 0', 'push 1', 'push 0', 'getMin', 'pop', 'getMin']], [[`push ${MAX}`, `push ${MIN}`, 'getMin', 'pop', 'getMin', 'top']], [['push 2', 'push 2', 'pop', 'getMin', 'top']], ...[[20, 3], [100, 5], [1000, 1000000], [5000, 9], [8000, MAX - 1]].map(([count, top]) => run(count, top))];
    } },
    { slug: 'implement-trie-prefix-tree', className: 'Trie', init: '', calls: ['insert(string word) void', 'search(string word) bool', 'startsWith(string prefix) bool'], tests: r => [[['search a', 'startsWith a']], [['insert ab', 'search a', 'startsWith a', 'search ab', 'search abc', 'startsWith abc']], [[`insert ${'a'.repeat(2000)}`, `search ${'a'.repeat(1999)}`, `startsWith ${'a'.repeat(1999)}`, `search ${'a'.repeat(2000)}`]], ...[[20, 3, 'ab'], [200, 4, 'abc'], [2000, 6, 'abc'], [4000, 10, 'abcdefghijklmnopqrstuvwxyz']].map(([count, length, letters]) => {
        const word = () => r.text(r.int(1, length), letters);
        return [callsOf(r, count, [[2, () => `insert ${word()}`], [2, () => `search ${word()}`], [2, () => `startsWith ${word()}`]])];
    })] },
    { slug: 'implement-trie-ii-prefix-tree', className: 'Trie', init: '', calls: ['insert(string word) void', 'countWordsEqualTo(string word) int', 'countWordsStartingWith(string prefix) int', 'erase(string word) void'], samples: [[['insert code', 'insert code', 'insert cod', 'countWordsEqualTo code', 'countWordsStartingWith cod', 'erase code', 'countWordsEqualTo code', 'countWordsStartingWith code', 'countWordsEqualTo co']]], tests: r => [[['countWordsEqualTo a', 'countWordsStartingWith a']], [['insert a', 'erase a', 'countWordsStartingWith a', 'countWordsEqualTo a']], [['insert ab', 'insert abc', 'erase ab', 'countWordsStartingWith ab', 'countWordsEqualTo ab']], ...[[30, 3, 'ab'], [300, 4, 'abc'], [2000, 5, 'abc'], [4000, 8, 'abcdefgh']].map(([count, length, letters]) => {
        const word = () => r.text(r.int(1, length), letters);
        const inside = [];
        return [callsOf(r, count, [[4, () => (inside.push(word()), `insert ${inside.at(-1)}`)], [2, () => `countWordsEqualTo ${inside.length && r.chance(0.6) ? r.pick(inside) : word()}`], [2, () => `countWordsStartingWith ${word()}`], [2, () => inside.length ? `erase ${inside.splice(r.int(0, inside.length - 1), 1)[0]}` : null]])];
    })] },
    { slug: 'design-add-and-search-words-data-structure', className: 'WordDictionary', init: '', calls: ['addWord(string word) void', 'search(string word) bool'], tests: r => [[['search a', 'search .']], [['addWord a', 'addWord a', 'search .', 'search a', 'search aa', 'search .a', 'search a.']], [['addWord at', 'addWord and', 'addWord an', 'addWord add', 'search a', 'search .at', 'addWord bat', 'search .at', 'search an.', 'search a.d.', 'search b.', 'search a.d', 'search .']], ...[[30, 3, 'ab'], [300, 5, 'abc'], [2000, 6, 'abcd'], [4000, 25, 'abcdefghijklmnopqrstuvwxyz']].map(([count, length, letters]) => {
        const added = ['a'];
        const word = () => r.text(r.int(1, length), letters);
        const dotted = text => {
            const list = [...text];
            for(let i = r.int(0, 2); i > 0; i--) list[r.int(0, list.length - 1)] = '.';
            return list.join('');
        };
        return [callsOf(r, count, [[1, () => (added.push(word()), `addWord ${added.at(-1)}`)], [1, () => `search ${dotted(r.chance(0.5) ? r.pick(added) : word())}`]])];
    })] },
    { slug: 'design-circular-queue', className: 'MyCircularQueue', init: 'int k', calls: ['enQueue(int value) bool', 'deQueue() bool', 'Front() int', 'Rear() int', 'isEmpty() bool', 'isFull() bool'], tests: r => [[1, ['Front', 'Rear', 'isEmpty', 'isFull', 'deQueue', 'enQueue 0', 'enQueue 1', 'Front', 'Rear', 'isFull', 'deQueue', 'isEmpty']], ...[[2, 30], [3, 100], [10, 500], [100, 2000], [1000, 3000]].map(([size, count]) => [size, callsOf(r, count, [[4, () => `enQueue ${r.int(0, 1000)}`], [3, () => 'deQueue'], [1, () => 'Front'], [1, () => 'Rear'], [1, () => 'isEmpty'], [1, () => 'isFull']])])] },
    { slug: 'design-hashmap', className: 'MyHashMap', init: '', calls: ['put(int key, int value) void', 'get(int key) int', 'remove(int key) void'], tests: r => [[['get 0', 'remove 0', 'put 0 0', 'get 0', 'remove 0', 'get 0']], [['put 1000000 1000000', 'put 0 5', 'get 1000000', 'get 0', 'put 0 6', 'get 0']], [['put 1 1', 'put 1001 2', 'put 2001 3', 'remove 1001', 'get 1', 'get 1001', 'get 2001']], ...[[30, 5], [300, 50], [3000, 1000], [8000, 1000000]].map(([count, keys]) => [callsOf(r, count, [[2, () => `put ${r.int(0, keys)} ${r.int(0, 1000000)}`], [2, () => `get ${r.int(0, keys)}`], [1, () => `remove ${r.int(0, keys)}`]])])] },
    { slug: 'design-hashset', className: 'MyHashSet', init: '', calls: ['add(int key) void', 'remove(int key) void', 'contains(int key) bool'], tests: r => [[['contains 0', 'remove 0', 'add 0', 'contains 0', 'remove 0', 'contains 0']], [['add 1000000', 'add 1000000', 'remove 1000000', 'contains 1000000']], [['add 1', 'add 1001', 'add 2001', 'remove 1001', 'contains 1', 'contains 1001', 'contains 2001']], ...[[30, 5], [300, 50], [3000, 1000], [8000, 1000000]].map(([count, keys]) => [callsOf(r, count, [[2, () => `add ${r.int(0, keys)}`], [2, () => `contains ${r.int(0, keys)}`], [1, () => `remove ${r.int(0, keys)}`]])])] },
    { slug: 'design-twitter', className: 'Twitter', init: '', calls: ['postTweet(int userId, int tweetId) void', 'getNewsFeed(int userId) int[]~', 'follow(int followerId, int followeeId) void', 'unfollow(int followerId, int followeeId) void'], tests: r => [[['getNewsFeed 1', 'unfollow 1 2', 'follow 1 2', 'getNewsFeed 1']], [['postTweet 1 5', 'follow 2 1', 'follow 2 1', 'getNewsFeed 2', 'unfollow 2 1', 'getNewsFeed 2']], [[...range(12, 100).map(id => `postTweet 1 ${id}`), 'getNewsFeed 1']], ...[[40, 3], [300, 6], [2000, 20], [5000, 500]].map(([count, users]) => {
        const ids = r.shuffle(range(10001));
        const pair = () => r.distinct(2, 1, users).join(' ');
        return [callsOf(r, count, [[4, () => `postTweet ${r.int(1, users)} ${ids.pop()}`], [3, () => `getNewsFeed ${r.int(1, users)}`], [3, () => `follow ${pair()}`], [1, () => `unfollow ${pair()}`]])];
    })] },
    { slug: 'detect-squares', className: 'DetectSquares', init: '', calls: ['add(int[] point) void', 'count(int[] point) int'], tests: r => [[['count [0,0]', 'add [0,0]', 'count [0,0]']], [['add [0,0]', 'add [0,1]', 'add [1,0]', 'add [1,1]', 'add [1,1]', 'count [0,0]', 'count [1,1]', 'count [1000,1000]']], [['add [5,10]', 'add [10,5]', 'add [10,10]', 'count [5,5]', 'add [3,0]', 'add [8,0]', 'add [8,5]', 'count [3,5]', 'add [9,0]', 'add [9,8]', 'add [1,8]', 'count [1,0]']], ...[[40, 3], [200, 5], [1000, 12], [2000, 40], [3000, 1000]].map(([count, top]) => [callsOf(r, count, [[2, () => `add [${r.int(0, top)},${r.int(0, top)}]`], [1, () => `count [${r.int(0, top)},${r.int(0, top)}]`]])])] },
    { slug: 'find-median-from-data-stream', className: 'MedianFinder', init: '', calls: ['addNum(int num) void', 'findMedian() double'], checker: checkers.float, tests: r => [[['addNum -1', 'findMedian', 'addNum -2', 'findMedian', 'addNum -3', 'findMedian', 'addNum -4', 'findMedian', 'addNum -5', 'findMedian']], [['addNum 100000', 'addNum -100000', 'findMedian']], ...[[20, 3], [200, 100], [2000, 100000], [8000, 100000]].map(([count, top]) => [['addNum 7', ...callsOf(r, count, [[2, () => `addNum ${r.int(-top, top)}`], [1, () => 'findMedian']])]]), [range(500).flatMap(i => [`addNum ${i}`, 'findMedian'])]] },
    { slug: 'implement-queue-using-stacks', className: 'MyQueue', init: '', calls: ['push(int x) void', 'pop() int', 'peek() int', 'empty() bool'], tests: r => [[['empty']], [['push 1', 'pop', 'empty']], [['push 1', 'push 2', 'pop', 'push 3', 'peek', 'pop', 'pop', 'empty']], ...[10, 40, 100, 100, 100].map((n, i) => [sized(r, n, { add: 'push', take: 'pop', look: 'peek', any: ['empty'] }, i === 4 ? 0.2 : 0.5)])] },
    { slug: 'implement-stack-using-queues', className: 'MyStack', init: '', calls: ['push(int x) void', 'pop() int', 'top() int', 'empty() bool'], tests: r => [[['empty']], [['push 1', 'pop', 'empty']], [['push 1', 'push 2', 'pop', 'push 3', 'top', 'pop', 'pop', 'empty']], ...[10, 40, 100, 100, 100].map((n, i) => [sized(r, n, { add: 'push', take: 'pop', look: 'top', any: ['empty'] }, i === 4 ? 0.2 : 0.5)])] },
    { slug: 'maximum-frequency-stack', className: 'FreqStack', init: '', calls: ['push(int val) void', 'pop() int'], tests: r => [[['push 0', 'pop']], [['push 4', 'push 0', 'push 9', 'push 3', 'push 4', 'push 2', 'pop', 'push 6', 'pop', 'push 1', 'pop', 'push 1', 'pop', 'push 4', 'pop', 'pop', 'pop', 'pop', 'pop', 'pop']], ...[[30, 3], [300, 10], [3000, 100], [8000, 1000000000]].map(([count, top]) => {
        let size = 0;
        return [callsOf(r, count, [[3, () => (size++, `push ${r.int(0, top)}`)], [2, () => size > 0 ? (size--, 'pop') : null]])];
    })] },
    { slug: 'number-of-recent-calls', className: 'RecentCounter', init: '', calls: ['ping(int t) int'], tests: r => [[['ping 1']], [['ping 642', 'ping 1849', 'ping 4921', 'ping 5936', 'ping 5957']], [['ping 1', 'ping 3001', 'ping 6002']], ...[[20, 10000], [500, 100000], [5000, 1000000], [8000, 10000], [1000, 1000000000]].map(([n, top]) => [r.rising(n, 1, top).map(t => `ping ${t}`)])] },
    { slug: 'online-stock-span', className: 'StockSpanner', init: '', calls: ['next(int price) int'], tests: r => [[['next 1']], [['next 5', 'next 5', 'next 5']], [['next 31', 'next 41', 'next 48', 'next 59', 'next 79']], ...[[10, 5], [200, 100], [3000, 100000], [8000, 100000]].map(([n, top]) => [r.many(n, () => `next ${r.int(1, top)}`)]), [range(8000, 1).map(price => `next ${price}`)]] },
    { slug: 'binary-search-tree-iterator', className: 'BSTIterator', init: 'TreeNode root', calls: ['next() int', 'hasNext() bool'], tests: r => [[[1], ['hasNext', 'next', 'hasNext']], [[2, 1, 3], ['next', 'next', 'next', 'hasNext']], ...[[8, 10], [50, 120], [500, 700], [3000, 6000]].map(([n, count]) => {
        let left = n;
        return [r.searchTree(r.distinct(n, 0, 1000000)), callsOf(r, count, [[1, () => left > 0 ? (left--, 'next') : null], [1, () => 'hasNext']])];
    }), [chain(range(300, 1).reverse()), range(300).map(() => 'next')]] },
    { slug: 'kth-largest-element-in-a-stream', className: 'KthLargest', init: 'int k, int[] nums', calls: ['add(int val) int'], tests: r => [[1, [], ['add -3', 'add -2', 'add -4', 'add 0', 'add 4']], [2, [0], ['add -1', 'add 1', 'add -2', 'add -4', 'add 3']], ...[[3, 2, 10], [5, 20, 50], [100, 99, 500], [1, 1000, 2000], [500, 5000, 3000]].map(([k, n, count]) => [k, r.ints(n, -10000, 10000), r.many(count, () => `add ${r.int(-10000, 10000)}`)])] },
    { slug: 'range-sum-query-2d-immutable', className: 'NumMatrix', init: 'int[][] matrix', calls: ['sumRegion(int row1, int col1, int row2, int col2) int'], tests: r => [[1, 1, 3, 10], [1, 10, 10, 10], [10, 1, 10, 10], [5, 7, 50, 100], [50, 60, 1000, 10000], [80, 80, 4000, 10000]].map(([m, n, count, top]) => [r.grid(m, n, () => r.int(-top, top)), r.many(count, () => {
        const [a, c] = r.sorted(2, 0, m - 1);
        const [b, d] = r.sorted(2, 0, n - 1);
        return `sumRegion ${a} ${b} ${c} ${d}`;
    })]) },
    { slug: 'smallest-number-in-infinite-set', className: 'SmallestInfiniteSet', init: '', calls: ['popSmallest() int', 'addBack(int num) void'], tests: r => [[['popSmallest']], [['addBack 1000', 'popSmallest', 'addBack 1', 'popSmallest', 'popSmallest']], [['popSmallest', 'popSmallest', 'addBack 2', 'addBack 1', 'addBack 1', 'popSmallest', 'popSmallest', 'popSmallest']], ...[[30, 10], [200, 60], [1000, 400], [1000, 1000]].map(([n, top]) => [callsOf(r, n, [[3, () => 'popSmallest'], [2, () => `addBack ${r.int(1, top)}`]])])] },
    { slug: 'snapshot-array', className: 'SnapshotArray', init: 'int length', calls: ['set(int index, int val) void', 'snap() int', 'get(int index, int snap_id) int'], tests: r => [[1, ['snap', 'get 0 0', 'set 0 5', 'snap', 'get 0 0', 'get 0 1']], [2, ['snap', 'get 1 0', 'get 0 0', 'set 1 8', 'get 1 0', 'set 0 20', 'get 0 0', 'set 0 7']], [4, ['snap', 'snap', 'get 3 1', 'set 2 4', 'snap', 'set 1 4', 'set 1 5', 'snap', 'get 1 2', 'get 1 3']], ...[[3, 40], [10, 300], [100, 3000], [50000, 8000], [1, 5000]].map(([length, count]) => {
        let snaps = 0;
        return [length, callsOf(r, count, [[4, () => `set ${r.int(0, length - 1)} ${r.int(0, 1000000000)}`], [1, () => (snaps++, 'snap')], [4, () => snaps ? `get ${r.int(0, length - 1)} ${r.int(0, snaps - 1)}` : null]])];
    })] },
    { slug: 'time-based-key-value-store', className: 'TimeMap', init: '', calls: ['set(string key, string value, int timestamp) void', 'get(string key, int timestamp) string'], tests: r => [[['get a 1']], [['set love high 10', 'set love low 20', 'get love 5', 'get love 10', 'get love 15', 'get love 20', 'get love 25', 'get hate 25']], ...[[30, 2], [300, 5], [3000, 50], [8000, 10], [6000, 2000]].map(([count, keys]) => {
        let time = 0;
        const names = r.distinctTexts(keys, 1, 6, 'abcxyz019');
        return [callsOf(r, count, [[1, () => `set ${r.pick(names)} ${r.text(r.int(1, 8), 'abcdef0123')} ${time += r.int(1, 1000)}`], [1, () => `get ${r.pick(names)} ${r.int(1, time + 500)}`]])];
    })] },
    { slug: 'insert-delete-getrandom-o1', className: 'RandomizedSet', init: '', calls: ['insert(int val) bool', 'remove(int val) bool', 'getRandom() int'], checker: checkers.randomizedSet, tests: r => [[['remove 0', 'remove 0', 'insert 0', 'getRandom', 'remove 0', 'insert 0']], [['insert 3', 'insert 3', 'getRandom', 'getRandom', 'insert 1', 'remove 3', 'getRandom', 'getRandom', 'insert 0', 'remove 0']], [[`insert ${MIN}`, `insert ${MAX}`, 'getRandom', `remove ${MIN}`, 'getRandom']], [['insert 1', 'insert 2', 'insert 3', ...repeat(300, 'getRandom'), 'remove 2', ...repeat(200, 'getRandom')]], ...[[50, 6], [500, 40], [4000, 500], [8000, 1000000]].map(([count, top]) => {
        const items = new Set();
        return [callsOf(r, count, [[3, () => { const x = r.int(-top, top); items.add(x); return `insert ${x}`; }], [2, () => { const x = r.int(-top, top); items.delete(x); return `remove ${x}`; }], [2, () => items.size ? 'getRandom' : null]])];
    })] },
    { slug: 'random-pick-with-weight', className: 'Solution', init: 'int[] w', calls: ['pickIndex() int'], checker: checkers.weightedPicks, tests: r => [[[1], 1], [[5], 10], [[1, 3], 10000], [[1, 1, 1], 6000], [[100000, 1], 5000], [[1, 100000], 5000], [range(10, 1), 10000], [r.ints(50, 1, 100), 10000], [r.ints(3000, 1, 100000), 10000], [[2, 5, 3, 4], 10000]].map(([w, count]) => [w, repeat(count, 'pickIndex')]) }
];

module.exports = [...SPECS, ...require('./designs'), ...require('./companySpecs'), ...require('./moreSpecs').free, ...require('./structureSpecs').free];
