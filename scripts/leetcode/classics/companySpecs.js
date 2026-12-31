// More problems in the form of specs.js: those that companies often ask or a study plan has, and that auto.js can't describe.
const checkers = require('./checkers');
const { callsOf } = require('./random');

const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const sorted = ([a, b]) => a < b ? [a, b] : [b, a];
const tree = (r, n) => r.edges(n, n - 1, { tree: true }).map(sorted);

/** Numbers joined by + - * /, whose value fits into 32 bits at each step. */
function calculation(r, count, top) {
    for(;;) {
        const space = () => ' '.repeat(r.chance(0.2) ? r.int(1, 2) : 0);
        let [text, sum, term] = [String(r.int(0, top)), 0, 0];
        term = Number(text);
        let isGood = true;
        for(let i = 1; i < count; i++) {
            const sign = r.pick('+-*/');
            const value = sign === '/' ? r.int(1, 20) : sign === '*' ? r.int(0, 12) : r.int(0, top);
            text += `${space()}${sign}${space()}${value}`;
            if(sign === '*') term *= value;
            else if(sign === '/') term = Math.trunc(term / value);
            else [sum, term] = [sum + term, sign === '+' ? value : -value];
            isGood &&= Math.abs(term) < 2 ** 31 && Math.abs(sum) < 2 ** 31;
        }
        if(isGood && Math.abs(sum + term) < 2 ** 31) return text;
    }
}

/** Rates between currencies that don't contradict each other, because each currency has only one way to another. */
const rates = (r, names) => {
    const pairs = [];
    const values = [];
    names.slice(1).forEach((name, i) => {
        pairs.push(r.chance(0.5) ? [names[r.int(Math.max(0, i - 2), i)], name] : [name, names[r.int(Math.max(0, i - 2), i)]]);
        values.push(r.int(10, 100) / 10);
    });
    return [pairs, values];
};

const encoded = r => {
    const [x, y] = [String(r.int(1, 10 ** r.int(1, 7) - 1)), String(r.int(1, 10 ** r.int(1, 6) - 1))];
    return Number(`${x}${y}${x.length}`);
};

