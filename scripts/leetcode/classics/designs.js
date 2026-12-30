// Classes that the datasets have no tests for, in the form of specs.js: what is called, and in an order that the statement allows.
const checkers = require('./checkers');
const { callsOf } = require('./random');

const MAX = 2147483647;
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
/** Another word for each number: a, b, ..., z, ba, bb, ... */
const word = number => (number >= 26 ? word(Math.floor(number / 26)) : '') + 'abcdefghijklmnopqrstuvwxyz'[number % 26];
const letters = (r, length, from) => r.many(length, () => r.pick([...from])).join('');

/** "left right" inside of a list, of any length. */
const span = (r, n) => r.many(2, () => r.int(0, n - 1)).sort((a, b) => a - b).join(' ');
/** The same from 1 to `top`, with an end after the start, and mostly short. */
const range2 = (r, top) => {
    const start = r.int(1, top - 1);
    return `${start} ${Math.min(top, start + r.int(1, Math.max(1, Math.floor(top / r.pick([3, 10, 50])))))}`;
};
/** The parent of each node of a tree whose root is 0. A small reach makes it deep. */
const parents = (r, n, reach) => range(n).map(i => i === 0 ? -1 : r.int(Math.max(0, i - reach), i - 1));

const LISTS = [[1, 4], [5, 20], [60, 200], [1000, 1500], [5000, 4000]]; // [length, calls]
const CALLS = [[10, 3], [60, 8], [500, 60], [4000, 1000], [5000, 1000000]]; // [calls, highest number]
const RANGES = [[10, 12], [60, 40], [400, 1000], [3000, 100000], [4000, 1000000000]];
const CALENDARS = [[8, 12], [40, 60], [200, 2000], [1000, 100000], [1000, 1000000000]];

