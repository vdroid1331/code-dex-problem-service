// What auto.js can't find out by itself about a problem, by slug. Statements and signatures still come from the dataset.
//
// oneAnswer   it sounds like there are several right answers, but there is only one
// promised    the statement promises something that every input keeps anyway
// skip, add   a pattern for lines of the constraints that rules.js can't read, and what they say in words that it can
// make        (r, n) => arguments, for inputs that need more care. n is a size up to `most`
// method      the signature, where that of the dataset can't be read
// checker     where the usual one doesn't fit
// enough      in how many languages solutions have to agree, if not in three. Some need libraries that we don't have
// fewAnswers  the problem only has a few different answers
// onlyAnswer  every input of a size that we use has the same answer
// repair      changes a mistake in the statement, html => html
// broken      public solutions that are wrong, and don't get a vote
const checkers = require('./checkers');

const oneAnswer = { oneAnswer: true };
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
/** A largest value that is often small, so that values repeat. */
const top = (r, most) => r.pick([3, 10, 100, 1000, most].filter(value => value <= most).concat(most));
const numbers = (r, n, low, high) => r.ints(n, low, Math.min(high, low + top(r, high - low)));
const part = (r, n, from = 1) => r.int(from, Math.max(from, n));
/** Two places in a list of n items, in order. */
const span = (r, n) => r.ints(2, 0, n - 1).sort((a, b) => a - b);
/** The parent of each node, and -1 for the first. */
const parents = (r, n, reach = r.pick([1, 3, n])) => range(n).map(i => i === 0 ? -1 : r.int(Math.max(0, i - reach), i - 1));
/** The same tree with other names, but still with 0 as its root. */
const renamed = (r, list) => {
    const names = [0, ...r.shuffle(range(list.length - 1, 1))];
    const result = [];
    list.forEach((parent, i) => { result[names[i]] = parent === -1 ? -1 : names[parent]; });
    return result;
};
const parentTree = (r, n, reach) => renamed(r, parents(r, n, reach));
const treeEdges = (r, n, from = 0, ...weights) => {
    const list = parents(r, n);
    const names = r.shuffle(range(n, from));
    return r.shuffle(range(n - 1, 1).map(i => [...r.shuffle([names[i], names[list[i]]]), ...weights.map(make => make())]));
};
const directed = (r, n, count, ...weights) => r.acyclic(n, count).map(edge => [...edge, ...weights.map(make => make())]);
const points = (r, n, low, high) => r.shuffle([...new Set(r.many(n, () => `${r.int(low, high)} ${r.int(low, high)}`))]).map(text => text.split(' ').map(Number));
const words = (r, n, low, high, letters) => r.texts(n, low, high, letters);
const small = r => 'abcdefghijklmnopqrstuvwxyz'.slice(0, r.pick([1, 2, 3, 5, 26]));
const time = seconds => [seconds / 3600, seconds / 60 % 60, seconds % 60].map(value => String(Math.floor(value)).padStart(2, '0')).join(':');
const palindrome = (r, n, letters) => {
    const half = r.text(Math.floor(n / 2), letters);
    return half + (n % 2 ? r.pick(letters) : '') + [...half].reverse().join('');
};
/** Numbers where many share their bits and factors with the next one. */
const nested = (r, n) => {
    const values = r.pick([[1, 2, 3, 4, 6, 12], [6, 12, 14, 30, 2], [7, 7, 21, 63, 1e9], range(9, 1)]);
    return r.many(n, () => r.chance(0.9) ? r.pick(values) : r.int(1, r.pick([20, 1e9])));
};
/** Numbers that often come back after the same number of places. */
const spaced = (r, n, high) => {
    const list = Array(n).fill(0);
    for(let i = r.int(1, 6); i > 0; i--) {
        const [value, step] = [r.int(1, high), r.int(1, r.pick([2, 5, 20]))];
        for(let at = r.int(0, n - 1), times = r.int(3, r.pick([3, 6])); at < n && times > 0; at += step, times--) list[at] ||= value;
    }
    return list.map(value => value || r.int(1, high));
};
/** One example of LeetCode has a row with only 7 cells. */
const withFullRow = html => html.replace(/(\[\[)((?:&quot;\.&quot;,){6}&quot;\.&quot;\])/g, '$1&quot;.&quot;,$2');
const square = (r, n, most, make) => {
    const rows = r.int(1, Math.min(most, n));
    return r.grid(rows, Math.min(most, Math.max(1, Math.ceil(n / rows))), make);
};

module.exports = {
    // One answer, although the statement says "any"
    ...Object.fromEntries(['fraction-to-recurring-decimal', 'degree-of-an-array', 'short-encoding-of-words', 'minimum-area-rectangle-ii', 'check-if-it-is-a-good-array', 'maximum-score-words-formed-by-letters',
        'find-numbers-with-even-number-of-digits', 'build-an-array-with-stack-operations', 'make-the-string-great', 'map-of-highest-peak', 'maximum-distance-between-a-pair-of-values', 'groups-of-strings',
        'maximize-the-topmost-element-after-k-moves', 'minimum-score-after-removals-on-a-tree', 'delete-greatest-value-in-each-row', 'maximum-number-of-k-divisible-components', 'count-the-number-of-incremovable-subarrays-i',
        'count-the-number-of-incremovable-subarrays-ii', 'find-the-grid-of-region-average', 'maximum-points-inside-the-square', 'lexicographically-minimum-string-after-removing-stars', 'minimum-cost-to-divide-array-into-subarrays',
        'find-most-frequent-vowel-and-consonant', 'minimum-adjacent-swaps-to-alternate-parity', 'maximize-spanning-tree-stability-with-upgrades', 'partition-array-for-maximum-xor-and-and', 'maximum-total-from-optimal-activation-order',
        'minimum-discards-to-balance-inventory', 'maximize-alternating-sum-using-swaps', 'maximum-alternating-sum-of-squares', 'minimum-cost-to-make-two-binary-strings-equal', 'maximum-bitwise-xor-after-rearrangement',
        'construct-uniform-parity-array-i', 'construct-uniform-parity-array-ii', 'maximum-manhattan-distance-after-all-moves', 'maximum-total-sum-of-k-selected-elements', 'minimum-time-to-reach-target-with-limited-power',
        'minimum-operations-to-transform-binary-string', 'maximum-value-of-an-alternating-sequence', 'minimum-operations-to-make-a-rotated-palindrome-i', 'minimum-operations-to-form-subset-sum-ii',
        'longest-subarray-divisible-by-k-with-at-most-one-negation-i', 'longest-subarray-divisible-by-k-with-at-most-one-negation-ii', 'maximize-sum-after-at-most-k-digit-rearrangements',
        'minimum-operations-to-sort-with-locked-indices', 'maximize-score-after-zeroing-subtrees', 'minimum-set-bits-in-a-valid-integer', 'minimum-cost-to-make-all-array-elements-equal'].map(slug => [slug, oneAnswer])),
    'fraction-to-recurring-decimal': { oneAnswer: true, make: (r, n) => [r.int(-1, 1) * r.int(0, 10 ** r.int(1, 9)), r.pick([1, 1, 1, -1]) * r.pick([r.int(1, n + 10), r.int(1, 10000), r.pick([1, 2, 5, 8, 64, 3125, 2147483647])])] },
    'maximum-score-words-formed-by-letters': { oneAnswer: true, most: 14, make: (r, n) => {
        const list = words(r, n, 1, 6, 'abcdefgh');
        return [list, [...r.shuffle([...list.join('')]).slice(0, part(r, 80))], r.ints(26, 0, 10)];
    } },
    'lexicographically-minimum-string-after-removing-stars': { oneAnswer: true, make: (r, n) => {
        let free = 0;
        return [range(n).map(() => free > 0 && r.chance(0.35) ? (free--, '*') : (free++, r.pick(small(r)))).join('')];
    } },
    'minimum-score-after-removals-on-a-tree': { oneAnswer: true, make: (r, n) => [numbers(r, n + 2, 1, 1e8), treeEdges(r, n + 2)], most: 600 },
    'maximum-number-of-k-divisible-components': { oneAnswer: true, make: (r, n) => {
        const k = r.int(1, 6);
        const values = numbers(r, n, 0, 1e6);
        values[0] += (k - values.reduce((a, b) => a + b, 0) % k) % k;
        return [n, treeEdges(r, n), values, k];
    } },
    'maximum-distance-between-a-pair-of-values': { oneAnswer: true, make: (r, n) => r.many(2, () => r.sorted(part(r, n), 1, top(r, 1e5)).reverse()) },
    'maximum-total-from-optimal-activation-order': { oneAnswer: true, make: (r, n) => [numbers(r, n, 1, 1e5), r.ints(n, 1, part(r, n))] },
    'find-the-grid-of-region-average': { oneAnswer: true, make: (r, n) => {
        const change = r.pick([3, 30, 255]);
        return [r.grid(r.int(3, 6 + n % 20), r.int(3, 6 + n % 20), () => r.int(0, change)), r.int(0, change)];
    } },
    'maximum-points-inside-the-square': { oneAnswer: true, make: (r, n) => {
        const list = points(r, n, -r.pick([2, 10, 1000]), r.pick([2, 10, 1000]));
        return [list, r.text(list.length)];
    } },
    'minimum-cost-to-make-two-binary-strings-equal': { oneAnswer: true, make: (r, n) => [r.text(n, '01'), r.text(n, '01'), ...r.many(3, () => r.int(1, r.pick([10, 1e9])))] },
    'maximum-bitwise-xor-after-rearrangement': { oneAnswer: true, make: (r, n) => [r.text(n, '01'), r.text(n, '01')] },
    'minimum-operations-to-transform-binary-string': { oneAnswer: true, make: (r, n) => [r.text(n, r.pick(['01', '0001', '0111'])), r.text(n, r.pick(['01', '0001', '0111']))] },
    'maximize-spanning-tree-stability-with-upgrades': { oneAnswer: true, make: (r, n) => {
        const nodes = n + 1;
        const must = new Set();
        const [base, high] = [r.edges(nodes, nodes * 2, { tree: true }), top(r, 1e5)];
        return [nodes, base.map(edge => [...edge, r.int(1, high), r.chance(1 / (must.size + 3)) && must.add(edge) ? 1 : 0]), r.int(0, r.pick([2, nodes]))];
    } },
    'minimum-time-to-reach-target-with-limited-power': { oneAnswer: true, most: 200, make: (r, n) => {
        const edges = r.edges(n, r.int(n, 3 * n), { tree: true }).map(edge => [...edge, r.int(1, top(r, 1e9))]);
        return [n, edges, r.int(1, 60), r.ints(n, 1, r.pick([5, 30])), r.int(0, n - 1), r.int(0, n - 1)];
    } },
    'minimum-operations-to-form-subset-sum-ii': { oneAnswer: true, most: 12, make: (r, n) => [numbers(r, n, 1, 500), r.int(1, r.pick([20, 200, 2000]))] },
    'minimum-operations-to-make-a-rotated-palindrome-i': { oneAnswer: true, most: 300, make: (r, n) => [r.text(n + 1, small(r))] },
    'minimum-operations-to-sort-with-locked-indices': { oneAnswer: true, make: (r, n) => {
        const nums = r.chance(0.5) ? r.shuffle(range(n, 1)) : range(n, 1);
        for(let i = 0; i < n / 5; i++) {
            const at = r.int(0, Math.max(0, n - 2));
            if(n > 1) [nums[at], nums[at + 1]] = [nums[at + 1], nums[at]];
        }
        return [nums, r.many(n, () => r.chance(0.2) ? 1 : 0), r.int(0, n)];
    } },
    'maximize-score-after-zeroing-subtrees': { oneAnswer: true, make: (r, n) => [parentTree(r, n), r.ints(n, 0, 1), r.ints(n, -r.pick([5, 10000]), r.pick([5, 10000]))] },
    'minimum-set-bits-in-a-valid-integer': { oneAnswer: true, make: (r, n) => [numbers(r, n, 0, 1e5), r.int(1, n)] },
    'maximize-alternating-sum-using-swaps': { oneAnswer: true, make: (r, n) => [numbers(r, n + 1, 1, 1e9), r.edges(n + 1, part(r, n, 0)).map(edge => edge.sort((a, b) => a - b))] },
    'construct-uniform-parity-array-i': { oneAnswer: true, onlyAnswer: true },

    // Several right answers, and inputs that need more care
    'convert-sorted-list-to-binary-search-tree': { make: (r, n) => [r.rising(n - 1, -Math.min(n * 3, 1e5), Math.min(n * 3, 1e5))] },
    'balance-a-binary-search-tree': { make: (r, n) => [r.searchTree(r.chance(0.5) ? r.distinct(n, 1, 1e5) : r.rising(Math.min(n, 60), 1, 1e5))] },
    'construct-binary-tree-from-preorder-and-postorder-traversal': { most: 30, make: (r, n) => {
        const names = r.shuffle(range(n, 1));
        const [before, after] = [[], []];
        const walk = count => {
            if(count === 0) return;
            const name = names.pop();
            before.push(name);
            const left = r.int(0, count - 1);
            walk(left);
            walk(count - 1 - left);
            after.push(name);
        };
        walk(n);
        return [before, after];
    } },
    'sort-array-by-parity-ii': { make: (r, n) => [r.shuffle(range(2 * n).map(i => 2 * r.int(0, 499) + i % 2))] },
    'three-equal-parts': { make: (r, n) => {
        const one = r.text(part(r, n), '01');
        const zeros = () => '0'.repeat(r.int(0, 3));
        const equal = [...`${zeros()}${one}${zeros()}${one}${zeros()}${one}`].map(Number);
        return [r.chance(0.75) ? equal : r.ints(n + 2, 0, 1)];
    } },
    'split-array-into-fibonacci-sequence': { most: 200, make: (r, n) => {
        let [a, b, text] = [r.int(0, r.pick([1, 50, 5000])), r.int(0, r.pick([1, 50, 5000])), ''];
        for(let i = 0; i < Math.max(3, n) && a < 2 ** 31 && text.length < 180; i++) [text, a, b] = [text + a, b, a + b];
        return [r.chance(0.7) ? text : r.text(Math.min(n, 40), '0123456789')];
    } },
    'string-without-aaa-or-bbb': { most: 100, make: (r, n) => {
        const a = r.int(1, n);
        return r.shuffle([a, r.int(Math.max(0, Math.ceil(a / 2) - 1), Math.min(100, 2 * a + 2))]);
    } },
    'flower-planting-with-no-adjacent': { make: (r, n) => {
        const degree = Array(n + 1).fill(0);
        const paths = r.edges(n, part(r, 2 * n, 0), { from: 1 }).filter(([a, b]) => degree[a] < 3 && degree[b] < 3 && ++degree[a] && ++degree[b]);
        return [n, paths];
    } },
    'distant-barcodes': { make: (r, n) => {
        const [half, high] = [Math.ceil(n / 2), r.pick([3, 10, 10000])];
        return [r.shuffle([...r.chance(0.5) ? Array(half).fill(r.int(1, high)) : range(half).map(i => i % high + 1), ...range(n - half).map(i => i % high + 10 * high % 9999 + 1)].map(value => Math.min(value, 10000)))];
    } },
    'maximum-nesting-depth-of-two-valid-parentheses-strings': { make: (r, n) => {
        let [open, left] = [0, n];
        return [range(2 * n).map(() => left > 0 && (open === 0 || r.chance(0.6)) ? (left--, open++, '(') : (open--, ')')).join('')];
    } },
    'remove-zero-sum-consecutive-nodes-from-linked-list': { most: 800, make: (r, n) => {
        const high = r.pick([2, 5, 50, 1000]);
        return [r.many(n, () => r.pick([-1, 1]) * r.int(0, high) || 0)];
    } },
    'reconstruct-a-2-row-binary-matrix': { make: (r, n) => {
        const grid = r.grid(2, n, () => r.int(0, 1));
        const sums = grid.map(row => row.reduce((a, b) => a + b));
        if(r.chance(0.2)) sums[0] = r.int(0, n);
        return [...sums, grid[0].map((value, i) => value + grid[1][i])];
    } },
    'group-the-people-given-the-group-size-they-belong-to': { most: 400, make: (r, n) => {
        const sizes = [];
        while(sizes.length < n) {
            const size = r.int(1, Math.min(n - sizes.length, r.pick([2, 5, n])));
            sizes.push(...Array(size).fill(size));
        }
        return [r.shuffle(sizes)];
    } },
    'restore-the-array-from-adjacent-pairs': { make: (r, n) => {
        const nums = r.distinct(n + 1, -Math.max(10, n * 2), Math.max(10, n * 2));
        return [r.shuffle(range(n).map(i => r.shuffle([nums[i], nums[i + 1]])))];
    } },
    'array-with-elements-not-equal-to-average-of-neighbors': { make: (r, n) => [r.distinct(n + 2, 0, r.pick([n + 2, 1e5]))] },
    'find-unique-binary-string': { most: 16, make: (r, n) => {
        const list = new Set();
        while(list.size < n) list.add(r.text(n, r.pick(['01', '0001', '0111'])));
        return [[...list]];
    } },
    'find-array-given-subset-sums': { most: 11, make: (r, n) => {
        const high = r.pick([2, 20, 700]);
        const sums = r.ints(n, -high, high).reduce((all, value) => [...all, ...all.map(sum => sum + value)], [0]);
        return [n, r.shuffle(sums)];
    } },
    'find-missing-observations': { make: (r, n) => [r.ints(part(r, n), 1, 6), r.int(1, 6), r.int(1, n)] },
    'valid-arrangement-of-pairs': { make: (r, n) => {
        const high = r.pick([3, 10, 1e9]);
        const pairs = new Map();
        for(let i = 0, at = r.int(0, high); i < n; i++) {
            const next = r.int(0, high);
            if(next === at || pairs.has(`${at} ${next}`)) continue;
            pairs.set(`${at} ${next}`, [at, next]);
            at = next;
        }
        return [pairs.size > 0 ? r.shuffle([...pairs.values()]) : [[1, 2]]];
    } },
    'recover-the-original-array': { most: 400, make: (r, n) => {
        const k = r.int(1, top(r, 1e6));
        return [r.shuffle(r.many(n, () => r.int(1, r.pick([10, 1e6]))).flatMap(low => [low, low + 2 * k]))];
    } },
    'maximum-points-in-an-archery-competition': { make: (r, n) => {
        const alice = Array(12).fill(0);
        for(let i = 0; i < n; i++) alice[r.int(0, 11)]++;
        return [n, alice];
    } },
    'subarray-with-elements-greater-than-varying-threshold': { make: (r, n) => {
        const threshold = r.int(1, r.pick([10, 1e4, 1e9]));
        return [r.ints(n, 1, Math.max(2, Math.ceil(threshold / r.pick([1, 3, 6])))), threshold];
    } },
    'rearrange-string-to-avoid-character-pair': { most: 100, make: (r, n) => [r.text(n, 'abcde'), ...r.shuffle([...'abcdefg']).slice(0, 2)] },
    'modify-graph-edge-weights': { most: 40, make: (r, n) => {
        const nodes = n + 1;
        const [source, destination] = r.distinct(2, 0, nodes - 1);
        return [nodes, r.edges(nodes, r.int(nodes, 3 * nodes), { tree: true }).map(edge => [...edge, r.chance(0.4) ? -1 : r.int(1, 20)]), source, destination, r.int(1, r.pick([5, 30, 1000]))];
    } },
    'find-a-good-subset-of-the-matrix': { most: 400, make: (r, n) => {
        const share = r.pick([0.5, 0.75, 0.9]);
        return [r.grid(n, r.int(1, 5), () => r.chance(share) ? 1 : 0)];
    } },
    'longest-unequal-adjacent-groups-subsequence-i': { most: 100, make: (r, n) => [r.distinctTexts(n, 2, 10), r.ints(n, 0, 1)] },
    'longest-unequal-adjacent-groups-subsequence-ii': { most: 400, make: (r, n) => {
        const list = r.distinctTexts(n, r.pick([4, 9]), 9, r.pick(['ab', 'abcd']).padEnd(r.pick([4, 5]), 'efg'));
        return [list, r.ints(n, 1, r.int(1, n))];
    } },
    'find-indices-with-index-and-value-difference-i': { most: 100, make: (r, n) => [r.ints(n, 0, 50), r.int(0, n), r.int(0, 50)] },
    'find-indices-with-index-and-value-difference-ii': { make: (r, n) => [r.ints(n, 0, 1e9), r.int(0, n), r.int(0, 1e9)] },
    'divide-array-into-arrays-with-max-difference': { make: (r, n) => {
        const k = r.int(1, r.pick([5, 100]));
        return [r.shuffle(r.many(n, () => r.int(1, r.pick([100, 90000]))).flatMap(low => [low, r.int(low, low + k), r.int(low, low + k)])), k + r.int(0, 1)];
    } },
    'construct-2d-grid-matching-graph-layout': { make: (r, n) => {
        const rows = r.int(1, Math.ceil(Math.sqrt(n + 1)));
        const columns = Math.max(rows === 1 ? 2 : 1, Math.ceil((n + 1) / rows));
        const names = r.shuffle(range(rows * columns));
        const name = (i, j) => names[i * columns + j];
        const edges = range(rows).flatMap(i => range(columns).flatMap(j => [...(i + 1 < rows ? [[name(i, j), name(i + 1, j)]] : []), ...(j + 1 < columns ? [[name(i, j), name(i, j + 1)]] : [])]));
        return [rows * columns, r.shuffle(edges.map(edge => edge.sort((a, b) => a - b)))];
    } },
    'balanced-k-factor-decomposition': { make: (r, n) => {
        for(;;) {
            const [value, k] = [r.int(4, r.pick([100, 5000, 1e5])), r.int(2, 5)];
            if(range(value, 1).filter(divisor => value % divisor === 0).length > k) return [value, k];
        }
    } },
    'prime-subset-selection-i': { make: (r, n) => [r.int(1, n * 20), r.int(1, r.pick([10, 1000, 1e5]))] },
    'valid-prefix-sum-rearrangement': { make: (r, n) => {
        const nums = numbers(r, n, 1, 1e9);
        const sums = nums.reduce((all, value) => [...all, (all.at(-1) ?? 0) + value], []);
        return [nums, r.chance(0.7) ? r.pick(sums) : r.int(1, sums.at(-1) + 5)];
    } },
    'maximum-product-pair-with-target-sum': { most: 100, make: (r, n) => [r.ints(n + 1, -r.pick([5, 100]), r.pick([5, 100])), r.int(-r.pick([5, 100]), r.pick([5, 100]))] },
    'find-valid-matrix-given-row-and-column-sums': { most: 40, make: (r, n) => {
        const high = r.pick([1, 20, 1e6]);
        const grid = r.grid(part(r, n), part(r, n), () => r.chance(0.3) ? 0 : r.int(0, high));
        const sum = list => list.reduce((a, b) => a + b);
        return [grid.map(sum), grid[0].map((_, j) => sum(grid.map(row => row[j])))];
    } },
    'maximum-split-of-positive-even-integers': { make: (r, n) => [r.int(1, n * r.pick([2, 100, 5000]))] },
    'stamping-the-sequence': { most: 60, make: (r, n) => {
        const stamp = r.text(r.int(1, Math.min(n, 6)), 'abcdefg');
        if(r.chance(0.2)) return [stamp, r.text(n, stamp + 'a').padEnd(stamp.length, 'a')];
        const target = Array(Math.max(n, stamp.length)).fill('?');
        const starts = r.shuffle(range(target.length - stamp.length + 1));
        for(const start of starts) target.splice(start, stamp.length, ...stamp);
        return [stamp, target.join('')];
    } },
    'reformat-the-string': { most: 500, make: (r, n) => [r.shuffle([...r.text(Math.floor(n / 2)), ...r.text(Math.max(1, Math.ceil(n / 2) + r.int(-1, r.pick([1, 2]))), '0123456789')]).join('')] },
    'wiggle-sort-ii': { method: 'wiggleSort(int[] nums) void', make: (r, n) => {
        // An order that is right shows that there is one
        const high = r.pick([3, 10, 5000]);
        const middle = r.int(0, high - 1);
        return [r.shuffle(range(n).map(i => i % 2 ? r.int(middle + 1, high) : r.int(0, middle)))];
    } },

    // Limits that rules.js can't read
    'super-pow': { make: (r, n) => [r.pick([r.int(1, 1337), r.int(1, 2 ** 31 - 1)]), [r.int(1, 9), ...r.ints(n - 1, 0, 9)]] },
    'additive-number': { method: 'isAdditiveNumber(string num) bool', repair: html => html.replace(/(Input: ?(?:<\/strong>)? ?)(?=&quot;|")/g, '$1num = '), most: 35, make: (r, n) => {
        let [a, b, text] = [r.int(0, r.pick([1, 50, 5000])), r.int(0, r.pick([1, 50, 5000])), ''];
        for(let i = 0; i < Math.max(3, n) && text.length + String(a).length <= 35; i++) [text, a, b] = [text + a, b, a + b];
        return [r.chance(0.6) ? text : r.text(n, '0123456789')];
    } },
    'duplicate-zeros': { method: 'duplicateZeros(int[] arr) void', make: (r, n) => [r.ints(n, 0, r.pick([1, 9]))] },
    'statistics-from-a-large-sample': { make: (r, n) => {
        const count = Array(256).fill(0);
        for(let i = 0; i < Math.min(n, 256); i++) count[r.int(0, 255)] = r.int(1, r.pick([5, 3e6]));
        count[r.int(0, 255)] = Math.max(...count) + 1;
        return [count];
    } },
    'delete-nodes-and-return-forest': { method: 'delNodes(TreeNode root, int[] to_delete) TreeNode[]~', checker: checkers.unordered, most: 500, make: (r, n) => [r.tree(r.shuffle(range(n, 1))), r.distinct(part(r, Math.ceil(n / 2), 0), 1, n)] },
    'find-duplicate-subtrees': { method: 'findDuplicateSubtrees(TreeNode root) TreeNode[]~', checker: checkers.unordered, most: 800, make: (r, n) => [r.tree(r.ints(n, 0, r.pick([0, 1, 2])))] },
    'merge-bsts-to-create-single-bst': { method: 'canMerge(TreeNode[]~ trees) TreeNode', most: 300, make: (r, n) => {
        // Cuts a search tree into parts. Some get a mistake
        const items = r.searchTree(r.distinct(2 * n + 1, 1, 5000));
        const nodes = [];
        const queue = [{ value: items[0] }];
        for(let i = 0, at = 1; i < queue.length; i++) {
            nodes.push(queue[i]);
            for(const side of ['left', 'right']) {
                const value = items[at++] ?? null;
                if(value !== null) queue.push(queue[i][side] = { value });
            }
        }
        const trees = nodes.filter(node => node.left || node.right).map(({ value, left, right }) => right ? [value, left?.value ?? null, right.value] : [value, left.value]);
        if(r.chance(0.25)) trees.splice(r.int(0, trees.length - 1), 1);
        return [trees.length > 0 ? r.shuffle(trees) : [[1]]];
    } },
    'count-anagrams': { make: (r, n) => [words(r, part(r, Math.min(n, 200)), 1, r.pick([3, 10, 40]), small(r)).join(' ')] },
    'count-of-integers': { make: (r, n) => {
        const list = r.many(2, () => String(r.int(1, 9)) + r.text(r.int(0, Math.min(n, 21)), '0123456789')).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
        return [...list, ...r.ints(2, 1, r.pick([20, 200, 400])).sort((a, b) => a - b)];
    } },
    'find-products-of-elements-of-big-array': { most: 200, make: (r, n) => [r.many(n, () => [...r.many(2, () => r.int(0, r.pick([10, 1000, 1e15]))).sort((a, b) => a - b), r.int(1, 1e5)])] },
    'minimize-the-maximum-adjacent-element-difference': { make: (r, n) => {
        const [high, share] = [r.pick([10, 100, 1e9]), r.pick([0.2, 0.5, 0.9])];
        return [r.many(n + 1, () => r.chance(share) ? -1 : r.int(1, high))];
    } },
    'shortest-path-in-a-weighted-tree': { make: (r, n) => {
        const edges = treeEdges(r, n, 1, () => r.int(1, 1e4));
        return [n, edges, r.many(part(r, n), () => n > 1 && r.chance(0.5) ? [1, ...r.pick(edges).slice(0, 2), r.int(1, 1e4)] : [2, r.int(1, n)])];
    } },
    'smallest-palindromic-rearrangement-i': { make: (r, n) => [palindrome(r, n, small(r))] },
    'smallest-palindromic-rearrangement-ii': { make: (r, n) => [palindrome(r, n, small(r)), r.int(1, r.pick([5, 100, 1e6]))] },
    'count-numbers-with-non-decreasing-digits': { most: 99, make: (r, n) => [...r.many(2, () => String(r.int(1, 9)) + r.text(r.int(0, n), '0123456789')).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)), r.int(2, 10)] },
    'calculate-score-after-performing-instructions': { make: (r, n) => [r.many(n, () => r.pick(['add', 'add', 'jump'])), r.ints(n, -r.pick([3, 1e5]), r.pick([5, 1e5]))] },
    'find-the-most-common-response': { most: 60, make: (r, n) => {
        const from = r.distinctTexts(part(r, 12), 1, 10);
        return [r.many(n, () => r.many(r.int(1, 8), () => r.pick(from)))];
    } },
    'unit-conversion-i': { make: (r, n) => [r.shuffle(parentTree(r, n + 1).map((parent, i) => [parent, i, r.int(1, top(r, 1e9))]).slice(1))] },
    'maximum-profit-from-valid-topological-order-in-dag': { most: 14, make: (r, n) => [n, directed(r, n, r.int(0, r.pick([n, 3 * n]))), numbers(r, n, 1, 1e5)] },
    'count-covered-buildings': { make: (r, n) => {
        const size = r.pick([3, 6, Math.ceil(Math.sqrt(n)) + 2]);
        return [size, points(r, n, 1, size)];
    } },
    'maximum-weighted-k-edge-path': { most: 60, make: (r, n) => [n, directed(r, n, r.int(0, 4 * n), () => r.int(1, 10)), r.int(0, r.pick([2, 5])), r.int(1, r.pick([15, 60]))] },
    'maximum-sum-of-edge-values-in-a-graph': { make: (r, n) => {
        const names = r.shuffle(range(n + 1));
        const edges = range(n).map(i => [names[i], names[i + 1]]);
        return [n + 1, r.shuffle(n > 1 && r.chance(0.5) ? [...edges, [names[n], names[0]]] : edges)];
    } },
    'grid-teleportation-traversal': { make: (r, n) => {
        const grid = square(r, n, 40, () => r.chance(0.3) ? '#' : r.chance(0.1) ? r.pick('ABCD') : '.');
        grid[0][0] = '.';
        return [grid.map(row => row.join(''))];
    } },
    'minimum-weighted-subgraph-with-the-required-paths-ii': { most: 1000, make: (r, n) => [treeEdges(r, n + 2, 0, () => r.int(1, 1e4)), r.many(part(r, n), () => r.distinct(3, 0, n + 1))] },
    'find-minimum-log-transportation-cost': { make: (r, n) => {
        const k = r.int(2, r.pick([10, n + 5, 1e5]));
        return r.chance(0.3) ? [r.int(1, k), r.int(1, k), k] : [...r.shuffle([r.int(1, k), r.int(k + 1, 2 * k)]), k];
    } },
    'maximum-profit-from-trading-stocks-with-discounts': { most: 40, make: (r, n) => [n, r.ints(n, 1, 50), r.ints(n, 1, 50), parentTree(r, n).map((parent, i) => [parent + 1, i + 1]).slice(1), r.int(1, 160)] },
    'minimum-moves-to-clean-the-classroom': { most: 80, make: (r, n) => {
        const grid = square(r, n + 1, 10, () => r.pick('.....XXR'));
        const cells = r.shuffle(grid.flatMap((row, i) => row.map((_, j) => [i, j])));
        cells.slice(0, r.int(1, 7)).forEach(([i, j], at) => { grid[i][j] = at === 0 ? 'S' : 'L'; });
        return [grid.map(row => row.join('')), r.int(1, r.pick([5, 50]))];
    } },
    'kth-smallest-path-xor-sum': { most: 1000, make: (r, n) => [parentTree(r, n), numbers(r, n, 0, 1e5), r.many(part(r, n), () => [r.int(0, n - 1), r.int(1, r.pick([3, n]))].map(value => Math.min(value, n)))] },
    'find-weighted-median-node-in-tree': { most: 1000, make: (r, n) => [n + 1, treeEdges(r, n + 1, 0, () => r.int(1, r.pick([3, 1e9]))), r.many(part(r, n), () => r.ints(2, 0, n))] },
    'find-maximum-area-of-a-triangle': { make: (r, n) => [points(r, n, 1, r.pick([4, 50, 1e6]))] },
    'longest-common-prefix-between-adjacent-strings-after-removals': { enough: 2, make: (r, n) => [words(r, n, 1, r.pick([4, 12]), small(r))] },
    'coupon-code-validator': { most: 60, make: (r, n) => [r.many(n, () => r.text(r.int(1, 8), r.pick(['ABCxyz019_', 'AB_9@-']))), r.many(n, () => r.pick(['electronics', 'grocery', 'pharmacy', 'restaurant', 'grocery', 'invalid'])), r.many(n, () => r.chance(0.8))] },
    'process-string-with-special-operations-i': { most: 20, make: (r, n) => [r.text(n, 'abcdefgh*#%')] },
    'process-string-with-special-operations-ii': { make: (r, n) => {
        // Doubling must not go above 10^15
        let length = 0;
        const s = range(n).map(() => {
            const char = r.pick(length > 2e14 ? 'ab*%' : 'abcdefgh*#%');
            length = char === '*' ? Math.max(0, length - 1) : char === '#' ? 2 * length : char === '%' ? length : length + 1;
            return char;
        }).join('');
        return [s, r.chance(0.8) ? r.int(0, Math.max(0, length - 1)) : length + r.int(0, 3)];
    } },
    'network-recovery-pathways': { make: (r, n) => {
        const nodes = n + 1;
        const edges = r.edges(nodes, r.int(nodes, 3 * nodes)).map(([a, b]) => [Math.min(a, b), Math.max(a, b), r.int(0, r.pick([10, 1e9]))]);
        return [edges, range(nodes).map(i => i === 0 || i === nodes - 1 || r.chance(0.85)), r.int(0, r.pick([10, 100, 1e10]))];
    } },
    'maximum-total-subarray-value-ii': { make: (r, n) => [numbers(r, n, 0, 1e9), r.int(1, Math.min(1e5, n * (n + 1) / 2))] },
    'count-number-of-trapezoids-i': { make: (r, n) => {
        const wide = r.pick([3, 10, 1e8]);
        return [[...points(r, n + 6, -wide, r.pick([2, 5])), [wide + 1, 1], [wide + 2, 1], [wide + 1, 2], [wide + 2, 2]].map(point => point.map(value => Math.min(value, 1e8)))];
    } },
    'count-number-of-trapezoids-ii': { most: 60, make: (r, n) => [[...points(r, n, -r.pick([2, 4, 1000]), r.pick([2, 4, 1000])), [-998, 0], [999, 1], [998, 1], [-997, 0]].filter(([x, y], i, all) => all.findIndex(([a, b]) => a === x && b === y) === i)] },
    'maximum-median-sum-of-subsequences-of-size-3': { make: (r, n) => [numbers(r, Math.ceil(n / 3) * 3, 1, 1e9)] },
    'trionic-array-ii': { make: (r, n) => {
        const high = r.pick([10, 1e9]);
        const nums = r.ints(n, -high, high);
        const [a, b, c, d] = r.rising(4, -high, high);
        nums.splice(r.int(0, n), 0, a, d, b, c + 1);
        return [nums];
    } },
    'partition-array-into-k-distinct-groups': { make: (r, n) => {
        const k = r.int(1, Math.min(n, 6));
        const groups = Math.max(1, Math.floor(n / k));
        if(r.chance(0.5)) return [r.ints(groups * k, 1, k + r.int(0, 2)), k];
        return [r.shuffle(r.many(groups, () => r.distinct(k, 1, k + r.int(0, 3))).flat()), k];
    } },
    'minimum-operations-to-make-binary-palindrome': { make: (r, n) => [r.ints(n, 1, r.pick([20, 5000]))] },
    'twisted-mirror-path-count': { make: (r, n) => {
        const share = r.pick([0.1, 0.3, 0.6]);
        const grid = r.grid(r.int(2, Math.min(n + 1, 40)), r.int(2, Math.min(n + 1, 40)), () => r.chance(share) ? 1 : 0);
        grid[0][0] = grid.at(-1)[grid[0].length - 1] = 0;
        return [grid];
    } },
    'restore-finishing-order': { most: 100, make: (r, n) => [r.shuffle(range(n, 1)), r.rising(r.int(1, Math.min(8, n)), 1, n)] },
    'split-and-merge-array-transformation': { most: 6, make: (r, n) => {
        const nums = r.ints(Math.max(2, n), 0, r.pick([2, 100]));
        return [nums, r.shuffle(nums)];
    } },
    'count-distinct-subarrays-divisible-by-k-in-sorted-array': { make: (r, n) => [r.sorted(n, 1, top(r, 1e9)), r.int(1, r.pick([3, 10, 1000]))] },
    'maximum-path-score-in-a-grid': { most: 400, make: (r, n) => {
        const grid = square(r, n, 25, () => r.int(0, 2));
        grid[0][0] = 0;
        return [grid, r.int(0, 25)];
    } },
    'reverse-words-with-same-vowel-count': { make: (r, n) => [words(r, n, 1, 6, r.pick(['aeb', 'abcdefghi'])).join(' ')] },
    'minimum-moves-to-balance-circular-array': { make: (r, n) => {
        const balance = numbers(r, n, 0, 1e6);
        if(r.chance(0.8)) balance[r.int(0, n - 1)] = -r.int(1, Math.max(1, Math.ceil(balance.reduce((a, b) => a + b) * r.pick([0.3, 1, 1.2]))));
        return [balance];
    } },
    'minimum-deletions-to-make-alternating-substring': { make: (r, n) => [r.text(n, r.pick(['AB', 'AAAB'])), r.many(part(r, n), () => r.chance(0.4) ? [1, r.int(0, n - 1)] : [2, ...span(r, n)])] },
    'minimum-cost-to-merge-sorted-lists': { most: 7, make: (r, n) => [r.many(Math.max(2, n), () => r.sorted(r.int(1, r.pick([4, 30])), -r.pick([5, 1e6]), r.pick([5, 1e6])))] },
    'best-reachable-tower': { make: (r, n) => {
        const high = r.pick([5, 50, 1e5]);
        return [points(r, n, 0, high).map(point => [...point, r.int(0, r.pick([3, 1000]))]), r.ints(2, 0, high), r.int(0, high)];
    } },
    'find-nth-smallest-integer-with-k-one-bits': { make: (r, n) => {
        const k = r.int(1, r.pick([3, 10, 25]));
        let ways = 1;
        for(let i = 0; i < k && ways < 1e13; i++) ways = ways * (45 - i) / (i + 1);
        return [r.int(1, Math.min(Math.floor(ways), r.pick([n * 10, 1e12]))), k];
    } },
    'reverse-letters-then-special-characters-in-a-string': { most: 100, make: (r, n) => [r.text(n, 'abcdefghij!@#$%^&*()')] },
    'number-of-prefix-connected-groups': { make: (r, n) => [words(r, n, 1, 8, r.pick(['ab', 'abcd'])), r.int(1, 6)] },
    'palindromic-path-queries-in-a-tree': { most: 1000, make: (r, n) => [n, treeEdges(r, n), r.text(n, small(r)), r.many(part(r, n), () => r.chance(0.4) ? `update ${r.int(0, n - 1)} ${r.pick('abc')}` : `query ${r.int(0, n - 1)} ${r.int(0, n - 1)}`)] },
    'maximum-points-activated-with-one-addition': { make: (r, n) => [points(r, n, -r.pick([3, 30, 1e9]), r.pick([3, 30, 1e9]))] },
    'maximum-value-of-concatenated-binary-segments': { most: 800, make: (r, n) => r.many(2, () => r.ints(n, 0, r.pick([2, 20]))).reduce(([a], b) => [a.map((value, i) => value + b[i] === 0 ? 1 : value), b], [[]]).map((list, i, all) => i === 0 && list.length === 0 ? all[1].map(value => value + 1) : list) },
    'find-the-degree-of-each-vertex': { most: 40, make: (r, n) => {
        const share = r.pick([0.2, 0.5, 0.9]);
        const matrix = r.grid(n, n, () => 0);
        for(let i = 0; i < n; i++) for(let j = 0; j < i; j++) matrix[i][j] = matrix[j][i] = r.chance(share) ? 1 : 0;
        return [matrix];
    } },
    'multi-source-flood-fill': { most: 800, make: (r, n) => {
        const [rows, columns] = [part(r, Math.ceil(Math.sqrt(n))), part(r, Math.ceil(Math.sqrt(n)))];
        return [rows, columns, r.shuffle(range(rows * columns)).slice(0, r.int(1, 8)).map(at => [Math.floor(at / columns), at % columns, r.int(1, 1e6)])];
    } },
    'count-good-integers-on-a-grid-path': { make: r => [...r.many(2, () => r.int(1, r.pick([1000, 1e9, 9e15]))).sort((a, b) => a - b), r.shuffle([...'DDDRRR']).join('')] },
    'compare-sums-of-bitonic-parts': { fewAnswers: true, make: (r, n) => {
        const high = r.pick([n + 3, 1e9]);
        const all = r.rising(n + 2, 1, high);
        const at = r.int(1, n);
        const peak = all.pop();
        const left = new Set(r.shuffle([...all]).slice(0, at));
        const nums = [...all.filter(value => left.has(value)), peak, ...all.filter(value => !left.has(value)).reverse()];
        return [r.chance(0.2) ? [...range(n, 1), n + 1, ...range(n, 1).reverse()] : nums];
    } },
    'score-validator': { make: (r, n) => [r.many(Math.min(n, 1000), () => r.pick(['0', '1', '2', '3', '4', '6', '1', '2', 'W', 'WD', 'NB']))] },
    'weighted-sum-of-a-tree': { make: (r, n) => [parentTree(r, n), numbers(r, n, 1, 1e6)] },
    'limit-occurrences-in-sorted-array': { most: 100, make: (r, n) => [r.sorted(n, 1, r.pick([3, 10, 100])), r.int(1, Math.min(n, 5))] },
    'password-strength': { make: (r, n) => [r.text(n, r.pick(['abcXYZ019!@#$', 'ABab12!', 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$']))] },
    'finish-time-of-tasks-i': { make: (r, n) => [n, r.shuffle(parentTree(r, n, n).map((parent, i) => [parent, i]).slice(1)), r.ints(n, 1, 1e5)], most: 100 },
    'number-of-elapsed-seconds-between-two-times': { make: r => r.ints(2, 0, 86399).sort((a, b) => a - b).map(time) },
    'count-dominant-nodes-in-a-binary-tree': { make: (r, n) => [numbers(r, n, 1, 1e9)] },
    'aggregate-two-time-series': { make: (r, n) => {
        const high = r.pick([2 * n, 1e9]);
        return r.many(2, () => r.rising(part(r, n), 1, high).map(at => [at, r.int(1, 1e9)]));
    } },
    'maximum-area-of-two-non-overlapping-square-submatrices': { make: (r, n) => {
        const share = r.pick([0.5, 0.8, 0.95, 1]);
        return [square(r, n, 40, () => r.chance(share) ? 1 : 0)];
    } },
    'nearest-available-drone': { most: 100, make: (r, n) => [r.many(n, () => [...r.ints(2, -25, 25), r.int(1, r.pick([5, 30]))]), r.ints(2, -25, 25)] },
    'maximum-gap-between-stations': { make: (r, n) => {
        const station = r.text(n, small(r));
        const places = r.rising(part(r, n), 0, n - 1);
        return [places.map(at => station[at]).join(''), station];
    } },
    'minimum-queen-moves-to-reach-target': { fewAnswers: true, make: r => r.many(2, () => r.ints(2, 1, 8)) },
    'minimum-bishop-moves-to-reach-target': { fewAnswers: true, make: r => {
        const [a, b] = r.distinct(2, 0, 63).map(at => [Math.floor(at / 8) + 1, at % 8 + 1]);
        return [a, b];
    } },
    'find-root-of-a-colored-tree': { oneAnswer: true, make: (r, n) => {
        const count = [0];
        const depth = [0];
        const edges = [];
        const names = r.shuffle(range(n + 1));
        for(let i = 1; i <= n; i++) {
            let at = r.int(Math.max(0, i - 4), i - 1);
            while(count[at] >= 2) at--;
            if(at < 0) at = i - 1;
            count[at]++;
            count.push(0);
            depth.push(depth[at] + 1);
            edges.push(r.shuffle([names[i], names[at]]));
        }
        const first = r.int(0, 2);
        const colors = [];
        depth.forEach((value, i) => { colors[names[i]] = 'RBW'[(first + value) % 3]; });
        if(r.chance(0.2)) colors[r.int(0, n)] = r.pick('RBW');
        return [r.shuffle(edges), colors.join('')];
    } },
    'maximize-meeting-earnings-with-idle-gaps': { make: (r, n) => {
        const high = r.pick([10, 200, 1e9]);
        return [r.many(n, () => [...r.rising(2, 1, high), r.int(1, r.pick([5, 100, 1e9]))])];
    } },
    'minimum-operations-to-sort-a-permutation': { make: (r, n) => {
        const at = r.int(0, n - 1);
        const nums = [...range(n - at, at), ...range(at)];
        return [r.chance(0.1) ? r.shuffle(nums) : r.chance(0.5) ? nums.reverse() : nums];
    } },
    'minimum-interval-selection-to-cover-target-intervals': { make: (r, n) => {
        const high = r.pick([10, 100, 1e5]);
        const lists = [part(r, n), part(r, Math.ceil(n / 4))].map(count => r.many(count, () => r.ints(2, 1, high).sort((a, b) => a - b)));
        return lists;
    } },
    'minimum-cost-path-with-even-xor-parity': { make: (r, n) => [treeEdges(r, n + 1, 0, () => r.int(1, r.pick([10, 1e9]))), numbers(r, n + 1, 1, 1e9)] },
    'remove-elements-by-type-and-color': { make: (r, n) => {
        const m = r.int(1, Math.min(n, 5));
        const groupSize = r.ints(m, 1, Math.min(n, r.pick([1, 2, 3])));
        return [r.ints(n, 0, m - 1), r.ints(n, 1, r.pick([1, 2, 5])), groupSize];
    } },
    'find-the-mirror-exception': { most: 100, make: (r, n) => {
        const nums = r.many(Math.max(1, Math.floor(n / 3)), () => r.int(1, 99)).flatMap(value => [value, Number([...String(value)].reverse().join(''))]).slice(0, 99);
        return [r.shuffle([...nums, ...(r.chance(0.7) ? [r.int(1, 99)] : [])])];
    } },
    'decrypt-the-message': { make: (r, n) => [r.many(Math.min(n, 300), () => `${r.text(r.int(1, 8))}#${r.int(1, r.pick([5, 100, 1e9]))}`).join(' ')] },
    'minimum-steps-to-target-cell': { most: 800, make: (r, n) => {
        const [rows, columns] = [part(r, Math.ceil(Math.sqrt(n)), 1), part(r, Math.ceil(Math.sqrt(n)) + 1, 1)];
        const share = r.pick([0.1, 0.3, 0.5]);
        const down = r.grid(rows + 1, columns, () => r.chance(1 - share));
        const right = r.grid(rows, columns + 1, () => r.chance(1 - share));
        const grid = r.grid(rows, columns, (i, j) => down[i][j] * 1 + right[i][j + 1] * 2 + down[i + 1][j] * 4 + right[i][j] * 8);
        return [grid, [r.int(0, rows - 1), r.int(0, columns - 1)]];
    } },
    'smallest-balanced-split-queries': { make: (r, n) => {
        const letters = small(r);
        return [r.text(n + 1, letters), r.many(part(r, n), () => r.many(2, () => r.pick(letters)).sort().join(''))];
    } },
    'maximum-score-with-switching-and-decay-penalties-i': { most: 200, make: (r, n) => {
        const high = r.pick([10, 1e5]);
        return [r.grid(n, 3, () => r.int(-high, high)), r.grid(3, 3, (i, j) => i === j ? 0 : r.int(0, high)), r.ints(3, 0, high)];
    } },

    'maximum-69-number': { method: 'maximum69Number(int num) int', make: r => [Number(r.text(r.int(1, 4), '69'))] },
    'pseudo-palindromic-paths-in-a-binary-tree': { method: 'pseudoPalindromicPaths(TreeNode root) int', make: (r, n) => [r.tree(r.ints(n, 1, r.pick([2, 3, 9])))] },
    'minimum-number-of-groups-to-create-a-valid-assignment': { skip: /nums/, add: ['1 <= balls.length <= 10^5', '1 <= balls[i] <= 10^9'], enough: 2 },
    'maximum-score-of-non-overlapping-intervals': { make: (r, n) => {
        const high = r.pick([20, 200, 1e9]);
        return [r.many(n, () => [...r.ints(2, 1, high).sort((a, b) => a - b), r.int(1, r.pick([5, 1e9]))])];
    } },
    'sum-of-largest-prime-substrings': { most: 10, make: (r, n) => [r.text(n, r.pick(['0123456789', '1379', '123']))] },
    'number-of-ways-to-assign-edge-weights-i': { make: (r, n) => [treeEdges(r, n + 1, 1)] },
    'number-of-ways-to-assign-edge-weights-ii': { make: (r, n) => [treeEdges(r, n + 1, 1), r.many(part(r, n), () => r.ints(2, 1, n + 1))] },
    'partition-array-to-minimize-xor': { most: 60, make: (r, n) => [numbers(r, n, 1, 1e9), r.int(1, n)] },
    'trionic-array-i': { most: 98, make: (r, n) => {
        const [up, down] = [r.int(1, n), r.int(1, n)];
        let value = r.int(-500, 500);
        const nums = range(Math.min(98, up + down + r.int(1, n)) + 1).map(i => value += (i <= up || i > up + down ? 1 : -1) * (r.chance(0.02) ? 0 : r.int(1, 4)));
        return [nums.length < 3 ? [1, 2, 1] : nums];
    } },
    'maximum-balanced-shipments': { make: (r, n) => [numbers(r, n + 1, 1, 1e9)] },
    'minimum-increase-to-maximize-special-indices': { make: (r, n) => [numbers(r, n + 2, 1, 1e9)] },
    'count-the-number-of-computer-unlocking-permutations': { fewAnswers: true, make: (r, n) => {
        const first = r.int(1, 1000);
        return [[first, ...r.ints(n, first + (r.chance(0.8) ? 1 : 0), first + r.pick([5, 1e6]))]];
    } },
    'partition-string': { make: (r, n) => [r.text(n, small(r))] },
    'find-missing-elements': { most: 50, make: (r, n) => [r.distinct(Math.max(2, n), 1, r.pick([n + 2, 100]))] },
    'number-of-alternating-xor-partitions': { make: (r, n) => {
        const high = r.pick([1, 3]);
        return [r.ints(n, 0, high), ...r.distinct(2, 0, high)];
    } },
    'find-all-duplicates-in-an-array': { checker: checkers.unordered, make: (r, n) => {
        const twice = r.int(0, Math.floor(n / 2));
        const values = r.distinct(n - twice, 1, n);
        return [r.shuffle([...values, ...values.slice(0, twice)])];
    } },
    'concatenated-words': { checker: checkers.unordered, most: 300, make: (r, n) => {
        const base = r.distinctTexts(Math.min(n, 12), 1, 5, 'abcdef');
        return [r.shuffle([...new Set([...base, ...r.many(n, () => r.many(r.int(2, 4), () => r.pick(base)).join('') + (r.chance(0.3) ? r.pick('abc') : ''))])])];
    } },
    'find-the-winning-player-in-coin-game': { method: 'losingPlayer(int x, int y) string', fewAnswers: true, make: (r, n) => [r.int(1, Math.min(n + 2, 100)), r.int(1, 100)] },
    'complex-number-multiplication': { make: r => r.many(2, () => `${r.int(-r.pick([3, 100]), 100)}+${r.int(-r.pick([3, 100]), 100)}i`) },
    'create-target-array-in-the-given-order': { most: 100, make: (r, n) => [r.ints(n, 0, 100), range(n).map(i => r.int(0, i))] },
    'probability-of-a-two-boxes-having-the-same-number-of-distinct-balls': { most: 8, make: (r, n) => {
        const balls = r.ints(n, 1, n > 6 ? 4 : 6);
        if(balls.reduce((a, b) => a + b) % 2) balls[0] += balls[0] > 1 ? -1 : 1;
        return [balls];
    } },
    'mean-of-array-after-removing-some-elements': { most: 1000, make: (r, n) => [numbers(r, Math.ceil(n / 20) * 20, 0, 1e5)] },
    'slowest-key': { most: 900, make: (r, n) => [r.rising(n + 1, 1, r.pick([3 * n + 5, 1e9])), r.text(n + 1, small(r))] },
    'find-all-groups-of-farmland': { make: (r, n) => {
        const land = square(r, n + 3, 40, () => 0);
        for(let i = 0; i < n; i++) {
            const [a, b] = [r.int(0, land.length - 1), r.int(0, land[0].length - 1)];
            const [c, d] = [Math.min(land.length - 1, a + r.int(0, 3)), Math.min(land[0].length - 1, b + r.int(0, 3))];
            let isFree = true;
            for(let x = a - 1; x <= c + 1; x++) for(let y = b - 1; y <= d + 1; y++) if(land[x]?.[y]) isFree = false;
            if(isFree) for(let x = a; x <= c; x++) for(let y = b; y <= d; y++) land[x][y] = 1;
        }
        return [land];
    } },
    'closest-nodes-queries-in-a-binary-search-tree': { make: (r, n) => {
        const high = r.pick([3 * n + 5, 1e6]);
        return [r.searchTree(r.distinct(n + 1, 1, high)), r.ints(part(r, n), 1, high)];
    } },
    'the-two-sneaky-numbers-of-digitville': { most: 98, make: (r, n) => [r.shuffle([...range(n + 1), ...r.distinct(2, 0, n)])] },
    'find-the-k-th-character-in-string-game-ii': { most: 100, make: (r, n) => [r.int(1, Math.min(2 ** Math.min(n, 46), 1e14)), r.ints(n, 0, 1)] },
    'available-captures-for-rook': { repair: withFullRow, fewAnswers: true, make: r => {
        const share = r.pick([0.1, 0.3, 0.6]);
        const board = r.grid(8, 8, () => r.chance(share) ? r.pick('Bpp') : '.');
        board[r.int(0, 7)][r.int(0, 7)] = 'R';
        return [board];
    } },
    'find-servers-that-handled-most-number-of-requests': { enough: 2, make: (r, n) => [r.int(1, r.pick([3, 10, n + 1])), r.rising(n, 1, r.pick([2 * n + 5, 1e9])), numbers(r, n, 1, 1e6)] },
    'closest-room': { enough: 2, make: (r, n) => {
        const [ids, size] = [r.distinct(n, 1, r.pick([2 * n, 1e7])), r.pick([10, 1e7])];
        return [ids.map(id => [id, r.int(1, size)]), r.many(part(r, n), () => [r.int(1, 2 * n), r.int(1, size)])];
    } },
    'minimum-reverse-operations': { enough: 2, make: (r, n) => {
        const p = r.int(0, n - 1);
        return [n, p, r.shuffle(range(n).filter(i => i !== p)).slice(0, r.int(0, Math.floor(n / 4))), r.int(1, r.pick([Math.min(4, n), n]))];
    } },
    'minimum-absolute-difference-between-elements-with-constraint': { enough: 2 },
    'divide-an-array-into-subarrays-with-minimum-cost-ii': { enough: 2, make: (r, n) => {
        const k = r.int(3, r.pick([3, n + 2]));
        return [numbers(r, n + 2, 1, 1e9), k, r.int(k - 2, n)];
    } },
    'earliest-second-to-mark-indices-ii': { enough: 2, most: 60, make: (r, n) => {
        const m = r.int(n, 8 * n);
        return [r.ints(n, 0, r.pick([2, 5, 1e9])), r.ints(m, 1, n)];
    } },
    ...Object.fromEntries(['find-x-sum-of-all-k-long-subarrays-i', 'find-x-sum-of-all-k-long-subarrays-ii', 'minimum-pair-removal-to-sort-array-ii', 'permutations-iv', 'maximum-area-rectangle-with-point-constraints-ii', 'count-partitions-with-max-min-difference-at-most-k', 'minimum-operations-to-equalize-binary-string',
        'maximum-subarray-sum-after-at-most-k-swaps'].map(slug => [slug, { enough: 2 }])),
    'concatenated-divisibility': { enough: 2, most: 9, make: (r, n) => [numbers(r, n, 1, 1e5), r.int(1, r.pick([5, 20, 100]))] },
    'airplane-seat-assignment-probability': { onlyAnswer: true },

    // Those with our own solutions in pairs/
    'maximize-count-of-distinct-primes-after-split': { most: 300, make: (r, n) => {
        const values = r.pick([[2, 3], [2, 3, 5, 7, 4], range(60, 1), range(500, 99000)]);
        return [r.many(n + 1, () => r.pick(values)), r.many(part(r, n), () => [r.int(0, n), r.pick(values)])];
    } },
    'maximum-good-subtree-score': { most: 100, make: (r, n) => [r.many(n, () => Number(r.shuffle([...'0123456789']).slice(0, r.int(1, r.pick([2, 4, 9]))).join('')) || 1), parentTree(r, n)] },
    'count-prime-gap-balanced-subarrays': { make: (r, n) => {
        const high = r.pick([10, 60, 50000]);
        return [r.ints(n, 1, high), r.int(0, Math.ceil(high / r.pick([1, 3])))];
    } },
    'inverse-coin-change': { most: 100, make: (r, n) => {
        const ways = [1, ...Array(n).fill(0)];
        for(const coin of r.distinct(r.int(1, Math.min(n, 5)), 1, n)) for(let i = coin; i <= n; i++) ways[i] += ways[i - coin];
        if(r.chance(0.2)) ways[r.int(1, n)]++;
        return [ways.slice(1)];
    } },
    'minimum-increments-to-equalize-leaf-paths': { make: (r, n) => [n + 1, treeEdges(r, n + 1), r.ints(n + 1, 1, r.pick(n > 5 ? [2, 1000, 1e9] : [2, 3]))] },
    'minimum-time-to-transport-all-individuals': { most: 6, checker: checkers.float, make: (r, n) => {
        const m = r.int(1, 5);
        return [n, r.int(r.chance(0.1) ? 1 : 2, 5), m, r.ints(n, 1, r.pick([10, 100])), r.many(m, () => r.int(5, 20) / 10)];
    } },
    'minimum-cost-path-with-alternating-directions-ii': { make: (r, n) => {
        const rows = r.int(1, Math.ceil(Math.sqrt(n)));
        const columns = Math.max(rows === 1 ? 2 : 1, Math.ceil(n / rows));
        const high = r.pick([5, 50, 1e5]);
        return [rows, columns, r.grid(rows, columns, () => r.int(0, high))];
    } },
    'minimum-time-to-reach-destination-in-directed-graph': { make: (r, n) => {
        const high = r.pick([n + 3, 3 * n + 5, n > 20 ? 1e9 : 10]);
        const edges = r.edges(n + 1, r.int(n, 3 * n), { tree: true }).map(edge => r.chance(0.7) ? edge.sort((a, b) => a - b) : edge);
        return [n + 1, edges.map(edge => [...edge, ...r.ints(2, 0, high).sort((a, b) => a - b)])];
    } },
    'minimum-stability-factor-of-array': { make: (r, n) => {
        const primes = r.pick([[2, 3], [2, 3, 5, 7, 1], [2, 2, 2, 3]]);
        return [r.many(n, () => r.many(r.int(1, 3), () => r.pick(primes)).reduce((a, b) => a * b)), r.int(0, r.pick([1, Math.ceil(n / 4), n]))];
    } },
    'minimum-moves-to-reach-target-in-grid': { most: 60, make: (r, n) => {
        const start = r.ints(2, 0, r.pick([1, 4, 100]));
        let end = [...start];
        for(let i = 0; i < n; i++) {
            const step = Math.max(...end);
            const next = r.chance(0.5) ? [end[0] + step, end[1]] : [end[0], end[1] + step];
            if(Math.max(...next) > r.pick([200, 1e9])) break;
            end = next;
        }
        return [...start, ...(r.chance(0.25) ? end.map(value => value + r.int(0, 2)) : end)];
    } },
    'longest-palindromic-path-in-graph': { most: 12, make: (r, n) => [n, n === 1 ? [] : r.edges(n, r.int(n - 1, r.pick([n, 2 * n])), { tree: true }), r.text(n, r.pick(['ab', 'abc', 'abcdef']))] },
    'number-of-integers-with-popcount-depth-equal-to-k-i': { make: (r, n) => [r.int(1, r.pick([n * 5, 1e5, 1e15])), r.int(0, 5)] },
    'number-of-integers-with-popcount-depth-equal-to-k-ii': { most: 1000, make: (r, n) => {
        const high = r.pick([4, 100, 1e15]);
        return [r.ints(n, 1, high), r.many(part(r, n), () => r.chance(0.6) ? [1, ...span(r, n), r.int(0, 5)] : [2, r.int(0, n - 1), r.int(1, high)])];
    } },
    'partition-array-for-maximum-xor-and-and': { oneAnswer: true, most: 11, make: (r, n) => [numbers(r, n, 1, 1e9)] },
    'threshold-majority-queries': { most: 1000, make: (r, n) => [numbers(r, n, 1, 1e9), r.many(part(r, n), () => {
        const [left, right] = span(r, n);
        return [left, right, r.int(1, Math.max(1, Math.ceil((right - left + 1) / r.pick([1, 3]))))];
    })] },
    'minimum-time-to-activate-string': { make: (r, n) => [r.text(n), r.shuffle(range(n)), r.int(1, Math.max(1, Math.floor(n * (n + 1) / 2 * r.pick([0.3, 1, 1.1]))))] },
    'next-special-palindrome-number': { make: r => [r.int(0, r.pick([50, 5000, 6e5, 1e9, 1e15]))] },
    'minimum-sensors-to-cover-grid': { most: 1000, make: (r, n) => [part(r, n), part(r, n), r.int(0, r.pick([1, 2, n]))] },
    'number-of-perfect-pairs': { make: (r, n) => {
        const high = r.pick([5, 40, 1e9]);
        return [r.ints(n + 1, -high, high)];
    } },
    'minimum-sum-after-divisible-sum-deletions': { make: (r, n) => [numbers(r, n, 1, 1e6), r.int(1, r.pick([5, 10, 1e5]))] },
    'two-letter-card-game': { make: (r, n) => {
        const letters = r.pick(['ab', 'abc', 'abcdefghij']);
        return [r.many(n + 1, () => r.shuffle([r.pick('aaa' + letters), r.pick(letters)]).join('')), 'a'];
    } },
    'maximum-product-of-two-integers-with-no-common-bits': { make: (r, n) => [numbers(r, n + 1, 1, 1e6)] },
    'sum-of-beautiful-subsequences': { most: 300, make: (r, n) => [numbers(r, n, 1, 70000)] },
    'count-bowl-subarrays': { make: (r, n) => [r.distinct(n + 2, 1, r.pick([n + 5, 1e9]))] },
    'count-binary-palindromic-numbers': { make: (r, n) => [r.int(0, r.pick([n * 4, 1e5, 1e15]))] },
    'generate-schedule': { most: 50, fewAnswers: true, make: (r, n) => [Math.max(2, n + r.int(0, 3) > 50 ? 50 - r.int(0, 10) : n + r.int(0, 3))] },
    'maximum-xor-of-subsequences': { make: (r, n) => [numbers(r, n + 1, 0, 1e9)] },
    'subsequence-sum-after-capping-elements': { most: 1500, make: (r, n) => [r.ints(n, 1, n), r.int(1, r.pick([n, Math.min(4000, 3 * n)]))] },
    'number-of-stable-subsequences': { make: (r, n) => [numbers(r, n, 1, 1e5)] },
    'maximum-partition-factor': { most: 100, make: (r, n) => {
        const high = r.pick([3, 30, 1e8]);
        const list = points(r, n + 1, -high, high);
        return [list.length > 1 ? list : [[0, 0], [1, 1]]];
    } },
    'count-ways-to-choose-coprime-integers-from-rows': { most: 60, make: (r, n) => {
        const high = r.pick([6, 30, 150]);
        return [r.grid(r.int(1, n), r.int(1, n), () => r.int(1, high))];
    } },
    'minimum-time-to-complete-all-deliveries': { make: (r, n) => [r.ints(2, 1, Math.min(r.pick([10, 60, 1e9]), n > 20 ? 1e9 : 60)), r.ints(2, 2, r.pick([3, 10, 30000]))] },
    'maximize-cyclic-partition-score': { most: 60, make: (r, n) => [numbers(r, n, 1, 1e9), r.int(1, r.pick([Math.min(n, 3), n]))] },
    'lexicographically-smallest-negated-permutation-that-sums-to-target': { make: (r, n) => {
        const total = n * (n + 1) / 2;
        return [n, r.chance(0.8) ? total - 2 * r.int(0, total) : r.int(-total - 2, total + 2)];
    } },
    'number-of-effective-subsequences': { make: (r, n) => [r.many(n, () => r.pick([r.int(1, 7), r.int(1, 60), r.int(1, 1000), 2 ** r.int(0, 12)]))] },
    'minimum-operations-to-equalize-subarrays': { most: 700, make: (r, n) => {
        const k = r.pick([1, 2, 3, 7, 1000]);
        let rest = r.int(0, k - 1);
        return [r.many(n, () => {
            if(r.chance(0.1)) rest = r.int(0, k - 1);
            return rest + k * r.int(1, r.pick([5, 100]));
        }), k, r.many(part(r, n), () => span(r, n))];
    } },
    'minimum-inversion-count-in-subarrays-of-fixed-length': { make: (r, n) => [numbers(r, n, 1, 1e9), part(r, n)] },
    'total-score-of-dungeon-runs': { make: (r, n) => {
        const high = r.pick([5, 100, 10000]);
        return [r.int(1, high * r.int(1, n)), r.ints(n, 1, high), r.ints(n, 1, high)];
    } },
    'maximum-subgraph-score-in-a-tree': { make: (r, n) => [n + 1, treeEdges(r, n + 1), r.ints(n + 1, 0, 1)] },
    'last-remaining-integer-after-alternating-deletion-operations': { make: (r, n) => [r.int(1, r.pick([n * 3, 1e5, 1e15]))] },
    'minimum-swaps-to-avoid-forbidden-values': { make: (r, n) => {
        const values = r.many(r.pick([2, 3, 4, n]), () => r.int(1, r.pick([5, 1e9])));
        const nums = r.many(n, () => r.pick(values));
        const same = r.pick([0.3, 0.9]);
        return [nums, nums.map(value => r.chance(same) ? value : r.pick(values))];
    } },
    'total-sum-of-interaction-cost-in-tree-groups': { most: 700, make: (r, n) => [n, treeEdges(r, n), r.ints(n, 1, r.pick([1, 3, 20]))] },
    'find-maximum-value-in-a-constrained-sequence': { make: (r, n) => [n + 1, r.distinct(r.int(1, Math.ceil(n / r.pick([1, 5]))), 1, n).map(i => [i, r.int(1, r.pick([5, 50, 1e6]))]), r.ints(n, 1, 10)] },
    'count-routes-to-climb-a-rectangular-grid': { most: 50, make: (r, n) => {
        const [rows, columns] = [part(r, n), part(r, n)];
        const free = r.pick(['.', '...#', '.#']);
        return [r.many(rows, () => r.text(columns, free)), r.int(1, r.pick([2, columns + 1]))];
    } },
    'minimum-partition-score': { most: 250, make: (r, n) => [numbers(r, n, 1, 1e4), part(r, n)] },
    'count-non-decreasing-arrays-with-given-digit-sums': { most: 300, make: (r, n) => [r.ints(n, r.pick([0, 5]), r.pick([10, 15, n > 5 ? 20 : 33]))] },
    'incremental-even-weighted-cycle-queries': { make: (r, n) => [n + 2, r.edges(n + 2, r.int(1, 3 * n)).map(edge => [...edge.sort((a, b) => a - b), r.int(0, 1)])] },
    'minimum-operations-to-achieve-at-least-k-peaks': { most: 250, make: (r, n) => {
        const high = r.pick(n > 12 ? [2, 5, 1e5] : [1, 1, 2, 1e5]);
        return [r.ints(n + 1, -high, high), r.int(0, r.chance(0.1) ? n + 1 : Math.floor((n + 1) / 2))];
    } },
    'k-th-smallest-remaining-even-integer-in-subarray-queries': { make: (r, n) => {
        const nums = r.distinct(n, 1, r.pick([n + 2, 3 * n, 1e9])).sort((a, b) => a - b);
        return [nums, r.many(part(r, n), () => [...span(r, n), r.int(1, r.pick([5, 3 * n, n > 20 ? 1e9 : 100]))])];
    } },
    'maximize-fixed-points-after-deletions': { make: (r, n) => [r.pick([() => r.ints(n, 0, n), () => range(n).map(i => Math.max(0, i - r.int(0, r.pick([2, n])))), () => range(n).map(i => r.int(0, i))])()] },
    'minimum-flips-to-make-binary-string-coherent': { make: (r, n) => [r.text(n, r.pick(['01', '0001', '0111']))] },
    'minimum-generations-to-target-point': { most: 20, make: (r, n) => {
        const [low, high] = [r.pick([0, 0, 2]), r.pick([3, 6, 6])];
        const list = [...new Set(r.many(n, () => [0, 1, 2].map(() => r.int(low, high)).join(' ')))].map(text => text.split(' ').map(Number));
        return [list, [0, 1, 2].map(() => r.int(low, high))];
    } },
    'minimum-threshold-path-with-limited-heavy-edges': { most: 700, make: (r, n) => {
        const count = n + 1;
        const list = r.edges(count, r.int(Math.ceil(n / 2), 2 * n), { tree: r.chance(0.7) });
        const high = r.pick([5, 100, 1e9]);
        return [count, list.map(edge => [...edge, r.int(1, high)]), r.int(0, n), r.int(0, n), Math.min(list.length, r.int(0, r.pick([1, 3, Math.ceil(n / 4)])))];
    } },
    'minimize-array-sum-using-divisible-replacements': { make: (r, n) => [r.ints(n, r.pick([1, 2, 10]), r.pick([20, 200, 1e5]))] },
    'minimum-cost-to-buy-apples-ii': { most: 100, make: (r, n) => {
        const high = r.pick([10, 100, 1e6]);
        return [n, r.ints(n, 1, high * r.pick([3, 20])), n === 1 ? [] : r.edges(n, r.int(0, 2 * n)).map(edge => [...edge, r.int(1, high), r.int(1, r.pick([3, 100]))])];
    } },
    'largest-local-values-in-a-matrix-ii': { most: 40, make: (r, n) => {
        const [zero, high] = [r.pick([0.2, 0.7, 0.95]), r.pick([1, 3, 10, 200])];
        return [r.grid(part(r, n), part(r, n), () => r.chance(zero) ? 0 : r.int(0, high))];
    } },
    'maximum-path-intersection-sum-in-a-grid': { most: 40, make: (r, n) => {
        const [low, high] = r.pick([[-5, 5], [-100, 100], [-100, -1], [-100, 40]]);
        return [r.grid(1 + part(r, n), 1 + part(r, n), () => r.int(low, high))];
    } },
    'count-non-adjacent-subsets-in-a-rooted-tree': { most: 200, make: (r, n) => [parents(r, n), numbers(r, n, 1, 1e9), r.int(1, r.pick([3, 10, 60]))] },
    'number-of-pairs-after-increment': { most: 500, make: (r, n) => {
        const high = r.pick([3, 10, 100]);
        return [r.ints(r.int(1, 5), 1, high), r.ints(n, 1, high), [...r.many(part(r, n), () => r.chance(0.5) ? [2, r.int(1, 4 * high)] : [1, ...span(r, n), r.int(1, high)]), [2, r.int(2, 3 * high)]]];
    } },
    'lexicographically-maximum-mex-array': { make: (r, n) => [r.ints(n, r.pick([0, 0, 0, 1]), r.pick([1, 2, 5, n]))] },
    'maximum-total-value-of-covered-indices': { make: (r, n) => [numbers(r, n, 1, 1e5), r.text(n, r.pick(['01', '0001', '0111']))] },
    'maximum-score-with-co-prime-element': { make: (r, n) => {
        const high = r.pick([6, 30, 1000, 1e5]);
        return [r.ints(n, 1, high).map(value => r.chance(0.5) ? Math.max(1, value - value % 2) : value), r.int(1, r.pick([5, high]))];
    } },
    'maximum-sum-of-m-non-overlapping-subarrays-i': { most: 300, make: (r, n) => {
        const high = r.pick([5, 100, 1e9]);
        const [low, most] = span(r, n);
        return [r.ints(n, -high, r.pick([high, 1])), part(r, n), r.pick([1, low + 1]), most + 1];
    } },
    'maximum-sum-of-m-non-overlapping-subarrays-ii': { most: 1200, make: (r, n) => {
        const high = r.pick([5, 100, 1e5]);
        const [low, most] = span(r, n);
        return [r.ints(n, -high, r.pick([high, 1])), part(r, n), r.pick([1, 2, low + 1].filter(value => value <= most + 1)), most + 1];
    } },
    'count-good-integers-in-a-range': { make: (r, n) => {
        const high = r.pick([10 + 9 * n, 5000, 1e15]);
        const [low, end] = r.ints(2, 10, high).sort((a, b) => a - b);
        return [low, n < 20 ? Math.min(end, low + 50000) : end, r.int(0, 9)];
    } },
    'maximum-total-value': { make: (r, n) => {
        const high = r.pick([10, 100, 1e9]);
        return [r.ints(n, 1, high), r.ints(n, 1, r.pick([3, high])), r.int(1, r.pick([3, 3 * n, n > 20 ? 1e9 : 1000]))];
    } },
    'count-distinct-ways-to-form-target-from-two-strings': { most: 60, make: (r, n) => {
        const letters = r.pick(['a', 'ab', 'abc']);
        const target = r.text(Math.min(part(r, n), n > 12 ? 20 : 6), letters);
        const mix = text => [...text].map(letter => r.chance(0.7) ? letter : r.pick(letters)).join('') + r.text(r.int(0, n > 12 ? 30 : 3), letters);
        return [mix(target), mix(target), target];
    } },
    'divisible-game': { most: 250, make: (r, n) => [r.ints(n, 1, r.pick([6, 12, 1000, 1e6])).map(value => r.chance(0.3) ? value * 2 : value).map(value => Math.min(value, 1e6))] },
    'palindromic-subarray-sum': { make: (r, n) => {
        const values = r.many(r.pick([1, 2, 3, 10]), () => r.int(1, r.pick([5, 1e9])));
        const half = r.many(Math.ceil(n / 2), () => r.pick(values));
        const list = r.chance(0.5) ? [...half, ...[...half].reverse()].slice(0, n) : r.many(n, () => r.pick(values));
        if(r.chance(0.5)) list[r.int(0, n - 1)] = r.pick(values);
        return [list];
    } },
    'maximum-consistent-columns-in-a-grid': { most: 60, make: (r, n) => {
        const high = r.pick([3, 20, 1e5]);
        return [r.grid(r.int(1, r.pick([1, 3, n])), part(r, n), () => r.int(-high, high)), r.int(0, Math.min(1e5, 2 * high))];
    } },
    'minimum-adjacent-swaps-to-partition-array': { make: (r, n) => {
        const high = r.pick([5, 100, 1e9]);
        return [r.ints(n, 1, high), ...r.distinct(2, 1, high).sort((a, b) => a - b)];
    } },
    'minimum-cost-to-convert-string-iii': { most: 300, make: (r, n) => {
        const letters = r.pick(['ab', 'abc']);
        const source = r.text(n, letters);
        const target = [...source].map(letter => r.chance(0.5) ? letter : r.pick(letters)).join('');
        const rules = r.many(r.int(1, n > 12 ? 60 : 5), () => {
            const start = r.int(0, n - 1);
            const size = Math.min(n - start, r.int(1, 5));
            const keep = r.int(0, size - 1);
            return [[...source.slice(start, start + size)].map((letter, i) => i !== keep && r.chance(0.3) ? '*' : letter).join(''), target.slice(start, start + size)];
        });
        return [source, target, rules, r.ints(rules.length, 1, r.pick([5, 1000]))];
    } },
    'transform-binary-string-using-subsequence-sort': { most: 60, make: (r, n) => {
        const s = r.text(n, r.pick(['01', '0111', '0001']));
        const hidden = r.pick([0, 0.2, 0.6]);
        return [s, r.many(r.int(1, n > 12 ? n : 4), () => {
            const list = [...s];
            for(let i = 0; i < n; i++) {
                const [a, b] = span(r, n);
                if(list[a] > list[b] || r.chance(0.05)) [list[a], list[b]] = [list[b], list[a]];
            }
            return list.map(letter => r.chance(hidden) ? '?' : letter).join('');
        })];
    } },
    'minimum-number-of-string-groups-through-transformations': { most: 200, make: (r, n) => {
        const letters = r.pick(['ab', 'abc', 'abcdefgh']);
        const list = [];
        for(let i = 0; i < n; i++) {
            if(list.length === 0 || r.chance(0.5)) {
                list.push(r.text(r.int(1, r.pick([3, 8])), letters));
                continue;
            }
            const word = r.pick(list);
            const turned = [0, 1].map(side => {
                const own = [...word].filter((_, at) => at % 2 === side);
                const by = r.int(0, own.length);
                return [...own.slice(by), ...own.slice(0, by)];
            });
            list.push([...word].map((_, at) => turned[at % 2][at >> 1]).join(''));
        }
        return [list];
    } },
    'minimum-possible-maximum-waiting-time': { most: 50, make: (r, n) => [r.ints(n, 1, r.pick([3, 8, 20])), r.ints(2, 1, r.pick([20, 50, 50]))] },
    'peaks-in-array-ii': { most: 700, make: (r, n) => {
        const high = r.pick([2, 5, 1e5]);
        return [r.ints(n + 2, 0, high), r.many(part(r, n), () => r.chance(0.6) ? [1, ...r.distinct(2, 0, n + 1).sort((a, b) => a - b)] : [2, r.int(0, n + 1), r.int(0, high)])];
    } },
    'elevator-requests-ii': { most: 300, make: (r, n) => {
        const floors = r.pick([n, 3 * n, 1e9]);
        return [floors, r.int(0, floors - 1), r.distinct(part(r, n), 0, floors - 1)];
    } },
    'valid-k-unique-subarrays-i': { most: 600, make: (r, n) => {
        const k = r.int(1, r.pick([1, 2, 3]));
        const values = r.distinct(k + r.int(0, 1), 1, r.pick([6, 1e5]));
        const list = [];
        while(list.length < n + 1) {
            const value = r.pick(values);
            list.push(...Array(r.pick([1, 2, 2, 2])).fill(value));
        }
        const nums = list.slice(0, n + 1);
        return [nums, Math.min(k, nums.length), r.many(part(r, n), () => {
            const [a, b] = r.distinct(2, 0, n).sort((x, y) => x - y);
            return (b - a) % 2 === 1 || b === n ? [a, b] : [a, b + 1];
        })];
    } },
    'count-robot-groups': { most: 1000, make: (r, n) => {
        const high = r.pick([2 * n + 5, 20 * n + 5, 1e9]);
        const position = r.distinct(n, 1, high).sort((a, b) => a - b);
        const fast = r.pick([5, 100, 1e9]);
        const speed = r.ints(n, 1, fast);
        return [position, r.chance(0.4) ? speed.sort((a, b) => a - b).map(value => r.chance(0.2) ? r.int(1, fast) : value) : speed, r.int(1, r.pick([1, 3, Math.ceil(high / n)]))];
    } },
    'minimum-cost-path-with-at-most-k-turns': { most: 25, make: (r, n) => {
        const [rows, columns] = [part(r, n), part(r, n)];
        const costs = r.pick([[0, 9], [0, 1000], [0, 0, 0, 1000]]);
        return [r.grid(rows, columns, () => r.chance(0.5) ? r.pick(costs) : r.int(0, costs[costs.length - 1])), r.int(0, Math.min(rows, columns) - 1)];
    } },
    'count-shadow-pairs-i': { make: (r, n) => [numbers(r, n + 2, 1, 1e9)] },
    'count-shadow-pairs-ii': { make: (r, n) => [numbers(r, n + 2, 1, 1e9)] },
    'maximum-pulse-value-after-one-subarray-rotation': { make: (r, n) => {
        const high = r.pick([5, 100, 1e9]);
        return [r.ints(n, -high, high)];
    } },
    'lexicographically-largest-power-array': { make: (r, n) => {
        const always = r.pick([0, 0b101000000000000, 0b111111000000000]);
        return [r.many(n, () => r.int(0, r.pick([7, 32767])) | (r.chance(0.8) ? always : 0))];
    } },
    'maximum-alternating-subarray-sum-with-one-deletion': { make: (r, n) => {
        const high = r.pick([5, 100, 1e5]);
        return [r.ints(n, -high, high)];
    } },
    'count-good-strings': { make: (r, n) => [r.int(1, r.pick([14, n, 1e15]))] },
    'minimize-inversions-in-a-prefix-tree': { most: 250, make: (r, n) => {
        const list = [...new Set(r.texts(n, 1, r.pick([3, 6]), r.pick(['ab', 'abc', 'abcdefghij'])))];
        return [list, r.shuffle(range(list.length))];
    } },
    'prime-subset-selection-ii': { most: 500, make: (r, n) => [r.int(1, r.pick([40, 2 * n])), r.int(1, r.pick([60, 1000]))] },
    'count-frequency-staircase-subarrays-ii': { most: 1200, make: (r, n) => {
        const list = [];
        const values = r.distinct(r.pick([4, 8, 30]), 1, r.pick([40, 1e5]));
        while(list.length < n) {
            const order = r.shuffle([...values]).slice(0, r.int(1, 6));
            const start = r.int(0, 1);
            order.forEach((value, i) => list.push(...Array(i + 1 + (r.chance(0.1) ? start : 0)).fill(value)));
        }
        return [list.slice(0, n)];
    } },
    'minimum-operations-to-make-mountain-array-i': { most: 80, make: (r, n) => [r.ints(n + (r.chance(0.9) ? 2 : 0), 1, r.pick([4, 10, 1000]))] },
    'earliest-signal-activation-times': { most: 700, make: (r, n) => {
        const count = n + 1;
        const list = r.edges(count, r.int(n, 4 * n), { tree: true }).map(([a, b]) => r.chance(0.8) ? [Math.min(a, b), Math.max(a, b)] : [a, b]);
        const incoming = Array(count).fill(0);
        for(const [, b] of list) incoming[b]++;
        const high = r.pick([5, 100, 1e9]);
        return [count, list.map(edge => [...edge, r.int(1, high)]), incoming.map(value => Math.min(n, r.int(1, Math.max(1, r.chance(0.1) ? value + 1 : Math.min(value, r.pick([1, 2, 4]))))))];
    } },
    'minimum-cost-to-delete-array': { make: (r, n) => {
        const high = r.pick([5, 100, 1e9]);
        return [r.ints(n + 1, -r.pick([high, 1]), high)];
    } },
    'weighted-range-sum-queries': { most: 700, make: (r, n) => [numbers(r, n, 1, 1e5), [[2, ...span(r, n)], ...r.many(part(r, n), () => r.chance(0.4) ? [1, r.int(0, n - 1), r.int(1, 1e5)] : [2, ...span(r, n)])]] },
    'sum-of-subarray-extremum-ratios-iv': { most: 1500, make: (r, n) => [r.distinct(n, 1, r.pick([n + 2, 10 * n, 1e5]))] },
    'number-of-subarrays-with-bitwise-and-equal-to-gcd-ii': { method: 'countSubarrays(int[] nums, int[][] queries) long[]', most: 700, make: (r, n) => {
        const nums = nested(r, n);
        return [nums, r.many(part(r, n), () => span(r, n))];
    } },

    // One published solution, and our simple one in pairs/
    'alternating-groups-iii': { most: 700, make: (r, n) => {
        const size = n + 3;
        const flip = r.pick([0.05, 0.3, 0.5]);
        const colors = range(size).map(i => r.chance(flip) ? 1 - i % 2 : i % 2);
        return [colors, [[1, 3], ...r.many(part(r, n), () => r.chance(0.6) ? [1, r.int(3, r.pick([Math.min(5, size - 1), size - 1]))] : [2, r.int(0, size - 1), r.int(0, 1)])]];
    } },
    'maximum-area-rectangle-with-point-constraints-ii': { make: (r, n) => {
        const high = r.pick([2, 3, 6, Math.ceil(Math.sqrt(2 * n)) + 2]);
        const scale = r.pick([1, 1000]);
        const list = points(r, 2 * n, 0, high).map(point => point.map(value => value * scale));
        return [list.map(([x]) => x), list.map(([, y]) => y)];
    } },
    'permutations-iv': { most: 100, make: (r, n) => {
        const half = range(Math.floor(n / 2), 1).reduce((a, b) => Math.min(1e15, a * b), 1);
        return [n, r.int(1, Math.min(1e15, Math.ceil(half * half * r.pick([0.5, 2, 2, 3]))))];
    } },
    'merge-operations-for-minimum-travel-time': { most: 49, make: (r, n) => {
        const length = r.int(n, r.pick([3 * n, 1e5]));
        const count = n + 1;
        return [length, count, r.int(0, Math.min(count - 2, 10)), [0, ...r.distinct(count - 2, 1, length - 1).sort((a, b) => a - b), length], r.ints(count, 1, n > 9 ? 2 : r.pick([3, 10]))];
    } },
    'maximum-subarray-sum-after-at-most-k-swaps': { most: 250, make: (r, n) => {
        const high = r.pick([5, 100, 1e5]);
        return [r.ints(n, -high, high), r.int(0, r.pick([1, 2, n].filter(value => value <= n)))];
    } },

    // Plain ones where random values nearly always give the same answer
    'find-kth-bit-in-nth-binary-string': { most: 20, make: (r, n) => [n, r.int(1, 2 ** n - 1)] },
    'difference-of-number-of-distinct-values-on-diagonals': { repair: html => html.replace(/Output: (?=\[)/g, ''), most: 50, make: (r, n) => {
        const high = r.pick([2, 5, 50]);
        return [r.grid(part(r, n), part(r, n), () => r.int(1, high))];
    } },
    'separate-squares-ii': { most: 500, make: (r, n) => {
        const high = r.pick([5, 50, 1e5]);
        return [r.many(n, () => [r.int(0, high), r.int(0, high), r.int(1, Math.ceil(high / r.pick([1, 5])))])];
    } },
    'count-cells-in-overlapping-horizontal-and-vertical-substrings': { most: 40, make: (r, n) => {
        const grid = r.grid(part(r, n), part(r, n), () => r.pick(r.chance(0.8) ? 'a' : 'ab'));
        const [lines, columns] = [grid.flat().join(''), grid[0].map((_, i) => grid.map(row => row[i])).flat().join('')];
        const text = r.chance(0.5) ? lines : columns;
        const start = r.int(0, text.length - 1);
        return [grid, text.slice(start, start + r.int(1, r.pick([2, 3, 6])))];
    } },
    'partition-array-into-two-equal-product-subsets': { most: 12, make: (r, n) => {
        const sets = [[1, 6, 2, 3], [2, 6, 3, 4], [4, 6, 3, 8], [1, 2, 3, 4, 6], [2, 3, 4, 6, 8, 9, 12, 18], [5, 10, 20, 40, 2, 4]];
        const list = r.chance(0.7) ? r.shuffle([...r.pick(sets)]) : r.distinct(Math.max(3, n), 1, r.pick([12, 100]));
        const product = list.reduce((a, b) => a * b, 1);
        const root = Math.round(Math.sqrt(product));
        const half = list.slice(0, r.int(1, list.length - 1)).reduce((a, b) => a * b, 1);
        const target = r.chance(0.7) && root * root === product ? root : half;
        return target <= 1e15 ? [list, target] : null;
    } },
    'maximum-k-to-sort-a-permutation': { make: (r, n) => {
        // Only numbers that share some bits change their places
        const list = range(n);
        const bits = r.pick([0, 1, 2, 3, 4, 6, 8]);
        const places = r.shuffle(list.filter(value => (value & bits) === bits));
        const sorted = [...places].sort((a, b) => a - b);
        const result = [...list];
        places.forEach((value, i) => { result[sorted[i]] = value; });
        return [result];
    } },
    'minimum-operations-to-equalize-array': { most: 100, make: (r, n) => [r.chance(0.5) ? Array(n).fill(r.int(1, 1e5)) : r.ints(n, 1, r.pick([2, 1e5]))] },
    'longest-fibonacci-subarray': { make: (r, n) => {
        const list = [];
        while(list.length < n + 2) {
            const run = r.ints(2, 1, r.pick([2, 100]));
            for(let i = r.int(0, r.pick([1, 5, 25])); i > 0; i--) run.push(run.at(-1) + run.at(-2));
            list.push(...run);
        }
        return [list.slice(0, n + 2)];
    } },
    'minimum-subarray-length-with-distinct-sum-at-least-k': { make: (r, n) => {
        const nums = numbers(r, n, 1, 1e5);
        const total = [...new Set(nums)].reduce((a, b) => a + b, 0);
        return [nums, r.int(1, Math.min(1e9, Math.ceil(total * r.pick([0.3, 1, 1.1]))))];
    } },
    'vowel-consonant-score': { most: 100, make: (r, n) => {
        const letters = r.pick(['aeiou', 'aeiouaeioub', 'aeiouaeiouaeiouaeiou x1', 'aeioubc 5']);
        return [r.pick('aeiouxyz') + r.text(n - 1, letters)].map(text => text.replace(/ $/, '7'));
    } },
    'find-the-smallest-balanced-index': { make: (r, n) => {
        const right = r.many(r.int(0, Math.min(n, 6)), () => r.pick([1, 1, 2, 3, 5]));
        const left = r.ints(n, 1, r.pick([1, 3, 100]));
        const wanted = right.reduce((a, b) => a * b, 1);
        let sum = 0;
        const start = [];
        for(const value of left) {
            if(sum + value > wanted && r.chance(0.8)) break;
            start.push(value);
            sum += value;
        }
        if(wanted > sum && r.chance(0.8)) start.push(wanted - sum);
        return [[...start, r.int(1, 9), ...right]];
    } },
    'minimum-cost-to-equalize-arrays-using-swaps': { make: (r, n) => {
        const half = numbers(r, n + 1, 1, 80000);
        const all = r.shuffle([...half, ...half]);
        if(r.chance(0.2)) all[0] = r.int(1, 80000);
        return [all.slice(0, n + 1), all.slice(n + 1)];
    } },
    'traffic-signal-color': { fewAnswers: true, make: (r, n) => [r.pick([0, 30, r.int(1, 29), r.int(31, 90), 90, 91, r.int(91, 1000), r.int(31, 90)]) + 0 * n] },
    'count-valid-word-occurrences': { most: 400, make: (r, n) => {
        const list = r.texts(r.int(1, 4), 1, 2, 'ab');
        const text = r.many(n, () => r.pick(list) + r.pick([' ', ' ', '-', '--', '- '])).join('');
        const chunks = [];
        for(let i = 0; i < text.length;) {
            const size = r.int(1, 8);
            chunks.push(text.slice(i, i + size));
            i += size;
        }
        return [chunks, [...list, ...r.many(r.int(1, 5), () => `${r.pick(list)}-${r.pick(list)}`)]];
    } },
    'smallest-unique-subarray': { most: 1000, make: (r, n) => {
        const block = r.ints(r.int(1, Math.ceil(n / r.pick([2, 4, 10]))), 1, r.pick([2, 5, 1e5]));
        return [range(n).map(i => block[i % block.length])];
    } },
    'minimum-lights-to-illuminate-a-road': { make: (r, n) => {
        const share = r.pick([0.05, 0.2, 0.5]);
        const high = Math.min(n, r.pick([1, 3, n]));
        return [r.many(n, () => r.chance(share) ? r.int(1, high) : 0)];
    } },
    'check-ascii-palindromic': { most: 100, make: (r, n) => {
        // Only f, n and v stay the same when their bits are turned around
        const text = r.text(n, r.chance(0.8) ? 'fv' : 'afvn');
        return [r.chance(0.7) ? palindrome(r, n, r.pick(['f', 'fnv'])) : text];
    } },
    'count-values-with-equally-spaced-occurrences-i': { most: 100, make: (r, n) => [spaced(r, Math.min(100, n + 2), 100)] },
    'count-values-with-equally-spaced-occurrences-ii': { make: (r, n) => [spaced(r, n + 2, 1e9)] },
    'count-valid-suffix-sorts-i': { make: (r, n) => {
        const target = numbers(r, n, 1, 1e5).sort((a, b) => b - a);
        // Sorting from the right index on gives the target when all before it are in place
        const start = r.int(0, n - 1);
        return [[...target.slice(0, start), ...r.shuffle(target.slice(start))], r.chance(0.9) ? target : numbers(r, n, 1, 1e5)];
    } },
    'maximum-reachable-level': { method: 'maxLevel(int x, int fastRate, int slowRate, int t) int', make: r => {
        const [fast, slow] = r.ints(2, 1, r.pick([5, 20, 100])).sort((a, b) => a - b);
        return [r.int(1, r.pick([60, 75, 100])), fast, slow, r.int(1, r.pick([50, 1000]))];
    } },
    'permutation-difference-between-two-strings-ii': { method: 'findPermutationDifference(string s, string t) long', make: (r, n) => {
        const text = r.text(n, small(r));
        return [text, r.shuffle([...text]).join('')];
    } },
    'number-of-subarrays-with-bitwise-and-equal-to-gcd-i': { method: 'countSubarrays(int[] nums) long', make: (r, n) => [nested(r, n)] },

    // Those that LeetCode sells
    'remove-9': { make: (r, n) => [r.int(1, r.pick([n * 5, 1e5, 8e8]))] },
    'depth-of-bst-given-insertion-order': { enough: 2, make: (r, n) => {
        const list = range(n, 1);
        const moves = r.pick([0, 3, n]);
        if(moves === n) return [r.shuffle(list)];
        if(r.chance(0.5)) list.reverse();
        for(let i = 0; i < moves; i++) list.splice(r.int(0, n - 1), 0, list.splice(r.int(0, n - 1), 1)[0]);
        return [list];
    } },
    'count-subarrays-with-more-ones-than-zeros': { method: 'subarraysWithMoreZerosThanOnes(int[] nums) int', make: (r, n) => {
        const share = r.pick([0.3, 0.5, 0.7]);
        return [r.many(n, () => r.chance(share) ? 1 : 0)];
    } },
    'maximum-increasing-triplet-value': { enough: 2, make: (r, n) => {
        const nums = numbers(r, n, 1, 1e9);
        const [a, b, c] = r.rising(3, 1, r.pick([10, 1e9]));
        const places = r.ints(3, 0, n).sort((x, y) => x - y);
        nums.splice(places[2], 0, c);
        nums.splice(places[1], 0, b);
        nums.splice(places[0], 0, a);
        return [nums];
    } },
    'minimum-operations-to-make-subarray-elements-equal': { enough: 2, make: (r, n) => {
        const high = r.pick([5, 100, 1e6]);
        return [r.ints(n + 1, -high, high), r.int(2, n + 1)];
    } },
    'minimum-threshold-for-inversion-pairs-count': { make: (r, n) => {
        const most = Math.max(1, n * (n - 1) / 2);
        return [numbers(r, n, 1, 1e9), r.int(1, Math.ceil(most * r.pick([0.1, 0.5, 1])))];
    } },
    'range-xor-queries-with-subarray-reversals': { most: 700, make: (r, n) => {
        const nums = numbers(r, n, 0, 1e9);
        return [nums, [...r.many(part(r, n), () => {
            const kind = r.int(1, 3);
            return kind === 1 ? [1, r.int(0, n - 1), r.int(0, 1e9)] : [kind, ...span(r, n)];
        }), [2, ...span(r, n)]]];
    } },
    'minimum-cost-path-with-alternating-directions-i': { fewAnswers: true, make: r => r.pick([[1, 1], [2, 1], [1, 2], [r.int(1, 3), r.int(1, 3)], [r.int(1, 1e6), r.int(1, 1e6)], [1, r.int(3, 1e6)]]) },
    'maximum-transactions-without-negative-balance': { enough: 2, make: (r, n) => {
        const high = r.pick([5, 100, 1e9]);
        return [r.ints(n, -high, r.pick([high, Math.ceil(high / 3)]))];
    } },
    'maximum-total-sum-with-threshold-constraints': { enough: 2, make: (r, n) => {
        const high = r.pick([1, 3, n].filter(value => value <= n));
        return [numbers(r, n, 1, 1e9), range(n).map(i => r.chance(0.7) ? r.int(1, i + 1) : r.int(1, high))];
    } },
    'power-update-after-k-th-largest-insertion-ii': { most: 700, make: (r, n) => [numbers(r, n, 1, 1e9), r.int(1, 1e9), range(part(r, n)).map(i => [r.int(1, r.pick([10, 1e9])), r.int(1, n + i + 1)])] },
    'once-twice': { make: (r, n) => {
        const high = r.pick([n, 100 * n, 2147483647]);
        const values = r.distinct(Math.ceil(n / 3) + 1, -high, high);
        return [r.shuffle(values.flatMap((value, i) => Array(i < 2 ? i + 1 : 3).fill(value)))];
    } },
    'subarrays-with-xor-at-least-k': { make: (r, n) => {
        const high = r.pick([3, 15, 1000, 1e9]);
        return [r.ints(n, 0, high), r.int(0, high)];
    } },
    'determine-if-a-simple-graph-exists': { make: (r, n) => {
        // Those of a graph, maybe with a change
        const degrees = Array(n).fill(0);
        const share = r.pick([0.2, 0.5, 0.9]);
        const lead = r.int(0, n);
        for(let a = 0; a < n; a++) for(let b = 0; b < a; b++) if(b < lead && r.chance(share)) {
            degrees[a]++;
            degrees[b]++;
        }
        for(let i = r.pick([0, 0, 1, 2]); i > 0; i--) {
            const [a, b] = [r.int(0, n - 1), r.int(0, n - 1)];
            if(degrees[a] > 0 && degrees[b] < n - 1) {
                degrees[a]--;
                degrees[b]++;
            }
        }
        return [r.shuffle(degrees)];
    } },
    'lexicographically-smallest-string-after-reverse-ii': { make: (r, n) => {
        const text = r.text(n, small(r));
        return [r.chance(0.4) ? [...text].sort().join('').slice(0, r.int(0, n)) + text.slice(0, r.int(1, n)) : text];
    } },
    'number-of-ways-to-paint-sheets': { make: (r, n) => {
        const sheets = r.int(2, r.pick([n + 2, 20, n > 12 ? 1e9 : 50]));
        return [sheets, r.ints(n + 1, 1, Math.min(1e9, sheets * r.pick([1, 2])))];
    } },
    'number-of-zigzag-arrays-iii': { most: 60, make: (r, n) => {
        const low = r.int(1, r.pick([5, 1e8]));
        return [n + 2, low, low + r.int(1, r.pick(n > 12 ? [5, 100, 9e8] : [2, 5, 40, 9e8]))];
    } },
    'minimum-partition-score-ii': { most: 300, make: (r, n) => [numbers(r, n, 1, 1000), part(r, n)] },
    'minimum-operations-to-make-array-modulo-alternating-ii': { make: (r, n) => {
        // Large enough that nobody has to go below 0
        const k = r.int(2, r.pick([3, 10, 60, n > 12 ? 20000 : 30]));
        return [r.ints(n, k, k * r.pick([2, 10, 1000])), k];
    } },
    'subtree-inversion-sum-ii': { most: 300, make: (r, n) => {
        const high = r.pick([5, 100, 40000]);
        return [treeEdges(r, n + 1), r.ints(n + 1, -high, high), r.int(1, r.pick([2, 4, 50]))];
    } },
    'finish-time-of-tasks-ii': { make: (r, n) => {
        // It grows with the depth, so that long paths don't fit into 64 bits
        const reach = n > 25 ? n : r.pick([1, 3, n]);
        const list = parents(r, n, reach);
        const names = r.shuffle(range(n));
        return [n, range(n - 1, 1).map(i => r.shuffle([names[i], names[list[i]]])), r.ints(n, 1, r.pick([5, 100, 1e5]))];
    } },
    'valid-subarrays-with-matching-sum-digits-ii': { make: (r, n) => [r.many(n, () => r.pick([r.int(1, 9), r.int(1, 30), r.int(1, 1000), r.chance(0.2) ? 1e9 : 10])), r.int(1, 9)] },
    'distinct-gate-paths-to-lca': { most: 400, make: (r, n) => {
        const count = n + 1;
        const zero = r.pick([0, 0.3]);
        return [count, parentTree(r, count), r.grid(count, 3, () => r.chance(zero) ? 0 : r.int(0, r.pick([2, 10]))), r.many(part(r, n), () => [r.int(0, n), r.int(0, 1), r.int(0, n), r.int(0, 1)])];
    } },
    'create-grid-with-exactly-k-paths-ii': { make: r => [r.int(1, r.pick([10, 100, 1000, 1000]))] },
    'minimum-operations-to-make-array-equal-iii': { most: 1000, make: (r, n) => {
        const values = r.pick([[1, 2, 3, 6], [2, 4, 8, 12], [1, 6, 5, 10], [3, 5, 7, 9], range(n > 12 ? 1000 : 12, 1), [1e9, 5e8, 7, 14, 21]]);
        const favorite = r.pick(values);
        return [r.many(n, () => r.chance(0.4) ? favorite : r.pick(values))];
    } },
    'total-sum-of-interaction-cost-in-tree-groups-ii': { make: (r, n) => [n, treeEdges(r, n), r.ints(n, 1, r.pick([1, 3, n].filter(value => value <= n)))] },
    'elevator-requests-iv': { most: 200, make: (r, n) => {
        const floors = r.pick([n + 1, 4 * n, 1e9]);
        return [floors, r.int(0, floors - 1), r.many(n, () => [r.int(0, floors * r.pick([0, 1, 1, 3]) > 1e9 ? 1e9 : floors), r.int(0, floors - 1)])];
    } },
    'valid-k-unique-subarrays-ii': { most: 500, make: (r, n) => {
        const k = r.int(1, r.pick([1, 2, 3]));
        const values = r.distinct(k + r.int(0, 1), 1, r.pick([6, 1e5]));
        const list = [];
        while(list.length < n + 1) list.push(...Array(r.pick([1, 2, 2, 2, 4])).fill(r.pick(values)));
        return [list.slice(0, n + 1), Math.min(k, n + 1), ...r.distinct(2, 0, n).sort((a, b) => a - b), r.int(1, 2 * n)];
    } },
    'minimum-operations-to-make-xor-of-all-elements-zero': { most: 1500, fewAnswers: true, make: (r, n) => {
        const count = n > 10 ? n : r.int(2, 5);
        return [r.pick([() => r.ints(count, 1, r.pick([7, 15, 2000])), () => r.many(count, () => 2 ** r.int(0, r.pick([3, 10]))), () => Array(count).fill(r.int(1, 15))])()];
    } },
    'best-time-to-buy-and-sell-stock-with-cooldown-ii': { most: 400, make: (r, n) => {
        const high = r.pick([10, 100, 1e5]);
        return [r.ints(n, 1, high), r.int(0, Math.min(n - 1, r.pick([0, 1, 3, n]))), r.ints(n, 0, Math.ceil(high / r.pick([2, 10])))];
    } },
    'minimum-operations-to-stabilize-a-binary-tree': { make: (r, n) => {
        const high = r.pick([3, 20, 1e5]);
        return [r.tree(r.ints(n, -high, high))];
    } },
    'simulate-bomb-explosions-and-falling-boxes': { most: 25, make: (r, n) => {
        const cells = r.pick(['#-*', '##-*----', '#-----*', '###-----------*']);
        return [r.grid(part(r, n), part(r, n), () => r.pick(cells))];
    } },
    'minimum-operations-to-make-mountain-array-ii': { most: 80, make: (r, n) => [r.ints(n + (r.chance(0.9) ? 2 : 0), 1, r.pick([4, 10, 100, 1000]))] },
    'count-k-products-in-range': { most: 1000, make: (r, n) => {
        const [low, high] = r.ints(2, 1, r.pick([50 + n, 2500, 2500, 2e5])).sort((a, b) => a - b);
        return [r.pick([3, 3, 4, 4, 5, 6, 7, r.int(8, 100)]), low, high];
    } },
    'minimum-operations-to-achieve-at-least-k-peaks-ii': { most: 22, make: (r, n) => {
        const high = r.pick(n > 10 ? [3, 20, 1e5] : [1, 2, 3]);
        const count = n > 10 ? n : r.int(2, 5);
        return [r.ints(count, -high, high), r.int(Math.min(1, Math.floor(count / 4)), Math.floor(count / 2) + (r.chance(0.1) ? 1 : 0))];
    } },
    'maximum-score-with-switching-and-decay-penalties-ii': { most: 300, make: (r, n) => {
        const high = r.pick([10, 100, 1e5]);
        const change = r.pick([3, high, 1e9]);
        return [r.grid(n, 3, () => r.int(-high, high)), range(3).map(a => range(3).map(b => a === b ? 0 : r.int(0, change))), r.ints(3, 0, r.pick([1, 5, high]))];
    } }
};
