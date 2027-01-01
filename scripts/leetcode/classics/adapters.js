// Lets src/drivers judge what isn't a method that returns its answer: classes, methods that change
// their argument, and those with special nodes or an API. An adapter goes between the user's code and
// the driver. It is a plain method, `judgeRun`, that calls the user's code and returns what is compared.
const { drivers } = require('../../../src/drivers');
const { fromTypeName } = require('../../../src/drivers/signature');
const { NAMES: OBJECT_NAMES } = require('./hiddenObjects');
const { changes } = require('./moreSpecials');
const specials = require('./specials');

const LANGUAGES = ['CPP', 'JAVA', 'PYTHON', 'JAVASCRIPT', 'TYPESCRIPT', 'C', 'GO'];
const WITH_CLASSES = ['CPP', 'JAVA', 'PYTHON'];
const BODY = { PYTHON: '# Write your code here\n        pass' };
const bodyOf = language => BODY[language] ?? '// Write your code here';
const capital = text => text[0].toUpperCase() + text.slice(1);
const small = text => text[0].toLowerCase() + text.slice(1);

/**
 * Reads "rotate(int[] nums, int k) void". A ~ after a type means a List in Java, as on LeetCode.
 * A method that returns "void" changes its first argument. One that returns "count" does, too, and
 * says how many items of it are left.
 */
function parseMethod(text) {
    const [, name, list, returns] = text.match(/^(\w+)\((.*)\) (\S+)$/);
    const params = list.split(',').filter(Boolean).map(param => {
        const [type, paramName] = param.trim().split(' ');
        return { name: paramName, type: fromTypeName(type.replace('~', '')), asList: type.endsWith('~') };
    });
    return { name, params, returns: fromTypeName(returns.replace('~', '')), asList: returns.endsWith('~') };
}

const BOXED = { int: 'Integer', long: 'Long', double: 'Double', bool: 'Boolean', char: 'Character', string: 'String' };
const JAVA = { bool: 'boolean', string: 'String' };
const listOf = type => Array.isArray(type) ? `List<${listOf(type[0])}>` : BOXED[type] ?? type;
const javaType = ({ type, asList }) => asList ? listOf(type) : Array.isArray(type) ? `${javaType({ type: type[0] })}[]` : JAVA[type] ?? type;

/** How the special types of a few problems are called, where it isn't their name. */
const NAMES = {
    CPP: { Node: 'Node*', ImmutableListNode: 'ImmutableListNode*', ArrayReader: 'const ArrayReader&', MountainArray: 'MountainArray&', Master: 'Master&' },
    PYTHON: { Node: 'Optional[Node]', ImmutableListNode: 'Optional[ImmutableListNode]', void: 'None' },
    JAVASCRIPT: { Node: '_Node | null', ImmutableListNode: 'ImmutableListNode | null' },
    TYPESCRIPT: { Node: '_Node | null', ImmutableListNode: 'ImmutableListNode | null' },
    C: {
        Node: 'struct Node*', ImmutableListNode: 'struct ImmutableListNode*', ArrayReader: 'struct ArrayReader*', MountainArray: 'struct MountainArray*', Master: 'Master*',
        HtmlParser: 'struct HtmlParser*', NestedInteger: 'struct NestedInteger*', Interval: 'struct Interval'
    },
    GO: { Node: '*Node', ArrayReader: '*ArrayReader', MountainArray: '*MountainArray', Master: '*Master', Interval: '*Interval', NestedInteger: '*NestedInteger', void: '' }
};
for(const [language, names] of Object.entries(OBJECT_NAMES)) Object.assign(NAMES[language], names);

/** What users start with, for one method. */
function stubOf(language, { name, params, returns, asList }) {
    const rename = type => typeof type === 'string' ? NAMES[language]?.[type] ?? type : [rename(type[0]).replace?.(' | null', '') ?? rename(type[0])];
    const signature = { name, returns: rename(returns === 'count' ? 'int' : returns), params: params.map(param => ({ ...param, type: rename(param.type) })) };
    if(language === 'JAVA') {
        const list = params.map(param => `${javaType(param)} ${param.name}`).join(', ');
        return `class Solution {\n    public ${javaType({ type: signature.returns, asList })} ${name}(${list}) {\n        // Write your code here\n    }\n}`;
    }
    return drivers[language].stub(signature).replace(/\) {2}\{/, ') {');
}

