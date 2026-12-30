// Like specials.js, for nodes that are called Node or have a name of their own: with a parent, a random pointer, or
// operators as values. The input is text in level order, such as [1,null,2]. Each language has functions that read and write it.

const LANGUAGES = ['CPP', 'JAVA', 'PYTHON', 'JAVASCRIPT', 'C', 'GO'];
const all = make => Object.fromEntries(LANGUAGES.map(language => [language, make(language)]));
const capital = text => text[0].toUpperCase() + text.slice(1);

const TYPES = {
    CPP: {}, C: { string: 'char*' }, JAVA: { bool: 'boolean', string: 'String' }, GO: { char: 'byte' }, PYTHON: {}, JAVASCRIPT: {}
};
const EMPTY = {
    CPP: { int: '0', bool: 'false', char: '\'0\'', string: '""', node: 'nullptr' }, JAVA: {}, C: {}, GO: {},
    PYTHON: { int: '0', bool: 'False', char: '"0"', string: '""', node: 'None' }, JAVASCRIPT: { int: '0', bool: 'false', char: '"0"', string: '""', node: 'null' }
};

/** A class or struct for "int val, node left, node right". Go has capitals in its names on LeetCode, except where `goLower` is set. */
function nodeClass(language, name, fields, { goLower = false } = {}) {
    const type = field => field.type === 'node' ? { CPP: `${name}*`, C: `struct ${name}*`, GO: `*${name}` }[language] ?? name : TYPES[language][field.type] ?? field.type;
    const empty = field => EMPTY[language][field.type];
    switch(language) {
        case 'CPP': {
            const [first, ...rest] = fields;
            const short = rest.every(field => field.type === 'node');
            return `class ${name} {\npublic:\n${fields.map(field => `    ${type(field)} ${field.name} = ${empty(field)};\n`).join('')}    ${name}() {}\n${short ? `    ${name}(${type(first)} _${first.name}) : ${first.name}(_${first.name}) {}\n` : ''}    ${name}(${fields.map((field, i) => `${type(field)} _${field.name}${!short && field.type === 'node' ? ' = nullptr' : i < 0 ? '' : ''}`).join(', ')}) : ${fields.map(field => `${field.name}(_${field.name})`).join(', ')} {}\n};`;
        }
        case 'JAVA': {
            const short = fields.slice(1).every(field => field.type === 'node');
            const data = short ? fields.slice(0, 1) : fields.filter(field => field.type !== 'node');
            const made = list => `    ${name}(${list.map(field => `${type(field)} ${field.name}`).join(', ')}) { ${list.map(field => `this.${field.name} = ${field.name};`).join(' ')} }\n`;
            return `class ${name} {\n${fields.map(field => `    public ${type(field)} ${field.name}${field.type === 'string' ? ' = ""' : ''};\n`).join('')}    ${name}() {}\n${made(data)}${made(fields)}}`;
        }
        case 'PYTHON': return `class ${name}:\n    def __init__(self, ${fields.map(field => `${field.name}=${empty(field)}`).join(', ')}):\n${fields.map(field => `        self.${field.name} = ${field.name}`).join('\n')}`;
        case 'JAVASCRIPT': return `class ${jsName(name)} {\n    constructor(${fields.map(field => `${field.name} = ${empty(field)}`).join(', ')}) {\n${fields.map(field => `        this.${field.name} = ${field.name};\n`).join('')}    }\n}`;
        case 'C': return `struct ${name} {\n${fields.map(field => `    ${type(field)} ${field.name};\n`).join('')}};`;
        default: return `type ${name} struct {\n${fields.map(field => `    ${goLower ? field.name : capital(field.name)} ${type(field)}\n`).join('')}}`;
    }
}
const jsName = name => name === 'Node' ? '_Node' : name;
const parseFields = text => text.split(', ').map(item => ({ type: item.split(' ')[0], name: item.split(' ')[1] }));

/** Splits "[1,[2,3],null]" into its items. */
const ITEMS = {
    CPP: `vector<string> judgeItems(const string& text) {
    vector<string> items;
    string item;
    int depth = 0;
    for (char c : text) {
        if (c == ' ' || c == '"') continue;
        if (c == '[' && ++depth == 1) continue;
        if (c == ']' && --depth == 0) break;
        if (c == ',' && depth == 1) items.push_back(item), item.clear();
        else item += c;
    }
    if (!item.empty()) items.push_back(item);
    return items;
}`,
    JAVA: `    static List<String> items(String text) {
        List<String> items = new ArrayList<>();
        StringBuilder item = new StringBuilder();
        int depth = 0;
        for (char c : text.toCharArray()) {
            if (c == ' ' || c == '"') continue;
            if (c == '[' && ++depth == 1) continue;
            if (c == ']' && --depth == 0) break;
            if (c == ',' && depth == 1) {
                items.add(item.toString());
                item.setLength(0);
            } else item.append(c);
        }
        if (item.length() > 0) items.add(item.toString());
        return items;
    }`,
    PYTHON: `def _judge_items(text):
    items, item, depth = [], "", 0
    for c in text:
        if c in ' "':
            continue
        depth += (c == "[") - (c == "]")
        if (c == "[" and depth == 1) or (c == "]" and depth == 0):
            continue
        if c == "," and depth == 1:
            items.append(item)
            item = ""
        else:
            item += c
    return items + [item] if item else items`,
    JAVASCRIPT: `const judgeItems = (text) => {
    const items = [];
    let item = "";
    let depth = 0;
    for (const c of text) {
        if (c === " " || c === '"') continue;
        if (c === "[" && ++depth === 1) continue;
        if (c === "]" && --depth === 0) break;
        if (c === "," && depth === 1) {
            items.push(item);
            item = "";
        } else item += c;
    }
    return item ? [...items, item] : items;
};`,
    C: `static char** judge_items(const char* text, int* count) {
    char** items = malloc((strlen(text) + 1) * sizeof(char*));
    char* item = calloc(strlen(text) + 1, 1);
    int depth = 0, length = 0;
    *count = 0;
    for (const char* c = text; *c; c++) {
        if (*c == ' ' || *c == '"') continue;
        if (*c == '[' && ++depth == 1) continue;
        if (*c == ']' && --depth == 0) break;
        if (*c == ',' && depth == 1) {
            items[(*count)++] = strndup(item, length);
            length = 0;
        } else item[length++] = *c;
    }
    if (length > 0) items[(*count)++] = strndup(item, length);
    return items;
}`,
    GO: `func judgeItems(text string) []string {
    items := []string{}
    item := ""
    depth := 0
    for _, c := range text {
        if c == ' ' || c == '"' {
            continue
        }
        if c == '[' {
            depth++
        } else if c == ']' {
            depth--
        }
        if (c == '[' && depth == 1) || (c == ']' && depth == 0) {
            continue
        }
        if c == ',' && depth == 1 {
            items = append(items, item)
            item = ""
        } else {
            item += string(c)
        }
    }
    if item != "" {
        items = append(items, item)
    }
    return items
}`
};

