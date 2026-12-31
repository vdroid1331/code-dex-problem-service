// Like specials.js, for trees whose nodes have any number of children. The input has them in level order, as on
// LeetCode: [1,null,3,2,4,null,5,6], where null ends the children of a node.
const withStart = parts => Object.fromEntries(Object.entries(parts).map(([language, body]) => [language, { start: NODES[language], glue: GLUE[language], body }]));

const NODES = {
    CPP: `class Node {
public:
    int val;
    vector<Node*> children;
    Node() : val(0) {}
    Node(int _val) : val(_val) {}
    Node(int _val, vector<Node*> _children) : val(_val), children(_children) {}
};`,
    JAVA: `class Node {
    public int val;
    public List<Node> children;
    public Node() { this(0); }
    public Node(int _val) { this(_val, new ArrayList<>()); }
    public Node(int _val, List<Node> _children) { val = _val; children = _children; }
}`,
    PYTHON: `class Node:
    def __init__(self, val=None, children=None):
        self.val = val
        self.children = children if children is not None else []`,
    JAVASCRIPT: `class _Node {
    constructor(val = 0, children = []) {
        this.val = val;
        this.children = children;
    }
}`,
    C: `struct Node {
    int val;
    int numChildren;
    struct Node** children;
};`,
    GO: `type Node struct {
    Val      int
    Children []*Node
}`
};

