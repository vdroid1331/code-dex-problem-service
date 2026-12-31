// Makes values for tests. The same seed gives the same values, so converting again changes nothing.

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

class Random {
    constructor(seed) {
        this.state = [...seed].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261) >>> 0;
    }

    /** From 0 to 1, by mulberry32. */
    next() {
        this.state = (this.state + 0x6D2B79F5) >>> 0;
        let t = this.state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    int(low, high) { return low + Math.floor(this.next() * (high - low + 1)); }
    chance(part) { return this.next() < part; }
    pick(items) { return items[this.int(0, items.length - 1)]; }
    many(count, make) { return Array.from({ length: count }, (_, i) => make(i)); }
    ints(count, low, high) { return this.many(count, () => this.int(low, high)); }
    sorted(count, low, high) { return this.ints(count, low, high).sort((a, b) => a - b); }

    distinct(count, low, high) {
        const found = new Set();
        while(found.size < count) found.add(this.int(low, high));
        return [...found];
    }

    /** Strictly increasing. */
    rising(count, low, high) { return this.distinct(count, low, high).sort((a, b) => a - b); }

    shuffle(items) {
        const copy = [...items];
        for(let i = copy.length - 1; i > 0; i--) {
            const j = this.int(0, i);
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    text(count, letters = LETTERS) { return this.many(count, () => this.pick(letters)).join(''); }
    texts(count, low, high, letters) { return this.many(count, () => this.text(this.int(low, high), letters)); }
    distinctTexts(count, low, high, letters) {
        const found = new Set();
        while(found.size < count) found.add(this.text(this.int(low, high), letters));
        return [...found];
    }
    grid(rows, columns, make) { return this.many(rows, i => this.many(columns, j => make(i, j))); }

    /** Trees are lists in level order. `depth` near 1 makes them thin. */
    tree(values, thin = 0) {
        if(values.length === 0) return [];
        const root = { value: values[0] };
        const open = [root];
        for(const value of values.slice(1)) {
            const at = this.chance(thin) ? open.length - 1 : this.int(0, open.length - 1);
            const parent = open[at];
            const side = parent.left ? 'right' : parent.right ? 'left' : this.pick(['left', 'right']);
            parent[side] = { value };
            if(parent.left && parent.right) open.splice(at, 1);
            open.push(parent[side]);
        }
        return levelOrder(root);
    }

    /** A search tree that gets these values in this order. */
    searchTree(values) {
        const [first, ...rest] = values;
        if(first === undefined) return [];
        const root = { value: first };
        for(const value of rest) {
            let node = root;
            for(;;) {
                const side = value < node.value ? 'left' : 'right';
                if(!node[side]) {
                    node[side] = { value };
                    break;
                }
                node = node[side];
            }
        }
        return levelOrder(root);
    }

    /** `count` different pairs of 0 to n - 1. With `tree`, all are connected. */
    edges(n, count, { tree = false, from = 0 } = {}) {
        const found = new Map();
        const add = (a, b) => a !== b && !found.has(`${Math.min(a, b)} ${Math.max(a, b)}`) && found.set(`${Math.min(a, b)} ${Math.max(a, b)}`, this.chance(0.5) ? [a + from, b + from] : [b + from, a + from]);
        if(tree) {
            const order = this.shuffle(this.many(n, i => i));
            for(let i = 1; i < n; i++) add(order[i], order[this.int(Math.max(0, i - 5), i - 1)]);
        }
        const most = n * (n - 1) / 2;
        while(found.size < Math.min(count, most)) add(this.int(0, n - 1), this.int(0, n - 1));
        return this.shuffle([...found.values()]);
    }

    /** Pairs [before, after] without a cycle. */
    acyclic(n, count) {
        const order = this.shuffle(this.many(n, i => i));
        const place = new Map(order.map((node, i) => [node, i]));
        return this.edges(n, count).map(([a, b]) => place.get(a) < place.get(b) ? [a, b] : [b, a]);
    }
}

function levelOrder(root) {
    const nodes = [root];
    for(const node of nodes) if(node) nodes.push(node.left ?? null, node.right ?? null);
    const values = nodes.map(node => node ? node.value : null);
    while(values.length > 0 && values.at(-1) === null) values.pop();
    return values;
}

/** All nodes on one side, or going from side to side. */
function chain(values, side = () => 'left') {
    const root = { value: values[0] };
    let node = root;
    values.slice(1).forEach((value, i) => { node = node[side(i)] = { value }; });
    return levelOrder(root);
}

/** Random calls. Each entry of `kinds` is [share, make], and `make` returns a call, or null if it isn't allowed yet. */
function callsOf(r, count, kinds) {
    const total = kinds.reduce((sum, [share]) => sum + share, 0);
    const calls = [];
    while(calls.length < count) {
        let at = r.next() * total;
        const [, make] = kinds.find(([share]) => (at -= share) < 0) ?? kinds.at(-1);
        const call = make();
        if(call !== null) calls.push(call);
    }
    return calls;
}

/** A tree whose nodes have any number of children, as LeetCode writes it. `parentOf` returns the index of the parent of node i, which comes before i. */
function naryTree(values, parentOf = i => i - 1) {
    const children = values.map(() => []);
    for(let i = 1; i < values.length; i++) children[parentOf(i)].push(i);
    const items = [values[0]];
    const nodes = [0];
    for(const node of nodes) {
        items.push(null, ...children[node].map(child => values[child]));
        nodes.push(...children[node]);
    }
    return `[${items.slice(0, items.findLastIndex(item => item !== null) + 1).map(String).join(',')}]`;
}

module.exports = { callsOf, Random, chain, naryTree };
