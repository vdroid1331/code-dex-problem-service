// Like specials.js, for problems whose values are hidden behind a few functions, and some more kinds of nodes.
const forAll = text => Object.fromEntries(['CPP', 'JAVA', 'PYTHON', 'JAVASCRIPT', 'C', 'GO'].map(language => [language, text]));
const apiDoc = calls => Object.fromEntries(Object.entries(calls).map(([language, call]) => [language, call.split('\n').map((line, i) => `${language === 'PYTHON' ? '#' : '//'} ${i === 0 ? 'This is defined for you: ' : ''}${line}`).join('\n')]));

module.exports = {
    // The input is a string, because the drivers separate the items of a list of characters by spaces
    charWords: {
        plain: '(string s) string', shown: 'reverseWords(char[] s) void',
        code: {
            CPP: { body: 'vector<char> chars(s.begin(), s.end());\nSolution().reverseWords(chars);\nreturn string(chars.begin(), chars.end());' },
            JAVA: { body: 'char[] chars = s.toCharArray();\nnew Solution().reverseWords(chars);\nreturn new String(chars);' },
            PYTHON: { body: 'chars = list(s)\nSolution().reverseWords(chars)\nreturn "".join(chars)' },
            JAVASCRIPT: { body: 'const chars = [...s];\nreverseWords(chars);\nreturn chars.join("");' },
            C: { body: 'reverseWords(s, strlen(s));\nreturn s;' },
            GO: { body: 'chars := []byte(s)\nreverseWords(chars)\nreturn string(chars)' }
        }
    },

    // Several places may be right for equal values, so the circle is written from its smallest value on
    circularList: {
        plain: '(int[] head, int insertVal) int[]', shown: 'insert(Node head, int insertVal) Node', doc: true,
        code: {
            CPP: {
                start: `class Node {
public:
    int val;
    Node* next;
    Node() : val(0), next(nullptr) {}
    Node(int _val) : val(_val), next(nullptr) {}
    Node(int _val, Node* _next) : val(_val), next(_next) {}
};`,
                body: `vector<Node*> nodes;
for (int value : head) nodes.push_back(new Node(value));
for (size_t i = 0; i < nodes.size(); i++) nodes[i]->next = nodes[(i + 1) % nodes.size()];
Node* first = nodes.empty() ? nullptr : nodes[0];
Node* answer = Solution().insert(first, insertVal);
if (!answer || (first && answer != first)) throw runtime_error("The returned node is not the given one");
vector<int> values;
Node* node = answer;
do {
    values.push_back(node->val);
    node = node->next;
} while (node && node != answer && values.size() <= head.size() + 1);
if (node != answer) throw runtime_error("The list is no circle with one more node");
for (size_t i = 1; i < values.size(); i++) if (values[i - 1] > values[i]) { rotate(values.begin(), values.begin() + i, values.end()); break; }
return values;`
            },
            JAVA: {
                start: `class Node {
    public int val;
    public Node next;
    public Node() {}
    public Node(int _val) { val = _val; }
    public Node(int _val, Node _next) { val = _val; next = _next; }
}`,
                body: `Node[] nodes = new Node[head.length];
for (int i = 0; i < head.length; i++) nodes[i] = new Node(head[i]);
for (int i = 0; i < head.length; i++) nodes[i].next = nodes[(i + 1) % head.length];
Node first = head.length == 0 ? null : nodes[0];
Node answer = new Solution().insert(first, insertVal);
if (answer == null || (first != null && answer != first)) throw new IllegalStateException("The returned node is not the given one");
List<Integer> values = new ArrayList<>();
Node node = answer;
do {
    values.add(node.val);
    node = node.next;
} while (node != null && node != answer && values.size() <= head.length + 1);
if (node != answer) throw new IllegalStateException("The list is no circle with one more node");
for (int i = 1; i < values.size(); i++) {
    if (values.get(i - 1) > values.get(i)) {
        Collections.rotate(values, -i);
        break;
    }
}
return values.stream().mapToInt(Integer::intValue).toArray();`
            },
            PYTHON: {
                start: `class Node:
    def __init__(self, val=None, next=None):
        self.val = val
        self.next = next`,
                body: `nodes = [Node(value) for value in head]
for i, node in enumerate(nodes):
    node.next = nodes[(i + 1) % len(nodes)]
answer = Solution().insert(nodes[0] if nodes else None, insertVal)
if answer is None or (nodes and answer is not nodes[0]):
    raise ValueError("The returned node is not the given one")
values = [answer.val]
node = answer.next
while node and node is not answer and len(values) <= len(head) + 1:
    values.append(node.val)
    node = node.next
if node is not answer:
    raise ValueError("The list is no circle with one more node")
for i in range(1, len(values)):
    if values[i - 1] > values[i]:
        return values[i:] + values[:i]
return values`
            },
            JAVASCRIPT: {
                start: `class _Node {
    constructor(val = 0, next = null) {
        this.val = val;
        this.next = next;
    }
}`,
                body: `const nodes = head.map((value) => new _Node(value));
nodes.forEach((node, i) => { node.next = nodes[(i + 1) % nodes.length]; });
const answer = insert(nodes[0] ?? null, insertVal);
if (!answer || (nodes.length > 0 && answer !== nodes[0])) throw new Error("The returned node is not the given one");
const values = [answer.val];
let node = answer.next;
for (; node && node !== answer && values.length <= head.length + 1; node = node.next) values.push(node.val);
if (node !== answer) throw new Error("The list is no circle with one more node");
const start = Math.max(0, values.findIndex((value, i) => i > 0 && values[i - 1] > value));
return [...values.slice(start), ...values.slice(0, start)];`
            },
            C: {
                start: `struct Node {
    int val;
    struct Node* next;
};`,
                body: `struct Node* nodes = calloc(headSize + 1, sizeof(*nodes));
for (int i = 0; i < headSize; i++) {
    nodes[i].val = head[i];
    nodes[i].next = &nodes[(i + 1) % headSize];
}
struct Node* first = headSize ? nodes : NULL;
struct Node* answer = insert(first, insertVal);
if (!answer || (first && answer != first)) {
    fputs("The returned node is not the given one", stderr);
    exit(1);
}
int* values = malloc(2 * (headSize + 3) * sizeof(int));
int count = 0;
struct Node* node = answer;
do {
    values[count++] = node->val;
    node = node->next;
} while (node && node != answer && count <= headSize + 1);
if (node != answer) {
    fputs("The list is no circle with one more node", stderr);
    exit(1);
}
int start = 0;
for (int i = 1; i < count && !start; i++) if (values[i - 1] > values[i]) start = i;
memcpy(values + count, values, count * sizeof(int));
*returnSize = count;
return values + start;`
            },
            GO: {
                start: `type Node struct {
    Val  int
    Next *Node
}`,
                body: `nodes := make([]*Node, len(head))
for i, value := range head {
    nodes[i] = &Node{Val: value}
}
for i := range nodes {
    nodes[i].Next = nodes[(i+1)%len(nodes)]
}
var first *Node
if len(nodes) > 0 {
    first = nodes[0]
}
answer := insert(first, insertVal)
if answer == nil || (first != nil && answer != first) {
    panic("The returned node is not the given one")
}
values := []int{answer.Val}
node := answer.Next
for ; node != nil && node != answer && len(values) <= len(head)+1; node = node.Next {
    values = append(values, node.Val)
}
if node != answer {
    panic("The list is no circle with one more node")
}
for i := 1; i < len(values); i++ {
    if values[i-1] > values[i] {
        return append(append([]int{}, values[i:]...), values[:i]...)
    }
}
return values`
            }
        }
    },

    immutableList: {
        plain: '(int[] head) int[]', shown: 'printLinkedListInReverse(ImmutableListNode head) void',
        doc: apiDoc({
            ...forAll('head.printValue() and head.getNext()'),
            CPP: 'head->printValue() and head->getNext()', C: 'void printValue(struct ImmutableListNode*);\nstruct ImmutableListNode* getNext(struct ImmutableListNode*);'
        }),
        code: {
            CPP: {
                start: `vector<int> judgePrinted;
class ImmutableListNode {
    int value;
    ImmutableListNode* next;
public:
    ImmutableListNode(int value, ImmutableListNode* next) : value(value), next(next) {}
    void printValue() { judgePrinted.push_back(value); }
    ImmutableListNode* getNext() { return next; }
};`,
                body: 'ImmutableListNode* node = nullptr;\nfor (int i = (int)head.size() - 1; i >= 0; i--) node = new ImmutableListNode(head[i], node);\nSolution().printLinkedListInReverse(node);\nreturn judgePrinted;'
            },
            JAVA: {
                start: 'interface ImmutableListNode {\n    void printValue();\n    ImmutableListNode getNext();\n}',
                glue: `class JudgeNode implements ImmutableListNode {
    static final List<Integer> printed = new ArrayList<>();
    private final int value;
    private final ImmutableListNode next;
    JudgeNode(int value, ImmutableListNode next) { this.value = value; this.next = next; }
    public void printValue() { printed.add(value); }
    public ImmutableListNode getNext() { return next; }
}`,
                body: 'ImmutableListNode node = null;\nfor (int i = head.length - 1; i >= 0; i--) node = new JudgeNode(head[i], node);\nnew Solution().printLinkedListInReverse(node);\nreturn JudgeNode.printed.stream().mapToInt(Integer::intValue).toArray();'
            },
            PYTHON: {
                start: `_judge_printed = []

class ImmutableListNode:
    def __init__(self, value, next):
        self.__value, self.__next = value, next
    def printValue(self) -> None:
        _judge_printed.append(self.__value)
    def getNext(self) -> 'ImmutableListNode':
        return self.__next`,
                body: 'node = None\nfor value in reversed(head):\n    node = ImmutableListNode(value, node)\nSolution().printLinkedListInReverse(node)\nreturn _judge_printed'
            },
            JAVASCRIPT: {
                start: `const judgePrinted = [];
class ImmutableListNode {
    #value;
    #next;
    constructor(value, next) {
        this.#value = value;
        this.#next = next;
    }
    printValue() { judgePrinted.push(this.#value); }
    getNext() { return this.#next; }
}`,
                body: 'printLinkedListInReverse(head.reduceRight((next, value) => new ImmutableListNode(value, next), null));\nreturn judgePrinted;'
            },
            C: {
                start: `struct ImmutableListNode {
    int value;
    struct ImmutableListNode* next;
};
static int judge_printed[100000];
static int judge_count;
void printValue(struct ImmutableListNode* node) { if (judge_count < 100000) judge_printed[judge_count++] = node->value; }
struct ImmutableListNode* getNext(struct ImmutableListNode* node) { return node->next; }`,
                body: `struct ImmutableListNode* nodes = calloc(headSize + 1, sizeof(*nodes));
for (int i = 0; i < headSize; i++) {
    nodes[i].value = head[i];
    if (i + 1 < headSize) nodes[i].next = &nodes[i + 1];
}
printLinkedListInReverse(headSize ? nodes : NULL);
*returnSize = judge_count;
return judge_printed;`
            },
            GO: {
                start: 'type ImmutableListNode interface {\n    printValue()\n    getNext() ImmutableListNode\n}',
                glue: `var judgePrinted = []int{}

type judgeNode struct {
    value int
    next  ImmutableListNode
}

func (this *judgeNode) printValue()                { judgePrinted = append(judgePrinted, this.value) }
func (this *judgeNode) getNext() ImmutableListNode { return this.next }`,
                body: 'var node ImmutableListNode\nfor i := len(head) - 1; i >= 0; i-- {\n    node = &judgeNode{head[i], node}\n}\nprintLinkedListInReverse(node)\nreturn judgePrinted'
            }
        }
    },

    // The nodes also know their parents, and the solution only gets two of them
    parentTree: {
        plain: '(TreeNode root, int p, int q) string', shown: 'lowestCommonAncestor(Node p, Node q) Node', doc: true,
        code: {
            CPP: {
                start: `class Node {
public:
    int val;
    Node* left;
    Node* right;
    Node* parent;
};`,
                glue: `Node* judgeCopy(TreeNode* node, Node* parent, unordered_map<int, Node*>& nodes) {
    if (!node) return nullptr;
    Node* copy = nodes[node->val] = new Node{};
    copy->val = node->val;
    copy->parent = parent;
    copy->left = judgeCopy(node->left, copy, nodes);
    copy->right = judgeCopy(node->right, copy, nodes);
    return copy;
}`,
                body: 'unordered_map<int, Node*> nodes;\njudgeCopy(root, nullptr, nodes);\nNode* answer = Solution().lowestCommonAncestor(nodes[p], nodes[q]);\nreturn answer ? to_string(answer->val) : "null";'
            },
            JAVA: {
                start: 'class Node {\n    public int val;\n    public Node left;\n    public Node right;\n    public Node parent;\n}',
                glue: `class Judge {
    static final Map<Integer, Node> nodes = new HashMap<>();
    static Node copy(TreeNode node, Node parent) {
        if (node == null) return null;
        Node copy = new Node();
        nodes.put(node.val, copy);
        copy.val = node.val;
        copy.parent = parent;
        copy.left = copy(node.left, copy);
        copy.right = copy(node.right, copy);
        return copy;
    }
}`,
                body: 'Judge.copy(root, null);\nNode answer = new Solution().lowestCommonAncestor(Judge.nodes.get(p), Judge.nodes.get(q));\nreturn answer == null ? "null" : String.valueOf(answer.val);'
            },
            PYTHON: {
                start: `class Node:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None
        self.parent = None`,
                glue: `def _judge_copy(node, parent, nodes):
    if node is None:
        return None
    copy = nodes[node.val] = Node(node.val)
    copy.parent = parent
    copy.left = _judge_copy(node.left, copy, nodes)
    copy.right = _judge_copy(node.right, copy, nodes)
    return copy`,
                body: 'nodes = {}\n_judge_copy(root, None, nodes)\nanswer = Solution().lowestCommonAncestor(nodes[p], nodes[q])\nreturn "null" if answer is None else str(answer.val)'
            },
            JAVASCRIPT: {
                start: `class _Node {
    constructor(val = 0, left = null, right = null, parent = null) {
        this.val = val;
        this.left = left;
        this.right = right;
        this.parent = parent;
    }
}`,
                glue: `const judgeCopy = (node, parent, nodes) => {
    if (!node) return null;
    const copy = new _Node(node.val, null, null, parent);
    nodes.set(node.val, copy);
    copy.left = judgeCopy(node.left, copy, nodes);
    copy.right = judgeCopy(node.right, copy, nodes);
    return copy;
};`,
                body: 'const nodes = new Map();\njudgeCopy(root, null, nodes);\nconst answer = lowestCommonAncestor(nodes.get(p), nodes.get(q));\nreturn answer ? String(answer.val) : "null";'
            },
            C: {
                start: 'struct Node {\n    int val;\n    struct Node* left;\n    struct Node* right;\n    struct Node* parent;\n};',
                glue: `static struct Node* judge_copy(struct TreeNode* node, struct Node* parent, int value, struct Node** found) {
    if (!node) return NULL;
    struct Node* copy = calloc(1, sizeof(*copy));
    if (node->val == value) *found = copy;
    copy->val = node->val;
    copy->parent = parent;
    copy->left = judge_copy(node->left, copy, value, found);
    copy->right = judge_copy(node->right, copy, value, found);
    return copy;
}
static struct Node* judge_find(struct Node* node, int value) {
    if (!node || node->val == value) return node;
    struct Node* found = judge_find(node->left, value);
    return found ? found : judge_find(node->right, value);
}`,
                body: `struct Node* first = NULL;
struct Node* copy = judge_copy(root, NULL, p, &first);
struct Node* answer = lowestCommonAncestor(first, judge_find(copy, q));
char* text = malloc(16);
if (answer) sprintf(text, "%d", answer->val);
else strcpy(text, "null");
return text;`
            },
            GO: {
                start: 'type Node struct {\n    Val    int\n    Left   *Node\n    Right  *Node\n    Parent *Node\n}',
                glue: `func judgeCopy(node *TreeNode, parent *Node, nodes map[int]*Node) *Node {
    if node == nil {
        return nil
    }
    copied := &Node{Val: node.Val, Parent: parent}
    nodes[node.Val] = copied
    copied.Left = judgeCopy(node.Left, copied, nodes)
    copied.Right = judgeCopy(node.Right, copied, nodes)
    return copied
}`,
                body: 'nodes := map[int]*Node{}\njudgeCopy(root, nil, nodes)\nanswer := lowestCommonAncestor(nodes[p], nodes[q])\nif answer == nil {\n    return "null"\n}\nreturn strconv.Itoa(answer.Val)'
            }
        }
    },

    webCrawler: {
        plain: '(string[] urls, int[][] edges, string startUrl) string[]', shown: 'crawl(string startUrl, HtmlParser htmlParser) string[]~',
        doc: apiDoc({
            CPP: 'vector<string> HtmlParser::getUrls(string url);', JAVA: 'List<String> getUrls(String url);', PYTHON: 'htmlParser.getUrls(url), which returns a list of strings',
            JAVASCRIPT: 'htmlParser.getUrls(url), which returns an array of strings', C: 'char** getUrls(struct HtmlParser* parser, const char* url, int* returnSize);', GO: 'func (this HtmlParser) GetUrls(url string) []string'
        }),
        code: {
            CPP: {
                start: `class HtmlParser {
    unordered_map<string, vector<string>> links;
public:
    HtmlParser(const vector<string>& urls, const vector<vector<int>>& edges) {
        for (auto& edge : edges) links[urls[edge[0]]].push_back(urls[edge[1]]);
    }
    vector<string> getUrls(string url) {
        auto found = links.find(url);
        return found == links.end() ? vector<string>() : found->second;
    }
};`,
                body: 'return Solution().crawl(startUrl, HtmlParser(urls, edges));'
            },
            JAVA: {
                start: 'interface HtmlParser {\n    List<String> getUrls(String url);\n}',
                body: `Map<String, List<String>> links = new HashMap<>();
for (int[] edge : edges) links.computeIfAbsent(urls[edge[0]], url -> new ArrayList<>()).add(urls[edge[1]]);
return new Solution().crawl(startUrl, url -> new ArrayList<>(links.getOrDefault(url, List.of()))).toArray(new String[0]);`
            },
            PYTHON: {
                start: `class HtmlParser:
    def __init__(self, urls, edges):
        self._links = {}
        for a, b in edges:
            self._links.setdefault(urls[a], []).append(urls[b])
    def getUrls(self, url: str) -> List[str]:
        return list(self._links.get(url, []))`,
                body: 'return Solution().crawl(startUrl, HtmlParser(urls, edges))'
            },
            JAVASCRIPT: {
                start: `class HtmlParser {
    #links = new Map();
    constructor(urls, edges) {
        for (const url of urls) this.#links.set(url, []);
        for (const [a, b] of edges) this.#links.get(urls[a]).push(urls[b]);
    }
    getUrls(url) { return [...(this.#links.get(url) ?? [])]; }
}`,
                body: 'return crawl(startUrl, new HtmlParser(urls, edges));'
            },
            C: {
                start: `struct HtmlParser {
    char** urls;
    int count;
    int** edges;
    int edgeCount;
};
char** getUrls(struct HtmlParser* parser, const char* url, int* returnSize) {
    char** found = malloc((parser->edgeCount + 1) * sizeof(char*));
    *returnSize = 0;
    int at = 0;
    while (at < parser->count && strcmp(parser->urls[at], url)) at++;
    for (int i = 0; i < parser->edgeCount; i++) if (parser->edges[i][0] == at) found[(*returnSize)++] = strdup(parser->urls[parser->edges[i][1]]);
    return found;
}`,
                body: 'struct HtmlParser parser = {urls, urlsSize, edges, edgesSize};\nreturn crawl(startUrl, &parser, returnSize);'
            },
            GO: {
                start: 'type HtmlParser struct {\n    links map[string][]string\n}\n\nfunc (this HtmlParser) GetUrls(url string) []string { return slices.Clone(this.links[url]) }',
                body: 'links := map[string][]string{}\nfor _, edge := range edges {\n    links[urls[edge[0]]] = append(links[urls[edge[0]]], urls[edge[1]])\n}\nreturn crawl(startUrl, HtmlParser{links})'
            }
        }
    },

    // LeetCode allows 2 * n calls of query
    hiddenMajority: {
        plain: '(int[] nums) int', shown: 'guessMajority(ArrayReader reader) int',
        doc: apiDoc({ ...forAll('reader.length() and reader.query(a, b, c, d)'), C: 'int arrayReaderLength(struct ArrayReader*);\nint arrayReaderQuery(struct ArrayReader*, int a, int b, int c, int d);' }),
        code: {
            CPP: {
                start: `class ArrayReader {
    vector<int> items;
    mutable size_t calls = 0;
public:
    ArrayReader(vector<int> items) : items(items) {}
    int query(int a, int b, int c, int d) const {
        if (++calls > 2 * items.size()) throw runtime_error("Too many calls to query");
        if (a < 0 || a >= b || b >= c || c >= d) throw runtime_error("The indexes have to increase");
        return abs(2 * (items.at(a) + items.at(b) + items.at(c) + items.at(d)) - 4);
    }
    int length() const { return items.size(); }
};`,
                body: 'ArrayReader reader(nums);\nreturn Solution().guessMajority(reader);'
            },
            JAVA: {
                start: 'interface ArrayReader {\n    int query(int a, int b, int c, int d);\n    int length();\n}',
                glue: `class JudgeReader implements ArrayReader {
    private final int[] items;
    private int calls = 0;
    JudgeReader(int[] items) { this.items = items; }
    public int query(int a, int b, int c, int d) {
        if (++calls > 2 * items.length) throw new IllegalStateException("Too many calls to query");
        if (a >= b || b >= c || c >= d) throw new IllegalStateException("The indexes have to increase");
        return Math.abs(2 * (items[a] + items[b] + items[c] + items[d]) - 4);
    }
    public int length() { return items.length; }
}`,
                body: 'return new Solution().guessMajority(new JudgeReader(nums));'
            },
            PYTHON: {
                start: `class ArrayReader:
    def __init__(self, items):
        self.__items, self.__calls = items, 0
    def query(self, a: int, b: int, c: int, d: int) -> int:
        self.__calls += 1
        if self.__calls > 2 * len(self.__items):
            raise RuntimeError("Too many calls to query")
        if not 0 <= a < b < c < d < len(self.__items):
            raise IndexError("The indexes have to increase, and to be in the array")
        return abs(2 * (self.__items[a] + self.__items[b] + self.__items[c] + self.__items[d]) - 4)
    def length(self) -> int:
        return len(self.__items)`,
                body: 'return Solution().guessMajority(ArrayReader(nums))'
            },
            JAVASCRIPT: {
                start: `class ArrayReader {
    #items;
    #calls = 0;
    constructor(items) { this.#items = items; }
    query(a, b, c, d) {
        if (++this.#calls > 2 * this.#items.length) throw new Error("Too many calls to query");
        if (!(0 <= a && a < b && b < c && c < d && d < this.#items.length)) throw new Error("The indexes have to increase, and to be in the array");
        return Math.abs(2 * (this.#items[a] + this.#items[b] + this.#items[c] + this.#items[d]) - 4);
    }
    length() { return this.#items.length; }
}`,
                body: 'return guessMajority(new ArrayReader(nums));'
            },
            C: {
                start: `struct ArrayReader {
    int* items;
    int size;
    int calls;
};
int arrayReaderQuery(struct ArrayReader* reader, int a, int b, int c, int d) {
    if (++reader->calls > 2 * reader->size || a < 0 || a >= b || b >= c || c >= d || d >= reader->size) {
        fputs("Too many calls to query, or its indexes do not increase", stderr);
        exit(1);
    }
    return abs(2 * (reader->items[a] + reader->items[b] + reader->items[c] + reader->items[d]) - 4);
}
int arrayReaderLength(struct ArrayReader* reader) { return reader->size; }`,
                body: 'struct ArrayReader reader = {nums, numsSize, 0};\nreturn guessMajority(&reader);'
            },
            GO: {
                start: `type ArrayReader struct {
    items []int
    calls int
}

func (this *ArrayReader) query(a, b, c, d int) int {
    this.calls++
    if this.calls > 2*len(this.items) {
        panic("Too many calls to query")
    }
    if a >= b || b >= c || c >= d {
        panic("The indexes have to increase")
    }
    ones := this.items[a] + this.items[b] + this.items[c] + this.items[d]
    return max(2*ones-4, 4-2*ones)
}
func (this *ArrayReader) length() int { return len(this.items) }`,
                body: 'return guessMajority(&ArrayReader{items: nums})'
            }
        }
    },

    guessWord: {
        plain: '(string secret, string[] words, int allowedGuesses) string', shown: 'findSecretWord(string[] words, Master master) void',
        doc: apiDoc({ ...forAll('master.guess(word)'), C: 'int guess(Master* master, char* word);', GO: 'master.Guess(word)' }),
        code: {
            CPP: {
                start: `class Master {
    string secret;
    vector<string> words;
public:
    int judgeCalls = 0;
    bool judgeFound = false;
    Master(string secret, vector<string> words) : secret(secret), words(words) {}
    int guess(string word) {
        judgeCalls++;
        if (find(words.begin(), words.end(), word) == words.end()) return -1;
        int same = 0;
        for (size_t i = 0; i < secret.size(); i++) same += secret[i] == word[i];
        judgeFound |= word == secret;
        return same;
    }
};`,
                body: 'Master master(secret, words);\nSolution().findSecretWord(words, master);\nreturn master.judgeFound && master.judgeCalls <= allowedGuesses ? "You guessed the secret word correctly." : "Either you took too many guesses, or you did not find the secret word.";'
            },
            JAVA: {
                start: 'interface Master {\n    int guess(String word);\n}',
                glue: `class JudgeMaster implements Master {
    private final String secret;
    private final Set<String> words;
    int calls = 0;
    boolean isFound = false;
    JudgeMaster(String secret, String[] words) { this.secret = secret; this.words = new HashSet<>(Arrays.asList(words)); }
    public int guess(String word) {
        calls++;
        if (!words.contains(word)) return -1;
        int same = 0;
        for (int i = 0; i < secret.length(); i++) if (secret.charAt(i) == word.charAt(i)) same++;
        isFound |= word.equals(secret);
        return same;
    }
}`,
                body: 'JudgeMaster master = new JudgeMaster(secret, words);\nnew Solution().findSecretWord(words, master);\nreturn master.isFound && master.calls <= allowedGuesses ? "You guessed the secret word correctly." : "Either you took too many guesses, or you did not find the secret word.";'
            },
            PYTHON: {
                start: `class Master:
    def __init__(self, secret, words):
        self.__secret, self.__words, self._calls, self._found = secret, set(words), 0, False
    def guess(self, word: str) -> int:
        self._calls += 1
        if word not in self.__words:
            return -1
        self._found = self._found or word == self.__secret
        return sum(a == b for a, b in zip(word, self.__secret))`,
                body: 'master = Master(secret, words)\nSolution().findSecretWord(words, master)\nreturn "You guessed the secret word correctly." if master._found and master._calls <= allowedGuesses else "Either you took too many guesses, or you did not find the secret word."'
            },
            JAVASCRIPT: {
                start: `class Master {
    #secret;
    #words;
    #calls = 0;
    #found = false;
    constructor(secret, words) {
        this.#secret = secret;
        this.#words = new Set(words);
    }
    guess(word) {
        this.#calls++;
        if (!this.#words.has(word)) return -1;
        if (word === this.#secret) this.#found = true;
        return [...word].filter((char, i) => char === this.#secret[i]).length;
    }
    judgeResult(allowed) { return this.#found && this.#calls <= allowed; }
}`,
                body: 'const master = new Master(secret, words);\nfindSecretWord([...words], master);\nreturn master.judgeResult(allowedGuesses) ? "You guessed the secret word correctly." : "Either you took too many guesses, or you did not find the secret word.";'
            },
            C: {
                start: `typedef struct Master {
    char* secret;
    char** words;
    int count;
    int calls;
    bool found;
} Master;
int guess(Master* master, char* word) {
    master->calls++;
    int at = 0, same = 0;
    while (at < master->count && strcmp(master->words[at], word)) at++;
    if (at == master->count) return -1;
    for (int i = 0; master->secret[i]; i++) same += master->secret[i] == word[i];
    if (strcmp(word, master->secret) == 0) master->found = true;
    return same;
}`,
                body: `char** copy = malloc((wordsSize + 1) * sizeof(char*));
for (int i = 0; i < wordsSize; i++) copy[i] = strdup(words[i]);
Master master = {secret, copy, wordsSize, 0, false};
findSecretWord(words, wordsSize, &master);
return master.found && master.calls <= allowedGuesses ? "You guessed the secret word correctly." : "Either you took too many guesses, or you did not find the secret word.";`
            },
            GO: {
                start: `type Master struct {
    secret string
    words  []string
    calls  int
    found  bool
}

func (this *Master) Guess(word string) int {
    this.calls++
    if !slices.Contains(this.words, word) {
        return -1
    }
    same := 0
    for i := range word {
        if word[i] == this.secret[i] {
            same++
        }
    }
    this.found = this.found || word == this.secret
    return same
}`,
                body: 'master := &Master{secret: secret, words: slices.Clone(words)}\nfindSecretWord(words, master)\nif master.found && master.calls <= allowedGuesses {\n    return "You guessed the secret word correctly."\n}\nreturn "Either you took too many guesses, or you did not find the secret word."'
            }
        }
    },

    // The input is text, because drivers have no lists of three levels
    freeTime: {
        plain: '(string schedule) int[][]', shown: 'employeeFreeTime(Interval[][]~ schedule) Interval[]~', doc: true,
        code: {
            CPP: {
                start: `class Interval {
public:
    int start;
    int end;
    Interval() : start(0), end(0) {}
    Interval(int _start, int _end) : start(_start), end(_end) {}
};`,
                body: `vector<vector<Interval>> employees;
int depth = 0, value = 0;
for (char c : schedule) {
    if (c == '[' && ++depth == 2) employees.emplace_back();
    if (isdigit(c)) value = value * 10 + c - '0';
    if (depth == 3 && c == ',') employees.back().emplace_back(value, 0), value = 0;
    if (c == ']' && depth-- == 3) employees.back().back().end = value, value = 0;
}
vector<vector<int>> answer;
for (Interval& interval : Solution().employeeFreeTime(employees)) answer.push_back({interval.start, interval.end});
return answer;`
            },
            JAVA: {
                start: `class Interval {
    public int start;
    public int end;
    public Interval() {}
    public Interval(int _start, int _end) { start = _start; end = _end; }
}`,
                body: `List<List<Interval>> employees = new ArrayList<>();
int depth = 0, value = 0;
Interval interval = null;
for (char c : schedule.toCharArray()) {
    if (c == '[' && ++depth == 2) employees.add(new ArrayList<>());
    if (Character.isDigit(c)) value = value * 10 + c - '0';
    if (depth == 3 && c == ',') {
        interval = new Interval(value, 0);
        value = 0;
    }
    if (c == ']' && depth-- == 3) {
        interval.end = value;
        value = 0;
        employees.get(employees.size() - 1).add(interval);
    }
}
return new Solution().employeeFreeTime(employees).stream().map(item -> new int[] {item.start, item.end}).toArray(int[][]::new);`
            },
            PYTHON: {
                start: `class Interval:
    def __init__(self, start: int = None, end: int = None):
        self.start = start
        self.end = end`,
                body: 'import json\nemployees = [[Interval(start, end) for start, end in employee] for employee in json.loads(schedule)]\nreturn [[interval.start, interval.end] for interval in Solution().employeeFreeTime(employees)]'
            },
            JAVASCRIPT: {
                start: `class Interval {
    constructor(start = 0, end = 0) {
        this.start = start;
        this.end = end;
    }
}`,
                body: 'const employees = JSON.parse(schedule).map((employee) => employee.map(([start, end]) => new Interval(start, end)));\nreturn employeeFreeTime(employees).map(({ start, end }) => [start, end]);'
            },
            C: {
                start: 'struct Interval {\n    int start;\n    int end;\n};',
                body: `size_t room = strlen(schedule) + 1;
struct Interval** employees = malloc(room * sizeof(*employees));
struct Interval* all = malloc(room * sizeof(*all));
int* sizes = calloc(room, sizeof(int));
int count = 0, used = 0, depth = 0, value = 0;
for (char* c = schedule; *c; c++) {
    if (*c == '[' && ++depth == 2) employees[count++] = all + used;
    if (*c >= '0' && *c <= '9') value = value * 10 + *c - '0';
    if (depth == 3 && *c == ',') all[used].start = value, value = 0;
    if (*c == ']' && depth-- == 3) all[used++].end = value, value = 0, sizes[count - 1]++;
}
struct Interval* free_ = employeeFreeTime(employees, count, sizes, returnSize);
int** answer = malloc((*returnSize + 1) * sizeof(int*));
*returnColumnSizes = malloc((*returnSize + 1) * sizeof(int));
for (int i = 0; i < *returnSize; i++) {
    answer[i] = malloc(2 * sizeof(int));
    answer[i][0] = free_[i].start;
    answer[i][1] = free_[i].end;
    (*returnColumnSizes)[i] = 2;
}
return answer;`
            },
            GO: {
                start: 'type Interval struct {\n    Start int\n    End   int\n}',
                body: `employees := [][]*Interval{}
depth, value := 0, 0
var interval *Interval
for _, c := range schedule {
    switch {
    case c == '[':
        depth++
        if depth == 2 {
            employees = append(employees, []*Interval{})
        }
    case c >= '0' && c <= '9':
        value = value*10 + int(c-'0')
    case c == ',' && depth == 3:
        interval = &Interval{Start: value}
        value = 0
    case c == ']':
        if depth == 3 {
            interval.End = value
            value = 0
            employees[len(employees)-1] = append(employees[len(employees)-1], interval)
        }
        depth--
    }
}
answer := [][]int{}
for _, item := range employeeFreeTime(employees) {
    answer = append(answer, []int{item.Start, item.End})
}
return answer`
            }
        }
    }
};
