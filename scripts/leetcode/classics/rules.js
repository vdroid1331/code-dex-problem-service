// Reads the constraints of a problem, and makes inputs that keep to them. constraints.js next door only
// refuses tests that break a rule it can read. Here, every rule has to be understood, or there is no input at all.

const NAME = /^[A-Za-z_]\w*$/;

/** The parts of "2 * nums[i].length - 1". */
const tokensOf = text => {
    const tokens = text.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+|[A-Za-z_]\w*(?:\.val)?(?:\[[a-z]\])*(?:\.length)?|<=|>=|==|!=|[-+*/^(),<>]|\S/g) ?? [];
    return tokens;
};

/**
 * Reads one term. A key is a name with [] for each index: "nums[].length". Columns are "edges[]#0".
 * Returns { value: 5n }, { key }, or { operator, left, right }.
 */
function parseTerm(tokens, columns) {
    let at = 0;
    const fail = () => { throw new Error(`can't read "${tokens.join(' ')}"`); };
    const atom = () => {
        const token = tokens[at++];
        if(token === undefined) return fail();
        if(/^\d+$/.test(token)) return { value: BigInt(token) };
        if(token === '-') return { operator: '-', left: { value: 0n }, right: power() };
        if(token === '(') {
            const inner = sum();
            if(tokens[at++] !== ')') fail();
            return inner;
        }
        if(token === 'min' || token === 'max') {
            if(tokens[at++] !== '(') fail();
            const parts = [sum()];
            while(tokens[at] === ',') {
                at++;
                parts.push(sum());
            }
            if(tokens[at++] !== ')') fail();
            return parts.reduce((left, right) => ({ operator: token, left, right }));
        }
        const [, name, indexes, length = ''] = token.match(/^([A-Za-z_]\w*(?:\.val)?)((?:\[[a-z]\])*)(\.length)?$/) ?? fail();
        const letters = indexes.match(/[a-z]/g) ?? [];
        if(!['', 'i', 'j', 'k', 'ij', 'rc'].includes(letters.join(''))) fail();
        if(columns[name] && !indexes && !length) return { key: columns[name] };
        return { key: `${name}${'[]'.repeat(letters.length)}${length}` };
    };
    const power = () => {
        const left = atom();
        if(tokens[at] !== '^') return left;
        at++;
        return { operator: '^', left, right: atom() };
    };
    const chain = (next, operators) => () => {
        let left = next();
        while(operators.includes(tokens[at])) left = { operator: tokens[at++], left, right: next() };
        return left;
    };
    const product = chain(power, ['*', '/']);
    const sum = chain(product, ['+', '-']);
    const term = sum();
    if(at < tokens.length) fail();
    return term;
}

const keysOf = term => term.key ? [term.key] : term.operator ? [...keysOf(term.left), ...keysOf(term.right)] : [];

const OPERATORS = {
    '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '^': (a, b) => a ** b, min: (a, b) => a < b ? a : b, max: (a, b) => a > b ? a : b,
    '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b, '==': (a, b) => a === b, '!=': (a, b) => a !== b
};

/** get(key) returns a value, or undefined if there is none here. */
function calculate(term, get) {
    if(term.value !== undefined) return term.value;
    if(term.key) return get(term.key);
    const [left, right] = [calculate(term.left, get), calculate(term.right, get)];
    if(left === undefined || right === undefined || (term.operator === '/' && right === 0n)) return undefined;
    return OPERATORS[term.operator](left, right);
}

const PRINTABLE = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const SETS = [
    [/^(?:lower-? ?case and upper-? ?case|upper-? ?case and lower-? ?case|lower-? ?case or upper-? ?case|upper-? ?case or lower-? ?case)(?: english)? (?:letters|characters)/, /[a-zA-Z]/],
    [/^(?:english )?lower-? ?case(?: english)?(?: alphabet)? (?:letters|characters|alphabets)/, /[a-z]/],
    [/^(?:english )?upper-? ?case(?: english)?(?: alphabet)? (?:letters|characters|alphabets)/, /[A-Z]/],
    [/^english letters/, /[a-zA-Z]/], [/^(?:decimal )?digits(?: (?:from )?'0' to '9')?/, /[0-9]/], [/^(?:single )?spaces?(?: ' ')?/, / /]
];

