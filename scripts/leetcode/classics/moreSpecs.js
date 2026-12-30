// More problems in the form of specs.js: `free` ones, and those that LeetCode sells, whose statements are in paid/.
const { custom } = require('./customChecker');

const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
/** Each size as often as the numbers of tests that build.js wants. */
const sizes = (list, make, times = 3) => range(times).flatMap(() => list.map(size => make(...[size].flat())));

/** Rooms in one piece, and a free cell of each. */
function room(r, rows, columns, share) {
    const grid = r.grid(rows, columns, () => 0);
    const start = [r.int(0, rows - 1), r.int(0, columns - 1)];
    const open = [start];
    let left = Math.max(1, Math.round(rows * columns * share));
    while(open.length > 0 && left > 0) {
        const [i, j] = open.splice(r.int(0, open.length - 1), 1)[0];
        if(grid[i]?.[j] !== 0) continue;
        grid[i][j] = 1;
        left--;
        open.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    return [grid, ...start];
}

/** A grid with two different free cells. cost makes the value of a free cell. */
function gridWithGoal(r, rows, columns, share, cost) {
    const grid = r.grid(rows, columns, () => r.chance(share) ? cost() : 0);
    const [a, b] = r.distinct(2, 0, rows * columns - 1).map(at => [Math.floor(at / columns), at % columns]);
    for(const [i, j] of [a, b]) grid[i][j] = cost();
    return [grid, ...a, ...b];
}

/** A pattern, and bits in which it comes at the end, and maybe before that. */
function stream(r, length, size, share) {
    const bit = () => r.chance(share) ? 1 : 0;
    const pattern = r.many(size, bit);
    const bits = [];
    // Many begin like the pattern
    while(bits.length < length) bits.push(...(r.chance(0.5) ? pattern.slice(0, r.int(1, size)) : [bit()]));
    return [[...bits.slice(0, length), ...pattern], pattern];
}

const doors = (r, n, share) => r.many(n, () => r.chance(share) ? 1 : 0);
const LETTER_WIDTHS = [2, 2, 2, 2, 2, 1, 2, 2, 1, 1, 2, 1, 3, 2, 2, 2, 2, 1, 2, 1, 2, 2, 3, 2, 2, 2];

/** Whether every value of a list comes about as often as it should. */
const evenly = custom(`
def _check(input, expected, actual):
    n, picks = int(input), json.loads(actual)
    if len(picks) != n or not all(type(pick) is int and 1 <= pick <= 10 for pick in picks):
        return False
    counts = Counter(picks)
    return all(abs(counts[value] - n / 10) <= 7 * (n * 0.09) ** 0.5 + 7 for value in range(1, 11))
`);

const free = [
    { slug: 'implement-rand10-using-rand7', special: 'rand10', checker: evenly, tests: () => [[4], [5], [10], [50], [100], [500], [1000], [2000], [5000], [10000], [20000], [20001]] },
    { slug: 'find-positive-integer-solution-for-a-given-equation', special: 'customFunction', checker: { type: 'unordered' }, tests: r => [
        [1, 1], [1, 100], [2, 1], [2, 60], [2, 97], [2, 100], [3, 2], [3, 50], [4, 77], [5, 25], [5, 50], [5, 65], [6, 64], [6, 100], [6, 50], [7, 2], [7, 28], [7, 91], [8, 36], [8, 100], [9, 72], [9, 48], ...range(4).map(() => [r.int(1, 9), r.int(1, 100)])
    ] }
];

const sold = [
    { slug: 'read-n-characters-given-read4', special: 'read4', samples: [['abc', 4], ['code', 2], ['codedex2024', 9]], tests: r => [['a', 1], ['a', 1000], ['abcd', 4], ['abcd', 5], ['abcde', 4], ['abcdefgh', 8], ['abcdefgh', 7], ['abcdefgh', 9],
        ...sizes([3, 7, 12, 50, 123, 499, 500], length => [r.text(length, 'abcXYZ019'), r.pick([r.int(1, length), r.int(1, 1000)])])] },
    { slug: 'read-n-characters-given-read4-ii-call-multiple-times', special: 'read4Again', samples: [['abc', [1, 2, 1]], ['abcdefgh', [3, 4, 5]], ['abc', [4, 1]]], tests: r => [['a', [1, 1]], ['abcd', [4, 4]], ['abcdefgh', [1, 1, 1, 1, 1, 1, 1, 1, 1]], ['abcdefgh', [5, 3]], ['abcdefg', [2, 4, 1]],
        ...sizes([5, 9, 30, 100, 317, 500], length => [r.text(length, 'abcXYZ019'), r.ints(r.int(1, 10), 1, r.pick([5, Math.ceil(length / 4), 500].filter(high => high <= 500)))])] },
    { slug: 'robot-room-cleaner', special: 'robotRoom', samples: [[[[1, 1, 0], [0, 1, 1], [1, 0, 1]], 0, 0], [[[1]], 0, 0]], tests: r => [
        [[[1, 1]], 0, 1], [[[1], [1], [1]], 1, 0], [[[1, 1], [1, 1]], 1, 1], [[[1, 1, 1, 1, 1, 0, 1, 1], [1, 1, 1, 1, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1, 1, 1], [0, 0, 0, 1, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1, 1, 1]], 1, 3],
        ...sizes([[3, 3], [4, 7], [8, 5], [15, 15], [20, 30], [40, 40], [25, 60]], (rows, columns) => room(r, rows, columns, r.pick([0.4, 0.6, 0.9])))
    ] },
    { slug: 'number-of-ships-in-a-rectangle', special: 'hiddenShips', samples: [[[[1, 2], [3, 3], [5, 1]], [4, 4], [0, 0]], [[[2, 2]], [1, 1], [0, 0]]], tests: r => [
        [[], [1000, 1000], [0, 0]], [[[0, 0]], [1, 0], [0, 0]], [[[7, 0]], [1000, 0], [0, 0]], [range(10).map(i => [i, i]), [1000, 1000], [0, 0]], [range(10).map(i => [500, 495 + i]), [1000, 1000], [0, 0]],
        ...sizes([5, 30, 200, 1000], high => {
            const [x, y] = [r.sorted(2, 0, high), r.sorted(2, 0, high)];
            if(x[0] === x[1]) x[1] = ++x[1];
            const inside = r.distinct(r.int(0, Math.min(10, (x[1] - x[0] + 1) * (y[1] - y[0] + 1))), 0, (x[1] - x[0] + 1) * (y[1] - y[0] + 1) - 1).map(at => [x[0] + at % (x[1] - x[0] + 1), y[0] + Math.floor(at / (x[1] - x[0] + 1))]);
            const outside = r.many(3, () => [r.int(0, 1000), y[1] + r.int(1, 5)]).filter(([, b]) => b <= 1000);
            const all = [...new Map([...inside, ...outside].map(ship => [ship.join(), ship])).values()];
            return [r.shuffle(all), [Math.min(1000, x[1]), y[1]], [Math.min(999, x[0]), y[0]]];
        }, 6)
    ] },
    { slug: 'leftmost-column-with-at-least-a-one', special: 'binaryMatrix', samples: [[[[0, 0, 1], [0, 1, 1], [0, 0, 0]]], [[[0, 0], [0, 0]]]], tests: r => [
        [[[0]]], [[[1]]], [[[1, 1], [0, 0]]], [[[0, 0, 0, 1]]], [[[0], [0], [1]]], [r.grid(100, 100, () => 1)], [r.grid(100, 100, () => 0)], [r.grid(100, 100, (i, j) => j >= 99 - i ? 1 : 0)],
        ...sizes([[2, 5], [6, 3], [10, 10], [40, 70], [100, 100], [1, 100]], (rows, columns) => {
            const from = r.int(0, columns);
            return [r.many(rows, () => r.int(from, columns)).map(first => range(columns).map(j => j >= first ? 1 : 0))];
        })
    ] },
    { slug: 'maximum-font-to-fit-a-sentence-in-a-screen', special: 'fontInfo', samples: [['code', 100, 30, [5, 9, 12, 14, 20], LETTER_WIDTHS], ['dex', 20, 10, [8, 9], LETTER_WIDTHS]], tests: r => [
        ['a', 2, 2, [1], LETTER_WIDTHS], ['a', 1, 2, [1], LETTER_WIDTHS], ['w', 30, 1000, range(20, 1), LETTER_WIDTHS], ['hello', 10000000, 10, range(20, 1), LETTER_WIDTHS],
        ...sizes([[3, 5], [10, 20], [100, 100], [1000, 1000], [20000, 200]], (length, count) => {
            const text = r.text(length);
            const widths = r.pick([LETTER_WIDTHS, r.ints(26, 1, 5)]);
            const fonts = r.rising(count, 1, count * r.pick([2, 4]));
            const goal = r.pick(fonts) + r.int(-1, 1);
            const width = [...text].reduce((sum, letter) => sum + widths[letter.charCodeAt(0) - 97], 0);
            return [text, Math.min(1e7, Math.max(1, width * (goal + r.pick([0, 0, 50])))), Math.min(10000, Math.max(1, 2 * goal + r.pick([0, 0, 50]))), fonts, widths];
        }, 4)
    ] },
    { slug: 'shortest-path-in-a-hidden-grid', special: 'hiddenGrid', samples: [[[[1, 1], [1, 0]], 1, 0, 0, 1], [[[1, 0], [0, 1]], 0, 0, 1, 1], [[[1, 1, 1], [1, 0, 1], [1, 0, 1]], 2, 0, 2, 2]], tests: r => [
        [[[1, 1]], 0, 0, 0, 1], [[[1], [1]], 1, 0, 0, 0], [[[1, 0, 1]], 0, 0, 0, 2],
        ...sizes([[3, 3], [5, 8], [10, 10], [20, 20], [30, 40], [60, 60], [1, 60]], (rows, columns) => gridWithGoal(r, rows, columns, r.pick([0.65, 0.75, 0.9]), () => 1))
    ] },
    { slug: 'minimum-path-cost-in-a-hidden-grid', special: 'hiddenCosts', samples: [[[[2, 3], [1, 1]], 1, 1, 0, 0], [[[5, 0], [0, 7]], 0, 0, 1, 1], [[[1, 9, 1], [1, 9, 1], [1, 1, 1]], 0, 0, 0, 2]], tests: r => [
        [[[4, 6]], 0, 0, 0, 1], [[[4], [6]], 1, 0, 0, 0], [[[1, 0, 1]], 0, 0, 0, 2],
        ...sizes([[3, 3], [5, 8], [10, 10], [20, 20], [30, 40], [50, 50], [1, 60]], (rows, columns) => gridWithGoal(r, rows, columns, r.pick([0.65, 0.75, 0.95]), () => r.int(1, r.pick([9, 100]))))
    ] },
    { slug: 'count-houses-in-a-circular-street', special: 'circularStreet', samples: [[[0, 1, 0], 5], [[1, 1, 1, 0, 1], 5]], tests: r => [[[0], 1], [[1], 1], [[1], 1000], [[0, 0], 3], [doors(r, 1000, 0.5), 1000], [doors(r, 500, 1), 1000],
        ...sizes([3, 7, 20, 100, 400, 999], n => [doors(r, n, r.pick([0, 0.5, 1])), r.pick([n, r.int(n, 1000)])])] },
    { slug: 'count-houses-in-a-circular-street-ii', special: 'circularStreet2', samples: [[[0, 1, 0], 5], [[1, 1, 1, 0, 1], 5]], tests: r => [[[1], 1], [[1], 100000], [[0, 1], 3], [[0, 0, 0, 0, 1], 6], [doors(r, 1000, 1), 100000],
        ...sizes([3, 7, 20, 300, 5000, 50000], n => {
            const list = doors(r, n, r.pick([0.1, 0.5, 1]));
            list[r.int(0, n - 1)] = 1;
            return [list, r.pick([n, r.int(n, 100000)])];
        })] },
    { slug: 'number-of-unique-categories', special: 'categories', samples: [[[1, 2, 1, 3]], [[4, 4, 4]], [[2, 1]]], tests: r => [[[1]], [[1, 1]], [range(100, 1)], [r.ints(100, 5, 5)], ...sizes([5, 10, 30, 60, 100], n => [r.ints(n, 1, r.pick([3, n, 5 * n]))], 4)] },
    { slug: 'number-of-equal-numbers-blocks', special: 'bigArray', samples: [[[4, 7, 2], [3, 4, 6]], [[5], [1000]]], tests: r => [[[1], [1]], [[1], [1000000000000000]], [[2, 1], [1, 2]], [range(50, 1), range(50, 1)],
        ...sizes([[2, 5], [5, 3], [10, 100], [30, 1000000], [60, 10000000000], [100, 1000000000000]], (count, high) => {
            let end = 0;
            return [r.distinct(count, 1, 1000), r.many(count, () => end += r.chance(0.3) ? 1 : r.int(1, r.pick([5, high])))];
        })] },
    ...['find-pattern-in-infinite-stream-i', 'find-pattern-in-infinite-stream-ii'].map((slug, i) => ({
        slug, special: 'bitStream', samples: [[[1, 1, 0, 1, 0, 0], [1, 0, 0]], [[0, 1], [0]], [[1, 1, 1, 1, 0], [1, 1, 0]]], tests: r => [
            [[1], [1]], [[0, 1], [1, 0]], [[...range(300).map(() => 0), 1], [...range(50).map(() => 0), 1]], [[1, 0], [1, 0, 1, 0, 1, 0]],
            ...sizes([[10, 3], [40, 5], [200, 12], [1000, 30], [5000, 100], [i ? 40000 : 20000, i ? 3000 : 100]], (length, size) => stream(r, length, size, r.pick([0.5, 0.1, 0.9])))
        ]
    })),
    ...[['i', 'commonSetBits', 1], ['ii', 'commonBits', 0]].map(([part, special, low]) => ({
        slug: `guess-the-number-using-bitwise-questions-${part}`, special, samples: [[21], [64], [7]], tests: r => [[low], [2], [3], [2 ** 29], [2 ** 30 - 1], [2 ** 30 - 2], [715827882], ...sizes([10, 100, 10000, 2 ** 20, 2 ** 30 - 1, 2 ** 30 - 1], high => [r.int(low, high)])]
    }))
];

module.exports = { free, sold };
