// Like specials.js, for objects and functions that keep something secret from the user's code. Each is written
// once, in a small language of its own, and becomes code of all languages:
//
// $x          a field: a parameter of judgeRun, or one of `state`
// @f(x)       another method of the same object
// let a = 1   a new int. `if a > b: c = 1; d = 2` and `while ...: ...` are on one line
// int(x)      a long as an int, and bits(x), code(ch), pair(a, b) are the number of bits, a letter from 0 on, and a list of two
// fail("..")  stops the program

const INDENT = '    ';
const capital = text => text[0].toUpperCase() + text.slice(1);
const small = text => text[0].toLowerCase() + text.slice(1);
const indent = (lines, by = 1) => lines.join('\n').replace(/^(?=.)/gm, INDENT.repeat(by));

const TYPES = {
    CPP: { bool: 'bool', long: 'long long', string: 'string', 'int[]': 'vector<int>', 'int[][]': 'vector<vector<int>>', 'long[]': 'vector<long long>', pair: 'vector<int>', buffer: 'char*' },
    JAVA: { bool: 'boolean', string: 'char[]', pair: 'List<Integer>', buffer: 'char[]' },
    PYTHON: { void: 'None', long: 'int', char: 'str', string: 'str', 'int[]': 'List[int]', pair: 'List[int]', buffer: 'List[str]' },
    JAVASCRIPT: { int: 'number', long: 'number', bool: 'boolean', char: 'string', 'int[]': 'number[]', pair: 'number[]', buffer: 'string[]' },
    C: { long: 'long long', string: 'char*', 'int[]': 'int*', 'int[][]': 'int**', 'long[]': 'long long*', pair: 'int*', buffer: 'char*' },
    GO: { void: '', long: 'int64', char: 'byte', 'int[]': '[]int', 'int[][]': '[][]int', 'long[]': '[]int64', pair: '[]int', buffer: '[]byte' }
};
const typeOf = (language, type) => TYPES[language][type] ?? type;

const parseList = text => text.split(',').map(item => item.trim()).filter(Boolean).map(item => {
    const [, type, name, value] = item.match(/^(\S+) (\w+)(?: = (.+))?$/);
    return { type, name, value };
});
function parseMethod(text) {
    const [, name, params, returns] = text.match(/^(\w+)\((.*)\) (\S+)$/);
    return { name, params: parseList(params), returns };
}

/** How a language calls a method, and spells a field. Without `type`, both are global. */
const methodName = (language, { type, goLower }, name) => language === 'C' && type ? small(type) + capital(name) : language === 'GO' && type && !goLower ? capital(name) : name;
function field(language, { type }, name) {
    if(!type) return language === 'PYTHON' ? `_judge_${name}` : `judge_${name}`;
    return { PYTHON: `self.__${name}`, JAVASCRIPT: `this.#${name}`, C: `api->${name}`, GO: `this.${name}` }[language] ?? name;
}

const CALLS = {
    CPP: { int: x => `(int)(${x})`, bits: x => `__builtin_popcount(${x})`, code: x => `(${x} - 'a')`, pair: x => `{${x}}`, fail: x => `throw runtime_error(${x})` },
    JAVA: { int: x => `(int) (${x})`, bits: x => `Integer.bitCount(${x})`, code: x => `(${x} - 'a')`, pair: x => `List.of(${x})`, fail: x => `throw new IllegalStateException(${x})` },
    PYTHON: { int: x => `int(${x})`, bits: x => `bin(${x}).count("1")`, code: x => `(ord(${x}) - 97)`, pair: x => `[${x}]`, fail: x => `raise RuntimeError(${x})` },
    JAVASCRIPT: { int: x => `Number(${x})`, bits: x => `(${x}).toString(2).replaceAll("0", "").length`, code: x => `(${x}.charCodeAt(0) - 97)`, pair: x => `[${x}]`, fail: x => `throw new Error(${x})` },
    C: { int: x => `(int)(${x})`, bits: x => `__builtin_popcount(${x})`, code: x => `(${x} - 'a')`, pair: x => `judge_pair(${x})`, fail: x => `judge_fail(${x})` },
    GO: { int: x => `int(${x})`, bits: x => `bits.OnesCount(uint(${x}))`, code: x => `int(${x}-'a')`, pair: x => `[]int{${x}}`, fail: x => `panic(${x})` }
};