/** The characters in "only lowercase English letters and '.'", or undefined if there is more to it. */
function charactersOf(text) {
    let left = text.toLowerCase();
    let original = text;
    const skip = count => {
        left = left.slice(count);
        original = original.slice(count);
    };
    const found = new Set();
    while(left) {
        const filler = left.match(/^(?:[\s,]+|(?:only|either|of|or|and|the|characters?|letters?|brackets|a|an|one)\b)/);
        const quoted = original.match(/^(?:'(.)'|"(.)")/);
        const set = SETS.find(([pattern]) => pattern.test(left));
        if(quoted) {
            found.add(quoted[1] ?? quoted[2]);
            skip(quoted[0].length);
        } else if(set) {
            PRINTABLE.filter(char => set[1].test(char)).forEach(char => found.add(char));
            skip(left.match(set[0])[0].length);
        } else if(filler) skip(filler[0].length);
        else return undefined;
    }
    return found.size > 0 ? [...found] : undefined;
}

const LISTS = '([A-Za-z_]\\w*)';
/** Rules in words: [pattern, what it says]. */
const WORDS = [
    [new RegExp(`^all (?:the )?(?:given )?(?:values|elements|integers|numbers|strings|words|points|positions|pairs|items|characters)(?: (?:of|in) (?:the )?${LISTS})?(?: array)? are (?:pairwise )?(?:unique|distinct)$`), ([, name]) => ({ kind: 'distinct', name })],
    [new RegExp(`^all (?:the )?${LISTS}(?:\\[i\\])? are (?:pairwise )?(?:unique|distinct)$`), ([, name]) => ({ kind: 'distinct', name })],
    [new RegExp(`^(?:all )?(?:the )?(?:elements|values|integers|strings|words) (?:of|in) ${LISTS} are (?:pairwise )?(?:unique|distinct)$`), ([, name]) => ({ kind: 'distinct', name })],
    [new RegExp(`^${LISTS} (?:contains|consists of|has) (?:only )?(?:distinct|unique) (?:positive )?(?:integers|values|elements|numbers|strings|characters|words)$`), ([, name]) => ({ kind: 'distinct', name })],
    [new RegExp(`^${LISTS} is (?:guaranteed to be )?sorted in (?:a )?(strictly )?(ascending|increasing|non-decreasing)(?: order)?$`), ([, name, strictly]) => ({ kind: strictly ? 'rising' : 'sorted', name })],
    [new RegExp(`^${LISTS} is (?:sorted in )?strictly increasing$`), ([, name]) => ({ kind: 'rising', name })],
    [/^(?:there are no|no) (?:duplicate|repeated|duplicated|multiple) (?:edges|roads)$/, () => ({ kind: 'noDoubles' })],
    [new RegExp(`^${LISTS} is (?:guaranteed to be )?(?:a )?permutation of (?:the )?(?:integers|numbers|values)?(?: from| in the range)? ?\\[?(0|1)(?:,| to) (n|n - 1)\\]?$`), ([, name, from, to]) => (from === '1') === (to === 'n') ? { kind: 'permutation', name, from: BigInt(from) } : undefined],
    [new RegExp(`^(?:the input is generated such that )?${LISTS} (?:represents?|forms?) a valid tree$`), ([, name]) => ({ kind: 'tree', name })],
    [new RegExp(`^${LISTS}(\\.length)? is (even|odd)$`), ([, name, length = '', kind]) => ({ kind, name: `${name}${length}` })],
    [new RegExp(`^all (?:the )?(?:strings|words|elements) (?:in|of) ${LISTS} (?:have|are of|are) the same length$`), ([, name]) => ({ kind: 'sameLength', name })]
];

/** Some say nothing about the input. */
const NOTHING = /^(?:answers? within .* (?:is|are|will be) accepted|(?:it is guaranteed that )?the answer (?:is guaranteed to |will |can )?.*(?:fits?|fit in) (?:in )?a? ?(?:signed )?(?:32|64)-bit.*)$/i;

