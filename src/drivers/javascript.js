const { emptyNode, lines, PLACEHOLDER, uses } = require('./common');

// Numbers in JavaScript are only exact up to 2^53, so a long is a bigint
const TYPES = { int: 'number', long: 'bigint', double: 'number', bool: 'boolean', char: 'string', ListNode: 'ListNode | null', TreeNode: 'TreeNode | null' };
function typeOf(type) {
    if(!Array.isArray(type)) return TYPES[type] ?? type;
    const item = typeOf(type[0]);
    return item.includes('|') ? `(${item})[]` : `${item}[]`;
}

const LIST_NODE = {
    JAVASCRIPT: `class ListNode {
    constructor(val = 0, next = null) {
        this.val = val;
        this.next = next;
    }
}`,
    TYPESCRIPT: `class ListNode {
    val: number;
    next: ListNode | null;
    constructor(val = 0, next: ListNode | null = null) {
        this.val = val;
        this.next = next;
    }
}`
};
const TREE_NODE = {
    JAVASCRIPT: `class TreeNode {
    constructor(val = 0, left = null, right = null) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}`,
    TYPESCRIPT: `class TreeNode {
    val: number;
    left: TreeNode | null;
    right: TreeNode | null;
    constructor(val = 0, left: TreeNode | null = null, right: TreeNode | null = null) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}`
};

/** Both languages have the same driver, but for the types. It is a block, so that its names are its own. */
function driver(language, signature, sortOutput) {
    const list = uses(signature, 'ListNode');
    const tree = uses(signature, 'TreeNode');
    const { name, params, returns } = signature;
    const any = language === 'TYPESCRIPT' ? ': any' : '';
    return {
        startSnippet: lines(list && LIST_NODE[language], tree && TREE_NODE[language]),
        endSnippet: lines(
            `{
    const $lines = process.getBuiltinModule("fs").readFileSync(0, "utf8").split("\\n");
    let $next = 0;
    const $line = () => ($lines[$next++] ?? "").replace(/\\r$/, "");
    const $items = () => $line().split(/\\s+/).filter(Boolean);
    const $parse${any} = {
        int: Number,
        long: BigInt,
        double: Number,
        bool: (text${any}) => text === "true",
        char: (text${any}) => text,
        string: (text${any}) => text,
    };

    const $read = (type${any})${any} => {
        if (Array.isArray(type)) {
            const size = Number($line());
            if (["int", "long", "double", "bool", "char"].includes(type[0])) return $items().map((text) => $parse[type[0]](text));
            return Array.from({ length: size }, () => $read(type[0]));
        }`,
            list && `        if (type === "ListNode") {
            return $read(["int"]).reduceRight((next${any}, value${any}) => new ListNode(value, next), null);
        }`,
            tree && `        if (type === "TreeNode") {
            $line();
            const nodes = $items().map((text) => (text === "null" ? null : new TreeNode(Number(text))));
            let child = 1;
            for (const node of nodes) {
                if (!node) continue;
                node.left = nodes[child++] ?? null;
                node.right = nodes[child++] ?? null;
            }
            return nodes[0] ?? null;
        }`,
            `        return $parse[type]($line());
    };

    const $write = (value${any})${any} => {
        if (typeof value === "string") return '"' + value.replace(/["\\\\]/g, "\\\\$&") + '"';
        if (Array.isArray(value) || ArrayBuffer.isView(value)) return "[" + Array.from(value${any && ' as any'}, $write).join(",") + "]";`,
            list && `        if (value instanceof ListNode) {
            const values = [];
            for (let node${any} = value; node; node = node.next) {
                if (values.push(node.val) > 1000000) throw new Error("The returned list has a cycle");
            }
            return "[" + values.join(",") + "]";
        }`,
            tree && `        if (value instanceof TreeNode) {
            const nodes${any} = [value];
            for (const node of nodes) if (node) nodes.push(node.left, node.right);
            while (!nodes.at(-1)) nodes.pop();
            return "[" + nodes.map((node${any}) => (node ? node.val : "null")).join(",") + "]";
        }`,
            `        return String(value ?? "${emptyNode(signature)}");
    };

    const $args = ${JSON.stringify(params.map(({ type }) => type))}.map($read);`,
            `    ${sortOutput ? 'let' : 'const'} $answer${any} = ${name}(...${any ? '($args as [any])' : '$args'});`,
            sortOutput && `    $answer = Array.from($answer).sort((a${any}, b${any}) => (a < b ? -1 : a > b ? 1 : 0)); // any order is accepted`,
            `    process.stdout.write(${['string', 'char'].includes(returns) ? '$answer'
                : '$write($answer)'} + "\\n");
}`
        )
    };
}

const JAVASCRIPT = {
    driver: (signature, sortOutput) => driver('JAVASCRIPT', signature, sortOutput),
    stub: ({ name, params, returns }) => lines(
        '/**',
        ...params.map(({ name, type }) => ` * @param {${typeOf(type)}} ${name}`),
        ` * @return {${typeOf(returns)}}`,
        ' */',
        `function ${name}(${params.map(({ name }) => name).join(', ')}) {\n    ${PLACEHOLDER}\n}`
    )
};

const TYPESCRIPT = {
    driver: (signature, sortOutput) => driver('TYPESCRIPT', signature, sortOutput),
    stub: ({ name, params, returns }) =>
        `function ${name}(${params.map(({ name, type }) => `${name}: ${typeOf(type)}`).join(', ')}): ${typeOf(returns)} {\n    ${PLACEHOLDER}\n}`
};

module.exports = { JAVASCRIPT, TYPESCRIPT };