/** Reads and writes such a tree, and lists its nodes in level order. A tree with a cycle would never end, so its size is limited. */
const GLUE = {
    CPP: `Node* judgeRead(const string& text) {
    vector<string> items;
    string item;
    for (char c : text) {
        if (isalnum(c) || c == '-') item += c;
        else if (!item.empty()) items.push_back(item), item.clear();
    }
    if (items.empty()) return nullptr;
    vector<Node*> nodes{new Node(stoi(items[0]))};
    for (size_t i = 2, at = 0; i < items.size(); i++, at++)
        for (; i < items.size() && items[i] != "null"; i++) {
            nodes.push_back(new Node(stoi(items[i])));
            nodes[at]->children.push_back(nodes.back());
        }
    return nodes[0];
}
vector<Node*> judgeNodes(Node* root) {
    vector<Node*> nodes;
    if (root) nodes.push_back(root);
    for (size_t i = 0; i < nodes.size(); i++) {
        if (nodes.size() > 200000) throw runtime_error("The tree has too many nodes, or a cycle");
        vector<Node*> children = nodes[i]->children;
        for (Node* child : children) {
            if (!child) throw runtime_error("A child is null");
            nodes.push_back(child);
        }
    }
    return nodes;
}
string judgeWrite(Node* root) {
    if (!root) return "[]";
    string out = "[" + to_string(root->val);
    size_t end = out.size();
    for (Node* node : judgeNodes(root)) {
        out += ",null";
        for (Node* child : node->children) out += "," + to_string(child->val), end = out.size();
    }
    return out.substr(0, end) + "]";
}`,
    JAVA: `class Judge {
    static Node read(String text) {
        String inner = text.trim().substring(1, text.trim().length() - 1).trim();
        if (inner.isEmpty()) return null;
        String[] items = inner.split("\\\\s*,\\\\s*");
        List<Node> nodes = new ArrayList<>();
        nodes.add(new Node(Integer.parseInt(items[0])));
        for (int i = 2, at = 0; i < items.length; i++, at++) {
            for (; i < items.length && !items[i].equals("null"); i++) {
                Node child = new Node(Integer.parseInt(items[i]));
                nodes.get(at).children.add(child);
                nodes.add(child);
            }
        }
        return nodes.get(0);
    }
    static List<Node> nodes(Node root) {
        List<Node> nodes = new ArrayList<>();
        if (root != null) nodes.add(root);
        for (int i = 0; i < nodes.size(); i++) {
            if (nodes.size() > 200000) throw new IllegalStateException("The tree has too many nodes, or a cycle");
            if (nodes.get(i).children == null) continue;
            for (Node child : nodes.get(i).children) nodes.add(Objects.requireNonNull(child, "A child is null"));
        }
        return nodes;
    }
    static String write(Node root) {
        if (root == null) return "[]";
        StringBuilder out = new StringBuilder("[").append(root.val);
        int end = out.length();
        for (Node node : nodes(root)) {
            out.append(",null");
            if (node.children == null) continue;
            for (Node child : node.children) {
                out.append(',').append(child.val);
                end = out.length();
            }
        }
        return out.substring(0, end) + "]";
    }
}`,
    PYTHON: `def _judge_read(text):
    items = [None if item.strip() == "null" else int(item) for item in text.strip()[1:-1].split(",") if item.strip()]
    if not items:
        return None
    nodes = [Node(items[0], [])]
    at = 0
    for item in items[2:]:
        if item is None:
            at += 1
        else:
            nodes.append(Node(item, []))
            nodes[at].children.append(nodes[-1])
    return nodes[0]

def _judge_nodes(root):
    nodes = [root] if root else []
    for node in nodes:
        if len(nodes) > 200000:
            raise ValueError("The tree has too many nodes, or a cycle")
        nodes.extend(node.children or [])
    return nodes

def _judge_write(root):
    if root is None:
        return "[]"
    items = [str(root.val)]
    for node in _judge_nodes(root):
        items.append("null")
        items.extend(str(child.val) for child in node.children or [])
    while items[-1] == "null":
        items.pop()
    return "[" + ",".join(items) + "]"`,
    JAVASCRIPT: `const judgeRead = (text) => {
    const [first, , ...items] = JSON.parse(text);
    if (first === undefined) return null;
    const nodes = [new _Node(first, [])];
    let at = 0;
    for (const item of items) {
        if (item === null) at++;
        else {
            nodes.push(new _Node(item, []));
            nodes[at].children.push(nodes.at(-1));
        }
    }
    return nodes[0];
};
const judgeNodes = (root) => {
    const nodes = root ? [root] : [];
    for (const node of nodes) {
        if (nodes.length > 200000) throw new Error("The tree has too many nodes, or a cycle");
        for (const child of node.children ?? []) nodes.push(child);
    }
    return nodes;
};
const judgeWrite = (root) => {
    if (!root) return "[]";
    const items = [root.val];
    for (const node of judgeNodes(root)) {
        items.push("null");
        for (const child of node.children ?? []) items.push(child.val);
    }
    while (items.at(-1) === "null") items.pop();
    return "[" + items.join(",") + "]";
};`,
    C: `static struct Node** judge_nodes(struct Node* root, int* count) {
    int room = 64;
    struct Node** nodes = malloc(room * sizeof(*nodes));
    *count = 0;
    if (root) nodes[(*count)++] = root;
    for (int i = 0; i < *count; i++) {
        if (*count > 200000) {
            fputs("The tree has too many nodes, or a cycle", stderr);
            exit(1);
        }
        while (*count + nodes[i]->numChildren > room) nodes = realloc(nodes, (room *= 2) * sizeof(*nodes));
        for (int j = 0; j < nodes[i]->numChildren; j++) nodes[(*count)++] = nodes[i]->children[j];
    }
    return nodes;
}
static struct Node* judge_read(const char* text) {
    int most = strlen(text) / 2 + 2, count = 0, at = -1;
    struct Node** nodes = malloc(most * sizeof(*nodes));
    int* parents = malloc(most * sizeof(int));
    for (const char* c = text; *c;) {
        if (*c == 'n') at++, c += 4;
        else if (*c == '-' || (*c >= '0' && *c <= '9')) {
            char* end;
            nodes[count] = calloc(1, sizeof(struct Node));
            nodes[count]->val = strtol(c, &end, 10);
            parents[count] = at;
            if (at >= 0) nodes[at]->numChildren++;
            count++;
            c = end;
        } else c++;
    }
    for (int i = 0; i < count; i++) {
        nodes[i]->children = malloc((nodes[i]->numChildren + 1) * sizeof(struct Node*));
        nodes[i]->numChildren = 0;
    }
    for (int i = 1; i < count; i++) nodes[parents[i]]->children[nodes[parents[i]]->numChildren++] = nodes[i];
    return count ? nodes[0] : NULL;
}
static char* judge_write(struct Node* root) {
    char* text = NULL;
    size_t length = 0;
    FILE* out = open_memstream(&text, &length);
    int count, skipped = 0;
    struct Node** nodes = judge_nodes(root, &count);
    fputc('[', out);
    if (root) fprintf(out, "%d", root->val);
    for (int i = 0; i < count; i++) {
        skipped++;
        for (int j = 0; j < nodes[i]->numChildren; j++) {
            for (; skipped; skipped--) fputs(",null", out);
            fprintf(out, ",%d", nodes[i]->children[j]->val);
        }
    }
    fputc(']', out);
    fclose(out);
    return text;
}`,
    GO: `func judgeRead(text string) *Node {
    items := strings.FieldsFunc(text, func(c rune) bool { return c == '[' || c == ',' || c == ']' || c == ' ' })
    if len(items) == 0 {
        return nil
    }
    value, _ := strconv.Atoi(items[0])
    nodes := []*Node{{Val: value}}
    at := -1
    for _, item := range items[1:] {
        if item == "null" {
            at++
            continue
        }
        value, _ := strconv.Atoi(item)
        child := &Node{Val: value}
        nodes[at].Children = append(nodes[at].Children, child)
        nodes = append(nodes, child)
    }
    return nodes[0]
}
func judgeNodes(root *Node) []*Node {
    nodes := []*Node{}
    if root != nil {
        nodes = append(nodes, root)
    }
    for i := 0; i < len(nodes); i++ {
        if len(nodes) > 200000 {
            panic("The tree has too many nodes, or a cycle")
        }
        nodes = append(nodes, nodes[i].Children...)
    }
    return nodes
}
func judgeWrite(root *Node) string {
    if root == nil {
        return "[]"
    }
    items := []string{strconv.Itoa(root.Val)}
    end := 1
    for _, node := range judgeNodes(root) {
        items = append(items, "null")
        for _, child := range node.Children {
            items = append(items, strconv.Itoa(child.Val))
            end = len(items)
        }
    }
    return "[" + strings.Join(items[:end], ",") + "]"
}`
};