/** Turns the lines into { comparisons, words, characters, nodes }. Throws if one of them can't be read. */
function readRules(lines, params) {
    const columns = {};
    const rest = [];
    for(let line of lines) {
        line = line.replace(/[\u200b-\u200f\u2060\ufeff\u202c]/g, '').replace(/[\u2013\u2212]/g, '-').replace(/[\u2018\u2019]/g, '\'').replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim().replace(/[.;]$/, '');
        const [, name, list] = line.match(/^([A-Za-z_]\w*)\[i\] (?:==?|is) \[([\w, ]+)\]$/) ?? [];
        if(name) list.split(',').forEach((label, i) => { columns[label.trim()] = `${name}[]#${i}`; });
        else if(line && !NOTHING.test(line)) rest.push(line);
    }
    const rules = { comparisons: [], words: [], characters: {}, options: {}, nodes: null, columns, total: Infinity };
    for(const line of rest) readRule(line, rules, columns, params);
    // What holds for n holds for nums.length, too, if they are the same
    const same = rules.comparisons.filter(({ operator, left, right }) => operator === '==' && left.key && right.key);
    for(let round = 0; round < 2; round++) {
        for(const { left, right } of same) {
            for(const [a, b] of [[left, right], [right, left]]) {
                const seen = new Set(rules.comparisons.map(rule => JSON.stringify(rule, (_, value) => typeof value === 'bigint' ? `${value}` : value)));
                for(const rule of [...rules.comparisons]) {
                    if(rule.operator === '==' || rule.operator === '!=') continue;
                    const copy = { ...rule, left: rule.left.key === a.key ? b : rule.left, right: rule.right.key === a.key ? b : rule.right };
                    const text = JSON.stringify(copy, (_, value) => typeof value === 'bigint' ? `${value}` : value);
                    if(!seen.has(text)) rules.comparisons.push(copy);
                }
            }
        }
    }
    return rules;
}

function readRule(line, rules, columns, params) {
    const names = new Set(params.map(({ name }) => name));
    const nodes = line.match(/^the (?:total )?number of (?:the )?nodes (?:in|of) (?:the |a |each )?(?:linked |binary |given )?(?:tree|list|linked list|binary tree) is (?:in the range|between) \[([^,]+(?:,\d{3})*), ?([^\]]+)\]$/i);
    if(nodes) {
        rules.nodes = [nodes[1], nodes[2]].map(text => calculate(parseTerm(tokensOf(text), {}), () => undefined));
        if(rules.nodes.includes(undefined)) throw new Error(`can't read "${line}"`);
        return;
    }
    if(/(?:<|>|[!=]=)/.test(line)) {
        const parts = line.split(/\s*(<=|>=|==|!=|<|>)\s*/);
        // "0 <= a, b < n", but not the comma in min(a, b)
        const sides = parts.map((part, i) => i % 2 ? part : part.split(/,(?!\d{3}(?!\d))(?![^(]*\))/).map(term => parseTerm(tokensOf(term), columns)));
        for(let i = 1; i < sides.length; i += 2) for(const left of sides[i - 1]) for(const right of sides[i + 1]) rules.comparisons.push({ operator: sides[i], left, right });
        // 1 <= l < r <= 9 also says how large l can be
        for(const way of ['<', '>']) {
            for(let from = 0; from < sides.length; from += 2) {
                for(let to = from + 4; to < sides.length; to += 2) {
                    const between = sides.slice(from, to + 1).filter((_, i) => i % 2);
                    if(!between.every(operator => operator[0] === way || operator === '==')) continue;
                    const operator = between.includes(way) ? way : `${way}=`;
                    for(const left of sides[from]) for(const right of sides[to]) if(left.key || right.key) rules.comparisons.push({ operator, left, right });
                }
            }
        }
        return;
    }
    for(const [pattern, read] of WORDS) {
        const found = line.match(pattern) ?? (line[0].toLowerCase() + line.slice(1)).match(pattern);
        const rule = found && read(found);
        if(!rule) continue;
        if(!rule.name) {
            const lists = params.filter(({ type }) => Array.isArray(type));
            const pairs = lists.filter(({ type }) => Array.isArray(type[0]));
            if(rule.kind === 'noDoubles' && pairs.length === 1) lists.splice(0, lists.length, pairs[0]);
            if(lists.length !== 1) throw new Error(`which list is "${line}"`);
            rule.name = lists[0].name;
        }
        if(!names.has(rule.name.replace('.length', '')) && !['even', 'odd'].includes(rule.kind)) break;
        rules.words.push(rule);
        return;
    }
    if(/^(?:the )?(?:root|tree) is (?:guaranteed to be )?a (?:valid )?(?:binary search tree|BST)$/i.test(line)) return void rules.words.push({ kind: 'searchTree' });
    const total = line.match(/^the (?:sum|total)(?: number| length)? of (?:all |the )*(?:lengths?|words\[i\]\.length|[a-z]+\[i\]\.length|characters|sizes?).*?(?:<=|(?:does|will|is|do) not (?:exceed|greater than)|is at most|less than or equal to) ([\d*^ ,]+)$/i);
    if(total) {
        rules.total = Number(calculate(parseTerm(tokensOf(total[1]), {}), () => undefined));
        return;
    }
    const [, list, options] = line.match(/^([A-Za-z_]\w*)\[i\] is (?:either )?((?:-?\d+(?:, | or |, or ))+-?\d+)$/) ?? [];
    if(list && names.has(list)) {
        rules.options[`${list}[]`] = options.match(/-?\d+/g).map(BigInt);
        return;
    }
    const [, subjects, text] = line.match(/^(.+?) (?:only )?(?:consists? (?:only )?(?:of)?|contains? (?:only)?|is|are|will only contain|(?:is|are) (?:made up|composed) (?:only )?of) ?(.*)$/) ?? [];
    const found = subjects?.replace(/^(?:each|all|both) /, '').split(/,? and |, /).map(subject => subject.match(/^([A-Za-z_]\w*)(?:\[[ij]\])*$/)?.[1]);
    const characters = found?.every(name => names.has(name)) && charactersOf(text.replace(/^only consists? of /, ''));
    if(!characters) throw new Error(`can't read "${line}"`);
    for(const name of found) rules.characters[name] = characters;
}

