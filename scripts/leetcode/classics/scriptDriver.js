// The code around solutions of problems that only exist in JavaScript and TypeScript, and what users start with.

/**
 * Reads one argument per line, as JSON or as code such as `(a, b) => a + b`, and prints what `solve` returns.
 * Timers and dates come from a clock that jumps from one timer to the next. So a test takes no time,
 * and every solution gets the same times, also on a slow computer.
 */
const toDriver = ({ solve, isText = false, scope = [] }) => `{
    const $immediate = setImmediate;
    const $RealDate = Date;
    const $begin = Date.now();
    const $timers = new Map();
    let $now = 0;
    let $lastId = 0;

    const $start = (run, delay, args, every) => {
        const id = ++$lastId;
        $timers.set(id, { id, at: $now + Math.max(Number(delay) || 0, every ? 1 : 0), run: () => run(...args), every });
        return { id, ref() { return this; }, unref() { return this; }, hasRef: () => true, [Symbol.toPrimitive]: () => id };
    };
    const $stop = (timer) => { if (timer !== undefined && timer !== null) $timers.delete(Number(timer)); };
    globalThis.setTimeout = (run, delay, ...args) => $start(run, delay, args, false);
    globalThis.setInterval = (run, delay, ...args) => $start(run, delay, args, Math.max(Number(delay) || 0, 1));
    globalThis.setImmediate = (run, ...args) => $start(run, 0, args, false);
    globalThis.clearTimeout = globalThis.clearInterval = globalThis.clearImmediate = $stop;
    globalThis.performance = { now: () => $now };
    globalThis.Date = class Date extends $RealDate {
        constructor(...args) { super(...(args.length > 0 ? args : [$begin + $now])); }
        static now() { return $begin + $now; }
    };
    ${scope.map(name => `globalThis.${name} = ${name};\n    `).join('')}
    // Those of ours keep the order of their keys
    const $ours = new WeakSet();
    const $row = (row) => { $ours.add(row); return row; };
    const $text = (value) => {
        if (value === undefined) return "undefined";
        if (value === null) return "null";
        if (value instanceof Error) return $text(value.message);
        if (typeof value === "function") return "[function]";
        if (typeof value === "string") return JSON.stringify(value);
        if (typeof value !== "object") return String(value);
        if (Array.isArray(value)) return "[" + Array.from(value, (item) => $text(item)).join(",") + "]";
        const keys = Object.keys(value);
        if (!$ours.has(value)) keys.sort();
        return "{" + keys.map((key) => JSON.stringify(key) + ":" + $text(value[key])).join(",") + "}";
    };
    const $sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const $settle = async (promise, name) => {
        try {
            const resolved = await promise;
            return $row({ resolved, ...(name && { [name]: $now }) });
        } catch (error) {
            return $row({ rejected: error, ...(name && { [name]: $now }) });
        }
    };

    const $read = (line) => {
        try {
            return JSON.parse(line);
        } catch {
            return (0, eval)("(" + line + ")");
        }
    };
    const $solve = ${solve};

    process.on("unhandledRejection", () => {});
    (async () => {
        const lines = process.getBuiltinModule("fs").readFileSync(0, "utf8").replace(/\\r/g, "").split("\\n");
        let end;
        (async () => $solve(...lines.slice(0, $solve.length).map($read)))().then((value) => { end = { value }; }, (error) => { end = { error }; });
        for (;;) {
            await new Promise((resolve) => $immediate(resolve)); // all promises go on first
            if (end) break;
            let next;
            for (const timer of $timers.values()) if (!next || timer.at < next.at) next = timer;
            if (!next) throw new Error("A promise was never resolved or rejected");
            $now = next.at;
            if (next.every) next.at += next.every;
            else $timers.delete(next.id);
            next.run();
        }
        if ("error" in end) throw end.error;
        process.stdout.write(${isText ? 'typeof end.value === "string" ? end.value + "\\n" : $text(end.value) + " is no string\\n"' : '$text(end.value) + "\\n"'});
    })().catch((error) => $immediate(() => { throw error; }));
}`;