/** A method that gets a tree and returns something ordinary. toJava turns its lists into those of the driver. */
const reads = (name, returns, toJava = '') => {
    const sizes = { 'int[]': ', returnSize', 'int[][]': ', returnSize, returnColumnSizes' }[returns] ?? '';
    return {
        plain: `(string root) ${returns}`, shown: `${name}(Node root) ${returns}${toJava && '~'}`, doc: true,
        code: withStart({
            CPP: `return Solution().${name}(judgeRead(root));`,
            JAVA: `return new Solution().${name}(Judge.read(root))${toJava};`,
            PYTHON: `return Solution().${name}(_judge_read(root))`,
            JAVASCRIPT: `return ${name}(judgeRead(root));`,
            C: `return ${name}(judge_read(root)${sizes});`,
            GO: `return ${name}(judgeRead(root))`
        })
    };
};
const TO_ARRAY = '.stream().mapToInt(Integer::intValue).toArray()';

/** A class with two methods that undo each other. `between` is what the first one returns, by language. */
const codec = (first, second, between, notes, uses) => {
    const [type, name] = [language => between[language], 'data'];
    const doc = language => notes.map(note => `${language === 'PYTHON' ? '#' : '//'} ${note}`);
    const inClass = (language, open, one, two, end = '') => `${open}\n    ${doc(language)[0]}\n    ${one}\n        ${language === 'PYTHON' ? '# Write your code here\n        pass' : '// Write your code here'}${end}\n\n    ${doc(language)[1]}\n    ${two}\n        ${language === 'PYTHON' ? 'pass' : ''}${end}${language === 'PYTHON' ? '' : '\n}'}`;
    return {
        plain: '(string root) string', doc: true, uses,
        code: withStart({
            CPP: `Codec one, two;\nreturn judgeWrite(two.${second}(one.${first}(judgeRead(root))));`,
            JAVA: `return Judge.write(new Codec().${second}(new Codec().${first}(Judge.read(root))));`,
            PYTHON: `between = Codec().${first}(_judge_read(root))\nif isinstance(between, Node):\n    raise TypeError("${first} has to return something else than the tree")\nreturn _judge_write(Codec().${second}(between))`,
            JAVASCRIPT: `const between = new Codec().${first}(judgeRead(root));\nif (between instanceof _Node) throw new Error("${first} has to return something else than the tree");\nreturn judgeWrite(new Codec().${second}(between));`,
            C: `return judge_write(${second}(${first}(judge_read(root))));`,
            GO: `one, two := Constructor(), Constructor()\nreturn judgeWrite(two.${second}(one.${first}(judgeRead(root))))`
        }),
        stubs: {
            CPP: inClass('CPP', 'class Codec {\npublic:', `${type('CPP')} ${first}(Node* root) {`, `Node* ${second}(${type('CPP')} ${name}) {`, '\n    }').replace(/\n}$/, '\n};'),
            JAVA: inClass('JAVA', 'class Codec {', `public ${type('JAVA')} ${first}(Node root) {`, `public Node ${second}(${type('JAVA')} ${name}) {`, '\n    }'),
            PYTHON: inClass('PYTHON', 'class Codec:', `def ${first}(self, root: Optional[Node]) -> ${type('PYTHON')}:`, `def ${second}(self, ${name}: ${type('PYTHON')}) -> Optional[Node]:`),
            JAVASCRIPT: inClass('JAVASCRIPT', 'class Codec {', `${first}(root) {`, `${second}(${name}) {`, '\n    }'),
            TYPESCRIPT: inClass('TYPESCRIPT', 'class Codec {', `${first}(root: _Node | null): ${type('TYPESCRIPT')} {`, `${second}(${name}: ${type('TYPESCRIPT')}): _Node | null {`, '\n    }'),
            C: `// ${notes[0]}\n${type('C')} ${first}(struct Node* root) {\n    // Write your code here\n}\n\n// ${notes[1]}\nstruct Node* ${second}(${type('C')} ${name}) {\n    \n}`,
            GO: `type Codec struct {\n}\n\nfunc Constructor() *Codec {\n    return &Codec{}\n}\n\n// ${notes[0]}\nfunc (this *Codec) ${first}(root *Node) ${type('GO')} {\n    // Write your code here\n}\n\n// ${notes[1]}\nfunc (this *Codec) ${second}(${name} ${type('GO')}) *Node {\n    \n}`
        }
    };
};