const indent = (text, by) => text.replace(/^(?=.)/gm, ' '.repeat(by));

/** The method that the driver calls, with this body. */
function adapterOf(language, plain, body) {
    const stub = drivers[language].stub(plain).replace(/^(\/\/.*\n)+/, '').replace(/\/\*\*[\s\S]*?\*\/\n/, '').replace('class Solution', 'class Adapter');
    return stub.replace(bodyOf(language), () => indent(body, WITH_CLASSES.includes(language) ? 8 : 4).trimStart());
}

/** A driver for an adapter. `shown` has the types that users see. */
function driverOf(language, plain, shown, { imports = '', start = '', glue = '', body }) {
    const { startSnippet } = drivers[language].driver({ ...plain, returns: [plain.returns, shown] }, false);
    const { endSnippet } = drivers[language].driver(plain, false);
    return {
        startSnippet: [imports, startSnippet, start].filter(Boolean).join('\n\n'),
        endSnippet: [glue, adapterOf(language, plain, body), endSnippet.replace('Solution().judgeRun', 'Adapter().judgeRun')].filter(Boolean).join('\n\n')
    };
}

/** What a C function gets for its parameters: lists have their sizes in further ones. */
const depthOf = type => Array.isArray(type) ? 1 + depthOf(type[0]) : 0;
const argsOf = (language, params) => params.flatMap(({ name, type }) => language !== 'C' ? [name]
    : [name, ...(depthOf(type) > 0 ? [`${name}Size`] : []), ...(depthOf(type) > 1 ? [`${name}ColSize`] : [])]).join(', ');
const callOf = (language, name) => ({ CPP: 'Solution().', JAVA: 'new Solution().', PYTHON: 'Solution().' }[language] ?? '') + name;

/** Methods that change their first argument, which is then what is compared. */
function changing(method) {
    const { name, params, returns } = method;
    const [{ name: first, type }] = params;
    const plain = { name: 'judgeRun', params, returns: type };
    const size = `if (count < 0 || count > ${first}`;
    return language => {
        const call = `${callOf(language, name)}(${argsOf(language, params)})`;
        const end = language === 'PYTHON' ? '' : language === 'GO' ? '' : ';';
        const sizes = language === 'C' && depthOf(type) > 0 ? `*returnSize = ${first}Size;\n${depthOf(type) > 1 ? `*returnColumnSizes = ${first}ColSize;\n` : ''}` : '';
        const body = returns === 'void' ? `${call}${end}\n${sizes}return ${first}${end}` : {
            CPP: `int count = ${call};\n${size}.size()) throw out_of_range("The returned number is wrong");\n${first}.resize(count);\nreturn ${first};`,
            JAVA: `int count = ${call};\n${size}.length) throw new IllegalStateException("The returned number is wrong");\nreturn Arrays.copyOf(${first}, count);`,
            PYTHON: `count = ${call}\nif not isinstance(count, int) or not 0 <= count <= len(${first}):\n    raise ValueError("The returned number is wrong")\nreturn ${first}[:count]`,
            JAVASCRIPT: `const count = ${call};\nif (!(count >= 0 && count <= ${first}.length)) throw new Error("The returned number is wrong");\nreturn ${first}.slice(0, count);`,
            C: `int count = ${call};\n${size}Size) {\n    fputs("The returned number is wrong", stderr);\n    exit(1);\n}\n*returnSize = count;\nreturn ${first};`,
            GO: `return ${first}[:${call}]`
        }[language === 'TYPESCRIPT' ? 'JAVASCRIPT' : language];
        return { ...driverOf(language, plain, params, { body }), userSnippet: withDefinitions(language, method) };
    };
}

/**
 * Classes. The input has the arguments of the constructor, and then the calls: how many, and one per line,
 * such as "put 1 10". Lists are written like [1,2] or [a,b] there, and _ is a space where a method gets a character. The output has what each returned, and null for nothing.
 */
function classOf({ className, init, calls, change }) {
    const { params: made } = parseMethod(`init(${init}) void`);
    const methods = calls.map(parseMethod);
    const plain = { name: 'judgeRun', params: [...made, { name: 'calls', type: ['string'] }], returns: 'string' };
    const same = text => text;
    return language => {
        const { start, glue, body = same, stub = same } = changes[change]?.[language] ?? changes[change]?.[{ TYPESCRIPT: 'JAVASCRIPT' }[language]] ?? {};
        return {
            ...driverOf(language, plain, made, { start, glue: [GLUE[language], glue].filter(Boolean).join('\n'), body: body(BODIES[language](className, made, methods)) }),
            userSnippet: [...definitions(language, made), stub(CLASS_STUBS[language](className, made, methods))].join('\n')
        };
    };
}