const DESIGNS = [
    { slug: 'range-sum-query-immutable', className: 'NumArray', init: 'int[] nums', calls: ['sumRange(int left, int right) int'], tests: r => LISTS.map(([n, count]) => [r.ints(n, -100000, 100000), r.many(count, () => `sumRange ${span(r, n)}`)]) },
    { slug: 'range-sum-query-mutable', className: 'NumArray', init: 'int[] nums', calls: ['update(int index, int val) void', 'sumRange(int left, int right) int'], tests: r => LISTS.map(([n, count]) => [r.ints(n, -100, 100), callsOf(r, count, [[1, () => `update ${r.int(0, n - 1)} ${r.int(-100, 100)}`], [1, () => `sumRange ${span(r, n)}`]])]) },
    { slug: 'data-stream-as-disjoint-intervals', className: 'SummaryRanges', init: '', calls: ['addNum(int value) void', 'getIntervals() int[][]'], tests: r => [[8, 5], [30, 15], [60, 80], [90, 10000], [90, 100]].map(([count, top]) => [[...callsOf(r, count, [[4, () => `addNum ${r.int(0, top)}`], [1, () => 'getIntervals']]), 'getIntervals']]) },
    { slug: 'all-oone-data-structure', className: 'AllOne', init: '', calls: ['inc(string key) void', 'dec(string key) void', 'getMaxKey() string', 'getMinKey() string'], tests: r => [[10, 2], [40, 3], [300, 8], [3000, 60], [8000, 500]].map(([count, keys]) => {
        const counts = new Map();
        // The one with the most is only asked for when there is one, because any of several would be right
        const only = pick => {
            const best = pick(...counts.values());
            return counts.size === 0 || [...counts.values()].filter(value => value === best).length === 1;
        };
        return [callsOf(r, count, [
            [4, () => {
                const key = word(r.int(0, keys));
                counts.set(key, (counts.get(key) ?? 0) + 1);
                return `inc ${key}`;
            }],
            [2, () => {
                if(counts.size === 0) return null;
                const key = r.pick([...counts.keys()]);
                if(counts.get(key) === 1) counts.delete(key);
                else counts.set(key, counts.get(key) - 1);
                return `dec ${key}`;
            }],
            [1, () => only(Math.max) ? 'getMaxKey' : null], [1, () => only(Math.min) ? 'getMinKey' : null]
        ])];
    }) },
    { slug: 'design-circular-deque', className: 'MyCircularDeque', init: 'int k', calls: ['insertFront(int value) bool', 'insertLast(int value) bool', 'deleteFront() bool', 'deleteLast() bool', 'getFront() int', 'getRear() int', 'isEmpty() bool', 'isFull() bool'], tests: r => [[1, 15], [2, 40], [5, 200], [40, 1000], [1000, 2000]].map(([k, count]) => [k, callsOf(r, count, [[3, () => `insertFront ${r.int(0, 1000)}`], [3, () => `insertLast ${r.int(0, 1000)}`], [2, () => 'deleteFront'], [2, () => 'deleteLast'], [1, () => 'getFront'], [1, () => 'getRear'], [1, () => 'isEmpty'], [1, () => 'isFull']])]) },
    { slug: 'implement-magic-dictionary', className: 'MagicDictionary', init: '', calls: ['buildDict(string[] dictionary) void', 'search(string searchWord) bool'], tests: r => [[2, 2, 20], [8, 3, 60], [60, 4, 100], [100, 8, 100], [100, 90, 100]].map(([n, length, count]) => {
        const words = [...new Set(r.many(n, () => letters(r, r.int(1, length), 'abc')))];
        const near = text => r.chance(0.3) ? text : text.replace(/./g, (char, i) => i === text.length >> 1 ? r.pick([...'abcd']) : char);
        return [[`buildDict [${words}]`, ...r.many(count, () => `search ${r.chance(0.8) ? near(r.pick(words)) : letters(r, r.int(1, length), 'abc')}`)]];
    }) },
    { slug: 'map-sum-pairs', className: 'MapSum', init: '', calls: ['insert(string key, int val) void', 'sum(string prefix) int'], tests: r => [[8, 2, 'ab'], [20, 3, 'ab'], [50, 4, 'ab'], [50, 5, 'abc'], [50, 50, 'a']].map(([count, length, from]) => [callsOf(r, count, [[1, () => `insert ${letters(r, r.int(1, length), from)} ${r.int(1, 1000)}`], [1, () => `sum ${letters(r, r.int(1, Math.max(1, length - 1)), from)}`]])]) },
    { slug: 'design-linked-list', className: 'MyLinkedList', init: '', calls: ['get(int index) int', 'addAtHead(int val) void', 'addAtTail(int val) void', 'addAtIndex(int index, int val) void', 'deleteAtIndex(int index) void'], tests: r => [[10, 3], [50, 8], [300, 30], [1500, 200], [2000, 1000]].map(([count, top]) => [callsOf(r, count, [[2, () => `get ${r.int(0, top)}`], [2, () => `addAtHead ${r.int(0, 1000)}`], [2, () => `addAtTail ${r.int(0, 1000)}`], [2, () => `addAtIndex ${r.int(0, top)} ${r.int(0, 1000)}`], [1, () => `deleteAtIndex ${r.int(0, top)}`]])]) },
    { slug: 'range-module', className: 'RangeModule', init: '', calls: ['addRange(int left, int right) void', 'queryRange(int left, int right) bool', 'removeRange(int left, int right) void'], tests: r => RANGES.map(([count, top]) => [callsOf(r, count, [[2, () => `addRange ${range2(r, top)}`], [2, () => `queryRange ${range2(r, top)}`], [1, () => `removeRange ${range2(r, top)}`]])]) },
    { slug: 'my-calendar-i', className: 'MyCalendar', init: '', calls: ['book(int startTime, int endTime) bool'], tests: r => CALENDARS.map(([count, top]) => [r.many(count, () => `book ${range2(r, top)}`)]) },
    { slug: 'my-calendar-ii', className: 'MyCalendarTwo', init: '', calls: ['book(int startTime, int endTime) bool'], tests: r => CALENDARS.map(([count, top]) => [r.many(count, () => `book ${range2(r, top)}`)]) },
    { slug: 'my-calendar-iii', className: 'MyCalendarThree', init: '', calls: ['book(int startTime, int endTime) int'], tests: r => CALENDARS.map(([count, top]) => [r.many(Math.min(count, 400), () => `book ${range2(r, top)}`)]) },
    { slug: 'prefix-and-suffix-search', className: 'WordFilter', init: 'string[] words', calls: ['f(string pref, string suff) int'], tests: r => [[3, 2, 10], [10, 3, 60], [100, 4, 300], [1500, 5, 1500], [3000, 7, 3000]].map(([n, length, count]) => {
        const words = r.many(n, () => letters(r, r.int(1, length), 'abc'));
        return [words, r.many(count, () => {
            const [a, b] = [r.pick(words), r.chance(0.6) ? undefined : r.pick(words)];
            return `f ${a.slice(0, r.int(1, a.length))} ${(b ?? a).slice(-r.int(1, 2))}`;
        })];
    }) },
    { slug: 'exam-room', className: 'ExamRoom', init: 'int n', calls: ['seat() int', 'leave(int p) void'], tests: r => [[1, 6], [5, 20], [10, 60], [60, 300], [1000000000, 400]].map(([n, count]) => {
        const seats = [];
        const calls = [];
        while(calls.length < count) {
            if(seats.length === n || (seats.length > 0 && r.chance(0.35))) {
                const [seat] = seats.splice(r.int(0, seats.length - 1), 1);
                calls.push(`leave ${seat}`);
                continue;
            }
            // As the statement says: as far as possible from the others, and then the lowest number
            let [best, distance] = [0, seats.length > 0 ? seats[0] : n];
            seats.forEach((seat, i) => {
                const next = seats[i + 1];
                const space = next === undefined ? n - 1 - seat : Math.floor((next - seat) / 2);
                if(space > distance) [best, distance] = [next === undefined ? n - 1 : seat + space, space];
            });
            seats.push(best);
            seats.sort((a, b) => a - b);
            calls.push('seat');
        }
        return [n, calls];
    }) },
    { slug: 'rle-iterator', className: 'RLEIterator', init: 'int[] encoding', calls: ['next(int n) int'], tests: r => [[1, 5, 3], [4, 12, 5], [50, 200, 20], [400, 1000, 1000], [500, 900, 1000000000]].map(([pairs, count, top]) => [r.many(pairs, () => [r.int(0, top), r.int(0, top)]).flat(), r.many(count, () => `next ${r.int(1, Math.max(2, Math.floor(top / 2)))}`)]) },
    { slug: 'online-election', className: 'TopVotedCandidate', init: 'int[] persons, int[] times', calls: ['q(int t) int'], tests: r => [[1, 3, 5], [6, 15, 30], [60, 100, 200], [1000, 2000, 100000], [5000, 5000, 1000000000]].map(([n, count, top]) => {
        const times = r.rising(n, 0, top);
        return [r.ints(n, 0, Math.min(n - 1, 5)), times, r.many(count, () => `q ${r.chance(0.3) ? r.pick(times) : r.int(times[0], top)}`)];
    }) },
    { slug: 'stream-of-characters', className: 'StreamChecker', init: 'string[] words', calls: ['query(char letter) bool'], tests: r => [[2, 2, 20], [6, 3, 60], [50, 6, 500], [500, 10, 3000], [30, 200, 3000]].map(([n, length, count]) => [r.many(n, () => letters(r, r.int(Math.ceil(length / 2), length), 'abc')), r.many(count, () => `query ${r.pick([...'aabc'])}`)]) },
    { slug: 'online-majority-element-in-subarray', className: 'MajorityChecker', init: 'int[] arr', calls: ['query(int left, int right, int threshold) int'], tests: r => LISTS.map(([n, count]) => [r.many(n, () => r.chance(0.6) ? 7 : r.int(1, 9)), r.many(count, () => {
        const [left, right] = span(r, n).split(' ').map(Number);
        const length = right - left + 1;
        return `query ${left} ${right} ${r.int(Math.floor(length / 2) + 1, Math.min(length, Math.floor(length * 0.7) + 1))}`;
    })]) },
    { slug: 'dinner-plate-stacks', className: 'DinnerPlates', init: 'int capacity', calls: ['push(int val) void', 'pop() int', 'popAtStack(int index) int'], tests: r => [[1, 15, 4], [2, 60, 8], [3, 400, 30], [10, 3000, 150], [200, 6000, 20]].map(([capacity, count, stacks]) => [capacity, callsOf(r, count, [[5, () => `push ${r.int(1, 20000)}`], [2, () => 'pop'], [2, () => `popAtStack ${r.int(0, stacks)}`]])]) },
    { slug: 'design-skiplist', className: 'Skiplist', init: '', calls: ['search(int target) bool', 'add(int num) void', 'erase(int num) bool'], tests: r => CALLS.map(([count, top]) => [callsOf(r, count, [[2, () => `search ${r.int(0, Math.min(top, 20000))}`], [3, () => `add ${r.int(0, Math.min(top, 20000))}`], [2, () => `erase ${r.int(0, Math.min(top, 20000))}`]])]) },
    { slug: 'find-elements-in-a-contaminated-binary-tree', className: 'FindElements', init: 'TreeNode root', calls: ['find(int target) bool'], tests: r => [[1, 5], [3, 15], [12, 60], [100, 300], [1000, 1000]].map(([n, count]) => {
        // At most 20 levels: each node goes to a free place not far from the root
        const tree = [-1];
        const places = [0];
        while(places.length < n) {
            const next = 2 * r.pick(places) + r.int(1, 2);
            if(next < 2 ** 18 && !tree[next]) {
                tree[next] = -1;
                places.push(next);
            }
        }
        const items = [];
        for(let queue = [0]; queue.length > 0;) {
            const place = queue.shift();
            items.push(tree[place] ? -1 : null);
            if(tree[place]) queue.push(2 * place + 1, 2 * place + 2);
        }
        while(items.at(-1) === null) items.pop();
        return [items, r.many(count, () => `find ${r.chance(0.5) ? r.pick(places) : r.int(0, n * 3)}`)];
    }) },
    { slug: 'iterator-for-combination', className: 'CombinationIterator', init: 'string characters, int combinationLength', calls: ['next() string', 'hasNext() bool'], tests: r => [['a', 1], ['abc', 2], ['bdfhj', 3], ['abcdefgh', 4], ['abcdefghijklmno', 7]].map(([characters, length]) => {
        let left = [...Array(length).keys()].reduce((all, i) => all * (characters.length - i) / (i + 1), 1);
        return [characters, length, [...callsOf(r, Math.min(3000, Math.floor(left * 1.3)), [[3, () => left-- > 0 ? 'next' : 'hasNext'], [1, () => 'hasNext']]), 'hasNext']];
    }) },
    { slug: 'tweet-counts-per-frequency', className: 'TweetCounts', init: '', calls: ['recordTweet(string tweetName, int time) void', 'getTweetCountsPerFrequency(string freq, string tweetName, int startTime, int endTime) int[]~'], tests: r => [[15, 200, 200], [60, 5000, 5000], [500, 20000, 10000], [2000, 200000, 10000]].map(([count, top, length]) => [['recordTweet tweet1 0', 'recordTweet tweet2 0', 'recordTweet tweet3 60', ...callsOf(r, count, [[3, () => `recordTweet tweet${r.int(1, 3)} ${r.int(0, top)}`], [1, () => {
        const start = r.int(0, top);
        return `getTweetCountsPerFrequency ${r.pick(['minute', 'hour', 'day'])} tweet${r.int(1, 3)} ${start} ${start + r.int(0, length)}`;
    }]])]]) },
    { slug: 'product-of-the-last-k-numbers', className: 'ProductOfNumbers', init: '', calls: ['add(int num) void', 'getProduct(int k) int'], tests: r => [[8, 3], [40, 5], [300, 20], [3000, 100]].map(([count, top]) => {
        let [added, product] = [0, 1];
        return [callsOf(r, count, [[2, () => {
            const value = r.chance(0.1) ? 0 : r.chance(0.5) ? 1 : r.int(1, top);
            if(product * value > MAX) return null;
            product = value === 0 ? 1 : product * value;
            added++;
            return `add ${value}`;
        }], [1, () => added > 0 ? `getProduct ${r.int(1, Math.min(added, 40))}` : null]])];
    }) },
    { slug: 'apply-discount-every-n-orders', className: 'Cashier', init: 'int n, int discount, int[] products, int[] prices', calls: ['getBill(int[] product, int[] amount) double'], checker: checkers.float, tests: r => [[1, 2, 5], [3, 5, 20], [4, 40, 100], [7, 200, 200]].map(([n, products, count]) => {
        const ids = r.distinct(products, 1, 200);
        return [n, r.int(0, 100), ids, r.ints(products, 1, 1000), r.many(count, () => {
            const chosen = r.shuffle(ids).slice(0, r.int(1, Math.min(products, 20)));
            return `getBill [${chosen}] [${chosen.map(() => r.int(1, 1000))}]`;
        })];
    }) },
    { slug: 'design-a-stack-with-increment-operation', className: 'CustomStack', init: 'int maxSize', calls: ['push(int x) void', 'pop() int', 'increment(int k, int val) void'], tests: r => [[1, 15], [3, 50], [20, 300], [300, 1000], [1000, 2000]].map(([size, count]) => [size, callsOf(r, count, [[5, () => `push ${r.int(1, 1000)}`], [3, () => 'pop'], [2, () => `increment ${r.int(1, size + 1 > 1000 ? 1000 : size + 1)} ${r.int(0, 100)}`]])]) },
    { slug: 'design-underground-system', className: 'UndergroundSystem', init: '', calls: ['checkIn(int id, string stationName, int t) void', 'checkOut(int id, string stationName, int t) void', 'getAverageTime(string startStation, string endStation) double'], checker: checkers.float, tests: r => [[12, 3], [60, 4], [500, 10], [4000, 40]].map(([count, stations]) => {
        const [inside, routes] = [new Map(), []];
        let time = 1;
        const station = () => `S${r.int(1, stations)}`;
        return [callsOf(r, count, [
            [3, () => {
                const id = r.int(1, 1000);
                if(inside.has(id)) return null;
                inside.set(id, station());
                return `checkIn ${id} ${inside.get(id)} ${time += r.int(1, 20)}`;
            }],
            [3, () => {
                if(inside.size === 0) return null;
                const id = r.pick([...inside.keys()]);
                const to = station();
                routes.push(`${inside.get(id)} ${to}`);
                inside.delete(id);
                return `checkOut ${id} ${to} ${time += r.int(1, 20)}`;
            }],
            [1, () => routes.length > 0 ? `getAverageTime ${r.pick(routes)}` : null]
        ])];
    }) },
    { slug: 'design-browser-history', className: 'BrowserHistory', init: 'string homepage', calls: ['visit(string url) void', 'back(int steps) string', 'forward(int steps) string'], tests: r => [[10, 3], [60, 5], [500, 20], [4000, 100]].map(([count, steps]) => ['leetcode.com', callsOf(r, count, [[3, () => `visit ${word(r.int(0, 500))}.com`], [2, () => `back ${r.int(1, steps)}`], [2, () => `forward ${r.int(1, steps)}`]])]) },
    { slug: 'subrectangle-queries', className: 'SubrectangleQueries', init: 'int[][] rectangle', calls: ['updateSubrectangle(int row1, int col1, int row2, int col2, int newValue) void', 'getValue(int row, int col) int'], tests: r => [[1, 1, 6], [3, 4, 30], [20, 10, 200], [100, 100, 500]].map(([rows, cols, count]) => [r.many(rows, () => r.ints(cols, 1, 1000000000)), callsOf(r, count, [[1, () => {
        const [[row1, row2], [col1, col2]] = [span(r, rows).split(' '), span(r, cols).split(' ')];
        return `updateSubrectangle ${row1} ${col1} ${row2} ${col2} ${r.int(1, 1000000000)}`;
    }], [2, () => `getValue ${r.int(0, rows - 1)} ${r.int(0, cols - 1)}`]])]) },
    { slug: 'kth-ancestor-of-a-tree-node', className: 'TreeAncestor', init: 'int n, int[] parent', calls: ['getKthAncestor(int node, int k) int'], tests: r => [[1, 3, 1], [7, 20, 3], [100, 300, 5], [3000, 3000, 2], [5000, 4000, 1]].map(([n, count, reach]) => [n, parents(r, n, reach), r.many(count, () => `getKthAncestor ${r.int(0, n - 1)} ${r.int(1, Math.max(1, r.pick([Math.min(n, 5), n])))}`)]) },
    { slug: 'throne-inheritance', className: 'ThroneInheritance', init: 'string kingName', calls: ['birth(string parentName, string childName) void', 'death(string name) void', 'getInheritanceOrder() string[]~'], tests: r => [[8, 2], [40, 4], [300, 8], [1500, 10]].map(([count, orders]) => {
        const alive = ['king'];
        let [born, asked] = [0, 0];
        return ['king', [...callsOf(r, count, [
            [6, () => {
                if(alive.length === 0) return null;
                const child = word(born++) + 'x';
                const parent = r.pick(alive);
                alive.push(child);
                return `birth ${parent} ${child}`;
            }],
            [2, () => alive.length > 1 ? `death ${alive.splice(r.int(0, alive.length - 1), 1)[0]}` : null],
            [1, () => ++asked < orders ? 'getInheritanceOrder' : null]
        ]), 'getInheritanceOrder']];
    }) },
    { slug: 'design-parking-system', className: 'ParkingSystem', init: 'int big, int medium, int small', calls: ['addCar(int carType) bool'], tests: r => [[1, 1, 0, 8], [0, 0, 0, 5], [5, 3, 8, 30], [300, 200, 100, 1000]].map(([big, medium, small, count]) => [big, medium, small, r.many(count, () => `addCar ${r.int(1, 3)}`)]) },
    { slug: 'fancy-sequence', className: 'Fancy', init: '', calls: ['append(int val) void', 'addAll(int inc) void', 'multAll(int m) void', 'getIndex(int idx) int'], tests: r => [[10, 3], [60, 30], [500, 200], [4000, 2500], [9000, 3000]].map(([count, top]) => [callsOf(r, count, [[4, () => `append ${r.int(1, 100)}`], [1, () => `addAll ${r.int(1, 100)}`], [1, () => `multAll ${r.int(1, 100)}`], [3, () => `getIndex ${r.int(0, top)}`]])]) },
    { slug: 'design-an-ordered-stream', className: 'OrderedStream', init: 'int n', calls: ['insert(int idKey, string value) string[]~'], tests: r => [1, 5, 20, 200, 1000].map(n => [n, r.shuffle(range(n, 1)).map(id => `insert ${id} ${letters(r, 5, 'abcdefghijklmnopqrstuvwxyz')}`)]) },
    { slug: 'design-front-middle-back-queue', className: 'FrontMiddleBackQueue', init: '', calls: ['pushFront(int val) void', 'pushMiddle(int val) void', 'pushBack(int val) void', 'popFront() int', 'popMiddle() int', 'popBack() int'], tests: r => [12, 60, 300, 1000].map(count => [callsOf(r, count, ['Front', 'Middle', 'Back'].flatMap(side => [[4, () => `push${side} ${r.int(1, 1000000000)}`], [3, () => `pop${side}`]]))]) },
    { slug: 'design-authentication-manager', className: 'AuthenticationManager', init: 'int timeToLive', calls: ['generate(string tokenId, int currentTime) void', 'renew(string tokenId, int currentTime) void', 'countUnexpiredTokens(int currentTime) int'], tests: r => [[5, 12], [20, 80], [300, 600], [5000, 2000]].map(([live, count]) => {
        let [time, made] = [1, 0];
        const next = () => time += r.int(1, 5);
        return [live, callsOf(r, count, [[3, () => `generate ${word(made++)} ${next()}`], [2, () => `renew ${word(r.int(Math.max(0, made - 12), made + 1))} ${next()}`], [2, () => `countUnexpiredTokens ${next()}`]])];
    }) },
    { slug: 'finding-mk-average', className: 'MKAverage', init: 'int m, int k', calls: ['addElement(int num) void', 'calculateMKAverage() int'], tests: r => [[3, 1, 15, 5], [5, 1, 60, 30], [10, 3, 400, 1000], [100, 20, 3000, 100000], [1000, 499, 4000, 100000]].map(([m, k, count, top]) => [m, k, callsOf(r, count, [[3, () => `addElement ${r.int(1, top)}`], [1, () => 'calculateMKAverage']])]) },
    { slug: 'seat-reservation-manager', className: 'SeatManager', init: 'int n', calls: ['reserve() int', 'unreserve(int seatNumber) void'], tests: r => [[1, 5], [5, 30], [60, 300], [5000, 4000]].map(([n, count]) => {
        const free = range(n, 1);
        const taken = [];
        return [n, callsOf(r, count, [[3, () => {
            if(free.length === 0) return null;
            free.sort((a, b) => a - b);
            taken.push(free.shift());
            return 'reserve';
        }], [2, () => {
            if(taken.length === 0) return null;
            free.push(...taken.splice(r.int(0, taken.length - 1), 1));
            return `unreserve ${free.at(-1)}`;
        }]])];
    }) },
    { slug: 'finding-pairs-with-a-certain-sum', className: 'FindSumPairs', init: 'int[] nums1, int[] nums2', calls: ['add(int index, int val) void', 'count(int tot) int'], tests: r => [[1, 1, 6, 3], [5, 8, 40, 6], [100, 300, 400, 30], [500, 3000, 1000, 100000]].map(([n, m, count, top]) => [r.ints(n, 1, top), r.ints(m, 1, Math.min(top, 100000)), callsOf(r, count, [[1, () => `add ${r.int(0, m - 1)} ${r.int(1, Math.min(top, 100000))}`], [1, () => `count ${r.int(2, 2 * top)}`]])]) },
    { slug: 'design-movie-rental-system', className: 'MovieRentingSystem', init: 'int n, int[][] entries', calls: ['search(int movie) int[]~', 'rent(int shop, int movie) void', 'drop(int shop, int movie) void', 'report() int[][]~'], tests: r => [[3, 2, 12, 5], [8, 4, 80, 10], [40, 10, 400, 100], [300, 50, 1500, 10000]].map(([shops, movies, count, top]) => {
        const copies = new Map(r.many(shops * 3, () => [r.int(0, shops - 1), r.int(1, movies), r.int(1, top)]).map(entry => [`${entry[0]} ${entry[1]}`, entry]));
        const [free, rented] = [[...copies.keys()], []];
        const move = (from, to) => {
            const [key] = from.splice(r.int(0, from.length - 1), 1);
            to.push(key);
            return key;
        };
        return [shops, [...copies.values()], callsOf(r, count, [[2, () => `search ${r.int(1, movies)}`], [3, () => free.length > 0 ? `rent ${move(free, rented)}` : null], [2, () => rented.length > 0 ? `drop ${move(rented, free)}` : null], [1, () => 'report']])];
    }) },
    { slug: 'operations-on-tree', className: 'LockingTree', init: 'int[] parent', calls: ['lock(int num, int user) bool', 'unlock(int num, int user) bool', 'upgrade(int num, int user) bool'], tests: r => [[2, 10, 1], [7, 50, 2], [60, 400, 3], [500, 2000, 40], [2000, 1500, 2000]].map(([n, count, reach]) => [parents(r, n, reach), callsOf(r, count, ['lock', 'unlock', 'upgrade'].map(name => [name === 'lock' ? 2 : 1, () => `${name} ${r.int(0, n - 1)} ${r.int(1, 3)}`]))]) },
    { slug: 'stock-price-fluctuation', className: 'StockPrice', init: '', calls: ['update(int timestamp, int price) void', 'current() int', 'maximum() int', 'minimum() int'], tests: r => CALLS.map(([count, top]) => [[`update ${r.int(1, top + 1)} ${r.int(1, top + 1)}`, ...callsOf(r, count, [[3, () => `update ${r.int(1, top + 1)} ${r.int(1, top + 1)}`], [1, () => 'current'], [1, () => 'maximum'], [1, () => 'minimum']])]]) },
    { slug: 'simple-bank-system', className: 'Bank', init: 'long[] balance', calls: ['transfer(int account1, int account2, long money) bool', 'deposit(int account, long money) bool', 'withdraw(int account, long money) bool'], tests: r => [[1, 10, 20], [5, 60, 100], [60, 500, 1000000], [2000, 3000, 1000000000000]].map(([n, count, top]) => {
        const account = () => r.chance(0.1) ? r.int(1, 100000) : r.int(1, n);
        return [r.ints(n, 0, top), callsOf(r, count, [[2, () => `transfer ${account()} ${account()} ${r.int(0, top)}`], [1, () => `deposit ${account()} ${r.int(0, top)}`], [1, () => `withdraw ${account()} ${r.int(0, top)}`]])];
    }) },
    { slug: 'walking-robot-simulation-ii', className: 'Robot', init: 'int width, int height', calls: ['step(int num) void', 'getPos() int[]', 'getDir() string'], tests: r => [[2, 2, 15, 5], [6, 3, 60, 30], [20, 30, 400, 300], [100, 100, 3000, 100000]].map(([width, height, count, top]) => [width, height, callsOf(r, count, [[2, () => `step ${r.chance(0.2) ? 2 * (width + height) - 4 : r.int(1, top)}`], [1, () => 'getPos'], [1, () => 'getDir']])]) },
    { slug: 'range-frequency-queries', className: 'RangeFreqQuery', init: 'int[] arr', calls: ['query(int left, int right, int value) int'], tests: r => LISTS.map(([n, count]) => [r.ints(n, 1, Math.max(2, Math.floor(n / 20))), r.many(count, () => `query ${span(r, n)} ${r.int(1, Math.max(3, Math.floor(n / 20)))}`)]) },
    { slug: 'sequentially-ordinal-rank-tracker', className: 'SORTracker', init: '', calls: ['add(string name, int score) void', 'get() string'], tests: r => [[10, 3], [60, 5], [500, 40], [5000, 100000]].map(([count, top]) => {
        let [added, asked] = [0, 0];
        return [callsOf(r, count, [[1, () => `add ${word(added++ * 7919 % 100003)} ${r.int(1, top)}`], [1, () => asked < added && ++asked ? 'get' : null]])];
    }) },
    { slug: 'design-bitset', className: 'Bitset', init: 'int size', calls: ['fix(int idx) void', 'unfix(int idx) void', 'flip() void', 'all() bool', 'one() bool', 'count() int', 'toString() string'], tests: r => [[1, 12], [5, 50], [60, 400], [3000, 5000]].map(([size, count]) => {
        let shown = 0;
        return [size, [...callsOf(r, count, [[4, () => `fix ${r.int(0, size - 1)}`], [2, () => `unfix ${r.int(0, size - 1)}`], [1, () => 'flip'], [1, () => 'all'], [1, () => 'one'], [1, () => 'count'], [0.3, () => ++shown < 5 ? 'toString' : null]]), 'count', 'toString']];
    }) },
    { slug: 'encrypt-and-decrypt-strings', className: 'Encrypter', init: 'char[] keys, string[] values, string[] dictionary', calls: ['encrypt(string word1) string', 'decrypt(string word2) int'], tests: r => [[2, 4, 3, 12], [4, 10, 4, 60], [10, 60, 5, 200], [26, 100, 20, 200]].map(([n, words, length, count]) => {
        const keys = r.shuffle([...'abcdefghijklmnopqrstuvwxyz']).slice(0, n);
        const values = keys.map(() => letters(r, 2, 'abc'));
        const dictionary = [...new Set(r.many(words, () => letters(r, r.int(1, length), r.chance(0.8) ? keys.join('') : 'abcxyz')))];
        const encrypt = text => [...text].map(char => values[keys.indexOf(char)] ?? 'zz').join('');
        return [keys, values, dictionary, callsOf(r, count, [[1, () => `encrypt ${letters(r, r.int(1, length), keys.join(''))}`], [1, () => `decrypt ${r.chance(0.8) ? encrypt(r.pick(dictionary)) : letters(r, 2 * r.int(1, 3), 'abc')}`]])];
    }) },
    { slug: 'design-an-atm-machine', className: 'ATM', init: '', calls: ['deposit(int[] banknotesCount) void', 'withdraw(int amount) int[]'], tests: r => [[10, 3, 500], [60, 5, 3000], [500, 30, 20000], [2000, 500000, 100000000]].map(([count, notes, top]) => [[`deposit [${r.ints(5, 0, notes)}]`, `withdraw ${20 * r.int(1, Math.floor(top / 20))}`, ...callsOf(r, count, [[1, () => `deposit [${r.ints(5, 0, r.pick([0, notes]))}]`], [3, () => `withdraw ${10 * r.int(1, Math.floor(top / 10))}`]])]]) },
    { slug: 'count-integers-in-intervals', className: 'CountIntervals', init: '', calls: ['add(int left, int right) void', 'count() int'], tests: r => RANGES.map(([count, top]) => [[...callsOf(r, count, [[3, () => `add ${range2(r, top)}`], [1, () => 'count']]), 'count']]) },
    { slug: 'booking-concert-tickets-in-groups', className: 'BookMyShow', init: 'int n, int m', calls: ['gather(int k, int maxRow) int[]', 'scatter(int k, int maxRow) bool'], tests: r => [[2, 5, 12], [6, 10, 60], [100, 30, 500], [3000, 1000000000, 3000]].map(([n, m, count]) => [n, m, r.many(count, () => `${r.pick(['gather', 'scatter'])} ${r.int(1, Math.max(1, Math.floor(m * r.pick([0.3, 1]))))} ${r.int(0, n - 1)}`)]) },
    { slug: 'design-a-text-editor', className: 'TextEditor', init: '', calls: ['addText(string text) void', 'deleteText(int k) int', 'cursorLeft(int k) string', 'cursorRight(int k) string'], tests: r => [[10, 5], [60, 10], [500, 20], [4000, 40]].map(([count, top]) => [callsOf(r, count, [[3, () => `addText ${letters(r, r.int(1, top), 'abcdefgh')}`], [2, () => `deleteText ${r.int(1, top)}`], [2, () => `cursorLeft ${r.int(1, top)}`], [2, () => `cursorRight ${r.int(1, top)}`]])]) },
    { slug: 'design-a-number-container-system', className: 'NumberContainers', init: '', calls: ['change(int index, int number) void', 'find(int number) int'], tests: r => CALLS.map(([count, top]) => [callsOf(r, count, [[2, () => `change ${r.int(1, top + 1)} ${r.int(1, 1 + Math.floor(top / 2))}`], [1, () => `find ${r.int(1, 1 + Math.floor(top / 2))}`]])]) },
    { slug: 'design-a-food-rating-system', className: 'FoodRatings', init: 'string[] foods, string[] cuisines, int[] ratings', calls: ['changeRating(string food, int newRating) void', 'highestRated(string cuisine) string'], tests: r => [[1, 1, 5], [6, 2, 40], [100, 8, 500], [2000, 60, 4000]].map(([n, kinds, count]) => {
        const foods = range(n).map(i => word(i * 37 + 5));
        const cuisines = foods.map((_, i) => word(i < kinds ? i : r.int(0, kinds - 1)));
        return [foods, cuisines, r.ints(n, 1, 20), callsOf(r, count, [[1, () => `changeRating ${r.pick(foods)} ${r.int(1, r.pick([20, 100000000]))}`], [1, () => `highestRated ${r.pick(cuisines)}`]])];
    }) },
    { slug: 'longest-uploaded-prefix', className: 'LUPrefix', init: 'int n', calls: ['upload(int video) void', 'longest() int'], tests: r => [1, 6, 50, 1000, 3000].map(n => {
        const videos = r.shuffle(range(n, 1));
        return [n, [...callsOf(r, Math.ceil(n * 1.4), [[2, () => videos.length > 0 ? `upload ${videos.pop()}` : 'longest'], [1, () => 'longest']]), 'longest']];
    }) },
    { slug: 'design-memory-allocator', className: 'Allocator', init: 'int n', calls: ['allocate(int size, int mID) int', 'freeMemory(int mID) int'], tests: r => [[1, 6, 1], [10, 40, 4], [100, 300, 20], [1000, 1000, 60]].map(([n, count, most]) => [n, callsOf(r, count, [[3, () => `allocate ${r.int(1, most)} ${r.int(1, 12)}`], [1, () => `freeMemory ${r.int(1, 14)}`]])]) },
    { slug: 'find-consecutive-integers-from-a-data-stream', className: 'DataStream', init: 'int value, int k', calls: ['consec(int num) bool'], tests: r => [[1, 1, 5], [4, 3, 30], [7, 5, 300], [1000000000, 20, 4000]].map(([value, k, count]) => [value, k, r.many(count, () => `consec ${r.chance(0.85) ? value : r.int(1, 9)}`)]) },
    { slug: 'design-graph-with-shortest-path-calculator', className: 'Graph', init: 'int n, int[][] edges', calls: ['addEdge(int[] edge) void', 'shortestPath(int node1, int node2) int'], tests: r => [[2, 0, 6], [5, 6, 20], [30, 60, 100], [100, 700, 190]].map(([n, m, count]) => {
        const pairs = r.shuffle(range(n).flatMap(from => range(n).filter(to => to !== from).map(to => [from, to])));
        const cost = () => r.int(1, r.pick([20, 1000000]));
        const path = () => `shortestPath ${r.int(0, n - 1)} ${r.int(0, n - 1)}`;
        const edges = pairs.splice(0, m).map(pair => [...pair, cost()]);
        // At most 100 of each
        return [n, edges, r.shuffle([...r.many(count >> 1, path), ...pairs.splice(0, count >> 1).map(pair => `addEdge [${[...pair, cost()]}]`)])];
    }) },
    { slug: 'frequency-tracker', className: 'FrequencyTracker', init: '', calls: ['add(int number) void', 'deleteOne(int number) void', 'hasFrequency(int frequency) bool'], tests: r => [[10, 3, 3], [60, 5, 6], [500, 20, 12], [6000, 100, 60]].map(([count, top, most]) => [callsOf(r, count, [[4, () => `add ${r.int(1, top)}`], [2, () => `deleteOne ${r.int(1, top)}`], [3, () => `hasFrequency ${r.int(1, most)}`]])]) },
    { slug: 'design-neighbor-sum-service', className: 'NeighborSum', init: 'int[][] grid', calls: ['adjacentSum(int value) int', 'diagonalSum(int value) int'], tests: r => [3, 4, 5, 7, 10].map(n => {
        const values = r.shuffle(range(n * n));
        return [range(n).map(row => values.slice(row * n, (row + 1) * n)), r.many(2 * n * n, () => `${r.pick(['adjacentSum', 'diagonalSum'])} ${r.int(0, n * n - 1)}`)];
    }) },
    { slug: 'design-task-manager', className: 'TaskManager', init: 'int[][]~ tasks', calls: ['add(int userId, int taskId, int priority) void', 'edit(int taskId, int newPriority) void', 'rmv(int taskId) void', 'execTop() int'], tests: r => [[2, 12, 5], [10, 80, 6], [100, 600, 50], [1000, 4000, 1000000000]].map(([n, count, top]) => {
        const owned = new Map();
        const priority = () => r.int(0, top);
        const rows = range(n).map(id => [r.int(0, 20), id * 3, priority()]);
        for(const [user, id, value] of rows) owned.set(id, [value, user]);
        let next = n * 3;
        return [rows, callsOf(r, count, [
            [3, () => {
                const [user, id, value] = [r.int(0, 20), next += r.int(1, 3), priority()];
                owned.set(id, [value, user]);
                return `add ${user} ${id} ${value}`;
            }],
            [2, () => {
                if(owned.size === 0) return null;
                const id = r.pick([...owned.keys()]);
                const value = priority();
                owned.set(id, [value]);
                return `edit ${id} ${value}`;
            }],
            [1, () => {
                if(owned.size === 0) return null;
                const id = r.pick([...owned.keys()]);
                owned.delete(id);
                return `rmv ${id}`;
            }],
            [2, () => {
                const [best] = [...owned].sort(([a, [x]], [b, [y]]) => y - x || b - a);
                if(best) owned.delete(best[0]);
                return 'execTop';
            }]
        ])];
    }) },
    { slug: 'design-spreadsheet', className: 'Spreadsheet', init: 'int rows', calls: ['setCell(string cell, int value) void', 'resetCell(string cell) void', 'getValue(string formula) int'], tests: r => [[1, 10], [5, 60], [100, 600], [1000, 4000]].map(([rows, count]) => {
        const cell = () => `${r.pick([...'ABZ'])}${r.int(1, Math.min(rows, 20))}`;
        const term = () => r.chance(0.7) ? cell() : r.int(0, 100000);
        return [rows, callsOf(r, count, [[3, () => `setCell ${cell()} ${r.int(0, 100000)}`], [1, () => `resetCell ${cell()}`], [3, () => `getValue =${term()}+${term()}`]])];
    }) },
    { slug: 'implement-router', className: 'Router', init: 'int memoryLimit', calls: ['addPacket(int source, int destination, int timestamp) bool', 'forwardPacket() int[]', 'getCount(int destination, int startTime, int endTime) int'], tests: r => [[2, 12, 3], [4, 80, 4], [50, 600, 8], [1000, 4000, 40]].map(([limit, count, ids]) => {
        let time = 1;
        return [limit, callsOf(r, count, [[4, () => `addPacket ${r.int(1, ids)} ${r.int(1, ids)} ${time += r.pick([0, 0, 1, 5])}`], [1, () => 'forwardPacket'], [2, () => {
            const start = r.int(1, time);
            return `getCount ${r.int(1, ids)} ${start} ${start + r.int(0, 100)}`;
        }]])];
    }) },
    { slug: 'design-exam-scores-tracker', className: 'ExamTracker', init: '', calls: ['record(int time, int score) void', 'totalScore(int startTime, int endTime) long'], tests: r => [[8, 5], [60, 20], [500, 1000000000], [4000, 1000000000]].map(([count, top]) => {
        let time = r.int(1, 5);
        return [[`record ${time} ${r.int(1, top)}`, ...callsOf(r, count, [[1, () => `record ${time += r.int(1, 9)} ${r.int(1, top)}`], [1, () => {
            const start = r.int(1, time);
            return `totalScore ${start} ${r.int(start, time)}`;
        }]])]];
    }) },
    { slug: 'design-auction-system', className: 'AuctionSystem', init: '', calls: ['addBid(int userId, int itemId, int bidAmount) void', 'updateBid(int userId, int itemId, int newAmount) void', 'removeBid(int userId, int itemId) void', 'getHighestBidder(int itemId) int'], tests: r => [[12, 2, 5], [80, 4, 6], [600, 10, 100], [4000, 100, 1000000000]].map(([count, ids, top]) => {
        const bids = new Set();
        const known = () => r.pick([...bids]);
        return [callsOf(r, count, [
            [4, () => {
                const bid = `${r.int(1, ids * 2)} ${r.int(1, ids)}`;
                bids.add(bid);
                return `addBid ${bid} ${r.int(1, top)}`;
            }],
            [2, () => bids.size > 0 ? `updateBid ${known()} ${r.int(1, top)}` : null],
            [1, () => {
                if(bids.size === 0) return null;
                const bid = known();
                bids.delete(bid);
                return `removeBid ${bid}`;
            }],
            [3, () => `getHighestBidder ${r.int(1, ids)}`]
        ])];
    }) },
    { slug: 'design-ride-sharing-system', className: 'RideSharingSystem', init: '', calls: ['addRider(int riderId) void', 'addDriver(int driverId) void', 'matchDriverWithRider() int[]', 'cancelRider(int riderId) void'], tests: r => [10, 60, 400, 1000].map(count => {
        const [riders, drivers] = [r.shuffle(range(1000, 1)), r.shuffle(range(1000, 1))];
        const added = [];
        return [callsOf(r, count, [[3, () => {
            added.push(riders.pop());
            return `addRider ${added.at(-1)}`;
        }], [3, () => `addDriver ${drivers.pop()}`], [3, () => 'matchDriverWithRider'], [1, () => added.length > 0 ? `cancelRider ${r.pick(added)}` : null]])];
    }) },
    { slug: 'design-event-manager', className: 'EventManager', init: 'int[][] events', calls: ['updatePriority(int eventId, int newPriority) void', 'pollHighest() int'], tests: r => [[2, 8, 5], [10, 40, 6], [200, 500, 40], [3000, 4000, 1000000000]].map(([n, count, top]) => {
        const active = new Map(r.distinct(n, 1, n * 5).map(id => [id, r.int(1, top)]));
        const rows = [...active];
        return [rows, callsOf(r, count, [[2, () => {
            if(active.size === 0) return 'pollHighest';
            const id = r.pick([...active.keys()]);
            active.set(id, r.int(1, top));
            return `updatePriority ${id} ${active.get(id)}`;
        }], [1, () => {
            const [best] = [...active].sort(([a, x], [b, y]) => y - x || a - b);
            if(best) active.delete(best[0]);
            return 'pollHighest';
        }]])];
    }) },
    { slug: 'design-sql', className: 'SQL', init: 'string[]~ names, int[]~ columns', calls: ['ins(string name, string[]~ row) bool', 'rmv(string name, int rowId) void', 'sel(string name, int rowId, int columnId) string', 'exp(string name) string[]~'], tests: r => [[2, 12], [4, 80], [20, 600], [300, 3000]].map(([n, count]) => {
        const names = range(n).map(i => word(i * 31 + 3));
        const columns = r.ints(n, 1, 4);
        const table = () => r.chance(0.05) ? 'zzzz' : r.pick(names);
        let shown = 0;
        return [names, columns, [...callsOf(r, count, [[4, () => {
            const name = table();
            return `ins ${name} [${r.many((columns[names.indexOf(name)] ?? 2) + (r.chance(0.1) ? 1 : 0), () => letters(r, r.int(1, 6), 'abcxyz'))}]`;
        }], [1, () => `rmv ${table()} ${r.int(1, 6)}`], [3, () => `sel ${table()} ${r.int(1, 8)} ${r.int(1, 5)}`], [1, () => ++shown < 300 ? `exp ${table()}` : `sel ${table()} 1 1`]]), `exp ${names[0]}`]];
    }) },
    { slug: 'design-bus-seat-booking-system', className: 'BusBooking', init: 'int n', calls: ['toggle(string seat) void', 'getTotalTime() int', 'getMinTime() int'], tests: r => [[1, 12], [4, 60], [100, 500], [50000, 3000]].map(([n, count]) => [n, callsOf(r, count, [[4, () => `toggle ${r.pick([...'ABCD'])}${r.int(1, n)}`], [1, () => 'getTotalTime'], [1, () => 'getMinTime']])]) }
];

// Three of each size, but only two of the largest
module.exports = DESIGNS.map(design => ({ ...design, tests: r => [...design.tests(r), ...design.tests(r), ...design.tests(r).slice(0, -1)] }));