function translate(language, api, method, line) {
    const own = name => field(language, api, name);
    const lengthOf = (name, index = '') => {
        const { type } = [...api.given, ...api.state].find(item => item.name === name);
        const items = own(name) + index;
        if(language === 'C') return type === 'string' ? `(int)strlen(${items})` : index ? `${own(`${name}ColSize`)}${index}` : own(`${name}Size`);
        return { CPP: `(int)${items}.size()`, JAVA: `${items}.length`, JAVASCRIPT: `${items}.length` }[language] ?? `len(${items})`;
    };
    const { returns } = method;
    let code = line.replace(/\$(\w+)(\[[^\]]*\])?\.length/g, (_, name, index) => lengthOf(name, index)).replace(/\$(\w+)/g, (_, name) => own(name))
        .replace(/@(\w+)\(/g, (_, name) => language === 'C' ? `${methodName(language, api, name)}(api, ` : `${api.type ? { PYTHON: 'self.', JAVASCRIPT: 'this.', GO: 'this.' }[language] ?? '' : ''}${methodName(language, api, name)}(`)
        .replace(/\b(int|bits|code|pair|fail)\(((?:[^()]|\([^()]*\))*)\)/g, (_, name, x) => CALLS[language][name](x));
    if(language === 'JAVASCRIPT' && returns === 'long') code = code.replace(/return (.*)$/, 'return Number($1)');
    if(language === 'PYTHON') return code.replace(/\blet /g, '').replace(/&&/g, 'and').replace(/\|\|/g, 'or').replace(/!(?!=)/g, 'not ').replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False');
    if(language === 'GO') code = code.replace(/\blet (\w+) =/g, '$1 :=');
    else code = code.replace(/\blet /g, language === 'JAVASCRIPT' ? 'let ' : 'int ');
    const [, word, condition, rest] = code.match(/^(if|while) (.*?): (.*)$/) ?? [];
    if(!word) return language === 'GO' ? code : `${code};`;
    if(language === 'GO') return `${word === 'if' ? 'if' : 'for'} ${condition} {\n${indent(rest.split('; '))}\n}`;
    return `${word} (${condition}) ${rest.includes('; ') ? `{\n${indent(rest.split('; ').map(part => `${part};`))}\n}` : `${rest};`}`;
}

/** The declaration of a method, without its body. */
function signature(language, api, { name, params, returns }) {
    const called = methodName(language, api, name);
    const type = typeOf(language, returns);
    const list = params.map(param => ({ GO: `${param.name} ${typeOf('GO', param.type)}`, PYTHON: `${param.name}: ${typeOf('PYTHON', param.type)}`, JAVASCRIPT: param.name }[language] ?? `${typeOf(language, param.type)} ${param.name}`));
    switch(language) {
        case 'PYTHON': return `def ${called}(${[...(api.type ? ['self'] : []), ...list].join(', ')}) -> ${type}:`;
        case 'JAVASCRIPT': return `${api.type ? '' : 'function '}${called}(${list.join(', ')})`;
        case 'GO': return `func ${api.type ? `(this *${goStruct(api)}) ` : ''}${called}(${list.join(', ')})${type && ` ${type}`}`;
        case 'C': return `${type} ${called}(${[...(api.type ? [`struct ${api.type}* api`] : []), ...list].join(', ') || 'void'})`;
        default: return `${type} ${called}(${list.join(', ')})`;
    }
}
const goStruct = ({ type, goPointer }) => goPointer ? type : `judge${type}`;

