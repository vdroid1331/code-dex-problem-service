// Some tests in the dataset break the problem's own rules, so a correct solution can fail them.
// This checks rules such as "1 <= nums.length <= 10^5", "All the values of nums are unique." and
// "edges represents a valid tree." Rules it can't read are ignored.

const COMPARE = { '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b, '==': (a, b) => a === b, '!=': (a, b) => a !== b };
const NAME = '[A-Za-z_]\\w*';
const ITEMS = String.raw`(${NAME})((?:\[\w+\])*)`;

const isNodes = type => type === 'TreeNode' || type === 'ListNode';
const values = nodes => nodes.filter(value => value !== null);
const isDistinct = items => new Set(items.map(item => JSON.stringify(item, (_, value) => typeof value === 'bigint' ? `${value}n` : value))).size === items.length;

/** constraints: plain text lines. args: { name: value }. types: { name: type }, see signature.js. statement: to find what the columns are called. */
function meetsConstraints(constraints, args, types = {}, statement = '') {
    const names = { ...args, ...columnsOf(`${statement}\n${constraints.join('\n')}`, args) };
    // "m == grid.length" says what m is, if it isn't an argument
    for(const line of constraints) {
        const [, name, term] = line.match(new RegExp(`^(${NAME}) == (.+?)\\.?$`)) ?? [];
        if(!name || name in names) continue;
        const found = read(term, names);
        if(found?.items.length > 0 && new Set(found.items).size === 1) names[name] = found.items[0];
        else if(found?.items.length > 0) return false; // rows of different sizes
    }
    return constraints.every(line => RULES.every(rule => rule(line.trim().replace(/\.$/, ''), names, types) !== false));
}

/** "edges[i] = [ui, vi]" names the columns: { ui: { column: [...] }, vi: ... } */
function columnsOf(text, args) {
    const columns = {};
    for(const [, name, list] of text.matchAll(new RegExp(`(${NAME})\\[i\\] = \\[([\\w, ]+)\\]`, 'g'))) {
        const rows = args[name];
        const labels = list.split(',').map(label => label.trim());
        if(!Array.isArray(rows) || !rows.every(row => Array.isArray(row) && row.length === labels.length)) continue;
        labels.forEach((label, i) => {
            if(/^[a-z]\w*i$/i.test(label) && !(label in args)) columns[label] = { column: rows.map(row => row[i]) };
        });
    }
    return columns;
}

/**
 * The numbers a term stands for, as { items, isRow }, or undefined if it isn't understood.
 * isRow: there is one for each i, so that two of them are compared in pairs.
 */
function read(term, names) {
    term = term.trim();
    const number = term.replace(/(\d),(?=\d{3})/g, '$1').match(/^(-)?(?:(\d+) \* )?(\d+)(?:\^(\d+))?(?: - (\d+))?$/);
    if(number) {
        const [, minus, factor = 1, base, exponent = 1, less = 0] = number;
        const size = BigInt(factor) * BigInt(base) ** BigInt(exponent);
        return { items: [(minus ? -size : size) - BigInt(less)] };
    }
    const [, name, indexes, length, less = 0] = term.match(new RegExp(`^${ITEMS}(\\.length)?(?: - (\\d+))?$`)) ?? [];
    if(!name || !Object.hasOwn(names, name)) return undefined;
    // [0] and [n] are single items, not all of them, and [i][i] is a diagonal
    const letters = indexes.match(/\w+/g) ?? [];
    if(!letters.every(letter => /^[ijk]$/.test(letter) && !(letter in names)) || new Set(letters).size < letters.length) return undefined;
    if(names[name]?.column) return !indexes && !length && names[name].column.every(item => typeof item === 'bigint') ? { items: names[name].column.map(item => item - BigInt(less)), isRow: true } : undefined;
    const depth = letters.length;
    let items = [names[name]];
    for(let i = 0; i < depth; i++) {
        if(!items.every(Array.isArray)) return undefined;
        items = items.flat();
    }
    if(length) {
        if(!items.every(item => item?.length !== undefined)) return undefined;
        items = items.map(item => BigInt(item.length));
    }
    return items.every(item => typeof item === 'bigint') ? { items: items.map(item => item - BigInt(less)), isRow: indexes === '[i]', depth } : undefined;
}

function isTrue(left, operator, right) {
    const compare = COMPARE[operator];
    if(left.isRow && right.isRow) return left.items.length !== right.items.length || left.items.every((a, i) => compare(a, right.items[i]));
    // Such as grid[i][j] == grid[j][i], where it matters which belong together
    if((left.depth || left.isRow) && (right.depth || right.isRow)) return true;
    return left.items.every(a => right.items.every(b => compare(a, b)));
}

/** "0 <= ui, vi < n" */
function comparison(line, names) {
    const parts = line.split(/\s*(<=|>=|==|!=|<|>)\s*/);
    return parts.length < 3 || parts.every((operator, i) => {
        if(i % 2 === 0) return true;
        const [left, right] = [parts[i - 1], parts[i + 1]].map(side => side.split(/, (?!\d)/).map(term => read(term, names)));
        return left.every(a => right.every(b => !a || !b || isTrue(a, operator, b)));
    });
}

const strings = (value) => typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(strings) : typeof value === 'bigint' ? [String(value)] : [];

/** Turns "lowercase English letters, digits and '.'" into the characters, or undefined if there is more to it. */
function charactersOf(text) {
    let found = '';
    const take = (pattern, add) => {
        text = text.replace(pattern, (all, char) => {
            found += add ?? char;
            return ' ';
        });
    };
    take(/(?:'(.)'|"(.)")/g);
    if(/undefined/.test(found)) return undefined;
    take(/(?:lower-?case and upper-?case|upper-?case and lower-?case|lower-? ?case or upper-? ?case|upper(?:case)? and lower ?case) (?:English )?letters/gi, 'a-zA-Z');
    take(/lower-?case (?:English )?(?:letters|characters)|English lower-?case letters/gi, 'a-z');
    take(/upper-?case (?:English )?(?:letters|characters)|English upper-?case letters/gi, 'A-Z');
    take(/English letters/gi, 'a-zA-Z');
    take(/\bdigits\b/gi, '0-9');
    take(/\b(?:single )?spaces?\b/gi, ' ');
    take(/(?:^|\s)([01])(?=\s|$)/g);
    if(!found || /[^\s,]/.test(text.replace(/\b(?:only|either|of|or|and|the|characters?|letters?)\b/gi, ''))) return undefined;
    return new RegExp(`^[${found.replace(/[\]\\^]/g, '\\$&').replace(/-(?![zZ9])/g, '\\-')}]*$`);
}

/** "word1 and word2 consist of lowercase English letters", "grid[i][j] is either 0 or 1" */
function characters(line, names) {
    const [, subjects, text] = line.match(/^(.+?) (?:only )?(?:consists?|contains?|is|are)(?: (.*))$/) ?? [];
    const found = subjects?.split(/,? and |, /).map(subject => subject.match(new RegExp(`^(${NAME})(?:\\[[ijk]\\])*$`))?.[1]);
    if(!found?.every(name => name && Object.hasOwn(names, name) && !names[name]?.column)) return undefined;
    const allowed = charactersOf(text);
    return !allowed || found.every(name => strings(names[name]).every(value => allowed.test(value)));
}

/** "All the values of nums are unique", "nums contains distinct integers", "There are no repeated edges" */
function distinct(line, names, types) {
    const [, a, b, c, d] = line.match(new RegExp(`^(?:All (?:the )?(?:(?:values|elements|integers|numbers|strings|words|nodes|characters) (?:of|in) (?:the )?(${NAME})|(${NAME})(?:\\[i\\])?) (?:are|is) (?:unique|distinct)`
        + `|(${NAME}) (?:contains|consists of) (?:only )?(?:distinct|unique) (?:integers|values|elements|numbers|strings|characters)`
        + `|There are no (?:repeated|duplicate) (${NAME}))$`, 'i')) ?? [];
    if(/^All the (?:pairs|roads|edges)?.*\(\w+i, \w+i\) are (?:distinct|unique)$/i.test(line) || /^All (?:the )?pairs \(?\w+i, \w+i\)? are (?:distinct|unique)$/i.test(line)) {
        const labels = line.match(/\w+i(?=[,)])/g) ?? [];
        const columns = labels.map(label => names[label]?.column);
        return !columns.length || !columns.every(Boolean) || isDistinct(columns[0].map((_, i) => columns.map(column => column[i])));
    }
    const ofNodes = /(?:values|nodes) (?:of|in) (?:the )?(?:nodes in the )?tree/i.test(line) || /Node\.val are (?:unique|distinct)/i.test(line);
    if(ofNodes) {
        const tree = Object.keys(types).find(key => types[key] === 'TreeNode');
        return !tree || !/(?:unique|distinct)$/i.test(line) || isDistinct(values(names[tree]));
    }
    const name = a ?? b ?? c ?? d;
    const items = names[name];
    if(typeof items === 'string') return isDistinct([...items]);
    // The row of a list of lists, or its values? Both are possible
    if(!Array.isArray(items) || (Array.isArray(items[0]) && !b && !d)) return undefined;
    return isDistinct(isNodes(types[name]) ? values(items) : items);
}