/** Splits at commas that aren't inside of brackets. */
function splitList(text) {
    const parts = [''];
    let depth = 0;
    for(const [i, char] of [...text].entries()) {
        if('([{<'.includes(char)) depth++;
        if(')]}'.includes(char) || char === '>' && text[i - 1] !== '=') depth--;
        if(char === ',' && depth === 0) parts.push('');
        else parts[parts.length - 1] += char;
    }
    return parts.map(part => part.trim()).filter(Boolean);
}

/** `sum(a: number, b: number): number` as its name, parameters and result. */
function readHead(head) {
    const [, name, generic] = head.match(/^(\w+)(<\w+>)?/);
    const from = name.length + (generic?.length ?? 0) + 1;
    let depth = 0;
    const end = [...head].findIndex(char => (depth += char === '(' ? 1 : char === ')' ? -1 : 0) === 0 && char === ')');
    const list = head.slice(from, end);
    return { name, generic: generic ?? '', list, returns: head.slice(end + 1).replace(/^:\s*/, ''), params: splitList(list).map(part => {
        const [, dots, param, type] = part.match(/^(\.{3})?(\w+)\??:\s*(.*?)(?: = .*)?$/);
        return { dots: dots ?? '', name: param, type };
    }) };
}

/** The type of TypeScript in the way that comments of JavaScript have it. */
function toDocType(type) {
    if(/^(number|string|boolean|void)$/.test(type)) return type;
    if(/\]$/.test(type)) return 'Array';
    if(/=>|^Function$|^Fn$/.test(type)) return 'Function';
    return type.match(/^(Promise|Generator|Date)\b/)?.[1] ?? (/^(Record|object)\b/.test(type) ? 'Object' : '*');
}

const docOf = ({ params, returns }, indent = '') => [
    '/**', ...params.map(({ dots, name, type }) => ` * @param {${dots}${toDocType(dots ? type.replace(/\[\]$/, '') : type)}} ${name}`), ...(returns ? [` * @return {${toDocType(returns)}}`] : []), ' */'
].map(line => indent + line).join('\n');
const namesOf = ({ params }) => params.map(({ dots, name }) => dots + name).join(', ');

/** What users start with, for `code` as in scriptSpecs.js: [JavaScript, TypeScript]. */
function toStarters({ functions = [], kind = '', types, prototype, className, create, methods = [] }) {
    const js = [];
    const ts = types ? [types] : [];
    const empty = '{\n    \n}';
    for(const head of functions.map(readHead)) {
        const { name, generic, list, returns } = head;
        if(prototype) {
            const type = prototype === 'Array' ? 'Array<T>' : prototype;
            js.push(`${docOf(head)}\n${prototype}.prototype.${name} = function(${namesOf(head)}) ${empty};`);
            ts.push(`interface ${type} {\n    ${name}(${list}): ${returns};\n}\n\n${prototype}.prototype.${name} = function (${list}): ${returns} ${empty};`);
        } else {
            js.push(`${docOf(head)}\nvar ${name} = ${kind === 'async' ? 'async ' : ''}function${kind === '*' ? '*' : ''}(${namesOf(head)}) ${empty};`);
            ts.push(`${kind === 'async' ? 'async ' : ''}function${kind === '*' ? '*' : ''} ${name}${generic}(${list}): ${returns} ${empty}`);
        }
    }
    if(className) {
        const heads = [...(create === undefined ? [] : [readHead(`constructor(${create})`)]), ...methods.map(readHead)];
        const body = '{\n        \n    }';
        js.push(`class ${className} {\n${heads.map(head => `${docOf(head, '    ')}\n    ${head.name}(${namesOf(head)}) ${body}`).join('\n\n')}\n}`);
        ts.push(`class ${className} {\n${heads.map(head => `    ${head.name}(${head.list})${head.returns ? `: ${head.returns}` : ''} ${body}`).join('\n\n')}\n}`);
    }
    return [js.join('\n\n'), ts.join('\n\n')];
}

function toStubs({ code, ...spec }) {
    const [js, ts] = toStarters(code);
    const endSnippet = `\n${toDriver(spec)}`;
    return [
        { language: 'JAVASCRIPT', startSnippet: '', userSnippet: js, endSnippet },
        { language: 'TYPESCRIPT', startSnippet: '', userSnippet: ts, endSnippet }
    ];
}

module.exports = { toStubs };