/** One line for each method that users may call. */
function docOf(language, api) {
    const comment = language === 'PYTHON' ? '#' : '//';
    const shown = api.methods.filter(({ name }) => !name.startsWith('judge')).map(method => {
        const { name, params, returns } = method;
        if(!api.type) return language === 'PYTHON' ? signature(language, api, method).slice(0, -1) : language === 'JAVASCRIPT' ? `${name}(${params.map(param => param.name).join(', ')}): ${typeOf(language, returns)}` : signature(language, api, method);
        const list = params.map(param => param.name).join(', ');
        const object = parseMethod(api.shown).params.find(param => param.type === api.type).name;
        if(language === 'GO' && api.goFunction) return `${api.goFunction}(${list}) ${typeOf(language, returns)}`;
        return { PYTHON: `${object}.${name}(${list}) -> ${typeOf(language, returns)}`, JAVASCRIPT: `${object}.${name}(${list}): ${typeOf(language, returns)}`, GO: `${object}.${methodName(language, api, name)}(${list}) ${typeOf(language, returns)}`.trim(), C: signature(language, api, method) }[language]
            ?? `${typeOf(language, returns)} ${api.type}::${name}(${params.map(param => `${typeOf(language, param.type)} ${param.name}`).join(', ')})`.replace('::', language === 'JAVA' ? '.' : '::');
    });
    return shown.map((line, i) => `${comment} ${i === 0 ? 'This is defined for you: ' : ''}${line}`).join('\n');
}

/** The object or the functions, which come before the user's code. */
function startOf(language, api) {
    const { type, given, state, methods } = api;
    const bodies = methods.map(method => {
        const lines = method.body.map(line => translate(language, api, method, line));
        if(language === 'PYTHON') {
            const globals = !type && method.body.some(line => /\$\w+ = /.test(line)) ? [`global ${[...given, ...state].map(({ name }) => field(language, api, name)).join(', ')}`] : [];
            return `${signature(language, api, method)}\n${indent([...globals, ...lines])}`;
        }
        return `${language === 'JAVA' && type ? 'public ' : ''}${signature(language, api, method)} {\n${indent(lines)}\n}`;
    });
    const fields = [...given, ...state];
    const declared = item => `${typeOf(language, item.type)} ${field(language, api, item.name)}`;
    if(language === 'C') {
        const sizes = ({ type: kind, name }) => [...(kind.endsWith('[]') ? [`int ${field('C', { type }, `${name}Size`).replace('api->', '')}`] : []), ...(kind.endsWith('[][]') ? [`int* ${name}ColSize`] : [])];
        const all = fields.flatMap(item => [declared(item).replace('api->', ''), ...sizes(item)]);
        const text = bodies.join('\n');
        return [
            text.includes('judge_fail(') && 'static void judge_fail(const char* reason) {\n    fputs(reason, stderr);\n    exit(1);\n}',
            text.includes('judge_pair(') && 'static int* judge_pair(int a, int b) {\n    int* pair = malloc(2 * sizeof(int));\n    pair[0] = a;\n    pair[1] = b;\n    return pair;\n}',
            type ? `struct ${type} {\n${indent(all.map(line => `${line};`))}\n};` : all.map(line => `static ${line};`).join('\n'),
            ...bodies
        ].filter(Boolean).join('\n');
    }
    if(!type) {
        if(language === 'JAVA') return `class ${api.parent} {\n${indent([...fields.map(item => `static ${declared(item)};`), ...bodies.map(body => body)])}\n}`;
        const starts = fields.map(item => ({ CPP: `${declared(item)};`, PYTHON: `${field(language, api, item.name)} = 0`, JAVASCRIPT: `let ${field(language, api, item.name)} = 0;`, GO: `var ${field(language, api, item.name)} ${typeOf('GO', item.type)}` }[language]));
        return [...starts, '', ...bodies].join('\n');
    }
    const names = given.map(({ name }) => name).join(', ');
    const value = item => item.value ?? item.name;
    switch(language) {
        case 'CPP': return `class ${type} {\n${indent(fields.map(item => `${declared(item)};`))}\npublic:\n${indent([
            `${type}(${given.map(item => `${typeOf('CPP', item.type)} ${item.name}`).join(', ')}) : ${fields.map(item => `${item.name}(${value(item)})`).join(', ')} {}`, ...bodies])}\n};`;
        case 'JAVA': return `class ${type} {\n${indent([...fields.map(item => `private ${declared(item)};`),
            `${type}(${given.map(item => `${typeOf('JAVA', item.type)} ${item.name}`).join(', ')}) {\n${indent(fields.map(item => `this.${item.name} = ${value(item)};`))}\n}`, ...bodies])}\n}`;
        case 'PYTHON': return `class ${type}:\n${indent([`def __init__(self, ${names}):\n${indent(fields.map(item => `self.__${item.name} = ${value(item)}`))}`, ...bodies])}`;
        case 'JAVASCRIPT': return `class ${type} {\n${indent([...fields.map(item => `#${item.name};`), `constructor(${names}) {\n${indent(fields.map(item => `this.#${item.name} = ${value(item)};`))}\n}`, ...bodies])}\n}`;
        case 'GO': return [
            `type ${goStruct(api)} struct {\n${indent(fields.map(item => `${item.name} ${typeOf('GO', item.type)}`))}\n}`,
            !api.goPointer && !api.goFunction && `type ${type} interface {\n${indent(methods.filter(({ name }) => !name.startsWith('judge')).map(method => methodName('GO', api, method.name) + signature('GO', {}, method).replace(/^[^(]*/, '')))}\n}`,
            ...bodies
        ].filter(Boolean).join('\n\n');
    }
}

