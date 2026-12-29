// Reads the values in LeetCode examples ("nums = [1,2], s = \"ab\"") and in
// Python output ("[1, None, True]"), and writes them as stdin for the drivers.

/** Parses one JSON or Python literal. Throws if anything is left over. */
function parseLiteral(text) {
    const parser = new Parser(text);
    const value = parser.value();
    parser.end();
    return value;
}

/** Parses "a = 1, b = [2]" into [['a', 1], ['b', [2]]]. */
function parseArguments(text) {
    const parser = new Parser(text);
    const args = [];
    do {
        args.push([parser.match(/[A-Za-z_]\w*/y), (parser.match(/=/y), parser.value())]);
    } while(parser.tryMatch(/,/y));
    parser.end();
    return args;
}

const WORDS = { true: true, True: true, false: false, False: false, null: null, None: null };
const ESCAPES = { n: '\n', t: '\t', r: '\r' };

class Parser {
    constructor(text) {
        this.text = text;
        this.position = 0;
    }

    tryMatch(pattern) {
        while(/\s/.test(this.text[this.position] ?? '')) this.position++;
        pattern.lastIndex = this.position;
        const match = pattern.exec(this.text);
        if(match) this.position = pattern.lastIndex;
        return match?.[0];
    }

    match(pattern) {
        const found = this.tryMatch(pattern);
        if(found === undefined) throw new Error(`Expected ${pattern} at ${this.position}`);
        return found;
    }

    end() {
        this.match(/$/y);
    }

    value() {
        if(this.tryMatch(/\[/y)) {
            const items = [];
            if(this.tryMatch(/\]/y)) return items;
            do items.push(this.value()); while(this.tryMatch(/,/y));
            this.match(/\]/y);
            return items;
        }
        const string = this.tryMatch(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/y);
        if(string !== undefined) return string.slice(1, -1).replace(/\\(.)/g, (_, c) => ESCAPES[c] ?? c);
        const number = this.tryMatch(/-?\d+(\.\d+)?(e[-+]?\d+)?(?![\w.])/y);
        // Big integers stay exact
        if(number !== undefined) return /^-?\d+$/.test(number) ? BigInt(number) : Number(number);
        const word = this.match(/[A-Za-z]+/y);
        if(!(word in WORDS)) throw new Error(`Unknown word ${word}`);
        return WORDS[word];
    }
}

const inRange = (value, bits) => typeof value === 'bigint' && BigInt.asIntN(bits, value) === value;

/** Whether a value can be passed as the type. Types are described in signature.js. */
function hasType(value, type) {
    if(Array.isArray(type)) return Array.isArray(value) && value.every(item => hasType(item, type[0]));
    switch(type) {
        case 'int': return inRange(value, 32);
        case 'long': return inRange(value, 64);
        case 'double': return typeof value === 'number' || inRange(value, 53);
        case 'bool': return typeof value === 'boolean';
        case 'char': return typeof value === 'string' && /^[!-~]$/.test(value);
        // Outer spaces would be lost: the checker ignores them at the end of a line
        case 'string': return typeof value === 'string' && /^[ -~]*$/.test(value) && value === value.trim();
        case 'ListNode': return hasType(value, ['int']);
        case 'TreeNode': return isTree(value);
        default: return false;
    }
}

/** Level order with null for missing children, where every value has a parent. */
function isTree(values) {
    if(!Array.isArray(values) || !values.every(value => value === null || inRange(value, 32))) return false;
    if(values.length === 0) return true;
    if(values[0] === null || values.at(-1) === null) return false;
    let slots = 1;
    for(const value of values) {
        if(slots-- === 0) return false;
        if(value !== null) slots += 2;
    }
    return true;
}

/** One value per line. Lists are their size, then their items: on one line if they are numbers or characters. */
function toStdin(value, type) {
    if(type === 'ListNode') return toStdin(value, ['int']);
    if(type === 'TreeNode') return `${value.length}\n${value.map(String).join(' ')}`;
    if(!Array.isArray(type)) return String(value);
    const hasOwnLines = Array.isArray(type[0]) || ['string', 'ListNode', 'TreeNode'].includes(type[0]);
    if(value.length === 0 && hasOwnLines) return '0';
    const separator = hasOwnLines ? '\n' : ' ';
    return `${value.length}\n${value.map(item => toStdin(item, type[0])).join(separator)}`;
}

/** What the drivers print. Only strings inside lists are quoted. */
function toStdout(value, nested = false) {
    if(Array.isArray(value)) return `[${value.map(item => toStdout(item, true)).join(',')}]`;
    if(typeof value === 'string' && nested) return `"${value.replace(/["\\]/g, '\\$&')}"`;
    return String(value);
}

module.exports = { parseLiteral, parseArguments, hasType, toStdin, toStdout };