/**
 * Functions for a tree. judgeRead returns a list with a node, or null, for each item, and judgeWrite the text of a tree.
 * parse  sets the values of `node` from `item`
 * show   makes the text of `node`. In it, place(x) is the index of a node
 * after  goes through the list `nodes` when all are linked
 */
function treeGlue(language, { name, kids, parse, show, after, out = name, parent = false, goLower = false }) {
    const own = kid => language === 'GO' && !goLower ? capital(kid) : kid;
    const lines = (list, by) => list.filter(Boolean).join('\n').replace(/^(?=.)/gm, ' '.repeat(by));
    const link = { CPP: 'if (child) child->parent = node;', JAVA: 'if (child != null) child.parent = node;', PYTHON: 'if child: child.parent = node', JAVASCRIPT: 'if (child) child.parent = node;', C: 'if (child) child->parent = node;', GO: 'if child != nil {\n    child.Parent = node\n}' }[language];
    const places = show.includes('place(');
    const extra = after ? [after] : [];
    const each = make => kids.map(own).flatMap(make);
    switch(language) {
        case 'CPP': return `${ITEMS.CPP}
vector<${name}*> judgeRead(const string& text) {
    vector<${name}*> nodes;
    for (const string& item : judgeItems(text)) {
        ${name}* node = item == "null" ? nullptr : new ${name}();
        nodes.push_back(node);
        if (!node) continue;
${lines([parse], 8)}
    }
    size_t next = 1;
    for (${name}* node : nodes) {
        if (!node) continue;
${lines(each(kid => [`if (next < nodes.size()) {`, `    ${name}* child = node->${kid} = nodes[next++];`, parent ? `    ${link}` : '    (void)child;', '}']), 8)}
    }
${lines(extra, 4)}
    return nodes;
}
string judgeWrite(${out}* root) {
    if (!root) return "[]";
    vector<${out}*> nodes{root};
    for (size_t i = 0; i < nodes.size(); i++) {
        if (nodes.size() > 200000) throw runtime_error("The tree has too many nodes, or a cycle");
        ${out}* node = nodes[i];
        if (node) for (${out}* child : {${each(kid => [`node->${kid}`]).join(', ')}}) nodes.push_back(child);
    }
    while (!nodes.back()) nodes.pop_back();
${places ? `    unordered_map<${out}*, int> places;\n    for (size_t i = 0; i < nodes.size(); i++) if (nodes[i]) places[nodes[i]] = i;\n    auto place = [&](${out}* node) { return !node ? "null" : places.count(node) ? to_string(places[node]) : "outside"; };\n` : ''}    string out;
    for (${out}* node : nodes) out += (out.empty() ? "[" : ",") + (node ? ${show} : string("null"));
    return out + "]";
}`;
        case 'JAVA': return `class Judge {
${ITEMS.JAVA}
    static List<${name}> read(String text) {
        List<${name}> nodes = new ArrayList<>();
        for (String item : items(text)) {
            ${name} node = item.equals("null") ? null : new ${name}();
            nodes.add(node);
            if (node == null) continue;
${lines([parse], 12)}
        }
        int next = 1;
        for (${name} node : nodes) {
            if (node == null) continue;
${lines(each(kid => ['if (next < nodes.size()) {', `    ${name} child = node.${kid} = nodes.get(next++);`, parent && `    ${link}`, '}']), 12)}
        }
${lines(extra, 8)}
        return nodes;
    }
    static ${name} root(List<${name}> nodes) { return nodes.isEmpty() ? null : nodes.get(0); }
    static String write(${out} root) {
        if (root == null) return "[]";
        List<${out}> nodes = new ArrayList<>();
        nodes.add(root);
        for (int i = 0; i < nodes.size(); i++) {
            if (nodes.size() > 200000) throw new IllegalStateException("The tree has too many nodes, or a cycle");
            ${out} node = nodes.get(i);
            if (node != null) Collections.addAll(nodes, ${each(kid => [`node.${kid}`]).join(', ')});
        }
        while (nodes.get(nodes.size() - 1) == null) nodes.remove(nodes.size() - 1);
${places ? `        Map<${out}, Integer> places = new IdentityHashMap<>();\n        for (int i = 0; i < nodes.size(); i++) if (nodes.get(i) != null) places.put(nodes.get(i), i);\n` : ''}        StringJoiner out = new StringJoiner(",", "[", "]");
        for (${out} node : nodes) out.add(node == null ? "null" : ${places ? show.replace(/place\(([^)]*)\)/g, '($1 == null ? "null" : places.containsKey($1) ? places.get($1) : "outside")') : show});
        return out.toString();
    }
}`;
        case 'PYTHON': return `${ITEMS.PYTHON}

def _judge_read(text):
    nodes = []
    for item in _judge_items(text):
        node = None if item == "null" else ${name}()
        nodes.append(node)
        if node:
${lines([parse], 12)}
    following = iter(nodes[1:])
    for node in nodes:
        if node:
${lines(each(kid => [`child = node.${kid} = next(following, None)`, parent && link]), 12)}
${lines(extra, 4) || '    pass'}
    return nodes

def _judge_write(root):
    if not root:
        return "[]"
    nodes = [root]
    for node in nodes:
        if len(nodes) > 200000:
            raise ValueError("The tree has too many nodes, or a cycle")
        if node:
            nodes += [${each(kid => [`node.${kid}`]).join(', ')}]
    while not nodes[-1]:
        nodes.pop()
${places ? '    places = {id(node): i for i, node in enumerate(nodes) if node}\n    place = lambda node: str(places.get(id(node), "outside")) if node else "null"\n' : ''}    return "[" + ",".join((${show}) if node else "null" for node in nodes) + "]"`;
        case 'JAVASCRIPT': return `${ITEMS.JAVASCRIPT}
const judgeRead = (text) => {
    const nodes = judgeItems(text).map((item) => {
        if (item === "null") return null;
        const node = new ${jsName(name)}();
${lines([parse], 8)}
        return node;
    });
    let next = 1;
    for (const node of nodes) {
        if (!node) continue;
${lines(each(kid => ['{', `    const child = nodes[next++] ?? null;`, `    node.${kid} = child;`, parent && `    ${link}`, '}']), 8)}
    }
${lines(extra, 4)}
    return nodes;
};
const judgeWrite = (root) => {
    if (!root) return "[]";
    const nodes = [root];
    for (const node of nodes) {
        if (nodes.length > 200000) throw new Error("The tree has too many nodes, or a cycle");
        if (node) nodes.push(${each(kid => [`node.${kid} ?? null`]).join(', ')});
    }
    while (!nodes.at(-1)) nodes.pop();
${places ? '    const places = new Map(nodes.map((node, i) => [node, i]));\n    const place = (node) => (node ? String(places.get(node) ?? "outside") : "null");\n' : ''}    return "[" + nodes.map((node) => (node ? ${show} : "null")).join(",") + "]";
};`;
        case 'C': return `${ITEMS.C}
static struct ${name}** judge_read(const char* text, int* count) {
    char** items = judge_items(text, count);
    struct ${name}** nodes = calloc(*count + 1, sizeof(*nodes));
    for (int i = 0; i < *count; i++) {
        char* item = items[i];
        if (strcmp(item, "null") == 0) continue;
        struct ${name}* node = nodes[i] = calloc(1, sizeof(*node));
${lines([parse], 8)}
    }
    for (int i = 0, next = 1; i < *count; i++) {
        struct ${name}* node = nodes[i];
        if (!node) continue;
${lines(each(kid => ['if (next < *count) {', `    struct ${name}* child = node->${kid} = nodes[next++];`, parent ? `    ${link}` : '    (void)child;', '}']), 8)}
    }
${lines(extra, 4)}
    return nodes;
}
${places ? `static void judge_place(FILE* out, struct ${out}** nodes, int count, struct ${out}* node) {
    int at = 0;
    while (at < count && nodes[at] != node) at++;
    if (!node) fputs("null", out);
    else if (at == count) fputs("outside", out);
    else fprintf(out, "%d", at);
}
` : ''}static char* judge_write(struct ${out}* root) {
    char* text = NULL;
    size_t length = 0;
    FILE* out = open_memstream(&text, &length);
    int count = root ? 1 : 0, room = 64;
    struct ${out}** nodes = malloc(room * sizeof(*nodes));
    nodes[0] = root;
    for (int i = 0; i < count; i++) {
        struct ${out}* node = nodes[i];
        if (count > 200000) {
            fputs("The tree has too many nodes, or a cycle", stderr);
            exit(1);
        }
        if (count + ${kids.length} > room) nodes = realloc(nodes, (room *= 2) * sizeof(*nodes));
        if (node) {
${lines(each(kid => [`nodes[count++] = node->${kid};`]), 12)}
        }
    }
    while (count > 0 && !nodes[count - 1]) count--;
    fputc('[', out);
    for (int i = 0; i < count; i++) {
        struct ${out}* node = nodes[i];
        if (i) fputc(',', out);
        if (!node) {
            fputs("null", out);
            continue;
        }
${lines([show], 8)}
    }
    fputc(']', out);
    fclose(out);
    return text;
}`;
        default: return `${ITEMS.GO}
func judgeRead(text string) []*${name} {
    nodes := []*${name}{}
    for _, item := range judgeItems(text) {
        if item == "null" {
            nodes = append(nodes, nil)
            continue
        }
        node := &${name}{}
        nodes = append(nodes, node)
${lines([parse], 8)}
    }
    next := 1
    for _, node := range nodes {
        if node == nil {
            continue
        }
${lines(each(kid => ['if next < len(nodes) {', '    child := nodes[next]', '    next++', `    node.${kid} = child`, parent && lines([link], 4), '}']), 8)}
    }
${lines(extra, 4)}
    return nodes
}
func judgeRoot(nodes []*${name}) *${name} {
    if len(nodes) == 0 {
        return nil
    }
    return nodes[0]
}
func judgeWrite(root *${out}) string {
    if root == nil {
        return "[]"
    }
    nodes := []*${out}{root}
    for i := 0; i < len(nodes); i++ {
        if len(nodes) > 200000 {
            panic("The tree has too many nodes, or a cycle")
        }
        if node := nodes[i]; node != nil {
            nodes = append(nodes, ${each(kid => [`node.${kid}`]).join(', ')})
        }
    }
    for nodes[len(nodes)-1] == nil {
        nodes = nodes[:len(nodes)-1]
    }
${places ? `    place := func(node *${out}) string {\n        if node == nil {\n            return "null"\n        }\n        if at := slices.Index(nodes, node); at >= 0 {\n            return strconv.Itoa(at)\n        }\n        return "outside"\n    }\n` : ''}    items := []string{}
    for _, node := range nodes {
        if node == nil {
            items = append(items, "null")
        } else {
            items = append(items, ${show})
        }
    }
    return "[" + strings.Join(items, ",") + "]"
}`;
    }
}

const INT = {
    parse: { CPP: 'node->val = stoi(item);', JAVA: 'node.val = Integer.parseInt(item);', PYTHON: 'node.val = int(item)', JAVASCRIPT: 'node.val = Number(item);', C: 'node->val = atoi(item);', GO: 'node.Val, _ = strconv.Atoi(item)' },
    show: { CPP: 'to_string(node->val)', JAVA: 'String.valueOf(node.val)', PYTHON: 'str(node.val)', JAVASCRIPT: 'String(node.val)', C: 'fprintf(out, "%d", node->val);', GO: 'strconv.Itoa(node.Val)' }
};
const CHAR = {
    parse: { CPP: 'node->val = item[0];', JAVA: 'node.val = item.charAt(0);', PYTHON: 'node.val = item', JAVASCRIPT: 'node.val = item;', C: 'node->val = item[0];', GO: 'node.Val = item[0]' },
    show: { CPP: 'string(1, node->val)', JAVA: 'String.valueOf(node.val)', PYTHON: 'str(node.val)', JAVASCRIPT: 'String(node.val)', C: 'fputc(node->val, out);', GO: 'string(node.Val)' }
};
const QUAD = {
    parse: {
        CPP: 'node->isLeaf = item[1] == \'1\';\nnode->val = item[3] == \'1\';', JAVA: 'node.isLeaf = item.charAt(1) == \'1\';\nnode.val = item.charAt(3) == \'1\';', PYTHON: 'node.isLeaf, node.val = item[1] == "1", item[3] == "1"',
        JAVASCRIPT: 'node.isLeaf = item[1] === "1";\nnode.val = item[3] === "1";', C: 'node->isLeaf = item[1] == \'1\';\nnode->val = item[3] == \'1\';', GO: 'node.IsLeaf, node.Val = item[1] == \'1\', item[3] == \'1\''
    },
    // The value of the others doesn't matter
    show: {
        CPP: 'string(!node->isLeaf ? "[0,1]" : node->val ? "[1,1]" : "[1,0]")', JAVA: '!node.isLeaf ? "[0,1]" : node.val ? "[1,1]" : "[1,0]"', PYTHON: '("[1,1]" if node.val else "[1,0]") if node.isLeaf else "[0,1]"',
        JAVASCRIPT: '(!node.isLeaf ? "[0,1]" : node.val ? "[1,1]" : "[1,0]")', C: 'fputs(!node->isLeaf ? "[0,1]" : node->val ? "[1,1]" : "[1,0]", out);', GO: 'map[bool]string{true: "[1,", false: "[0,"}[node.IsLeaf] + map[bool]string{true: "1]", false: "0]"}[node.Val || !node.IsLeaf]'
    }
};
const ROPE = {
    // A number is the length of an inner node
    parse: {
        CPP: 'if (isdigit(item[0])) node->len = stoi(item);\nelse node->val = item;', JAVA: 'if (Character.isDigit(item.charAt(0))) node.len = Integer.parseInt(item);\nelse node.val = item;', PYTHON: 'if item.isdigit():\n    node.len = int(item)\nelse:\n    node.val = item',
        JAVASCRIPT: 'if (/^\\d/.test(item)) node.len = Number(item);\nelse node.val = item;', C: 'node->val = "";\nif (item[0] >= \'0\' && item[0] <= \'9\') node->len = atoi(item);\nelse node->val = item;', GO: 'if length, err := strconv.Atoi(item); err == nil {\n    node.len = length\n} else {\n    node.val = item\n}'
    },
    show: { CPP: 'node->val', JAVA: 'node.val', PYTHON: 'node.val', JAVASCRIPT: 'node.val', C: 'fputs(node->val, out);', GO: 'node.val' }
};
const RANDOM = {
    // [5,2] has the value 5, and a pointer to the item 2
    parse: {
        CPP: 'node->val = stoi(item.substr(1));', JAVA: 'node.val = Integer.parseInt(item.substring(1, item.indexOf(\',\')));', PYTHON: 'node.val = int(item[1:item.index(",")])',
        JAVASCRIPT: 'node.val = JSON.parse(item)[0];', C: 'node->val = atoi(item + 1);', GO: 'node.Val, _ = strconv.Atoi(item[1:strings.Index(item, ",")])'
    },
    after: {
        CPP: 'vector<string> items = judgeItems(text);\nfor (size_t i = 0; i < nodes.size(); i++) if (nodes[i] && items[i].find(",null") == string::npos) nodes[i]->random = nodes[stoi(items[i].substr(items[i].find(\',\') + 1))];',
        JAVA: 'List<String> items = items(text);\nfor (int i = 0; i < nodes.size(); i++) {\n    String item = items.get(i);\n    if (nodes.get(i) != null && !item.contains(",null")) nodes.get(i).random = nodes.get(Integer.parseInt(item.substring(item.indexOf(\',\') + 1, item.length() - 1)));\n}',
        PYTHON: 'for node, item in zip(nodes, _judge_items(text)):\n    if node and "null" not in item:\n        node.random = nodes[int(item[item.index(",") + 1:-1])]',
        JAVASCRIPT: 'judgeItems(text).forEach((item, i) => {\n    if (nodes[i]) nodes[i].random = nodes[JSON.parse(item)[1]] ?? null;\n});',
        C: 'for (int i = 0; i < *count; i++) if (nodes[i] && !strstr(items[i], ",null")) nodes[i]->random = nodes[atoi(strchr(items[i], \',\') + 1)];',
        GO: 'for i, item := range judgeItems(text) {\n    if nodes[i] != nil && !strings.Contains(item, ",null") {\n        at, _ := strconv.Atoi(item[strings.Index(item, ",")+1 : len(item)-1])\n        nodes[i].Random = nodes[at]\n    }\n}'
    },
    show: {
        CPP: '"[" + to_string(node->val) + "," + place(node->random) + "]"', JAVA: '"[" + node.val + "," + place(node.random) + "]"', PYTHON: '"[" + str(node.val) + "," + place(node.random) + "]"',
        JAVASCRIPT: '"[" + node.val + "," + place(node.random) + "]"', C: 'fprintf(out, "[%d,", node->val);\njudge_place(out, nodes, count, node->random);\nfputc(\']\', out);', GO: '"[" + strconv.Itoa(node.Val) + "," + place(node.Random) + "]"'
    }
};

/** A problem with such a tree. Bodies call judgeRead and judgeWrite. */
function treeProblem({ plain, shown, name = 'Node', fields, kids = ['left', 'right'], values, bodies, more = '', ...options }) {
    return {
        plain, shown, doc: true,
        code: all(language => ({
            start: [name, ...(options.out ? [options.out] : [])].map(type => nodeClass(language, type, parseFields(fields), options)).join('\n\n'),
            glue: [treeGlue(language, { name, kids, parse: values.parse[language], show: values.show[language], after: values.after?.[language], ...options }), more[language]].filter(Boolean).join('\n'),
            body: bodies[language]
        }))
    };
}

/** What finds the node with a value. */
const FIND = {
    CPP: 'Node* judgeFind(const vector<Node*>& nodes, int value) {\n    for (Node* node : nodes) if (node && node->val == value) return node;\n    return nullptr;\n}',
    JAVA: 'class JudgeFind {\n    static Node find(List<Node> nodes, int value) {\n        for (Node node : nodes) if (node != null && node.val == value) return node;\n        return null;\n    }\n}',
    PYTHON: '\ndef _judge_find(nodes, value):\n    return next(node for node in nodes if node and node.val == value)',
    JAVASCRIPT: 'const judgeFind = (nodes, value) => nodes.find((node) => node && node.val === value);',
    C: 'static struct Node* judge_find(struct Node** nodes, int count, int value) {\n    for (int i = 0; i < count; i++) if (nodes[i] && nodes[i]->val == value) return nodes[i];\n    return NULL;\n}',
    GO: 'func judgeFind(nodes []*Node, value int) *Node {\n    for _, node := range nodes {\n        if node != nil && node.Val == value {\n            return node\n        }\n    }\n    return nil\n}'
};

/** Two lists of the same nodes: with `prev`, forward and backward have to agree. */
const LISTED = {
    fields: 'int val, node prev, node next',
    read: {
        CPP: 'vector<Node*> nodes;\nfor (int value : head) {\n    Node* node = new Node(value);\n    if (!nodes.empty()) node->prev = nodes.back(), nodes.back()->next = node;\n    nodes.push_back(node);\n}\n',
        JAVA: 'Node[] nodes = new Node[head.length];\nfor (int i = 0; i < head.length; i++) {\n    nodes[i] = new Node(head[i]);\n    if (i > 0) {\n        nodes[i].prev = nodes[i - 1];\n        nodes[i - 1].next = nodes[i];\n    }\n}\n',
        PYTHON: 'nodes = [Node(value) for value in head]\nfor a, b in zip(nodes, nodes[1:]):\n    a.next, b.prev = b, a\n',
        JAVASCRIPT: 'const nodes = head.map((value) => new _Node(value));\nnodes.forEach((node, i) => {\n    node.prev = nodes[i - 1] ?? null;\n    node.next = nodes[i + 1] ?? null;\n});\n',
        C: 'struct Node* nodes = calloc(headSize + 1, sizeof(*nodes));\nfor (int i = 0; i < headSize; i++) nodes[i] = (struct Node){head[i], i > 0 ? &nodes[i - 1] : NULL, i + 1 < headSize ? &nodes[i + 1] : NULL};\n',
        GO: 'nodes := make([]*Node, len(head))\nfor i, value := range head {\n    nodes[i] = &Node{Val: value}\n    if i > 0 {\n        nodes[i].Prev, nodes[i-1].Next = nodes[i-1], nodes[i]\n    }\n}\n'
    }
};
const doublyLinked = (plain, shown, at) => ({
    plain, shown, doc: true,
    code: all(language => ({
        start: nodeClass(language, 'Node', parseFields(LISTED.fields)),
        body: LISTED.read[language] + {
            CPP: `return Solution().toArray(${at('find(head.begin(), head.end(), node) - head.begin()')});`, JAVA: `int at = 0;\n${at('') === 'nodes[0]' ? '' : 'while (head[at] != node) at++;\n'}return new Solution().toArray(nodes[at]);`,
            PYTHON: `return Solution().toArray(${at('head.index(node)')})`, JAVASCRIPT: `return toArray(${at('head.indexOf(node)')});`,
            C: `int at = 0;\n${at('') === 'nodes[0]' ? '' : 'while (head[at] != node) at++;\n'}return toArray(&nodes[at], returnSize);`, GO: `return toArray(${at('slices.Index(head, node)')})`
        }[language]
    }))
});

const objects = {
    toDoublyList: treeProblem({
        plain: '(string root) int[]', shown: 'treeToDoublyList(Node root) Node', fields: 'int val, node left, node right', values: INT,
        bodies: {
            CPP: 'vector<Node*> nodes = judgeRead(root);\nNode* head = Solution().treeToDoublyList(nodes.empty() ? nullptr : nodes[0]);\nvector<int> values;\nfor (Node* node = head; node; node = node->right) {\n    if (!node->right || node->right->left != node || values.size() > nodes.size()) throw runtime_error("The list is no circle in both directions");\n    values.push_back(node->val);\n    if (node->right == head) break;\n}\nreturn values;',
            JAVA: 'List<Node> nodes = Judge.read(root);\nNode head = new Solution().treeToDoublyList(Judge.root(nodes));\nList<Integer> values = new ArrayList<>();\nfor (Node node = head; node != null; node = node.right) {\n    if (node.right == null || node.right.left != node || values.size() > nodes.size()) throw new IllegalStateException("The list is no circle in both directions");\n    values.add(node.val);\n    if (node.right == head) break;\n}\nreturn values.stream().mapToInt(Integer::intValue).toArray();',
            PYTHON: 'nodes = _judge_read(root)\nhead = node = Solution().treeToDoublyList(nodes[0] if nodes else None)\nvalues = []\nwhile node:\n    if not node.right or node.right.left is not node or len(values) > len(nodes):\n        raise ValueError("The list is no circle in both directions")\n    values.append(node.val)\n    node = node.right\n    if node is head:\n        break\nreturn values',
            JAVASCRIPT: 'const nodes = judgeRead(root);\nconst head = treeToDoublyList(nodes[0] ?? null);\nconst values = [];\nfor (let node = head; node; node = node.right) {\n    if (!node.right || node.right.left !== node || values.length > nodes.length) throw new Error("The list is no circle in both directions");\n    values.push(node.val);\n    if (node.right === head) break;\n}\nreturn values;',
            C: 'int count;\nstruct Node** nodes = judge_read(root, &count);\nstruct Node* head = treeToDoublyList(nodes[0]);\nint* values = malloc((count + 2) * sizeof(int));\n*returnSize = 0;\nfor (struct Node* node = head; node; node = node->right) {\n    if (!node->right || node->right->left != node || *returnSize > count) {\n        fputs("The list is no circle in both directions", stderr);\n        exit(1);\n    }\n    values[(*returnSize)++] = node->val;\n    if (node->right == head) break;\n}\nreturn values;',
            GO: 'nodes := judgeRead(root)\nhead := treeToDoublyList(judgeRoot(nodes))\nvalues := []int{}\nfor node := head; node != nil; node = node.Right {\n    if node.Right == nil || node.Right.Left != node || len(values) > len(nodes) {\n        panic("The list is no circle in both directions")\n    }\n    values = append(values, node.Val)\n    if node.Right == head {\n        break\n    }\n}\nreturn values'
        }
    }),
    successorByParent: treeProblem({
        plain: '(string tree, int node) string', shown: 'inorderSuccessor(Node node) Node', fields: 'int val, node left, node right, node parent', parent: true, values: INT, more: FIND,
        bodies: {
            CPP: 'Node* answer = Solution().inorderSuccessor(judgeFind(judgeRead(tree), node));\nreturn answer ? to_string(answer->val) : "null";', JAVA: 'Node answer = new Solution().inorderSuccessor(JudgeFind.find(Judge.read(tree), node));\nreturn answer == null ? "null" : String.valueOf(answer.val);',
            PYTHON: 'answer = Solution().inorderSuccessor(_judge_find(_judge_read(tree), node))\nreturn str(answer.val) if answer else "null"', JAVASCRIPT: 'const answer = inorderSuccessor(judgeFind(judgeRead(tree), node));\nreturn answer ? String(answer.val) : "null";',
            C: 'int count;\nstruct Node** nodes = judge_read(tree, &count);\nstruct Node* answer = inorderSuccessor(judge_find(nodes, count, node));\nchar* text = malloc(16);\nif (answer) sprintf(text, "%d", answer->val);\nelse strcpy(text, "null");\nreturn text;',
            GO: 'answer := inorderSuccessor(judgeFind(judgeRead(tree), node))\nif answer == nil {\n    return "null"\n}\nreturn strconv.Itoa(answer.Val)'
        }
    }),
    rerootTree: treeProblem({
        plain: '(string root, int leaf) string', shown: 'flipBinaryTree(Node root, Node leaf) Node', fields: 'int val, node left, node right, node parent', parent: true, values: INT,
        more: {
            ...FIND,
            CPP: `${FIND.CPP}\nvoid judgeParents(Node* node, Node* parent, int depth = 0) {\n    if (!node) return;\n    if (node->parent != parent || depth > 10000) throw runtime_error("The parent of a node is wrong");\n    judgeParents(node->left, node, depth + 1);\n    judgeParents(node->right, node, depth + 1);\n}`,
            JAVA: `${FIND.JAVA.replace(/}$/, '')}    static void parents(Node node, Node parent) {\n        if (node == null) return;\n        if (node.parent != parent) throw new IllegalStateException("The parent of a node is wrong");\n        parents(node.left, node);\n        parents(node.right, node);\n    }\n}`,
            PYTHON: `${FIND.PYTHON}\n\ndef _judge_parents(node, parent):\n    if node:\n        if node.parent is not parent:\n            raise ValueError("The parent of a node is wrong")\n        _judge_parents(node.left, node)\n        _judge_parents(node.right, node)`,
            JAVASCRIPT: `${FIND.JAVASCRIPT}\nconst judgeParents = (node, parent) => {\n    if (!node) return;\n    if ((node.parent ?? null) !== parent) throw new Error("The parent of a node is wrong");\n    judgeParents(node.left, node);\n    judgeParents(node.right, node);\n};`,
            C: `${FIND.C}\nstatic void judge_parents(struct Node* node, struct Node* parent) {\n    if (!node) return;\n    if (node->parent != parent) {\n        fputs("The parent of a node is wrong", stderr);\n        exit(1);\n    }\n    judge_parents(node->left, node);\n    judge_parents(node->right, node);\n}`,
            GO: `${FIND.GO}\nfunc judgeParents(node *Node, parent *Node) {\n    if node == nil {\n        return\n    }\n    if node.Parent != parent {\n        panic("The parent of a node is wrong")\n    }\n    judgeParents(node.Left, node)\n    judgeParents(node.Right, node)\n}`
        },
        bodies: {
            CPP: 'vector<Node*> nodes = judgeRead(root);\nNode* answer = Solution().flipBinaryTree(nodes[0], judgeFind(nodes, leaf));\njudgeParents(answer, nullptr);\nreturn judgeWrite(answer);', JAVA: 'List<Node> nodes = Judge.read(root);\nNode answer = new Solution().flipBinaryTree(nodes.get(0), JudgeFind.find(nodes, leaf));\nJudgeFind.parents(answer, null);\nreturn Judge.write(answer);',
            PYTHON: 'nodes = _judge_read(root)\nanswer = Solution().flipBinaryTree(nodes[0], _judge_find(nodes, leaf))\n_judge_parents(answer, None)\nreturn _judge_write(answer)', JAVASCRIPT: 'const nodes = judgeRead(root);\nconst answer = flipBinaryTree(nodes[0], judgeFind(nodes, leaf));\njudgeParents(answer, null);\nreturn judgeWrite(answer);',
            C: 'int count;\nstruct Node** nodes = judge_read(root, &count);\nstruct Node* answer = flipBinaryTree(nodes[0], judge_find(nodes, count, leaf));\njudge_parents(answer, NULL);\nreturn judge_write(answer);',
            GO: 'nodes := judgeRead(root)\nanswer := flipBinaryTree(nodes[0], judgeFind(nodes, leaf))\njudgeParents(answer, nil)\nreturn judgeWrite(answer)'
        }
    }),
    expressionTree: treeProblem({
        plain: '(string s) string', shown: 'expTree(string s) Node', fields: 'char val, node left, node right', values: CHAR,
        bodies: { CPP: 'return judgeWrite(Solution().expTree(s));', JAVA: 'return Judge.write(new Solution().expTree(s));', PYTHON: 'return _judge_write(Solution().expTree(s))', JAVASCRIPT: 'return judgeWrite(expTree(s));', C: 'return judge_write(expTree(s));', GO: 'return judgeWrite(expTree(s))' }
    }),
    equalExpressions: treeProblem({
        plain: '(string root1, string root2) bool', shown: 'checkEquivalence(Node root1, Node root2) bool', fields: 'char val, node left, node right', values: CHAR,
        bodies: {
            CPP: 'return Solution().checkEquivalence(judgeRead(root1)[0], judgeRead(root2)[0]);', JAVA: 'return new Solution().checkEquivalence(Judge.read(root1).get(0), Judge.read(root2).get(0));', PYTHON: 'return Solution().checkEquivalence(_judge_read(root1)[0], _judge_read(root2)[0])',
            JAVASCRIPT: 'return checkEquivalence(judgeRead(root1)[0], judgeRead(root2)[0]);', C: 'int count;\nreturn checkEquivalence(judge_read(root1, &count)[0], judge_read(root2, &count)[0]);', GO: 'return checkEquivalence(judgeRead(root1)[0], judgeRead(root2)[0])'
        }
    }),
    quadTreeOr: treeProblem({
        plain: '(string quadTree1, string quadTree2) string', shown: 'intersect(Node quadTree1, Node quadTree2) Node', fields: 'bool val, bool isLeaf, node topLeft, node topRight, node bottomLeft, node bottomRight', kids: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'], values: QUAD,
        bodies: {
            CPP: 'return judgeWrite(Solution().intersect(judgeRead(quadTree1)[0], judgeRead(quadTree2)[0]));', JAVA: 'return Judge.write(new Solution().intersect(Judge.read(quadTree1).get(0), Judge.read(quadTree2).get(0)));', PYTHON: 'return _judge_write(Solution().intersect(_judge_read(quadTree1)[0], _judge_read(quadTree2)[0]))',
            JAVASCRIPT: 'return judgeWrite(intersect(judgeRead(quadTree1)[0], judgeRead(quadTree2)[0]));', C: 'int count;\nreturn judge_write(intersect(judge_read(quadTree1, &count)[0], judge_read(quadTree2, &count)[0]));', GO: 'return judgeWrite(intersect(judgeRead(quadTree1)[0], judgeRead(quadTree2)[0]))'
        }
    }),
    ropeTree: treeProblem({
        plain: '(string root, int k) string', shown: 'getKthCharacter(RopeTreeNode root, int k) char', name: 'RopeTreeNode', fields: 'int len, string val, node left, node right', goLower: true, values: ROPE,
        bodies: {
            CPP: 'return string(1, Solution().getKthCharacter(judgeRead(root)[0], k));', JAVA: 'return String.valueOf(new Solution().getKthCharacter(Judge.read(root).get(0), k));', PYTHON: 'return Solution().getKthCharacter(_judge_read(root)[0], k)',
            JAVASCRIPT: 'return getKthCharacter(judgeRead(root)[0], k);', C: 'int count;\nchar* text = calloc(2, 1);\ntext[0] = getKthCharacter(judge_read(root, &count)[0], k);\nreturn text;', GO: 'return string(getKthCharacter(judgeRead(root)[0], k))'
        }
    }),
    randomTree: treeProblem({
        plain: '(string root) string', shown: 'copyRandomBinaryTree(Node root) NodeCopy', fields: 'int val, node left, node right, node random', out: 'NodeCopy', values: RANDOM,
        bodies: {
            CPP: 'vector<Node*> nodes = judgeRead(root);\nreturn judgeWrite(Solution().copyRandomBinaryTree(nodes.empty() ? nullptr : nodes[0]));', JAVA: 'return Judge.write(new Solution().copyRandomBinaryTree(Judge.root(Judge.read(root))));', PYTHON: 'nodes = _judge_read(root)\ncopy = Solution().copyRandomBinaryTree(nodes[0] if nodes else None)\nif isinstance(copy, Node):\n    raise TypeError("The nodes have to be copies")\nreturn _judge_write(copy)',
            JAVASCRIPT: 'const copy = copyRandomBinaryTree(judgeRead(root)[0] ?? null);\nif (copy instanceof _Node) throw new Error("The nodes have to be copies");\nreturn judgeWrite(copy);', C: 'int count;\nreturn judge_write(copyRandomBinaryTree(judge_read(root, &count)[0]));', GO: 'return judgeWrite(copyRandomBinaryTree(judgeRoot(judgeRead(root))))'
        }
    }),

    listToArray: doublyLinked('(int[] head) int[]', 'toArray(Node head) int[]', () => 'nodes[0]'),
    listToArrayFromAny: doublyLinked('(int[] head, int node) int[]', 'toArray(Node node) int[]', at => `nodes[${at}]`),

    // child[i] says where the list below node i begins, or that there is none
    multilevelList: {
        plain: '(string head) int[]', shown: 'flatten(Node head) Node', doc: true,
        code: all(language => ({
            start: nodeClass(language, 'Node', parseFields('int val, node prev, node next, node child')),
            glue: ITEMS[language].replace(/^ {4}static/, 'class Judge {\n    static').concat(language === 'JAVA' ? '\n}' : ''),
            body: {
                CPP: `// The items after a list are those of the list below it, with a null for each node before the one that has it
vector<Node*> level, nodes;
Node* last = nullptr;
size_t at = 0;
vector<Node*> above;
for (const string& item : judgeItems(head)) {
    if (item == "null") {
        if (last) above = level, level.clear(), last = nullptr, at = 0;
        else at++;
        continue;
    }
    Node* node = new Node(stoi(item));
    if (last) last->next = node, node->prev = last;
    else if (!above.empty()) above.at(at)->child = node;
    level.push_back(node);
    nodes.push_back(node);
    last = node;
}
Node* answer = Solution().flatten(nodes.empty() ? nullptr : nodes[0]);
vector<int> values;
for (Node *node = answer, *before = nullptr; node; before = node, node = node->next) {
    if (node->prev != before || node->child || values.size() > nodes.size()) throw runtime_error("A link of the list is wrong");
    values.push_back(node->val);
}
return values;`,
                JAVA: `List<Node> level = new ArrayList<>(), above = new ArrayList<>();
Node first = null, last = null;
int at = 0, count = 0;
for (String item : Judge.items(head)) {
    if (item.equals("null")) {
        if (last != null) {
            above = level;
            level = new ArrayList<>();
            last = null;
            at = 0;
        } else at++;
        continue;
    }
    Node node = new Node(Integer.parseInt(item));
    if (first == null) first = node;
    if (last != null) {
        last.next = node;
        node.prev = last;
    } else if (!above.isEmpty()) above.get(at).child = node;
    level.add(node);
    last = node;
    count++;
}
List<Integer> values = new ArrayList<>();
Node before = null;
for (Node node = new Solution().flatten(first); node != null; node = node.next) {
    if (node.prev != before || node.child != null || values.size() > count) throw new IllegalStateException("A link of the list is wrong");
    values.add(node.val);
    before = node;
}
return values.stream().mapToInt(Integer::intValue).toArray();`,
                PYTHON: `level, above, nodes = [], [], []
last, at = None, 0
for item in _judge_items(head):
    if item == "null":
        if last:
            above, level, last, at = level, [], None, 0
        else:
            at += 1
        continue
    node = Node(int(item))
    if last:
        last.next, node.prev = node, last
    elif above:
        above[at].child = node
    level.append(node)
    nodes.append(node)
    last = node
node, before, values = Solution().flatten(nodes[0] if nodes else None), None, []
while node:
    if node.prev is not before or node.child or len(values) > len(nodes):
        raise ValueError("A link of the list is wrong")
    values.append(node.val)
    before, node = node, node.next
return values`,
                JAVASCRIPT: `let level = [];
let above = [];
let last = null;
let at = 0;
const nodes = [];
for (const item of judgeItems(head)) {
    if (item === "null") {
        if (last) [above, level, last, at] = [level, [], null, 0];
        else at++;
        continue;
    }
    const node = new _Node(Number(item));
    if (last) {
        last.next = node;
        node.prev = last;
    } else if (above.length > 0) above[at].child = node;
    level.push(node);
    nodes.push(node);
    last = node;
}
const values = [];
let before = null;
for (let node = flatten(nodes[0] ?? null); node; node = node.next) {
    if ((node.prev ?? null) !== before || node.child || values.length > nodes.length) throw new Error("A link of the list is wrong");
    values.push(node.val);
    before = node;
}
return values;`,
                C: `int size, count = 0, above = 0, level = 0, at = 0;
char** items = judge_items(head, &size);
struct Node* nodes = calloc(size + 1, sizeof(*nodes));
struct Node* last = NULL;
for (int i = 0; i < size; i++) {
    if (strcmp(items[i], "null") == 0) {
        if (last) above = level, level = count, last = NULL, at = 0;
        else at++;
        continue;
    }
    struct Node* node = &nodes[count++];
    node->val = atoi(items[i]);
    if (last) last->next = node, node->prev = last;
    else if (count > 1) nodes[above + at].child = node;
    last = node;
}
int* values = malloc((count + 1) * sizeof(int));
struct Node* before = NULL;
*returnSize = 0;
for (struct Node* node = flatten(count ? nodes : NULL); node; before = node, node = node->next) {
    if (node->prev != before || node->child || *returnSize >= count) {
        fputs("A link of the list is wrong", stderr);
        exit(1);
    }
    values[(*returnSize)++] = node->val;
}
return values;`,
                GO: `level, above, nodes := []*Node{}, []*Node{}, []*Node{}
var last *Node
at := 0
for _, item := range judgeItems(head) {
    if item == "null" {
        if last != nil {
            above, level, last, at = level, []*Node{}, nil, 0
        } else {
            at++
        }
        continue
    }
    value, _ := strconv.Atoi(item)
    node := &Node{Val: value}
    if last != nil {
        last.Next, node.Prev = node, last
    } else if len(above) > 0 {
        above[at].Child = node
    }
    level, nodes, last = append(level, node), append(nodes, node), node
}
var first, before *Node
if len(nodes) > 0 {
    first = nodes[0]
}
values := []int{}
for node := flatten(first); node != nil; before, node = node, node.Next {
    if node.Prev != before || node.Child != nil || len(values) > len(nodes) {
        panic("A link of the list is wrong")
    }
    values = append(values, node.Val)
}
return values`
            }[language]
        }))
    },

    polynomials: {
        plain: '(int[][] poly1, int[][] poly2) int[][]', shown: 'addPoly(PolyNode poly1, PolyNode poly2) PolyNode', doc: true,
        code: all(language => ({
            start: nodeClass(language, 'PolyNode', parseFields('int coefficient, int power, node next')),
            glue: {
                CPP: 'PolyNode* judgePoly(const vector<vector<int>>& terms) {\n    PolyNode* head = nullptr;\n    for (size_t i = terms.size(); i-- > 0;) head = new PolyNode(terms[i][0], terms[i][1], head);\n    return head;\n}',
                JAVA: 'class Judge {\n    static PolyNode poly(int[][] terms) {\n        PolyNode head = null;\n        for (int i = terms.length - 1; i >= 0; i--) head = new PolyNode(terms[i][0], terms[i][1], head);\n        return head;\n    }\n}',
                PYTHON: 'def _judge_poly(terms):\n    head = None\n    for coefficient, power in reversed(terms):\n        head = PolyNode(coefficient, power, head)\n    return head',
                JAVASCRIPT: 'const judgePoly = (terms) => terms.reduceRight((next, [coefficient, power]) => new PolyNode(coefficient, power, next), null);',
                C: 'static struct PolyNode* judge_poly(int** terms, int count) {\n    struct PolyNode* head = NULL;\n    while (count-- > 0) {\n        struct PolyNode* node = malloc(sizeof(*node));\n        *node = (struct PolyNode){terms[count][0], terms[count][1], head};\n        head = node;\n    }\n    return head;\n}',
                GO: 'func judgePoly(terms [][]int) *PolyNode {\n    var head *PolyNode\n    for i := len(terms) - 1; i >= 0; i-- {\n        head = &PolyNode{terms[i][0], terms[i][1], head}\n    }\n    return head\n}'
            }[language],
            body: {
                CPP: 'vector<vector<int>> answer;\nfor (PolyNode* node = Solution().addPoly(judgePoly(poly1), judgePoly(poly2)); node && answer.size() < 100000; node = node->next) answer.push_back({node->coefficient, node->power});\nreturn answer;',
                JAVA: 'List<int[]> answer = new ArrayList<>();\nfor (PolyNode node = new Solution().addPoly(Judge.poly(poly1), Judge.poly(poly2)); node != null && answer.size() < 100000; node = node.next) answer.add(new int[] {node.coefficient, node.power});\nreturn answer.toArray(new int[0][]);',
                PYTHON: 'node, answer = Solution().addPoly(_judge_poly(poly1), _judge_poly(poly2)), []\nwhile node and len(answer) < 100000:\n    answer.append([node.coefficient, node.power])\n    node = node.next\nreturn answer',
                JAVASCRIPT: 'const answer = [];\nfor (let node = addPoly(judgePoly(poly1), judgePoly(poly2)); node && answer.length < 100000; node = node.next) answer.push([node.coefficient, node.power]);\nreturn answer;',
                C: 'int** answer = malloc((poly1Size + poly2Size + 1) * sizeof(int*));\n*returnColumnSizes = malloc((poly1Size + poly2Size + 1) * sizeof(int));\n*returnSize = 0;\nfor (struct PolyNode* node = addPoly(judge_poly(poly1, poly1Size), judge_poly(poly2, poly2Size)); node && *returnSize <= poly1Size + poly2Size; node = node->next) {\n    int* term = malloc(2 * sizeof(int));\n    term[0] = node->coefficient;\n    term[1] = node->power;\n    (*returnColumnSizes)[*returnSize] = 2;\n    answer[(*returnSize)++] = term;\n}\nreturn answer;',
                GO: 'answer := [][]int{}\nfor node := addPoly(judgePoly(poly1), judgePoly(poly2)); node != nil && len(answer) < 100000; node = node.next {\n    answer = append(answer, []int{node.coefficient, node.power})\n}\nreturn answer'.replaceAll('node.next', 'node.Next').replace('node.coefficient', 'node.Coefficient').replace('node.power', 'node.Power')
            }[language]
        }))
    },

    splitCircle: {
        plain: '(int[] nums) int[][]', shown: 'splitCircularLinkedList(ListNode list) ListNode[]', uses: ['ListNode'],
        code: {
            CPP: { body: 'ListNode start, *last = &start;\nfor (int value : nums) last = last->next = new ListNode(value);\nlast->next = start.next;\nvector<vector<int>> answer;\nfor (ListNode* head : Solution().splitCircularLinkedList(start.next)) {\n    answer.emplace_back();\n    for (ListNode* node = head; node;) {\n        answer.back().push_back(node->val);\n        node = node->next;\n        if (!node || answer.back().size() > nums.size()) throw runtime_error("A list is no circle");\n        if (node == head) break;\n    }\n}\nreturn answer;' },
            JAVA: { body: 'ListNode start = new ListNode(0), last = start;\nfor (int value : nums) last = last.next = new ListNode(value);\nlast.next = start.next;\nList<int[]> answer = new ArrayList<>();\nfor (ListNode head : new Solution().splitCircularLinkedList(start.next)) {\n    List<Integer> values = new ArrayList<>();\n    for (ListNode node = head; node != null;) {\n        values.add(node.val);\n        node = node.next;\n        if (node == null || values.size() > nums.length) throw new IllegalStateException("A list is no circle");\n        if (node == head) break;\n    }\n    answer.add(values.stream().mapToInt(Integer::intValue).toArray());\n}\nreturn answer.toArray(new int[0][]);' },
            PYTHON: { body: 'nodes = [ListNode(value) for value in nums]\nfor a, b in zip(nodes, nodes[1:] + nodes[:1]):\n    a.next = b\nanswer = []\nfor head in Solution().splitCircularLinkedList(nodes[0]):\n    values, node = [head.val], head.next\n    while node is not head:\n        if not node or len(values) > len(nums):\n            raise ValueError("A list is no circle")\n        values.append(node.val)\n        node = node.next\n    answer.append(values)\nreturn answer' },
            JAVASCRIPT: { body: 'const nodes = nums.map((value) => new ListNode(value));\nnodes.forEach((node, i) => (node.next = nodes[(i + 1) % nodes.length]));\nreturn splitCircularLinkedList(nodes[0]).map((head) => {\n    const values = [head.val];\n    for (let node = head.next; node !== head; node = node.next) {\n        if (!node || values.length > nums.length) throw new Error("A list is no circle");\n        values.push(node.val);\n    }\n    return values;\n});' },
            C: { body: 'struct ListNode* nodes = malloc(numsSize * sizeof(*nodes));\nfor (int i = 0; i < numsSize; i++) nodes[i] = (struct ListNode){nums[i], &nodes[(i + 1) % numsSize]};\nstruct ListNode** heads = splitCircularLinkedList(nodes, returnSize);\nint** answer = malloc(*returnSize * sizeof(int*));\n*returnColumnSizes = calloc(*returnSize, sizeof(int));\nfor (int i = 0; i < *returnSize; i++) {\n    answer[i] = malloc(numsSize * sizeof(int));\n    struct ListNode* node = heads[i];\n    do {\n        if (!node || (*returnColumnSizes)[i] == numsSize) {\n            fputs("A list is no circle", stderr);\n            exit(1);\n        }\n        answer[i][(*returnColumnSizes)[i]++] = node->val;\n        node = node->next;\n    } while (node != heads[i]);\n}\nreturn answer;' },
            GO: { body: 'nodes := make([]*ListNode, len(nums))\nfor i, value := range nums {\n    nodes[i] = &ListNode{Val: value}\n    if i > 0 {\n        nodes[i-1].Next = nodes[i]\n    }\n}\nnodes[len(nums)-1].Next = nodes[0]\nanswer := [][]int{}\nfor _, head := range splitCircularLinkedList(nodes[0]) {\n    values := []int{head.Val}\n    for node := head.Next; node != head; node = node.Next {\n        if node == nil || len(values) > len(nums) {\n            panic("A list is no circle")\n        }\n        values = append(values, node.Val)\n    }\n    answer = append(answer, values)\n}\nreturn answer' }
        }
    }
};

module.exports = { objects, parts: { treeGlue, nodeClass, INT, ITEMS } };