/** The body of judgeRun. `cppAs` is how the object is passed there: '&' for a pointer. */
function bodyOf(language, api) {
    const { type, given, state, shown, result, cppAs = '' } = api;
    const { name, params, returns: declared } = parseMethod(shown);
    const returns = declared.replace('~', '');
    const fields = [...given, ...state];
    const semi = ['PYTHON', 'GO'].includes(language) ? '' : ';';
    const pass = item => language === 'JAVA' && item.type === 'string' ? `${item.name}.toCharArray()` : item.name;
    const all = item => language !== 'C' ? [[item.name, item.value ?? pass(item)]]
        : [[item.name, item.value ?? item.name], ...(item.type.endsWith('[]') ? [[`${item.name}Size`, `${item.name}Size`]] : []), ...(item.type.endsWith('[][]') ? [[`${item.name}ColSize`, `${item.name}ColSize`]] : [])];
    const values = fields.flatMap(all);
    const make = !type ? [
        ...(language === 'PYTHON' ? [`global ${fields.map(item => field(language, api, item.name)).join(', ')}`] : []),
        ...values.map(([key, value]) => `${language === 'JAVA' ? `${api.parent}.` : ''}${field(language, api, key)} = ${value}${semi}`)
    ] : [{
        CPP: `${type} api(${given.map(item => item.name).join(', ')});`, JAVA: `${type} api = new ${type}(${given.map(pass).join(', ')});`, PYTHON: `api = ${type}(${given.map(item => item.name).join(', ')})`,
        JAVASCRIPT: `const api = new ${type}(${given.map(item => item.name).join(', ')});`, C: `struct ${type} api = {${values.map(([, value]) => value).join(', ')}};`,
        GO: `api := &${goStruct(api)}{${values.map(([key, value]) => `${key}: ${value}`).join(', ')}}`
    }[language]];
    const passed = params.flatMap(param => {
        if(param.type === type) return [{ CPP: `${cppAs}api`, C: '&api', GO: api.goFunction ? `api.${methodName('GO', api, api.methods[0].name)}` : 'api' }[language] ?? 'api'];
        return [language === 'PYTHON' ? api.python?.[param.name] ?? param.name : param.name, ...(language === 'C' && param.type.endsWith('[]') ? [`${param.name}Size`] : [])];
    });
    if(language === 'C' && returns.endsWith('[]')) passed.push('returnSize');
    if(language === 'C' && returns.endsWith('[][]')) passed.push('returnColumnSizes');
    const call = `${{ CPP: 'Solution().', JAVA: 'new Solution().', PYTHON: 'Solution().' }[language] ?? ''}${name}(${passed.join(', ')})`;
    // On LeetCode, Java has a List there
    if(language === 'JAVA' && declared.endsWith('~')) return [...make, `return ${call}.stream().map(row -> row.stream().mapToInt(Integer::intValue).toArray()).toArray(int[][]::new);`].join('\n');
    if(api.repeat) return [...make, ...api.repeat[language].split('\n').map(line => line.replace('CALL', call))].join('\n');
    if(!result) return [...make, `return ${call}${semi}`].join('\n');
    return [...make, `${call}${semi}`, `return ${language === 'C' ? `${methodName('C', api, result)}(&api)` : `api.${methodName(language, api, result)}()`}${semi}`].join('\n');
}