/** "nums is sorted in non-decreasing order", "The list is guaranteed to be sorted in ascending order" */
function sorted(line, names, types) {
    const [, subject, strictly, order] = line.match(/^(.+?) (?:is|are) (?:guaranteed to be )?sorted in (?:a )?(strictly )?(ascending|increasing|non-decreasing|descending|decreasing|non-increasing) order$/i) ?? [];
    if(!subject) return undefined;
    const lists = Object.keys(types).filter(name => types[name] === 'ListNode');
    const found = /^(?:the|each|both) (?:linked )?lists?$/i.test(subject) ? lists : subject.replace(/^both /i, '').split(/,? and |, /);
    const isDown = /^(?:desc|decr|non-incr)/i.test(order);
    return found.every(name => {
        const items = names[name];
        if(!Array.isArray(items) || !items.every(item => typeof item === 'bigint')) return true;
        return items.every((item, i) => i === 0 || (isDown ? items[i - 1] >= item : items[i - 1] <= item) && !(strictly && items[i - 1] === item));
    });
}

/** "The number of nodes in the tree is in the range [1, 10^4]" */
function nodeCount(line, names, types) {
    const [, kind, from, to] = line.match(/^The number of nodes in (?:the|both|each|each of the)(?: linked| binary)? (trees?|lists?) is in the range \[([^,]+), ([^\]]+)\]$/i) ?? [];
    const [least, most] = [from, to].map(term => term && read(term, names)?.items[0]);
    if(least === undefined || most === undefined) return undefined;
    const type = /^tree/i.test(kind) ? 'TreeNode' : 'ListNode';
    return Object.keys(types).filter(name => types[name] === type).every(name => {
        const count = BigInt(values(names[name]).length);
        return least <= count && count <= most;
    });
}