module.exports = [
    { slug: 'basic-calculator-ii', method: 'calculate(string s) int', tests: r => [['0'], ['2147483647'], ['1-1+1'], ['14-3/2'], ['100000000/1/2/3/4/5/6/7/8/9/10'], ['0-7/2'], ['2*3*4 - 5*6'], ...[[4, 99], [8, 50], [20, 1000], [100, 9999], [1000, 99999], [20000, 5000]].flatMap(([count, top]) => [calculation(r, count, top), calculation(r, count, top)]).map(text => [text])] },
    { slug: 'remove-invalid-parentheses', method: 'removeInvalidParentheses(string s) string[]~', checker: checkers.unordered, tests: r => [['('], ['a'], ['()'], ['(('], ['x('], ['))a(('], ['((((((((((a'], ['()())()(())'], ...[6, 8, 10, 12, 14, 16, 20, 25].map(n => [r.text(n, n > 16 ? '()abcdef' : '()()a')])] },
    { slug: 'minimum-time-to-collect-all-apples-in-a-tree', method: 'minTime(int n, int[][] edges, bool[]~ hasApple) int', tests: r => [[1, [], [true]], [1, [], [false]], [2, [[0, 1]], [false, true]], [2, [[0, 1]], [true, false]], ...[[5, 0.5], [10, 0.2], [30, 0.3], [100, 0.05], [1000, 0.02], [5000, 0.3], [20000, 0.001], [20000, 0.5]].map(([n, share]) => [n, tree(r, n), r.many(n, () => r.chance(share))])] },
    { slug: 'minimum-remove-to-make-valid-parentheses', method: 'minRemoveToMakeValid(string s) string', checker: checkers.validParentheses, tests: r => [['a'], ['('], [')('], ['()'], ['((((a'], ['a))))'], ['(a(b(c)d)'], ...[8, 15, 40, 200, 1000, 10000, 100000].flatMap(n => [[r.text(n, '()abc')], [r.text(n, '(()ab')]])] },
    // Rows that start or end with a space would lose it
    { slug: 'regions-cut-by-slashes', method: 'regionsBySlashes(string[] grid) int', samples: [[['/\\', '\\/']], [['/\\', '//']]], tests: r => [[['/']], [['\\']], [['//', '//']], [['\\/', '/\\']], ...[3, 4, 5, 8, 12, 20, 30, 30].flatMap(n => ['/\\', '/\\ ', '/\\  '].map(letters => [r.grid(n, n, (i, j) => r.pick(j % (n - 1) === 0 ? '/\\' : letters)).map(row => row.join(''))]))] },
    { slug: 'alphabet-board-path', method: 'alphabetBoardPath(string target) string', checker: checkers.boardPath, tests: r => [['a'], ['z'], ['zz'], ['zaz'], ['az'], ['uzvz'], ['zdz'], ...[3, 6, 10, 20, 50, 100, 100].flatMap(n => [[r.text(n)], [r.text(n, 'zuvyae')]])] },
    { slug: 'insert-delete-getrandom-o1-duplicates-allowed', className: 'RandomizedCollection', init: '', calls: ['insert(int val) bool', 'remove(int val) bool', 'getRandom() int'], checker: checkers.randomizedCollection, tests: r => [
        [['remove 0', 'insert 0', 'insert 0', 'getRandom', 'remove 0', 'remove 0', 'remove 0', 'insert 0']], [['insert 1', 'insert 1', 'insert 2', ...range(900).map(() => 'getRandom'), 'remove 1', ...range(600).map(() => 'getRandom')]],
        [['insert 4', 'insert 3', 'insert 4', 'insert 2', 'insert 4', 'remove 4', 'remove 3', 'remove 4', 'remove 4', 'getRandom']],
        ...[[30, 3], [100, 5], [400, 8], [1000, 40], [4000, 500], [8000, 20], [8000, 1000000]].map(([count, top]) => {
            const items = [];
            return [callsOf(r, count, [[3, () => {
                items.push(r.int(-top, top));
                return `insert ${items.at(-1)}`;
            }], [2, () => {
                if(items.length === 0 || r.chance(0.2)) {
                    const value = r.int(-top, top);
                    if(items.includes(value)) items.splice(items.indexOf(value), 1);
                    return `remove ${value}`;
                }
                return `remove ${items.splice(r.int(0, items.length - 1), 1)[0]}`;
            }], [2, () => items.length > 0 ? 'getRandom' : null]])];
        })
    ] },
    { slug: 'maximize-score-after-n-operations', method: 'maxScore(int[] nums) int', tests: r => [[[1000000, 1000000]], [[7, 7, 7, 7]], [[1, 1, 1, 1, 1, 1]], ...[1, 2, 3, 4, 5, 6, 7, 7].flatMap(n => [[r.ints(2 * n, 1, 60)], [r.many(2 * n, () => r.pick([12, 30, 5040, 720]) * r.int(1, 190))]])] },
    { slug: 'shuffle-an-array', className: 'Solution', init: 'int[] nums', calls: ['reset() int[]', 'shuffle() int[]'], checker: checkers.shuffled, tests: r => [
        [[7], ['shuffle', 'reset', 'shuffle']], [[1, 2], [...range(500).map(() => 'shuffle'), 'reset']], [[3, 1, 2], [...range(900).map(() => 'shuffle'), 'reset', 'reset']],
        ...[[4, 1000], [6, 1200], [10, 1500], [20, 1500], [50, 1500]].map(([n, count]) => [r.distinct(n, -1000000, 1000000), [...r.many(count, () => r.chance(0.1) ? 'reset' : 'shuffle'), 'reset']])
    ] },
    { slug: 'path-with-maximum-probability', method: 'maxProbability(int n, int[][] edges, double[] succProb, int start, int end) double', checker: checkers.float, tests: r => [[2, [], [], 0, 1], [2, [[0, 1]], [1], 1, 0], [3, [[0, 1]], [0.5], 0, 2], [3, [[0, 1], [1, 2]], [0, 0.9], 0, 2], ...[[5, 6], [8, 12], [20, 50], [100, 300], [1000, 3000], [5000, 9000], [10000, 20000], [100, 60]].map(([n, count]) => {
        const edges = r.edges(n, count, { tree: count >= n });
        return [n, edges, edges.map(() => r.int(50, 100) / 100), ...r.distinct(2, 0, n - 1)];
    })] },
    { slug: 'minimize-maximum-component-cost', method: 'minCost(int n, int[][] edges, int k) int', tests: r => [[1, [], 1], [2, [[0, 1, 5]], 1], [2, [[0, 1, 5]], 2], [3, [[0, 1, 7], [1, 2, 7]], 1], ...[[5, 7], [10, 20], [30, 40], [100, 400], [1000, 1500], [10000, 15000]].flatMap(([n, count]) => [1, 2, Math.ceil(n / 3)].map(k => [n, r.edges(n, count, { tree: true }).map(edge => [...edge, r.int(1, 1000000)]), k]))] },
    { slug: 'decrypt-string-from-alphabet-to-integer-mapping', method: 'freqAlphabets(string s) string', tests: r => [['1'], ['10#'], ['26#'], ['12'], ['12#'], ['25#1'], ['110#2'], ...[3, 6, 10, 26, 60, 150, 330].flatMap(n => range(2).map(() => [r.many(n, () => {
        const place = r.int(1, 26);
        return place < 10 ? String(place) : `${place}#`;
    }).join('')]))] },
    { slug: 'smallest-sufficient-team', method: 'smallestSufficientTeam(string[] req_skills, string[][]~ people) int[]', checker: checkers.smallestTeam, tests: r => [[['a'], [['a']]], [['a', 'b'], [[], ['a'], ['a', 'b']]], ...[[3, 4], [4, 6], [5, 8], [6, 10], [8, 15], [8, 20], [10, 20], [10, 30], [12, 30], [12, 40]].map(([count, size]) => {
        const skills = r.distinctTexts(count, 2, 8);
        const people = r.many(size, () => r.shuffle(skills).slice(0, r.int(0, Math.min(4, count))));
        skills.forEach(skill => { if(!people.flat().includes(skill)) r.pick(people).push(skill); });
        return [skills, people];
    })] },
    { slug: 'most-common-word', method: 'mostCommonWord(string paragraph, string[] banned) string', tests: r => [['a.', []], ['a, a, a, a, b,b,b,c, c', ['a']], ['Bob', []], ['Bob. hIt, baLl', ['bob', 'hit']], ['a!b?c;d\'a', ['b']], ...[[8, 3], [12, 4], [30, 5], [60, 10], [120, 12], [180, 20]].flatMap(([count, size]) => range(2).map(() => {
        const words = r.distinctTexts(size, 1, 4);
        const chosen = r.many(count, () => r.pick(words));
        const banned = r.shuffle(words).slice(0, r.int(0, size - 2));
        // One word that isn't banned comes more often than the others
        const best = words.find(word => !banned.includes(word));
        const most = Math.max(...words.map(word => chosen.filter(other => other === word).length));
        const text = r.shuffle([...chosen.filter(word => word !== best), ...range(Math.max(1, most + 1)).map(() => best)])
            .map(word => r.chance(0.3) ? word.toUpperCase() : word).join(' ').replace(/ /g, () => r.pick([' ', ' ', ', ', '. ', '!', '? ', ';', '\'']));
        return [text.slice(0, 1000), banned];
    }))].filter(([text]) => text.length < 1000) },
    { slug: 'maximize-amount-after-two-days-of-conversions', method: 'maxAmount(string initialCurrency, string[][]~ pairs1, double[] rates1, string[][]~ pairs2, double[] rates2) double', checker: checkers.float, tests: r => [['A', [['B', 'C']], [2], [['C', 'B']], [3]], ['A', [['A', 'B']], [2], [['B', 'A']], [3]], ['A', [['B', 'A']], [4], [['A', 'B']], [8]], ...[2, 3, 4, 5, 6, 8, 10, 11, 11, 11].flatMap(n => range(2).map(() => {
        const names = r.many(n, i => `${'ABCDEFGHIJKLM'[i]}${r.text(r.int(0, 2), 'XYZ')}`);
        return [names[0], ...rates(r, r.shuffle(names)), ...rates(r, r.shuffle(names))];
    }))] },
    { slug: 'count-ways-to-group-overlapping-ranges', method: 'countWays(int[][] ranges) int', tests: r => [[[[0, 0]]], [[[0, 1], [1, 2]]], [[[0, 1], [2, 3]]], [[[0, 1000000000], [5, 6], [7, 8]]], ...[[3, 20, 5], [6, 50, 10], [10, 100, 10], [31, 100000, 10], [100, 10000, 100], [1000, 100000000, 30000], [10000, 1000000000, 60000], [20000, 1000000000, 1000]].flatMap(([n, top, length]) => range(2).map(() => [r.many(n, () => {
        const start = r.int(0, top - length);
        return [start, start + r.int(0, length)];
    })]))] },
    { slug: 'all-ancestors-of-a-node-in-a-directed-acyclic-graph', method: 'getAncestors(int n, int[][] edges) int[][]~', samples: [[8, [[0, 3], [0, 4], [1, 3], [2, 4], [2, 7], [3, 5], [3, 6], [3, 7], [4, 6]]], [5, [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]]], tests: r => [[1, []], [2, []], [2, [[1, 0]]], ...[[4, 4], [6, 8], [10, 20], [30, 40], [50, 200], [100, 150], [150, 400], [200, 2000]].map(([n, count]) => [n, r.acyclic(n, count)])] },
    { slug: 'html-entity-parser', method: 'entityParser(string text) string', tests: r => [['&'], ['&amp;gt;'], ['&amp;amp;'], ['&&gt;'], ['&gt'], ['x &gt; y &amp;&amp; x &lt; y is always false'], ['leetcode.com&frasl;problemset&frasl;all'], ['&quot;&apos;&quot;'], ...[3, 8, 20, 100, 1000, 10000].flatMap(n => range(2).map(() => [`<${r.many(n, () => r.pick(['&quot;', '&apos;', '&amp;', '&gt;', '&lt;', '&frasl;', '&', ';', 'amp;', 'lt;', '&nbsp;', ' ', r.text(r.int(1, 4))])).join('')}>`]))] },
    { slug: 'count-the-number-of-infection-sequences', method: 'numberOfSequence(int n, int[] sick) int', tests: r => [[2, [0]], [2, [1]], [3, [1]], [3, [0, 2]], [5, [2]], [6, [1, 3]], [7, [0, 6]], ...[[10, 2], [10, 5], [30, 3], [100, 10], [1000, 5], [1000, 900], [30000, 50], [100000, 3], [100000, 50000]].map(([n, count]) => [n, r.rising(count, 0, n - 1)])] },
    { slug: 'circular-permutation-in-binary-representation', method: 'circularPermutation(int n, int start) int[]~', checker: checkers.grayCircle, tests: r => [[1, 0], [1, 1], [2, 0], [3, 7], [4, 9], ...[4, 5, 6, 8, 10, 12, 14, 16].map(n => [n, r.int(0, 2 ** n - 1)])] },
    { slug: 'advantage-shuffle', method: 'advantageCount(int[] nums1, int[] nums2) int[]', checker: checkers.advantage, tests: r => [[[1], [2]], [[2], [1]], [[1, 1], [1, 1]], [[2, 0, 4, 1, 2], [1, 3, 0, 0, 2]], ...[[4, 9], [8, 20], [20, 10], [100, 100], [1000, 1000000000], [10000, 5000], [20000, 1000000000]].flatMap(([n, top]) => [0, 1].map(shift => [r.ints(n, 0, top), r.ints(n, 0, top).map(value => Math.min(1000000000, value + shift * Math.floor(top / 3)))]))] },
    { slug: 'sum-of-decoded-numbers', method: 'sumDecoded(long[] nums) int', tests: r => [[[111]], [[101, 111]].filter(([a]) => a !== 101), [[9991, 9992]], [[210000001]], ...[2, 3, 5, 10, 50, 300, 2000, 10000].flatMap(n => range(2).map(() => [r.many(n, () => encoded(r))]))].filter(args => args.length > 0) },
    { slug: 'minimum-area-rectangle', method: 'minAreaRect(int[][] points) int', tests: r => [[[[0, 0]]], [[[0, 0], [0, 5], [7, 0], [7, 5]]], [[[0, 0], [1, 1], [2, 2], [3, 3]]], [[[0, 0], [0, 40000], [40000, 0], [40000, 40000]]], ...[[8, 3], [12, 5], [30, 8], [60, 40], [100, 15], [200, 60], [400, 100], [500, 200], [500, 2000]].flatMap(([n, top]) => [1, 7].map(step => [[...new Set(r.many(n, () => `${step * r.int(0, top)} ${step * r.int(0, top)}`))].map(text => text.split(' ').map(Number))]))] },
    { slug: 'check-if-point-is-reachable', method: 'isReachable(int targetX, int targetY) bool', tests: r => [[1, 1], [2, 2], [3, 3], [6, 9], [4, 7], [1, 1000000000], [1000000000, 1000000000], [536870912, 536870912], [536870912, 268435456], [999999937, 999999937], ...range(8).map(() => r.ints(2, 1, 1000000000)), ...range(8).map(() => {
        const part = 2 ** r.int(1, 12);
        return [part * r.int(1, 9999), part * r.int(1, 9999)];
    })] },
    { slug: 'pythagorean-distance-nodes-in-a-tree', method: 'specialNodes(int n, int[][] edges, int x, int y, int z) int', tests: r => [...range(20).map(i => {
        const n = [4, 5, 6, 8, 12, 20, 40, 100, 1000, 20000][i % 10];
        return [n, r.edges(n, n - 1, { tree: true }), ...r.distinct(3, 0, n - 1)];
    }), [13, range(12).map(i => [i, i + 1]), 0, 7, 12], [9, [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [6, 7], [0, 8]], 3, 7, 8], [13, [...range(3).map(i => [i, i + 1]), [0, 4], ...range(3, 4).map(i => [i, i + 1]), [0, 8], ...range(4, 8).map(i => [i, i + 1])], 3, 7, 12]] },
    { slug: 'count-islands-with-total-value-divisible-by-k', method: 'countIslands(int[][] grid, int k) int', tests: r => [[[[0]], 1], [[[5]], 5], [[[5]], 3], [[[1, 0, 1]], 1], ...[[3, 3, 5, 2], [4, 6, 9, 3], [10, 10, 20, 2], [15, 20, 50, 4], [50, 50, 1000, 3], [100, 100, 1000000, 5], [1, 1000, 30, 3], [200, 150, 100, 7]].flatMap(([m, n, top, k]) => [0.4, 0.65].map(share => [r.grid(m, n, () => r.chance(share) ? r.int(1, top) : 0), k]))] },
    { slug: 'power-grid-maintenance', method: 'processQueries(int c, int[][] connections, int[][] queries) int[]', tests: r => [[1, [], [[1, 1], [2, 1], [1, 1]]], [2, [[1, 2]], [[2, 1], [1, 1], [2, 2], [1, 1]]], ...[[5, 4, 10], [10, 6, 30], [30, 20, 60], [100, 120, 200], [1000, 900, 2000], [5000, 6000, 5000], [20000, 15000, 20000]].flatMap(([c, count, asked]) => [0.3, 0.6].map(share => [c, r.edges(c, count, { from: 1 }), [...r.many(asked, () => [r.chance(share) ? 2 : 1, r.int(1, c)]), [1, r.int(1, c)]]]))] },
    { slug: 'block-placement-queries', method: 'getResults(int[][] queries) bool[]~', tests: r => [[[[2, 1, 1]]], [[[2, 1, 2]]], [[[1, 2], [2, 3, 3], [2, 3, 2]]], [[[1, 7], [2, 7, 6], [1, 2], [2, 7, 5], [2, 7, 6]]], ...[[6, 0.5], [12, 0.4], [30, 0.4], [100, 0.3], [500, 0.3], [2000, 0.2], [8000, 0.4]].flatMap(([count, share]) => range(2).map(() => {
        const top = Math.min(50000, 3 * count);
        const placed = new Set();
        const queries = r.many(count, () => {
            const x = r.int(1, top);
            if(r.chance(share) && !placed.has(x)) {
                placed.add(x);
                return [1, x];
            }
            // Often close to the widest gap
            return [2, x, r.int(1, Math.min(top, Math.ceil(2.5 * top / (placed.size + 1))))];
        });
        return [[...queries, [2, top, 1]]];
    }))] },
    { slug: 'fair-candy-swap', method: 'fairCandySwap(int[] aliceSizes, int[] bobSizes) int[]', checker: checkers.fairSwap, tests: r => [[[1, 2, 5], [2, 4]], [[2], [1, 3]], ...[[2, 3, 10], [4, 4, 20], [10, 8, 50], [50, 60, 1000], [300, 200, 5000], [1000, 1000, 100000], [10000, 9000, 100000]].flatMap(([n, m, top]) => range(2).map(() => {
        for(;;) {
            const [alice, bob] = [r.ints(n, 1, top), r.ints(m, 1, top)];
            const sum = items => items.reduce((a, b) => a + b, 0);
            // Changes one box so that a swap works
            const [a, b] = [r.pick(alice), r.pick(bob)];
            const rest = sum(alice) - 2 * a - (sum(bob) - 2 * b);
            const side = rest > 0 ? bob : alice;
            for(let left = Math.abs(rest); left > 0;) {
                const box = Math.min(left, r.int(Math.ceil(top / 2), top));
                side.push(box);
                left -= box;
            }
            if(sum(alice) !== sum(bob) && alice.length <= 10000 && bob.length <= 10000) return [r.shuffle(alice), r.shuffle(bob)];
        }
    }))] },
    { slug: 'avoid-flood-in-the-city', method: 'avoidFlood(int[] rains) int[]', checker: checkers.dryLakes, tests: r => [[[1]], [[0]], [[1, 1]], [[1, 0, 1]], [[0, 1, 1]], [[69, 0, 0, 0, 69]], [[10, 20, 20]], [[1, 0, 2, 0, 2, 1]], [[1, 2, 0, 0, 2, 1]], ...[[8, 3], [15, 5], [30, 10], [100, 30], [1000, 300], [10000, 4000], [30000, 1000000000]].flatMap(([n, lakes]) => [0.4, 0.6].map(dry => {
        // Rains on a full lake only when there was a dry day since it was filled
        const filled = new Map();
        const free = [];
        const rains = [];
        while(rains.length < n) {
            const lake = r.int(1, lakes);
            const day = rains.length;
            const use = filled.has(lake) ? free.findIndex(when => when > filled.get(lake)) : -1;
            if(r.chance(dry) || (filled.has(lake) && use === -1)) {
                free.push(day);
                rains.push(0);
            } else {
                if(filled.has(lake)) free.splice(use, 1);
                filled.set(lake, day);
                rains.push(lake);
            }
        }
        return [rains];
    }))] },
    { slug: 'minimize-result-by-adding-parentheses-to-expression', method: 'minimizeResult(string expression) string', checker: checkers.smallestProduct, tests: r => [['1+1'], ['9+9'], ['11+11'], ['999+999'], ['1+99999999'].filter(text => text.length <= 10), ...range(18).map(i => [`${r.text(1 + i % 4, '123456789')}+${r.text(1 + Math.floor(i / 4) % 5, '123456789')}`])] },
    { slug: 'mini-parser', special: 'miniParser', tests: r => [['0'], ['-3'], ['[]'], ['[[]]'], ['[[],[[]],-1]'], ['[-1000000,1000000]'], ['[[[[[5]]]]]'], [`${'['.repeat(300)}7${']'.repeat(300)}`], ...[[5, 2], [10, 3], [30, 4], [100, 6], [1000, 8], [5000, 5]].flatMap(([count, depth]) => range(2).map(() => [JSON.stringify(nested(r, count, depth))]))] }
];

/** Lists in lists, with about `count` numbers. */
function nested(r, count, depth, { top = 1000000, hasEmpty = true } = {}) {
    const root = [];
    const open = [[root, 1]];
    for(let i = 0; i < count; i++) {
        let [list, level] = r.pick(open);
        while(level < depth && r.chance(0.3)) {
            const inner = [];
            list.push(inner);
            [list, level] = [inner, level + 1];
            open.push([list, level]);
        }
        if(!hasEmpty || r.chance(0.95)) list.push(r.int(-top, top));
    }
    return root;
}
module.exports.nested = nested;