const typeIn = (language, type) => drivers[language].stub({ name: 'x', params: [], returns: type });
const cppType = type => typeIn('CPP', type).match(/ {4}(.*) x\(/)[1];
const cType = type => typeIn('C', type).match(/^(.*) x\(/m)[1];
const goType = type => typeIn('GO', type).match(/^func x\(\) (.*) \{/m)[1];
const pythonType = type => typeIn('PYTHON', type).match(/-> (.*):/)[1];
const jsType = type => type === 'void' ? 'void' : typeIn('TYPESCRIPT', type).match(/\(\): (.*) \{/)[1];
const isList = type => Array.isArray(type);
const kindOf = type => isList(type) ? (type[0] === 'string' ? 'Words' : 'List') : capital(type);
/** In Java, some lists are a List on LeetCode, and the driver has arrays. */
const toJavaList = (type, code) => type[0] === 'string' ? `Arrays.asList(${code})`
    : isList(type[0]) ? `Arrays.stream(${code}).map(row -> ${toJavaList(type[0], 'row')}).collect(Collectors.toList())` : `Arrays.stream(${code}).boxed().collect(Collectors.toList())`;
const javaArg = ({ type, asList }, code) => asList ? toJavaList(type, code) : code;

const cParams = params => params.flatMap(({ name, type }) => [`${cType(type)} ${name}`, ...(depthOf(type) > 0 ? [`int ${name}Size`] : []), ...(depthOf(type) > 1 ? [`int* ${name}ColSize`] : [])]);

const CLASS_STUBS = {
    CPP: (name, made, methods) => {
        const list = params => params.map(({ name, type }) => `${cppType(type)}${isList(type) ? '&' : ''} ${name}`).join(', ');
        return `class ${name} {\npublic:\n    ${name}(${list(made)}) {\n        // Write your code here\n    }\n${methods.map(m => `\n    ${cppType(m.returns)} ${m.name}(${list(m.params)}) {\n        \n    }\n`).join('')}};`;
    },
    JAVA: (name, made, methods) => {
        const list = params => params.map(param => `${javaType(param)} ${param.name}`).join(', ');
        return `class ${name} {\n    public ${name}(${list(made)}) {\n        // Write your code here\n    }\n${methods.map(m => `\n    public ${javaType({ type: m.returns, asList: m.asList })} ${m.name}(${list(m.params)}) {\n        \n    }\n`).join('')}}`;
    },
    PYTHON: (name, made, methods) => {
        const list = params => ['self', ...params.map(({ name, type }) => `${name}: ${pythonType(type)}`)].join(', ');
        return `class ${name}:\n    def __init__(${list(made)}):\n        # Write your code here\n        pass\n${methods.map(m => `\n    def ${m.name}(${list(m.params)}) -> ${m.returns === 'void' ? 'None' : pythonType(m.returns)}:\n        pass\n`).join('')}`.trimEnd();
    },
    JAVASCRIPT: (name, made, methods) => {
        const doc = (params, returns) => [...params.map(({ name, type }) => `     * @param {${jsType(type)}} ${name}`), ...(returns ? [`     * @return {${jsType(returns)}}`] : [])];
        const withDoc = (rows, code) => `${rows.length > 0 ? `    /**\n${rows.join('\n')}\n     */\n` : ''}${code}`;
        const list = params => params.map(({ name }) => name).join(', ');
        return `class ${name} {\n${withDoc(doc(made), `    constructor(${list(made)}) {\n        // Write your code here\n    }\n`)}${methods.map(m => `\n${withDoc(doc(m.params, m.returns), `    ${m.name}(${list(m.params)}) {\n        \n    }\n`)}`).join('')}}`;
    },
    TYPESCRIPT: (name, made, methods) => {
        const list = params => params.map(({ name, type }) => `${name}: ${jsType(type)}`).join(', ');
        return `class ${name} {\n    constructor(${list(made)}) {\n        // Write your code here\n    }\n${methods.map(m => `\n    ${m.name}(${list(m.params)}): ${jsType(m.returns)} {\n        \n    }\n`).join('')}}`;
    },
    C: (name, made, methods) => {
        const self = small(name);
        const list = m => [`${name}* obj`, ...cParams(m.params), ...(isList(m.returns) ? ['int* returnSize'] : []), ...(depthOf(m.returns) > 1 ? ['int** returnColumnSizes'] : [])].join(', ');
        return `typedef struct {\n    // Write your code here\n} ${name};\n\n${name}* ${self}Create(${cParams(made).join(', ') || 'void'}) {\n    \n}\n${methods.map(m => `\n${cType(m.returns)} ${self}${capital(m.name)}(${list(m)}) {\n    \n}\n`).join('')}\nvoid ${self}Free(${name}* obj) {\n    \n}`;
    },
    GO: (name, made, methods) => {
        const list = params => params.map(({ name, type }) => `${name} ${goType(type)}`).join(', ');
        return `type ${name} struct {\n    // Write your code here\n}\n\nfunc Constructor(${list(made)}) ${name} {\n    \n}\n${methods.map(m => `\nfunc (this *${name}) ${capital(m.name)}(${list(m.params)}) ${m.returns === 'void' ? '' : `${goType(m.returns)} `}{\n    \n}\n`).join('')}`.trimEnd();
    }
};

/** Functions that read the arguments of a call, and write what it returned. */
const GLUE = {
    CPP: `namespace judge {
template <class T>
void read(istream& in, T& x) { in >> x; }
void read(istream& in, char& x) {
    in >> x;
    if (x == '_') x = ' ';
}
template <class T>
void read(istream& in, vector<T>& items) {
    string text;
    in >> text;
    for (char& c : text) if (c == '[' || c == ']' || c == ',') c = ' ';
    istringstream values(text);
    for (T x; values >> x;) items.push_back(x);
}
string show(bool x) { return x ? "true" : "false"; }
string show(int x) { return to_string(x); }
string show(long long x) { return to_string(x); }
string show(double x) { ostringstream out; out << setprecision(15) << x; return out.str(); }
string show(const string& x) { return '"' + x + '"'; }
string show(char x) { return show(string(1, x)); }
template <class T>
string show(const vector<T>& items) {
    string out = "[";
    for (size_t i = 0; i < items.size(); i++) out += (i ? "," : "") + show(items[i]);
    return out + "]";
}
}  // namespace judge`,
    JAVA: `class Judge {
    static int readInt(String text) { return Integer.parseInt(text); }
    static long readLong(String text) { return Long.parseLong(text); }
    static char readChar(String text) { return text.charAt(0) == '_' ? ' ' : text.charAt(0); }
    static String readString(String text) { return text; }
    static String[] readWords(String text) { return text.substring(1, text.length() - 1).split(","); }
    static int[] readList(String text) {
        String values = text.substring(1, text.length() - 1);
        return values.isEmpty() ? new int[0] : Arrays.stream(values.split(",")).mapToInt(Integer::parseInt).toArray();
    }
    static String show(Object value) {
        if (value instanceof String || value instanceof Character) return "\\"" + value + "\\"";
        if (value instanceof double[]) return Arrays.toString((double[]) value).replace(" ", "");
        if (value instanceof int[]) return Arrays.toString((int[]) value).replace(" ", "");
        if (value instanceof Object[]) return show(Arrays.asList((Object[]) value));
        if (value instanceof List) {
            StringJoiner out = new StringJoiner(",", "[", "]");
            for (Object item : (List<?>) value) out.add(show(item));
            return out.toString();
        }
        return String.valueOf(value);
    }
}`,
    PYTHON: `def _judge_show(value):
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        return '"' + value + '"'
    if isinstance(value, (list, tuple)):
        return "[" + ",".join(map(_judge_show, value)) + "]"
    return str(value)`,
    JAVASCRIPT: 'const judgeShow = (value) => (value === undefined || value === null ? "null" : typeof value === "bigint" ? String(value) : JSON.stringify(value));\nconst judgeWords = (text) => text.slice(1, -1).split(",");\nconst judgeChar = (text) => (text === "_" ? " " : text);',
    TYPESCRIPT: 'const judgeShow = (value: any): string => (value === undefined || value === null ? "null" : typeof value === "bigint" ? String(value) : JSON.stringify(value));\nconst judgeWords = (text: string): string[] => text.slice(1, -1).split(",");\nconst judgeChar = (text: string): string => (text === "_" ? " " : text);',
    C: `static char* judge_word(char** rest) {
    char* start = *rest + strspn(*rest, " ");
    char* end = start + strcspn(start, " ");
    *rest = *end ? end + 1 : end;
    *end = 0;
    return start;
}
static int judge_readInt(char** rest) { return atoi(judge_word(rest)); }
static long long judge_readLong(char** rest) { return atoll(judge_word(rest)); }
static char judge_readChar(char** rest) {
    char value = judge_word(rest)[0];
    return value == '_' ? ' ' : value;
}
static char* judge_readString(char** rest) { return judge_word(rest); }
static int* judge_readList(char** rest, int* size) {
    char* text = judge_word(rest);
    int* items = malloc((strlen(text) + 1) * sizeof(int));
    *size = 0;
    for (char* item = strtok(text, "[,]"); item; item = strtok(NULL, "[,]")) items[(*size)++] = atoi(item);
    return items;
}
static char** judge_readWords(char** rest, int* size) {
    char* text = judge_word(rest);
    char** items = malloc((strlen(text) + 1) * sizeof(char*));
    *size = 0;
    for (char* item = strtok(text, "[,]"); item; item = strtok(NULL, "[,]")) items[(*size)++] = item;
    return items;
}`,
    GO: `func judgeReadInt(text string) int       { value, _ := strconv.Atoi(text); return value }
func judgeReadLong(text string) int64    { value, _ := strconv.ParseInt(text, 10, 64); return value }
func judgeReadChar(text string) byte     { return strings.ReplaceAll(text, "_", " ")[0] }
func judgeReadString(text string) string { return text }
func judgeReadWords(text string) []string { return strings.Split(text[1:len(text)-1], ",") }
func judgeReadList(text string) []int {
    items := []int{}
    for _, item := range strings.FieldsFunc(text, func(c rune) bool { return c == '[' || c == ',' || c == ']' }) {
        items = append(items, judgeReadInt(item))
    }
    return items
}
func judgeShow(value any) string {
    switch value := value.(type) {
    case string:
        return "\\"" + value + "\\""
    case byte:
        return judgeShow(string(value))
    case float64:
        return strconv.FormatFloat(value, 'g', 15, 64)
    case []int:
        return "[" + strings.Trim(strings.ReplaceAll(fmt.Sprint(value), " ", ","), "[]") + "]"
    case []float64:
        return judgeShowAll(value)
    case []string:
        return judgeShowAll(value)
    case [][]int:
        return judgeShowAll(value)
    }
    return fmt.Sprint(value)
}
func judgeShowAll[T any](items []T) string {
    shown := []string{}
    for _, item := range items {
        shown = append(shown, judgeShow(item))
    }
    return "[" + strings.Join(shown, ",") + "]"
}`
};

const namesWith = (methods, returns) => methods.filter(method => method.returns === returns).map(({ name }) => `"${name}"`).join(', ');

/** Each makes the object, and then all calls. Python and JavaScript don't check what a method returns, so that is done here. */
const BODIES = {
    CPP: (name, made, methods) => `${name}* object = new ${name}(${argsOf('CPP', made)});
string out = "[";
for (const string& call : calls) {
    istringstream in(call);
    string name;
    in >> name;
    if (out.size() > 1) out += ',';
${methods.map(m => {
        const args = m.params.map(({ type }, i) => `${cppType(type)} a${i}{}; judge::read(in, a${i}); `).join('');
        const call = `object->${m.name}(${m.params.map((_, i) => `a${i}`).join(', ')})`;
        return `    if (name == "${m.name}") { ${args}${m.returns === 'void' ? `${call}; out += "null";` : `out += judge::show(${call});`} }`;
    }).join('\n')}
}
return out + "]";`,
    JAVA: (name, made, methods) => `${name} object = new ${name}(${made.map(param => javaArg(param, param.name)).join(', ')});
StringJoiner out = new StringJoiner(",", "[", "]");
for (String call : calls) {
    String[] judgeParts = call.trim().split(" +");
    switch (judgeParts[0]) {
${methods.map(m => {
        const invoke = `object.${m.name}(${m.params.map((param, i) => javaArg(param, `Judge.read${kindOf(param.type)}(judgeParts[${i + 1}])`)).join(', ')})`;
        return `        case "${m.name}": ${m.returns === 'void' ? `${invoke}; out.add("null");` : `out.add(Judge.show(${invoke}));`} break;`;
    }).join('\n')}
    }
}
return out.toString();`,
    PYTHON: (name, made, methods) => `target = ${name}(${argsOf('PYTHON', made)})
kinds = {${methods.map(m => `"${m.name}": [${m.params.map(({ type }) => isList(type) ? (type[0] === 'string' ? '_judge_words' : '_judge_list') : { int: 'int', long: 'int', string: 'str', char: '_judge_char' }[type]).join(', ')}]`).join(', ')}}
silent = [${namesWith(methods, 'void')}]
truths = [${namesWith(methods, 'bool')}]
results = []
for call in calls:
    name, *args = call.split()
    result = getattr(target, name)(*[kind(arg) for kind, arg in zip(kinds[name], args)])
    results.append(_judge_show(None if name in silent or result is None else bool(result) if name in truths else result))
return "[" + ",".join(results) + "]"`,
    JAVASCRIPT: (name, made, methods) => `const object = new ${name}(${argsOf('JAVASCRIPT', made)});
const kinds = { ${methods.map(m => `${m.name}: [${m.params.map(({ type }) => type === 'long' ? 'BigInt' : type === 'string' ? 'String' : type === 'char' ? 'judgeChar' : type[0] === 'string' ? 'judgeWords' : 'JSON.parse').join(', ')}]`).join(', ')} };
return "[" + calls.map((call) => {
    const [name, ...args] = call.trim().split(/ +/);
    const result = object[name](...args.map((arg, i) => kinds[name][i](arg)));
    if ([${namesWith(methods, 'void')}].includes(name)) return "null";
    return judgeShow([${namesWith(methods, 'bool')}].includes(name) && result !== undefined ? Boolean(result) : result);
}).join(",") + "]";`,
    C: (name, made, methods) => {
        const show = {
            int: call => `fprintf(out, "%d", ${call});`, long: call => `fprintf(out, "%lld", ${call});`, bool: call => `fputs(${call} ? "true" : "false", out);`,
            double: call => `fprintf(out, "%.15g", ${call});`, string: call => `fprintf(out, "\\"%s\\"", ${call});`, char: call => `fprintf(out, "\\"%c\\"", ${call});`, void: call => `${call}; fputs("null", out);`, TreeNode: call => `fputs(judge_write(${call}), out);`
        };
        const self = small(name);
        return `char* text = NULL;
size_t judgeLength = 0;
FILE* out = open_memstream(&text, &judgeLength);
${name}* object = ${self}Create(${argsOf('C', made)});
fputc('[', out);
for (int i = 0; i < callsSize; i++) {
    char* rest = calls[i];
    char* name = judge_word(&rest);
    if (i) fputc(',', out);
${methods.map(m => {
            const args = m.params.map(({ type }, i) => isList(type) ? `int n${i}; ${cType(type)} a${i} = judge_read${kindOf(type)}(&rest, &n${i}); ` : `${cType(type)} a${i} = judge_read${kindOf(type)}(&rest); `).join('');
            const passed = ['object', ...m.params.flatMap(({ type }, i) => isList(type) ? [`a${i}`, `n${i}`] : [`a${i}`]), ...(isList(m.returns) ? ['&count'] : []), ...(depthOf(m.returns) > 1 ? ['&sizes'] : [])].join(', ');
            const call = `${self}${capital(m.name)}(${passed})`;
            const items = type => `int count = 0; ${depthOf(type) > 1 ? 'int* sizes = NULL; ' : ''}${cType(type)} items = ${call}; fputc('[', out); for (int j = 0; j < count; j++) { if (j) fputc(',', out); ${depthOf(type) > 1
                ? 'fputc(\'[\', out); for (int k = 0; k < sizes[j]; k++) fprintf(out, k ? ",%d" : "%d", items[j][k]); fputc(\']\', out);' : show[type[0]]('items[j]')} } fputc(']', out);`;
            return `    if (strcmp(name, "${m.name}") == 0) { ${args}${isList(m.returns) ? items(m.returns) : show[m.returns](call)} }`;
        }).join('\n')}
}
fputc(']', out);
fclose(out);
${self}Free(object);
return text;`;
    },
    GO: (name, made, methods) => `object := Constructor(${argsOf('GO', made)})
out := []string{}
for _, call := range calls {
    words := strings.Fields(call)
    switch words[0] {
${methods.map(m => {
        const call = `object.${capital(m.name)}(${m.params.map(({ type }, i) => `judgeRead${kindOf(type)}(words[${i + 1}])`).join(', ')})`;
        return `    case "${m.name}":\n${m.returns === 'void' ? `        ${call}\n        out = append(out, "null")` : `        out = append(out, judgeShow(${call}))`}`;
    }).join('\n')}
    }
}
return "[" + strings.Join(out, ",") + "]"`
};
BODIES.TYPESCRIPT = (...args) => BODIES.JAVASCRIPT(...args).replace('const object =', 'const object: any =').replace('const kinds =', 'const kinds: any =').replace('(call) =>', '(call: any) =>');
GLUE.PYTHON += '\n\ndef _judge_list(text):\n    return [int(item) for item in text.strip("[]").split(",") if item]\n\ndef _judge_words(text):\n    return text[1:-1].split(",")\n\ndef _judge_char(text):\n    return " " if text == "_" else text';

/**
 * A class that answers every call with something simple: the first argument of the same type, or a fixed value.
 * It shows that a driver reads and writes everything, in languages that nobody published a solution in.
 */
const FIXED = { int: 7, long: 7, double: 1.5, bool: true, char: 'c', string: 'ab', 'int[]': [1, 2], 'double[]': [1.5, 2.5], 'string[]': ['a', 'b'], 'int[][]': [[1, 2], [3]] };
const nameOf = type => isList(type) ? `${nameOf(type[0])}[]` : type;
const LITERALS = {
    CPP: { 'int[]': '{1, 2}', 'double[]': '{1.5, 2.5}', 'string[]': '{"a", "b"}', 'int[][]': '{{1, 2}, {3}}' },
    C: { int: '7', long: '7', double: '1.5', bool: 'true', char: "'c'", string: '"ab"' },
    GO: { int: '7', long: '7', double: '1.5', bool: 'true', char: "'c'", string: '"ab"', 'int[]': '[]int{1, 2}', 'double[]': '[]float64{1.5, 2.5}', 'string[]': '[]string{"a", "b"}', 'int[][]': '[][]int{{1, 2}, {3}}' }
};
const JAVA_LISTS = {
    'double[]': ['new double[] {1.5, 2.5}'],
    'int[]': ['new int[] {1, 2}', 'Arrays.asList(1, 2)'], 'string[]': ['new String[] {"a", "b"}', 'Arrays.asList("a", "b")'],
    'int[][]': ['new int[][] {{1, 2}, {3}}', 'Arrays.asList(Arrays.asList(1, 2), Arrays.asList(3))']
};
const C_LISTS = {
    'double[]': 'static double items[] = {1.5, 2.5}; *returnSize = 2; return items;',
    'int[]': 'static int items[] = {1, 2}; *returnSize = 2; return items;', 'string[]': 'static char* items[] = {"a", "b"}; *returnSize = 2; return items;',
    'int[][]': 'static int first[] = {1, 2}, second[] = {3}, sizes[] = {2, 1}; static int* items[] = {first, second}; *returnSize = 2; *returnColumnSizes = sizes; return items;'
};

/** Its code, some calls, and what they return. */
function simpleClass(language, { className, init, calls }) {
    const { params: made } = parseMethod(`init(${init}) void`);
    const methods = calls.map(parseMethod);
    const same = m => m.params.find(({ type }) => nameOf(type) === nameOf(m.returns));
    const answer = m => {
        if(m.returns === 'void') return '';
        const [from, type] = [same(m), nameOf(m.returns)];
        if(language === 'C' && isList(m.returns)) return from ? `*returnSize = ${from.name}Size; return ${from.name};` : C_LISTS[type];
        if(from) return `return ${from.name}`;
        if(language === 'JAVA' && isList(m.returns)) return `return ${JAVA_LISTS[type][m.asList ? 1 : 0]}`;
        if(language === 'PYTHON') return `return ${type === 'bool' ? 'True' : JSON.stringify(FIXED[type])}`;
        return `return ${LITERALS[language]?.[type] ?? (type === 'char' && ['CPP', 'JAVA'].includes(language) ? '\'c\'' : undefined) ?? (type === 'long' && language !== 'JAVA' ? '7n' : JSON.stringify(FIXED[type]))}`;
    };
    // The bodies of a stub come in order: what makes the object, and then the methods
    const bodies = [{ C: `return calloc(1, sizeof(${className}));`, GO: `return ${className}{}` }[language] ?? '', ...methods.map(answer), 'free(obj);'];
    const code = language === 'PYTHON' ? CLASS_STUBS[language](className, made, methods).replace(/\bpass\b/g, () => bodies.shift() || 'pass')
        : CLASS_STUBS[language](className, made, methods).replace(/ {8}\/\/ Write your code here|(?<=\{\n) +(?=\n *\})/g, () => `        ${bodies.shift()}${['C', 'CPP', 'JAVA'].includes(language) ? ';' : ''}`)
        .replace('// Write your code here', language === 'C' ? 'int unused;' : '');
    const samples = { int: ['3', 3], long: ['12345678901', 12345678901], char: ['q', 'q'], string: ['xyz', 'xyz'], 'int[]': ['[5,-6]', [5, -6]], 'string[]': ['[c,de]', ['c', 'de']] };
    return {
        code: [...definitions(language, made), code].join('\n'),
        calls: methods.map(m => [m.name, ...m.params.map(({ type }) => samples[nameOf(type)][0])].join(' ')),
        output: `[${methods.map(m => m.returns === 'void' ? 'null' : JSON.stringify(same(m) ? samples[nameOf(m.returns)][1] : FIXED[nameOf(m.returns)])).join(',')}]`
    };
}

/** What users can use without writing it, as a comment. */
const comment = (language, text) => `${language === 'PYTHON' ? '#' : '//'} Definition of a node:\n${text.trim().replace(/^/gm, language === 'PYTHON' ? '# ' : '// ')}`;
function definitions(language, types) {
    return ['ListNode', 'TreeNode'].filter(type => JSON.stringify(types).includes(type)).map(type => {
        const start = returns => drivers[language].driver({ name: 'x', params: [], returns }, false).startSnippet;
        return comment(language, start(type).slice(start('int').length));
    });
}

/** Special nodes and APIs. specials.js has their code. */
function special(name) {
    const { plain: text, shown: shownText, code, stubs = {}, doc, uses = [] } = specials[name];
    const plain = parseMethod(`judgeRun${text}`);
    const shown = shownText && parseMethod(shownText);
    return language => {
        const from = map => map?.[language] ?? map?.[{ TYPESCRIPT: 'JAVASCRIPT' }[language]];
        const parts = from(code);
        const stub = stubs[language] ?? stubOf(language, shown);
        const types = [shown?.params ?? [], shown?.returns ?? '', stub, uses];
        return {
            ...driverOf(language, plain, ['ListNode', 'TreeNode'].filter(type => JSON.stringify(types).includes(type)), parts),
            userSnippet: [
                ...definitions(language, types),
                doc === true ? comment(language, parts.start) : from(doc),
                parts.parent ? stub.replace('class Solution', `class Solution extends ${parts.parent}`) : stub
            ].filter(Boolean).join('\n')
        };
    };
}

const withDefinitions = (language, method) => [...definitions(language, [method.params, method.returns]), stubOf(language, method)].join('\n');

/** Methods that just return their answer. */
function ordinary(method) {
    const signature = { ...method, javaParams: method.params.map(javaType) };
    return language => ({ ...drivers[language].driver(signature, false), userSnippet: withDefinitions(language, method) });
}

/** A problem of specs.js: { method }, { class, init, calls } or { special }. Returns its code stubs, and the names and types of its input. */
function toCode({ method, className, init, calls, change, special: name }) {
    const parsed = method && parseMethod(method);
    const build = className ? classOf({ className, init, calls, change }) : name ? special(name) : ['void', 'count'].includes(parsed.returns) ? changing(parsed) : ordinary(parsed);
    const params = className ? [...parseMethod(`init(${init}) void`).params, { name: 'calls', type: ['string'] }] : (parsed ?? parseMethod(`x${specials[name].plain}`)).params;
    return { names: params.map(({ name }) => name), types: params.map(({ type }) => type), codeStubs: LANGUAGES.filter(language => !name || specials[name].code[language === 'TYPESCRIPT' ? 'JAVASCRIPT' : language]).map(language => ({ language, ...build(language) })) };
}

module.exports = { LANGUAGES, parseMethod, toCode, simpleClass };