module.exports = {
    naryLevelOrder: reads('levelOrder', 'int[][]', `.stream().map(row -> row${TO_ARRAY}).toArray(int[][]::new)`),
    naryPreorder: reads('preorder', 'int[]', TO_ARRAY),
    naryPostorder: reads('postorder', 'int[]', TO_ARRAY),
    naryDepth: reads('maxDepth', 'int'),
    naryDiameter: reads('diameter', 'int'),

    serializeNary: codec('serialize', 'deserialize', { CPP: 'string', JAVA: 'String', PYTHON: 'str', TYPESCRIPT: 'string', C: 'char*', GO: 'string' },
        ['Turns the tree into a string.', 'Makes the tree from that string.']),
    encodeNary: codec('encode', 'decode', { CPP: 'TreeNode*', JAVA: 'TreeNode', PYTHON: 'Optional[TreeNode]', TYPESCRIPT: 'TreeNode | null', C: 'struct TreeNode*', GO: '*TreeNode' },
        ['Turns the tree into a binary tree.', 'Makes the tree from that binary tree.'], ['TreeNode']),

    cloneNary: {
        plain: '(string root) string', shown: 'cloneTree(Node root) Node', doc: true,
        code: withStart({
            CPP: `Node* given = judgeRead(root);
Node* copy = Solution().cloneTree(given);
vector<Node*> nodes = judgeNodes(given), copies = judgeNodes(copy);
unordered_set<Node*> known(nodes.begin(), nodes.end());
for (Node* node : copies) if (known.count(node)) throw runtime_error("A node of the tree was not copied");
return judgeWrite(copy);`,
            JAVA: `Node given = Judge.read(root);
Node copy = new Solution().cloneTree(given);
Set<Node> known = Collections.newSetFromMap(new IdentityHashMap<>());
known.addAll(Judge.nodes(given));
for (Node node : Judge.nodes(copy)) if (known.contains(node)) throw new IllegalStateException("A node of the tree was not copied");
return Judge.write(copy);`,
            PYTHON: `given = _judge_read(root)
copy = Solution().cloneTree(given)
known = set(map(id, _judge_nodes(given)))
if any(id(node) in known for node in _judge_nodes(copy)):
    raise ValueError("A node of the tree was not copied")
return _judge_write(copy)`,
            JAVASCRIPT: `const given = judgeRead(root);
const copy = cloneTree(given);
const known = new Set(judgeNodes(given));
if (judgeNodes(copy).some((node) => known.has(node))) throw new Error("A node of the tree was not copied");
return judgeWrite(copy);`,
            C: `int count, copied;
struct Node* given = judge_read(root);
struct Node* copy = cloneTree(given);
struct Node** nodes = judge_nodes(given, &count);
struct Node** copies = judge_nodes(copy, &copied);
for (int i = 0; i < count && i < copied; i++) {
    if (nodes[i] == copies[i]) {
        fputs("A node of the tree was not copied", stderr);
        exit(1);
    }
}
return judge_write(copy);`,
            GO: `given := judgeRead(root)
copied := cloneTree(given)
known := map[*Node]bool{}
for _, node := range judgeNodes(given) {
    known[node] = true
}
for _, node := range judgeNodes(copied) {
    if known[node] {
        panic("A node of the tree was not copied")
    }
}
return judgeWrite(copied)`
        })
    },

    // The nodes come in the order of their values, which says nothing about the tree
    naryRoot: {
        plain: '(string tree) string', shown: 'findRoot(Node[]~ tree) Node', doc: true,
        code: withStart({
            CPP: `vector<Node*> nodes = judgeNodes(judgeRead(tree));
sort(nodes.begin(), nodes.end(), [](Node* a, Node* b) { return a->val < b->val; });
return judgeWrite(Solution().findRoot(nodes));`,
            JAVA: `List<Node> nodes = Judge.nodes(Judge.read(tree));
nodes.sort(Comparator.comparingInt(node -> node.val));
return Judge.write(new Solution().findRoot(nodes));`,
            PYTHON: `nodes = sorted(_judge_nodes(_judge_read(tree)), key=lambda node: node.val)
return _judge_write(Solution().findRoot(nodes))`,
            JAVASCRIPT: `const nodes = judgeNodes(judgeRead(tree)).sort((a, b) => a.val - b.val);
return judgeWrite(findRoot(nodes));`,
            C: `int count;
struct Node** nodes = judge_nodes(judge_read(tree), &count);
for (int gap = count / 2; gap > 0; gap /= 2) {
    for (int i = gap; i < count; i++) {
        struct Node* node = nodes[i];
        int j = i;
        for (; j >= gap && nodes[j - gap]->val > node->val; j -= gap) nodes[j] = nodes[j - gap];
        nodes[j] = node;
    }
}
return judge_write(findRoot(nodes, count));`,
            GO: `nodes := judgeNodes(judgeRead(tree))
sort.Slice(nodes, func(i, j int) bool { return nodes[i].Val < nodes[j].Val })
return judgeWrite(findRoot(nodes))`
        })
    }
};
// For moreSpecials.js. It is no problem, so it doesn't come up in a list of them
Object.defineProperty(module.exports, 'parts', { value: { NODES, GLUE } });