const LANGUAGES = ['CPP', 'JAVA', 'PYTHON', 'JAVASCRIPT', 'C', 'GO'];

/** A special as specials.js has them. */
function hidden({ plain, given, state = '', methods, ...rest }) {
    const [, args] = plain.match(/^\((.*)\)/);
    const all = parseList(args.replaceAll('~', ''));
    const api = { ...rest, given: given ? all.filter(({ name }) => given.split(' ').includes(name)) : all, state: parseList(state), methods: Object.entries(methods).map(([text, body]) => ({ ...parseMethod(text), body: [body].flat() })) };
    return {
        plain, shown: rest.shown,
        doc: Object.fromEntries(LANGUAGES.map(language => [language, docOf(language, api)])),
        code: Object.fromEntries(LANGUAGES.map(language => [language, {
            ...(rest.parent && language === 'JAVA' && { parent: rest.parent }),
            start: [language === 'PYTHON' && rest.pythonStart, startOf(language, api)].filter(Boolean).join('\n\n'), body: bodyOf(language, api)
        }]))
    };
}

/** What stands for the objects in the stubs, where it isn't their name. */
const NAMES = {
    CPP: { Robot: 'Robot&', BinaryMatrix: 'BinaryMatrix&', GridMaster: 'GridMaster&', Street: 'Street*', CategoryHandler: 'CategoryHandler*', BigArray: 'BigArray*', InfiniteStream: 'InfiniteStream*', CustomFunction: 'CustomFunction&' },
    C: Object.fromEntries(['Robot', 'BinaryMatrix', 'GridMaster', 'Street', 'CategoryHandler', 'BigArray', 'InfiniteStream', 'CustomFunction', 'Sea', 'FontInfo'].map(name => [name, `struct ${name}*`])),
    GO: { Robot: '*Robot', CustomFunction: 'func(int, int) int' }
};

const STEP = ['let r = $row', 'let c = $col', 'if direction == \'U\': r = r - 1', 'if direction == \'D\': r = r + 1', 'if direction == \'L\': c = c - 1', 'if direction == \'R\': c = c + 1'];
const IS_FREE = '0 <= r && r < $grid.length && 0 <= c && c < $grid[0].length && $grid[r][c] != 0';

const reads4 = {
    given: 'file', state: 'int at = 0', parent: 'Reader4',
    methods: { 'read4(buffer buf4) int': ['let count = 0', 'while count < 4 && $at < $file.length: buf4[count] = $file[$at]; count = count + 1; $at = $at + 1', 'return count'] }
};