/** "nums.length is even", "n is odd" */
function parity(line, names) {
    const [, term, kind] = line.match(/^(\S+) is (even|odd)$/) ?? [];
    return !term || read(term, names)?.items.every(item => (item % 2n === 0n) === (kind === 'even'));
}

/** "root is guaranteed to be a valid binary search tree" */
function searchTree(line, names, types) {
    if(!/\bis (?:guaranteed to be )?a (?:valid )?(?:binary search tree|BST)\b|\btree is (?:guaranteed to be )?a (?:valid )?binary search tree/i.test(line)) return undefined;
    return Object.keys(types).filter(name => types[name] === 'TreeNode').every(name => {
        const [root, ...rest] = names[name];
        if(root === undefined || root === null) return true;
        const queue = [[root, null, null]];
        for(let i = 0; i < queue.length; i++) {
            const [value, low, high] = queue[i];
            if((low !== null && value <= low) || (high !== null && value >= high)) return false;
            const [left = null, right = null] = rest.splice(0, 2);
            if(left !== null) queue.push([left, low, value]);
            if(right !== null) queue.push([right, value, high]);
        }
        return true;
    });
}

/** "The input is generated such that edges represents a valid tree" */
function validTree(line, names) {
    const [, subject] = line.match(new RegExp(`(?:^|such that )(${NAME}(?: and ${NAME})?) (?:represents?|forms?|is|are) (?:a )?valid trees?$`, 'i')) ?? [];
    return !subject || subject.split(' and ').every(name => {
        const edges = names[name];
        if(!Array.isArray(edges) || !edges.every(edge => Array.isArray(edge) && edge.length >= 2)) return true;
        const parent = new Map();
        const find = node => {
            while(parent.has(node)) node = parent.get(node);
            return node;
        };
        return edges.every(([a, b]) => {
            const [from, to] = [find(a), find(b)];
            if(a < 0n || b < 0n || from === to) return false;
            parent.set(from, to);
            return true;
        }) && new Set(edges.flatMap(([a, b]) => [a, b])).size <= edges.length + 1;
    });
}

/** "All the strings in words have the same length" */
function sameLength(line, names) {
    const [, name] = line.match(new RegExp(`^All (?:the )?(?:strings|words|elements) (?:in|of) (${NAME}) (?:have|are of|are) the same length$`, 'i')) ?? [];
    return !Array.isArray(names[name]) || new Set(names[name].map(item => item.length)).size <= 1;
}

const RULES = [comparison, characters, distinct, sorted, nodeCount, parity, searchTree, validTree, sameLength];

module.exports = { meetsConstraints };