/** All values of a key in these arguments, with the index of each: [[i, j], value]. */
function valuesOf(key, args, free) {
    const [, name, indexes, length, column] = key.match(/^([\w.]+?)((?:\[\])*)(\.length)?(?:#(\d+))?$/);
    if(!Object.hasOwn(args, name)) return Object.hasOwn(free, name) && !indexes && !length ? [[[], free[name]]] : undefined;
    let found = [[[], args[name]]];
    for(let depth = 0; depth < indexes.length / 2; depth++) found = found.flatMap(([at, list]) => [...list].map((item, i) => [[...at, i], item]));
    if(column !== undefined) found = found.map(([at, row]) => [at, row[column]]);
    if(length) found = found.map(([at, item]) => [at, BigInt(item.length)]);
    return found.map(([at, item]) => [at, typeof item === 'string' && /^\d+$/.test(item) ? BigInt(item) : item]);
}

/** Whether arguments keep all rules. */
function keepsRules(rules, args, params) {
    const free = {};
    // "n == nums.length" says what n is, and is a rule from the second time on
    for(const { operator, left, right } of rules.comparisons) {
        for(const [name, term] of [[left.key, right], [right.key, left]]) {
            if(operator !== '==' || !name || !NAME.test(name) || name in args || name in free) continue;
            const value = calculate(term, key => valuesOf(key, args, free)?.[0]?.[1]);
            if(typeof value === 'bigint') free[name] = value;
        }
    }
    const nodes = params.filter(({ type }) => type === 'TreeNode' || type === 'ListNode');
    const all = { ...args };
    for(const { left, right, operator } of rules.comparisons) {
        const keys = [...new Set([...keysOf(left), ...keysOf(right)])];
        if(keys.includes('Node.val')) {
            if(!nodes.every(({ name }) => args[name].every(value => value === null || OPERATORS[operator](calculate(left, () => value), calculate(right, () => value))))) return false;
            continue;
        }
        const values = keys.map(key => [key, valuesOf(key, all, free)]);
        const unknown = values.find(([, found]) => !found);
        if(unknown) throw new Error(`what is ${unknown[0]}`);
        // Those with an index belong together by it
        const deepest = values.reduce((a, b) => b[1][0]?.[0].length > (a?.[1][0]?.[0].length ?? 0) ? b : a, values[0]);
        const lookups = Object.fromEntries(values.map(([key, found]) => [key, new Map(found.map(([at, value]) => [at.join(), value]))]));
        const depths = Object.fromEntries(values.map(([key]) => [key, (key.match(/\[\]/g) ?? []).length]));
        const places = deepest ? deepest[1].map(([at]) => at) : [[]];
        for(const at of places) {
            const get = key => lookups[key].get(at.slice(0, depths[key]).join());
            const [a, b] = [calculate(left, get), calculate(right, get)];
            if(a === undefined || b === undefined) {
                if(keys.length > 1) continue; // lists of different lengths
                return false;
            }
            if(typeof a !== 'bigint' || typeof b !== 'bigint' || !OPERATORS[operator](a, b)) return false;
        }
    }
    const unique = list => new Set(list.map(item => typeof item === 'object' ? item.join() : item)).size === list.length;
    for(const { kind, name, from } of rules.words) {
        const list = args[name];
        if(kind === 'distinct' && !unique([...list])) return false;
        if(kind === 'noDoubles' && !unique(list.map(([a, b]) => a < b ? [a, b] : [b, a]))) return false;
        if((kind === 'sorted' || kind === 'rising') && ![...list].every((item, i) => i === 0 || (kind === 'rising' ? list[i - 1] < item : list[i - 1] <= item))) return false;
        if(kind === 'permutation' && !(unique(list) && list.every(item => item >= from && item < from + BigInt(list.length)))) return false;
        if(kind === 'sameLength' && new Set(list.map(item => item.length)).size > 1) return false;
        if((kind === 'even' || kind === 'odd')) {
            const found = valuesOf(name, args, free);
            if(!found) throw new Error(`what is ${name}`);
            if(!found.every(([, value]) => (value % 2n === 0n) === (kind === 'even'))) return false;
        }
        if(kind === 'tree' && !isTree(list)) return false;
        if(kind === 'searchTree' && !nodes.every(({ name }) => isSearchTree(args[name]))) return false;
    }
    for(const [key, options] of Object.entries(rules.options)) if(!args[key.slice(0, -2)].every(item => options.includes(item))) return false;
    for(const [name, characters] of Object.entries(rules.characters)) {
        const allowed = new Set(characters);
        if(![args[name]].flat(3).every(text => [...String(text)].every(char => allowed.has(char)))) return false;
    }
    return !rules.nodes || nodes.every(({ name }) => {
        const count = BigInt(args[name].filter(value => value !== null).length);
        return rules.nodes[0] <= count && count <= rules.nodes[1];
    });
}

function isTree(edges) {
    const parent = new Map();
    const find = node => {
        while(parent.has(node)) node = parent.get(node);
        return node;
    };
    return edges.every(([a, b]) => {
        const [from, to] = [find(a), find(b)];
        if(from !== to) parent.set(from, to);
        return from !== to;
    }) && new Set(edges.flatMap(([a, b]) => [a, b])).size === (edges.length && edges.length + 1);
}

function isSearchTree([root, ...rest]) {
    if(root === undefined) return true;
    const queue = [[root, null, null]];
    for(let i = 0; i < queue.length; i++) {
        const [value, low, high] = queue[i];
        if((low !== null && value <= low) || (high !== null && value >= high)) return false;
        const [left = null, right = null] = rest.splice(0, 2);
        if(left !== null) queue.push([left, low, value]);
        if(right !== null) queue.push([right, value, high]);
    }
    return true;
}

/** Makes arguments of about this size (of a list), which usually keep the rules. */
function makeInput(rules, params, r, { size, spread, isRectangle }) {
    const done = {};
    const busy = new Set();
    const args = {};
    const isSize = key => key.endsWith('.length') || rules.comparisons.some(({ operator, left, right }) => operator === '==' && ((left.key === key && right.key?.endsWith('.length')) || (right.key === key && left.key?.endsWith('.length'))));

    /** row has the values of the same row that are known already. */
    function range(key, row = {}) {
        let [low, high, exact] = [undefined, undefined, undefined];
        const get = other => other in row ? row[other] : other.includes('#') || other === key ? undefined : resolve(other);
        for(const { operator, left, right } of rules.comparisons) {
            for(const [own, term, sign] of [[left, right, operator], [right, left, { '<': '>', '<=': '>=', '>': '<', '>=': '<=' }[operator] ?? operator]]) {
                if(own.key !== key || keysOf(term).includes(key)) continue;
                const value = calculate(term, get);
                if(value === undefined) continue;
                if(sign === '==') exact = value;
                else if(sign === '<' || sign === '<=') high = [high, sign === '<' ? value - 1n : value].filter(x => x !== undefined).reduce((a, b) => a < b ? a : b);
                else if(sign === '>' || sign === '>=') low = [low, sign === '>' ? value + 1n : value].filter(x => x !== undefined).reduce((a, b) => a > b ? a : b);
            }
        }
        return exact !== undefined ? [exact, exact] : [low, high];
    }

    function resolve(key) {
        if(key in done) return done[key];
        if(busy.has(key) || key.includes('[]#') || key === 'Node.val') return undefined;
        busy.add(key);
        const [low, high] = range(key);
        busy.delete(key);
        if(low === undefined || high === undefined || low > high) return undefined;
        const most = isSize(key) ? low + BigInt(size) < high ? low + BigInt(size) : high : high;
        // The largest size often, and other numbers of all magnitudes
        done[key] = isSize(key) ? (r.int(0, 2) ? most : between(low, most)) : pick(low, most);
        return done[key];
    }
    const between = (low, high) => high <= low ? low : low + BigInt(Math.floor(r.next() * Number(high - low + 1n)));
    function pick(low, high) {
        if(high - low <= 20n) return between(low, high);
        const width = high - low;
        const limit = spread === 'narrow' ? 10n : spread === 'middle' ? 1000n : width;
        const start = low <= 0n && high >= 0n && spread !== 'wide' ? (-limit / 2n > low ? -limit / 2n : low) : low;
        return between(start, start + limit < high ? start + limit : high);
    }
    function number(key, row) {
        if(rules.options[key]) return r.pick(rules.options[key]);
        const [low, high] = range(key, row);
        if(low === undefined || high === undefined) throw new Error(`no limits for ${key}`);
        return low > high ? low : pick(low, high);
    }
    function lengthOf(key) {
        const found = resolve(key);
        if(found === undefined) throw new Error(`no limits for ${key}`);
        return Number(found);
    }
    const has = (kind, name) => rules.words.some(rule => rule.kind === kind && rule.name === name);
    function distinctly(name, count, make, keyOf = item => item) {
        if(!has('distinct', name) && !has('rising', name) && !has('noDoubles', name)) return Array.from({ length: count }, make);
        const found = new Map();
        for(let tries = 0; found.size < count && tries < count * 20 + 50; tries++) {
            const item = make(tries);
            found.set(keyOf(item), item);
        }
        return [...found.values()];
    }
    const lettersOf = name => {
        const characters = rules.characters[name];
        if(!characters) throw new Error(`no characters for ${name}`);
        return spread === 'wide' ? characters : r.shuffle([...characters]).slice(0, spread === 'narrow' ? 2 : 5);
    };
    const text = (letters, length) => Array.from({ length }, () => r.pick(letters)).join('');

    function make({ name, type }) {
        if(type === 'int' || type === 'long') return resolve(name) ?? (() => { throw new Error(`no limits for ${name}`); })();
        if(type === 'bool') return r.int(0, 1) === 1;
        if(type === 'char') return r.pick(rules.characters[name] ?? (() => { throw new Error(`no characters for ${name}`); })());
        if(type === 'string') {
            const letters = lettersOf(name);
            return text(letters, lengthOf(`${name}.length`));
        }
        if(type === 'TreeNode' || type === 'ListNode') return makeNodes(type);
        if(!Array.isArray(type)) throw new Error(`unknown type ${type}`);
        const item = type[0];
        const count = lengthOf(`${name}.length`);
        if(has('permutation', name)) {
            const { from } = rules.words.find(rule => rule.kind === 'permutation' && rule.name === name);
            return r.shuffle(Array.from({ length: count }, (_, i) => from + BigInt(i)));
        }
        const order = list => has('sorted', name) || has('rising', name) ? list.toSorted((a, b) => a < b ? -1 : a > b ? 1 : 0) : list;
        if(item === 'int' || item === 'long') return order(distinctly(name, count, () => number(`${name}[]`)));
        if(item === 'char') {
            const letters = lettersOf(name);
            return Array.from({ length: count }, () => r.pick(letters));
        }
        if(item === 'bool') return Array.from({ length: count }, () => r.int(0, 1) === 1);
        const width = (depthKey) => {
            const [low, high] = range(depthKey);
            if(low === undefined || high === undefined) throw new Error(`no limits for ${depthKey}`);
            const most = low + BigInt(size) < high ? low + BigInt(size) : high;
            return Number(r.int(0, 2) ? most : between(low, most));
        };
        if(item === 'string') {
            const letters = lettersOf(name);
            const same = has('sameLength', name) || isRectangle ? width(`${name}[].length`) : null;
            return order(distinctly(name, count, () => text(letters, same ?? width(`${name}[].length`))));
        }
        if(!Array.isArray(item) || Array.isArray(item[0])) throw new Error(`unknown type ${JSON.stringify(type)}`);
        const columns = Object.values(rules.columns).filter(key => key.startsWith(`${name}[]#`));
        if(columns.length > 0) {
            if(has('tree', name)) return makeTree(name, count, columns);
            return distinctly(name, count, () => {
                const row = {};
                for(const key of columns) row[key] = number(key, row);
                return columns.map(key => row[key]);
            }, ([a, b, ...others]) => has('noDoubles', name) ? (a < b ? [a, b] : [b, a]).join() : [a, b, ...others].join());
        }
        const same = isRectangle ? width(`${name}[].length`) : null;
        const cell = ['int', 'long'].includes(item[0]) ? () => number(`${name}[][]`) : item[0] === 'char' ? (letters => () => r.pick(letters))(lettersOf(name)) : null;
        if(!cell) throw new Error(`unknown type ${JSON.stringify(type)}`);
        return distinctly(name, count, () => Array.from({ length: same ?? width(`${name}[].length`) }, cell), row => row.join());
    }

    function makeTree(name, count, columns) {
        // Nodes start at 0 or 1, and there is one more than edges
        const [from] = range(columns[0]);
        const nodes = r.shuffle(Array.from({ length: count + 1 }, (_, i) => (from ?? 0n) + BigInt(i)));
        const reach = r.pick([1, 3, count + 1]); // a path, something like one, or bushy
        return r.shuffle(nodes.slice(1).map((node, i) => {
            const ends = r.shuffle([node, nodes[r.int(Math.max(0, i + 1 - reach), i)]]);
            const row = { [columns[0]]: ends[0], [columns[1]]: ends[1] };
            for(const key of columns.slice(2)) row[key] = number(key, row);
            return columns.map(key => row[key]);
        }));
    }

    function makeNodes(type) {
        if(!rules.nodes) throw new Error('no number of nodes');
        const [low, high] = rules.nodes;
        const count = Number(low + BigInt(size) < high ? low + BigInt(size) : high);
        if(type === 'ListNode') return Array.from({ length: count }, () => number('Node.val'));
        if(rules.words.some(({ kind }) => kind === 'searchTree')) throw new Error('search trees need more care');
        if(count === 0) return [];
        const items = [number('Node.val')];
        const density = r.pick([0.55, 0.75, 0.95]);
        let [placed, open] = [1, 2];
        while(placed < count) {
            // One child at least while nodes are missing
            const isLast = open === 1;
            const isNode = isLast || r.next() < density;
            items.push(isNode ? number('Node.val') : null);
            open += isNode ? 1 : -1;
            placed += isNode ? 1 : 0;
        }
        return items;
    }

    // Lists before the numbers that depend on them would do, too: resolve() goes where it has to
    for(const param of params) args[param.name] = make(param);
    return args;
}

module.exports = { keepsRules, makeInput, readRules };