const objects = {
    robotRoom: hidden({
        type: 'Robot', plain: '(int[][] room, int row, int col) int', shown: 'cleanRoom(Robot robot) void', goPointer: true, result: 'judgeCleaned',
        state: 'int way = 0, int cleaned = 0',
        methods: {
            'move() bool': [
                'let r = $row', 'let c = $col', 'if $way == 0: r = r - 1', 'if $way == 1: c = c + 1', 'if $way == 2: r = r + 1', 'if $way == 3: c = c - 1',
                'if r < 0 || r >= $room.length || c < 0 || c >= $room[0].length || $room[r][c] == 0: return false', '$row = r', '$col = c', 'return true'
            ],
            'turnLeft() void': '$way = ($way + 3) % 4', 'turnRight() void': '$way = ($way + 1) % 4',
            'clean() void': 'if $room[$row][$col] == 1: $room[$row][$col] = 2; $cleaned = $cleaned + 1',
            'judgeCleaned() int': 'return $cleaned'
        }
    }),
    hiddenShips: hidden({
        type: 'Sea', plain: '(int[][] ships, int[] topRight, int[] bottomLeft) int', given: 'ships', shown: 'countShips(Sea sea, int[] topRight, int[] bottomLeft) int', goLower: true,
        state: 'int calls = 0', pythonStart: 'Point = collections.namedtuple("Point", ["x", "y"])', python: { topRight: 'Point(*topRight)', bottomLeft: 'Point(*bottomLeft)' },
        methods: {
            'judgeInside(int x, int y, int left, int right, int low, int high) int': ['if left <= x && x <= right && low <= y && y <= high: return 1', 'return 0'],
            'hasShips(int[] topRight, int[] bottomLeft) bool': [
                '$calls = $calls + 1', 'if $calls > 400: fail("Too many calls to hasShips")', 'let i = 0', 'let found = 0',
                'while i < $ships.length: let x = $ships[i][0]; let y = $ships[i][1]; i = i + 1; found = found + @judgeInside(x, y, bottomLeft[0], topRight[0], bottomLeft[1], topRight[1])', 'return found > 0'
            ],
        }
    }),
    binaryMatrix: hidden({
        type: 'BinaryMatrix', plain: '(int[][] mat) int', shown: 'leftMostColumnWithOne(BinaryMatrix binaryMatrix) int', state: 'int calls = 0',
        methods: { 'get(int row, int col) int': ['$calls = $calls + 1', 'if $calls > 1000: fail("Too many calls to get")', 'return $mat[row][col]'], 'dimensions() pair': 'return pair($mat.length, $mat[0].length)' }
    }),
    hiddenGrid: hidden({
        type: 'GridMaster', plain: '(int[][] grid, int row, int col, int targetRow, int targetCol) int', shown: 'findShortestPath(GridMaster master) int',
        methods: {
            'canMove(char direction) bool': [...STEP, `return ${IS_FREE}`], 'move(char direction) void': [...STEP, `if ${IS_FREE}: $row = r; $col = c`], 'isTarget() bool': 'return $row == $targetRow && $col == $targetCol'
        }
    }),
    hiddenCosts: hidden({
        type: 'GridMaster', plain: '(int[][] grid, int r1, int c1, int r2, int c2) int', shown: 'findShortestPath(GridMaster master) int', state: 'int row = r1, int col = c1',
        methods: {
            'canMove(char direction) bool': [...STEP, `return ${IS_FREE}`], 'move(char direction) int': [...STEP, `if !(${IS_FREE}): return -1`, '$row = r', '$col = c', 'return $grid[r][c]'],
            'isTarget() bool': 'return $row == $r2 && $col == $c2'
        }
    }),
    circularStreet: hidden({
        type: 'Street', plain: '(int[] doors, int k) int', given: 'doors', shown: 'houseCount(Street street, int k) int', cppAs: '&', state: 'int at = 0',
        methods: {
            'openDoor() void': '$doors[$at] = 1', 'closeDoor() void': '$doors[$at] = 0', 'isDoorOpen() bool': 'return $doors[$at] == 1',
            'moveRight() void': '$at = ($at + 1) % $doors.length', 'moveLeft() void': '$at = ($at + $doors.length - 1) % $doors.length'
        }
    }),
    circularStreet2: hidden({
        type: 'Street', plain: '(int[] doors, int k) int', given: 'doors', shown: 'houseCount(Street street, int k) int', cppAs: '&', state: 'int at = 0',
        methods: { 'closeDoor() void': '$doors[$at] = 0', 'isDoorOpen() bool': 'return $doors[$at] == 1', 'moveRight() void': '$at = ($at + 1) % $doors.length' }
    }),
    categories: hidden({
        type: 'CategoryHandler', plain: '(int[] categories) int', shown: 'numberOfCategories(int n, CategoryHandler categoryHandler) int', cppAs: '&',
        methods: { 'haveSameCategory(int a, int b) bool': ['if a < 0 || b < 0 || a >= $categories.length || b >= $categories.length: return false', 'return $categories[a] == $categories[b]'] }
    }),
    bigArray: hidden({
        type: 'BigArray', plain: '(int[] values, long[] ends) int', shown: 'countBlocks(BigArray nums) int', cppAs: '&', state: 'int block = 0',
        methods: {
            'at(long index) int': ['$block = 0', 'if index < 0 || index >= $ends[$ends.length - 1]: fail("The index is outside of the array")', 'while $ends[$block] <= index: $block = $block + 1', 'return $values[$block]'],
            'size() long': 'return $ends[$ends.length - 1]'
        }
    }),
    bitStream: hidden({
        type: 'InfiniteStream', plain: '(int[] bits, int[] pattern) int', given: 'bits', shown: 'findPattern(InfiniteStream infiniteStream, int[] pattern) int', cppAs: '&', state: 'int at = -1',
        methods: { 'next() int': ['$at = $at + 1', 'return $bits[$at % $bits.length]'] }
    }),
    customFunction: hidden({
        type: 'CustomFunction', plain: '(int function_id, int z) int[][]', given: 'function_id', shown: 'findSolution(CustomFunction customfunction, int z) int[][]~', goFunction: 'customFunction', goLower: true,
        methods: {
            'f(int x, int y) int': [
                'if $function_id == 1: return x + y', 'if $function_id == 2: return x * y', 'if $function_id == 3: return x * x + y', 'if $function_id == 4: return x + y * y', 'if $function_id == 5: return x * x + y * y',
                'if $function_id == 6: return (x + y) * (x + y)', 'if $function_id == 7: return x * x * x + y * y * y', 'if $function_id == 8: return x * x * y', 'return x * y * y'
            ]
        }
    }),
    fontInfo: hidden({
        type: 'FontInfo', plain: '(string text, int w, int h, int[] fonts, int[] widths) int', given: 'widths', shown: 'maxFont(string text, int w, int h, int[] fonts, FontInfo fontInfo) int',
        methods: { 'getWidth(int fontSize, char ch) int': 'return fontSize * $widths[code(ch)]', 'getHeight(int fontSize) int': 'return 2 * fontSize' }
    }),
    rand10: hidden({
        plain: '(int n) int[]', given: '-', state: 'long state = 12345', parent: 'SolBase', shown: 'rand10() int',
        methods: { 'rand7() int': ['$state = $state * 48271 % 2147483647', 'return int($state % 7) + 1'] },
        repeat: {
            CPP: 'vector<int> answer(n);\nfor (int& value : answer) value = CALL;\nreturn answer;', JAVA: 'int[] answer = new int[n];\nfor (int i = 0; i < n; i++) answer[i] = CALL;\nreturn answer;',
            PYTHON: 'return [CALL for _ in range(n)]', JAVASCRIPT: 'return Array.from({ length: n }, () => CALL);',
            C: 'int* answer = malloc(n * sizeof(int));\nfor (int i = 0; i < n; i++) answer[i] = CALL;\n*returnSize = n;\nreturn answer;', GO: 'answer := make([]int, n)\nfor i := range answer {\n    answer[i] = CALL\n}\nreturn answer'
        }
    }),
    commonSetBits: hidden({ plain: '(int n) int', parent: 'Problem', shown: 'findNumber() int', methods: { 'commonSetBits(int num) int': 'return bits($n & num)' } }),
    commonBits: hidden({ plain: '(int n) int', parent: 'Problem', shown: 'findNumber() int', methods: { 'commonBits(int num) int': ['let different = bits($n ^ num)', '$n = $n ^ num', 'return 30 - different'] } }),
    read4: hidden({
        plain: '(string file, int n) string', shown: 'read(char[] buf, int n) int', ...reads4,
        repeat: {
            CPP: 'string buf(n + 4, \'?\');\nint count = Solution().read(buf.data(), n);\nif (count < 0 || count > n) throw out_of_range("The returned number is wrong");\nreturn buf.substr(0, count);',
            JAVA: 'char[] buf = new char[n + 4];\nArrays.fill(buf, \'?\');\nint count = new Solution().read(buf, n);\nif (count < 0 || count > n) throw new IllegalStateException("The returned number is wrong");\nreturn new String(buf, 0, count);',
            PYTHON: 'buf = ["?"] * (n + 4)\ncount = Solution().read(buf, n)\nif not 0 <= count <= n:\n    raise ValueError("The returned number is wrong")\nreturn "".join(buf[:count])',
            JAVASCRIPT: 'const buf = Array(n + 4).fill("?");\nconst count = read(buf, n);\nif (!(count >= 0 && count <= n)) throw new Error("The returned number is wrong");\nreturn buf.slice(0, count).join("");',
            C: 'char* buf = malloc(n + 5);\nmemset(buf, \'?\', n + 4);\nint count = readFile(buf, n);\nif (count < 0 || count > n) {\n    fputs("The returned number is wrong", stderr);\n    exit(1);\n}\nbuf[count] = 0;\nreturn buf;',
            GO: 'buf := bytes.Repeat([]byte{\'?\'}, n+4)\nreturn string(buf[:solution(read4)(buf, n)])'
        }
    }),
    read4Again: hidden({
        plain: '(string file, int[] queries) string[]', shown: 'read(char[] buf, int n) int', ...reads4,
        repeat: {
            CPP: 'Solution solution;\nvector<string> answer;\nfor (int n : queries) {\n    string buf(n + 4, \'?\');\n    int count = solution.read(buf.data(), n);\n    if (count < 0 || count > n) throw out_of_range("The returned number is wrong");\n    answer.push_back(buf.substr(0, count));\n}\nreturn answer;',
            JAVA: 'Solution solution = new Solution();\nString[] answer = new String[queries.length];\nfor (int i = 0; i < queries.length; i++) {\n    char[] buf = new char[queries[i] + 4];\n    Arrays.fill(buf, \'?\');\n    int count = solution.read(buf, queries[i]);\n    if (count < 0 || count > queries[i]) throw new IllegalStateException("The returned number is wrong");\n    answer[i] = new String(buf, 0, count);\n}\nreturn answer;',
            PYTHON: 'solution = Solution()\nanswer = []\nfor n in queries:\n    buf = ["?"] * (n + 4)\n    count = solution.read(buf, n)\n    if not 0 <= count <= n:\n        raise ValueError("The returned number is wrong")\n    answer.append("".join(buf[:count]))\nreturn answer',
            JAVASCRIPT: 'return queries.map((n) => {\n    const buf = Array(n + 4).fill("?");\n    const count = read(buf, n);\n    if (!(count >= 0 && count <= n)) throw new Error("The returned number is wrong");\n    return buf.slice(0, count).join("");\n});',
            C: 'char** answer = malloc(queriesSize * sizeof(char*));\n*returnSize = queriesSize;\nfor (int i = 0; i < queriesSize; i++) {\n    int n = queries[i];\n    answer[i] = malloc(n + 5);\n    memset(answer[i], \'?\', n + 4);\n    int count = readFile(answer[i], n);\n    if (count < 0 || count > n) {\n        fputs("The returned number is wrong", stderr);\n        exit(1);\n    }\n    answer[i][count] = 0;\n}\nreturn answer;',
            GO: 'read := solution(read4)\nanswer := []string{}\nfor _, n := range queries {\n    buf := bytes.Repeat([]byte{\'?\'}, n+4)\n    answer = append(answer, string(buf[:read(buf, n)]))\n}\nreturn answer'
        }
    })
};
for(const name of ['read4', 'read4Again']) objects[name].stubs = {
    CPP: 'class Solution {\npublic:\n    // Writes to buf, and returns how many characters there are\n    int read(char* buf, int n) {\n        // Write your code here\n    }\n};',
    C: '// Writes to buf, and returns how many characters there are\nint readFile(char* buf, int n) {\n    // Write your code here\n}',
    GO: '// The function that you return writes to buf, and returns how many characters there are\nfunc solution(read4 func([]byte) int) func([]byte, int) int {\n    // Write your code here\n    return func(buf []byte, n int) int {\n        \n    }\n}'
};
objects.hiddenShips.stubs = {
    PYTHON: '# Point has x and y, and Point(1, 2) makes a new one\nclass Solution:\n    def countShips(self, sea: Sea, topRight: Point, bottomLeft: Point) -> int:\n        # Write your code here\n        pass'
};
// The number of elements isn't in the input
for(const [language, count] of Object.entries({ CPP: 'categories.size()', JAVA: 'categories.length', PYTHON: 'len(categories)', JAVASCRIPT: 'categories.length', C: 'categoriesSize', GO: 'len(categories)' })) {
    const code = objects.categories.code[language];
    code.body = code.body.replace('numberOfCategories(n,', `numberOfCategories(${count},`);
}

module.exports = { objects, NAMES };
