// Code for the problems whose arguments aren't plain values: nodes of a list or tree, nodes with
// other links, and those that are only reached through an API.
//
// plain  what the driver reads and prints, for the method `judgeRun`
// shown  the method that users write
// code   by language (TypeScript has that of JavaScript): `start` goes before the user's code, `glue`
//        after it, and `body` is that of judgeRun. In Java, Solution extends `parent`
// doc    what users see above the method. `true` shows them `start`
// stubs  what users start with, where it isn't just the method

/** Finds a node by its value, and writes one as its value. */
const FIND_TREE = {
    CPP: `TreeNode* judgeFind(TreeNode* node, int value) {
    if (!node || node->val == value) return node;
    TreeNode* found = judgeFind(node->left, value);
    return found ? found : judgeFind(node->right, value);
}
string judgeShow(TreeNode* node) { return node ? to_string(node->val) : "null"; }`,
    JAVA: `class Judge {
    static TreeNode find(TreeNode node, int value) {
        if (node == null || node.val == value) return node;
        TreeNode found = find(node.left, value);
        return found != null ? found : find(node.right, value);
    }
    static String show(TreeNode node) { return node == null ? "null" : String.valueOf(node.val); }
}`,
    PYTHON: `def _judge_find(node, value):
    if node is None or node.val == value:
        return node
    return _judge_find(node.left, value) or _judge_find(node.right, value)

def _judge_show(node):
    return "null" if node is None else str(node.val)`,
    JAVASCRIPT: `const judgeFind = (node, value) => (!node || node.val === value ? node : judgeFind(node.left, value) || judgeFind(node.right, value));
const judgeShow = (node) => (node ? String(node.val) : "null");`,
    C: `static struct TreeNode* judge_find(struct TreeNode* node, int value) {
    if (!node || node->val == value) return node;
    struct TreeNode* found = judge_find(node->left, value);
    return found ? found : judge_find(node->right, value);
}
static char* judge_show(struct TreeNode* node) {
    char* text = malloc(16);
    if (node) sprintf(text, "%d", node->val);
    else strcpy(text, "null");
    return text;
}`,
    GO: `func judgeFind(node *TreeNode, value int) *TreeNode {
    if node == nil || node.Val == value {
        return node
    }
    if found := judgeFind(node.Left, value); found != nil {
        return found
    }
    return judgeFind(node.Right, value)
}
func judgeShow(node *TreeNode) string {
    if node == nil {
        return "null"
    }
    return strconv.Itoa(node.Val)
}`
};
const withGlue = (glue, bodies) => Object.fromEntries(Object.entries(bodies).map(([language, body]) => [language, { glue: glue[language], body }]));

const COMMON_ANCESTOR = {
    plain: '(TreeNode root, int p, int q) string',
    shown: 'lowestCommonAncestor(TreeNode root, TreeNode p, TreeNode q) TreeNode',
    code: withGlue(FIND_TREE, {
        CPP: 'return judgeShow(Solution().lowestCommonAncestor(root, judgeFind(root, p), judgeFind(root, q)));',
        JAVA: 'return Judge.show(new Solution().lowestCommonAncestor(root, Judge.find(root, p), Judge.find(root, q)));',
        PYTHON: 'return _judge_show(Solution().lowestCommonAncestor(root, _judge_find(root, p), _judge_find(root, q)))',
        JAVASCRIPT: 'return judgeShow(lowestCommonAncestor(root, judgeFind(root, p), judgeFind(root, q)));',
        C: 'return judge_show(lowestCommonAncestor(root, judge_find(root, p), judge_find(root, q)));',
        GO: 'return judgeShow(lowestCommonAncestor(root, judgeFind(root, p), judgeFind(root, q)))'
    })
};

/** Links the last node of a list to the one at `pos`. The answer is a node of it, written as its index, or a boolean. */
const listCycle = (method, asIndex) => {
    const find = {
        CPP: 'ListNode* answer = Solution().METHOD(head);\nfor (size_t i = 0; i < nodes.size(); i++) if (nodes[i] == answer) return i;\nif (answer) throw runtime_error("The returned node is not in the list");\nreturn -1;',
        JAVA: 'ListNode answer = new Solution().METHOD(head);\nfor (int i = 0; i < nodes.size(); i++) if (nodes.get(i) == answer) return i;\nif (answer != null) throw new IllegalStateException("The returned node is not in the list");\nreturn -1;',
        PYTHON: 'answer = Solution().METHOD(head)\nfor i, node in enumerate(nodes):\n    if node is answer:\n        return i\nif answer is not None:\n    raise ValueError("The returned node is not in the list")\nreturn -1',
        JAVASCRIPT: 'const answer = METHOD(head);\nif (answer && !nodes.includes(answer)) throw new Error("The returned node is not in the list");\nreturn nodes.indexOf(answer);',
        C: 'struct ListNode* answer = METHOD(head);\nfor (int i = 0; i < count; i++) if (nodes[i] == answer) return i;\nif (answer) exit(1);\nreturn -1;',
        GO: 'answer := METHOD(head)\nif answer != nil && slices.Index(nodes, answer) < 0 {\n    panic("The returned node is not in the list")\n}\nreturn slices.Index(nodes, answer)'
    };
    const call = {
        CPP: 'return Solution().METHOD(head);', JAVA: 'return new Solution().METHOD(head);', PYTHON: 'return Solution().METHOD(head)',
        JAVASCRIPT: 'return METHOD(head);', C: 'return METHOD(head);', GO: 'return METHOD(head)'
    };
    const link = {
        CPP: 'vector<ListNode*> nodes;\nfor (ListNode* node = head; node; node = node->next) nodes.push_back(node);\nif (pos >= 0) nodes.back()->next = nodes[pos];',
        JAVA: 'List<ListNode> nodes = new ArrayList<>();\nfor (ListNode node = head; node != null; node = node.next) nodes.add(node);\nif (pos >= 0) nodes.get(nodes.size() - 1).next = nodes.get(pos);',
        PYTHON: 'nodes = []\nnode = head\nwhile node:\n    nodes.append(node)\n    node = node.next\nif pos >= 0:\n    nodes[-1].next = nodes[pos]',
        JAVASCRIPT: 'const nodes = [];\nfor (let node = head; node; node = node.next) nodes.push(node);\nif (pos >= 0) nodes.at(-1).next = nodes[pos];',
        C: 'int count = 0;\nfor (struct ListNode* node = head; node; node = node->next) count++;\nstruct ListNode** nodes = malloc((count + 1) * sizeof(*nodes));\ncount = 0;\nfor (struct ListNode* node = head; node; node = node->next) nodes[count++] = node;\nif (pos >= 0) nodes[count - 1]->next = nodes[pos];',
        GO: 'nodes := []*ListNode{}\nfor node := head; node != nil; node = node.Next {\n    nodes = append(nodes, node)\n}\nif pos >= 0 {\n    nodes[len(nodes)-1].Next = nodes[pos]\n}'
    };
    return {
        plain: `(ListNode head, int pos) ${asIndex ? 'int' : 'bool'}`,
        shown: `${method}(ListNode head) ${asIndex ? 'ListNode' : 'bool'}`,
        code: Object.fromEntries(Object.keys(link).map(language => [language, { body: `${link[language]}\n${(asIndex ? find : call)[language].replaceAll('METHOD', method)}` }]))
    };
};

const apiDoc = calls => Object.fromEntries(Object.entries(calls).map(([language, call]) => [language, call.split('\n').map((line, i) => `${language === 'PYTHON' ? '#' : '//'} ${i === 0 ? 'This is defined for you: ' : ''}${line}`).join('\n')]));

const GRAPH_NODES = {
    CPP: `class Node {
public:
    int val;
    vector<Node*> neighbors;
    Node() : val(0) {}
    Node(int _val) : val(_val) {}
    Node(int _val, vector<Node*> _neighbors) : val(_val), neighbors(_neighbors) {}
};`,
    JAVA: `class Node {
    public int val;
    public List<Node> neighbors;
    public Node() { this(0, new ArrayList<>()); }
    public Node(int _val) { this(_val, new ArrayList<>()); }
    public Node(int _val, ArrayList<Node> _neighbors) { val = _val; neighbors = _neighbors; }
}`,
    PYTHON: `class Node:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []`,
    JAVASCRIPT: `class _Node {
    constructor(val = 0, neighbors = []) {
        this.val = val;
        this.neighbors = neighbors;
    }
}`,
    C: `struct Node {
    int val;
    int numNeighbors;
    struct Node** neighbors;
};`,
    GO: `type Node struct {
    Val       int
    Neighbors []*Node
}`
};

const RANDOM_NODES = {
    CPP: `class Node {
public:
    int val;
    Node* next;
    Node* random;
    Node(int _val) : val(_val), next(nullptr), random(nullptr) {}
};`,
    JAVA: `class Node {
    int val;
    Node next;
    Node random;
    public Node(int val) { this.val = val; }
}`,
    PYTHON: `class Node:
    def __init__(self, x: int = 0, next: 'Node' = None, random: 'Node' = None):
        self.val = int(x)
        self.next = next
        self.random = random`,
    JAVASCRIPT: `class _Node {
    constructor(val = 0, next = null, random = null) {
        this.val = val;
        this.next = next;
        this.random = random;
    }
}`,
    C: `struct Node {
    int val;
    struct Node *next;
    struct Node *random;
};`,
    GO: `type Node struct {
    Val    int
    Next   *Node
    Random *Node
}`
};

const QUAD_NODES = {
    CPP: `class Node {
public:
    bool val;
    bool isLeaf;
    Node* topLeft;
    Node* topRight;
    Node* bottomLeft;
    Node* bottomRight;
    Node() : Node(false, false) {}
    Node(bool _val, bool _isLeaf) : Node(_val, _isLeaf, nullptr, nullptr, nullptr, nullptr) {}
    Node(bool _val, bool _isLeaf, Node* _topLeft, Node* _topRight, Node* _bottomLeft, Node* _bottomRight)
        : val(_val), isLeaf(_isLeaf), topLeft(_topLeft), topRight(_topRight), bottomLeft(_bottomLeft), bottomRight(_bottomRight) {}
};`,
    JAVA: `class Node {
    public boolean val;
    public boolean isLeaf;
    public Node topLeft;
    public Node topRight;
    public Node bottomLeft;
    public Node bottomRight;
    public Node() {}
    public Node(boolean val, boolean isLeaf) { this(val, isLeaf, null, null, null, null); }
    public Node(boolean val, boolean isLeaf, Node topLeft, Node topRight, Node bottomLeft, Node bottomRight) {
        this.val = val;
        this.isLeaf = isLeaf;
        this.topLeft = topLeft;
        this.topRight = topRight;
        this.bottomLeft = bottomLeft;
        this.bottomRight = bottomRight;
    }
}`,
    PYTHON: `class Node:
    def __init__(self, val=False, isLeaf=False, topLeft=None, topRight=None, bottomLeft=None, bottomRight=None):
        self.val = val
        self.isLeaf = isLeaf
        self.topLeft = topLeft
        self.topRight = topRight
        self.bottomLeft = bottomLeft
        self.bottomRight = bottomRight`,
    JAVASCRIPT: `class _Node {
    constructor(val = false, isLeaf = false, topLeft = null, topRight = null, bottomLeft = null, bottomRight = null) {
        this.val = val;
        this.isLeaf = isLeaf;
        this.topLeft = topLeft;
        this.topRight = topRight;
        this.bottomLeft = bottomLeft;
        this.bottomRight = bottomRight;
    }
}`,
    C: `struct Node {
    bool val;
    bool isLeaf;
    struct Node *topLeft;
    struct Node *topRight;
    struct Node *bottomLeft;
    struct Node *bottomRight;
};`,
    GO: `type Node struct {
    Val         bool
    IsLeaf      bool
    TopLeft     *Node
    TopRight    *Node
    BottomLeft  *Node
    BottomRight *Node
}`
};

const NEXT_NODES = {
    CPP: `class Node {
public:
    int val;
    Node* left;
    Node* right;
    Node* next;
    Node() : Node(0) {}
    Node(int _val) : Node(_val, nullptr, nullptr, nullptr) {}
    Node(int _val, Node* _left, Node* _right, Node* _next) : val(_val), left(_left), right(_right), next(_next) {}
};`,
    JAVA: `class Node {
    public int val;
    public Node left;
    public Node right;
    public Node next;
    public Node() {}
    public Node(int _val) { val = _val; }
    public Node(int _val, Node _left, Node _right, Node _next) { val = _val; left = _left; right = _right; next = _next; }
}`,
    PYTHON: `class Node:
    def __init__(self, val: int = 0, left: 'Node' = None, right: 'Node' = None, next: 'Node' = None):
        self.val = val
        self.left = left
        self.right = right
        self.next = next`,
    JAVASCRIPT: `class _Node {
    constructor(val = 0, left = null, right = null, next = null) {
        this.val = val;
        this.left = left;
        this.right = right;
        this.next = next;
    }
}`,
    C: `struct Node {
    int val;
    struct Node *left;
    struct Node *right;
    struct Node *next;
};`,
    GO: `type Node struct {
    Val   int
    Left  *Node
    Right *Node
    Next  *Node
}`
};

const withStart = (starts, rest) => Object.fromEntries(Object.entries(rest).map(([language, parts]) => [language, { start: starts[language], ...(typeof parts === 'string' ? { body: parts } : parts) }]));

module.exports = {
    ...require('./naryTrees'),
    ...require('./hiddenApis'),
    ...require('./nestedLists'),
    ...require('./hiddenObjects').objects,
    ...require('./nodeKinds').objects,
    ...require('./moreSpecials').objects,
    ...require('./threads').objects,
    commonAncestor: COMMON_ANCESTOR,

    // A node that isn't in the tree is a new one with that value
    commonAncestorOrNone: {
        ...COMMON_ANCESTOR,
        code: withGlue(FIND_TREE, {
            CPP: 'TreeNode *first = judgeFind(root, p), *second = judgeFind(root, q);\nreturn judgeShow(Solution().lowestCommonAncestor(root, first ? first : new TreeNode(p), second ? second : new TreeNode(q)));',
            JAVA: 'TreeNode first = Judge.find(root, p), second = Judge.find(root, q);\nreturn Judge.show(new Solution().lowestCommonAncestor(root, first != null ? first : new TreeNode(p), second != null ? second : new TreeNode(q)));',
            PYTHON: 'return _judge_show(Solution().lowestCommonAncestor(root, _judge_find(root, p) or TreeNode(p), _judge_find(root, q) or TreeNode(q)))',
            JAVASCRIPT: 'return judgeShow(lowestCommonAncestor(root, judgeFind(root, p) ?? new TreeNode(p), judgeFind(root, q) ?? new TreeNode(q)));',
            C: 'struct TreeNode *first = judge_find(root, p), *second = judge_find(root, q);\nstruct TreeNode others[2] = {{.val = p}, {.val = q}};\nreturn judge_show(lowestCommonAncestor(root, first ? first : &others[0], second ? second : &others[1]));',
            GO: 'first, second := judgeFind(root, p), judgeFind(root, q)\nif first == nil {\n    first = &TreeNode{Val: p}\n}\nif second == nil {\n    second = &TreeNode{Val: q}\n}\nreturn judgeShow(lowestCommonAncestor(root, first, second))'
        })
    },

    commonAncestorOfAll: {
        plain: '(TreeNode root, int[] nodes) string',
        shown: 'lowestCommonAncestor(TreeNode root, TreeNode[] nodes) TreeNode',
        code: withGlue(FIND_TREE, {
            CPP: 'vector<TreeNode*> found;\nfor (int value : nodes) found.push_back(judgeFind(root, value));\nreturn judgeShow(Solution().lowestCommonAncestor(root, found));',
            JAVA: 'TreeNode[] found = Arrays.stream(nodes).mapToObj(value -> Judge.find(root, value)).toArray(TreeNode[]::new);\nreturn Judge.show(new Solution().lowestCommonAncestor(root, found));',
            PYTHON: 'return _judge_show(Solution().lowestCommonAncestor(root, [_judge_find(root, value) for value in nodes]))',
            JAVASCRIPT: 'return judgeShow(lowestCommonAncestor(root, nodes.map((value) => judgeFind(root, value))));',
            C: 'struct TreeNode** found = malloc((nodesSize + 1) * sizeof(*found));\nfor (int i = 0; i < nodesSize; i++) found[i] = judge_find(root, nodes[i]);\nreturn judge_show(lowestCommonAncestor(root, found, nodesSize));',
            GO: 'found := []*TreeNode{}\nfor _, value := range nodes {\n    found = append(found, judgeFind(root, value))\n}\nreturn judgeShow(lowestCommonAncestor(root, found))'
        })
    },

    distanceK: {
        plain: '(TreeNode root, int target, int k) int[]',
        shown: 'distanceK(TreeNode root, TreeNode target, int k) int[]~',
        code: withGlue(FIND_TREE, {
            CPP: 'return Solution().distanceK(root, judgeFind(root, target), k);',
            JAVA: 'return new Solution().distanceK(root, Judge.find(root, target), k).stream().mapToInt(Integer::intValue).toArray();',
            PYTHON: 'return Solution().distanceK(root, _judge_find(root, target), k)',
            JAVASCRIPT: 'return distanceK(root, judgeFind(root, target), k);',
            C: 'return distanceK(root, judge_find(root, target), k, returnSize);',
            GO: 'return distanceK(root, judgeFind(root, target), k)'
        })
    },

    inorderSuccessor: {
        plain: '(TreeNode root, int p) string',
        shown: 'inorderSuccessor(TreeNode root, TreeNode p) TreeNode',
        code: withGlue(FIND_TREE, {
            CPP: 'return judgeShow(Solution().inorderSuccessor(root, judgeFind(root, p)));',
            JAVA: 'return Judge.show(new Solution().inorderSuccessor(root, Judge.find(root, p)));',
            PYTHON: 'return _judge_show(Solution().inorderSuccessor(root, _judge_find(root, p)))',
            JAVASCRIPT: 'return judgeShow(inorderSuccessor(root, judgeFind(root, p)));',
            C: 'return judge_show(inorderSuccessor(root, judge_find(root, p)));',
            GO: 'return judgeShow(inorderSuccessor(root, judgeFind(root, p)))'
        })
    },

    hasCycle: listCycle('hasCycle', false),
    detectCycle: listCycle('detectCycle', true),

    // The second list gets the end of the first one, from this node on
    intersection: {
        plain: '(ListNode listA, ListNode listB, int skipA, int skipB) int',
        shown: 'getIntersectionNode(ListNode headA, ListNode headB) ListNode',
        code: {
            CPP: { body: `vector<ListNode*> nodes;
for (ListNode* node = listA; node; node = node->next) nodes.push_back(node);
ListNode start(0, listB), *last = &start;
for (int i = 0; i < skipB; i++) last = last->next;
if (skipA < (int)nodes.size()) last->next = nodes[skipA];
ListNode* answer = Solution().getIntersectionNode(listA, start.next);
for (size_t i = 0; i < nodes.size(); i++) if (nodes[i] == answer) return i;
if (answer) throw runtime_error("The returned node is not in the first list");
return -1;` },
            JAVA: { body: `List<ListNode> nodes = new ArrayList<>();
for (ListNode node = listA; node != null; node = node.next) nodes.add(node);
ListNode start = new ListNode(0, listB), last = start;
for (int i = 0; i < skipB; i++) last = last.next;
if (skipA < nodes.size()) last.next = nodes.get(skipA);
ListNode answer = new Solution().getIntersectionNode(listA, start.next);
for (int i = 0; i < nodes.size(); i++) if (nodes.get(i) == answer) return i;
if (answer != null) throw new IllegalStateException("The returned node is not in the first list");
return -1;` },
            PYTHON: { body: `nodes = []
node = listA
while node:
    nodes.append(node)
    node = node.next
start = last = ListNode(0, listB)
for _ in range(skipB):
    last = last.next
if skipA < len(nodes):
    last.next = nodes[skipA]
answer = Solution().getIntersectionNode(listA, start.next)
for i, node in enumerate(nodes):
    if node is answer:
        return i
if answer is not None:
    raise ValueError("The returned node is not in the first list")
return -1` },
            JAVASCRIPT: { body: `const nodes = [];
for (let node = listA; node; node = node.next) nodes.push(node);
const start = new ListNode(0, listB);
let last = start;
for (let i = 0; i < skipB; i++) last = last.next;
if (skipA < nodes.length) last.next = nodes[skipA];
const answer = getIntersectionNode(listA, start.next);
if (answer && !nodes.includes(answer)) throw new Error("The returned node is not in the first list");
return nodes.indexOf(answer);` },
            C: { body: `struct ListNode start = {0, listB}, *last = &start, *shared = listA;
for (int i = 0; i < skipB; i++) last = last->next;
for (int i = 0; i < skipA && shared; i++) shared = shared->next;
if (shared) last->next = shared;
struct ListNode* answer = getIntersectionNode(listA, start.next);
int index = 0;
for (struct ListNode* node = listA; node; node = node->next, index++) if (node == answer) return index;
if (answer) exit(1);
return -1;` },
            GO: { body: `nodes := []*ListNode{}
for node := listA; node != nil; node = node.Next {
    nodes = append(nodes, node)
}
start := &ListNode{Next: listB}
last := start
for i := 0; i < skipB; i++ {
    last = last.Next
}
if skipA < len(nodes) {
    last.Next = nodes[skipA]
}
answer := getIntersectionNode(listA, start.Next)
if answer != nil && slices.Index(nodes, answer) < 0 {
    panic("The returned node is not in the first list")
}
return slices.Index(nodes, answer)` }
        }
    },

    deleteNode: {
        plain: '(ListNode head, int node) ListNode',
        shown: 'deleteNode(ListNode node) void',
        code: {
            CPP: { body: 'ListNode* found = head;\nwhile (found->val != node) found = found->next;\nSolution().deleteNode(found);\nreturn head;' },
            JAVA: { body: 'ListNode found = head;\nwhile (found.val != node) found = found.next;\nnew Solution().deleteNode(found);\nreturn head;' },
            PYTHON: { body: 'found = head\nwhile found.val != node:\n    found = found.next\nSolution().deleteNode(found)\nreturn head' },
            JAVASCRIPT: { body: 'let found = head;\nwhile (found.val !== node) found = found.next;\ndeleteNode(found);\nreturn head;' },
            C: { body: 'struct ListNode* found = head;\nwhile (found->val != node) found = found->next;\ndeleteNode(found);\nreturn head;' },
            GO: { body: 'found := head\nfor found.Val != node {\n    found = found.Next\n}\ndeleteNode(found)\nreturn head' }
        }
    },

    cloneGraph: {
        plain: '(int[][] adjList) int[][]',
        shown: 'cloneGraph(Node node) Node',
        doc: true,
        code: withStart(GRAPH_NODES, {
            CPP: `int n = adjList.size();
vector<Node*> nodes(n);
for (int i = 0; i < n; i++) nodes[i] = new Node(i + 1);
for (int i = 0; i < n; i++) for (int j : adjList[i]) nodes[i]->neighbors.push_back(nodes[j - 1]);
Node* copy = Solution().cloneGraph(n ? nodes[0] : nullptr);
map<int, Node*> seen;
if (copy) seen[copy->val] = copy;
queue<Node*> left;
if (copy) left.push(copy);
vector<vector<int>> answer;
for (; !left.empty(); left.pop()) {
    Node* node = left.front();
    if (find(nodes.begin(), nodes.end(), node) != nodes.end()) throw runtime_error("A node of the graph was not copied");
    for (Node* next : node->neighbors) {
        if (!next) throw runtime_error("A neighbor is missing");
        if (!seen.count(next->val)) seen[next->val] = next, left.push(next);
        else if (seen[next->val] != next) throw runtime_error("A node was copied twice");
    }
}
for (auto& [value, node] : seen) {
    answer.emplace_back();
    for (Node* next : node->neighbors) answer.back().push_back(next->val);
}
return answer;`,
            JAVA: `int n = adjList.length;
Node[] nodes = new Node[n];
for (int i = 0; i < n; i++) nodes[i] = new Node(i + 1);
for (int i = 0; i < n; i++) for (int j : adjList[i]) nodes[i].neighbors.add(nodes[j - 1]);
Node copy = new Solution().cloneGraph(n > 0 ? nodes[0] : null);
TreeMap<Integer, Node> seen = new TreeMap<>();
Deque<Node> left = new ArrayDeque<>();
if (copy != null) {
    seen.put(copy.val, copy);
    left.add(copy);
}
while (!left.isEmpty()) {
    Node node = left.poll();
    for (Node given : nodes) if (given == node) throw new IllegalStateException("A node of the graph was not copied");
    for (Node next : node.neighbors) {
        Node known = seen.putIfAbsent(next.val, next);
        if (known == null) left.add(next);
        else if (known != next) throw new IllegalStateException("A node was copied twice");
    }
}
return seen.values().stream().map(node -> node.neighbors.stream().mapToInt(next -> next.val).toArray()).toArray(int[][]::new);`,
            PYTHON: `nodes = [Node(i + 1) for i in range(len(adjList))]
for node, neighbors in zip(nodes, adjList):
    node.neighbors = [nodes[i - 1] for i in neighbors]
copy = Solution().cloneGraph(nodes[0] if nodes else None)
given = set(map(id, nodes))
seen = {copy.val: copy} if copy else {}
left = list(seen.values())
for node in left:
    if id(node) in given:
        raise ValueError("A node of the graph was not copied")
    for other in node.neighbors:
        if other.val not in seen:
            seen[other.val] = other
            left.append(other)
        elif seen[other.val] is not other:
            raise ValueError("A node was copied twice")
return [[other.val for other in seen[value].neighbors] for value in sorted(seen)]`,
            JAVASCRIPT: `const nodes = adjList.map((_, i) => new _Node(i + 1));
nodes.forEach((node, i) => { node.neighbors = adjList[i].map((j) => nodes[j - 1]); });
const copy = cloneGraph(nodes[0] ?? null);
const seen = new Map(copy ? [[copy.val, copy]] : []);
for (const node of seen.values()) {
    if (nodes.includes(node)) throw new Error("A node of the graph was not copied");
    for (const next of node.neighbors) {
        if (!seen.has(next.val)) seen.set(next.val, next);
        else if (seen.get(next.val) !== next) throw new Error("A node was copied twice");
    }
}
return [...seen.keys()].sort((a, b) => a - b).map((value) => seen.get(value).neighbors.map((next) => next.val));`,
            C: `int n = adjListSize;
struct Node* nodes = calloc(n + 1, sizeof(*nodes));
for (int i = 0; i < n; i++) {
    nodes[i].val = i + 1;
    nodes[i].numNeighbors = adjListColSize[i];
    nodes[i].neighbors = malloc((adjListColSize[i] + 1) * sizeof(struct Node*));
    for (int j = 0; j < adjListColSize[i]; j++) nodes[i].neighbors[j] = &nodes[adjList[i][j] - 1];
}
struct Node* copy = cloneGraph(n ? nodes : NULL);
struct Node** seen = calloc(n + 1, sizeof(*seen));
struct Node** left = calloc(n + 1, sizeof(*left));
int count = 0;
if (copy) left[count++] = copy, seen[copy->val - 1] = copy;
for (int i = 0; i < count; i++) {
    if (left[i] >= nodes && left[i] < nodes + n) {
        fputs("A node of the graph was not copied", stderr);
        exit(1);
    }
    for (int j = 0; j < left[i]->numNeighbors; j++) {
        struct Node* next = left[i]->neighbors[j];
        if (next->val < 1 || next->val > n || (seen[next->val - 1] && seen[next->val - 1] != next)) {
            fputs("A node was copied twice", stderr);
            exit(1);
        }
        if (!seen[next->val - 1]) seen[next->val - 1] = left[count++] = next;
    }
}
int** answer = malloc((count + 1) * sizeof(int*));
*returnSize = 0;
*returnColumnSizes = malloc((count + 1) * sizeof(int));
for (int i = 0; i < n; i++) {
    if (!seen[i]) continue;
    int* row = malloc((seen[i]->numNeighbors + 1) * sizeof(int));
    for (int j = 0; j < seen[i]->numNeighbors; j++) row[j] = seen[i]->neighbors[j]->val;
    (*returnColumnSizes)[*returnSize] = seen[i]->numNeighbors;
    answer[(*returnSize)++] = row;
}
return answer;`,
            GO: `nodes := make([]*Node, len(adjList))
for i := range nodes {
    nodes[i] = &Node{Val: i + 1}
}
for i, neighbors := range adjList {
    for _, j := range neighbors {
        nodes[i].Neighbors = append(nodes[i].Neighbors, nodes[j-1])
    }
}
var first *Node
if len(nodes) > 0 {
    first = nodes[0]
}
seen := map[int]*Node{}
left := []*Node{}
if copied := cloneGraph(first); copied != nil {
    seen[copied.Val] = copied
    left = append(left, copied)
}
for i := 0; i < len(left); i++ {
    if slices.Contains(nodes, left[i]) {
        panic("A node of the graph was not copied")
    }
    for _, next := range left[i].Neighbors {
        if known, ok := seen[next.Val]; !ok {
            seen[next.Val] = next
            left = append(left, next)
        } else if known != next {
            panic("A node was copied twice")
        }
    }
}
answer := [][]int{}
for _, value := range slices.Sorted(maps.Keys(seen)) {
    row := []int{}
    for _, next := range seen[value].Neighbors {
        row = append(row, next.Val)
    }
    answer = append(answer, row)
}
return answer`
        })
    },

    copyRandomList: {
        plain: '(int[][] head) int[][]',
        shown: 'copyRandomList(Node head) Node',
        doc: true,
        code: withStart(RANDOM_NODES, {
            CPP: `int n = head.size();
vector<Node*> nodes(n);
for (int i = 0; i < n; i++) nodes[i] = new Node(head[i][0]);
for (int i = 0; i < n; i++) {
    if (i + 1 < n) nodes[i]->next = nodes[i + 1];
    if (head[i][1] >= 0) nodes[i]->random = nodes[head[i][1]];
}
unordered_map<Node*, int> index;
vector<Node*> copies;
for (Node* node = Solution().copyRandomList(n ? nodes[0] : nullptr); node; node = node->next) {
    if (find(nodes.begin(), nodes.end(), node) != nodes.end()) throw runtime_error("A node of the list was not copied");
    if (index.count(node)) throw runtime_error("The returned list has a cycle");
    index[node] = copies.size();
    copies.push_back(node);
}
vector<vector<int>> answer;
for (Node* node : copies) {
    if (node->random && !index.count(node->random)) throw runtime_error("A random pointer leaves the new list");
    answer.push_back({node->val, node->random ? index[node->random] : -1});
}
return answer;`,
            JAVA: `int n = head.length;
Node[] nodes = new Node[n];
for (int i = 0; i < n; i++) nodes[i] = new Node(head[i][0]);
for (int i = 0; i < n; i++) {
    if (i + 1 < n) nodes[i].next = nodes[i + 1];
    if (head[i][1] >= 0) nodes[i].random = nodes[head[i][1]];
}
Set<Node> given = Collections.newSetFromMap(new IdentityHashMap<>());
Collections.addAll(given, nodes);
Map<Node, Integer> index = new IdentityHashMap<>();
List<Node> copies = new ArrayList<>();
for (Node node = new Solution().copyRandomList(n > 0 ? nodes[0] : null); node != null; node = node.next) {
    if (given.contains(node)) throw new IllegalStateException("A node of the list was not copied");
    if (index.putIfAbsent(node, copies.size()) != null) throw new IllegalStateException("The returned list has a cycle");
    copies.add(node);
}
int[][] answer = new int[copies.size()][];
for (int i = 0; i < answer.length; i++) {
    Node random = copies.get(i).random;
    if (random != null && !index.containsKey(random)) throw new IllegalStateException("A random pointer leaves the new list");
    answer[i] = new int[] {copies.get(i).val, random == null ? -1 : index.get(random)};
}
return answer;`,
            PYTHON: `nodes = [Node(value) for value, _ in head]
for i, (_, random_index) in enumerate(head):
    nodes[i].next = nodes[i + 1] if i + 1 < len(nodes) else None
    nodes[i].random = nodes[random_index] if random_index >= 0 else None
given = set(map(id, nodes))
index = {}
copies = []
node = Solution().copyRandomList(nodes[0] if nodes else None)
while node:
    if id(node) in given:
        raise ValueError("A node of the list was not copied")
    if id(node) in index:
        raise ValueError("The returned list has a cycle")
    index[id(node)] = len(copies)
    copies.append(node)
    node = node.next
if any(node.random and id(node.random) not in index for node in copies):
    raise ValueError("A random pointer leaves the new list")
return [[node.val, index[id(node.random)] if node.random else -1] for node in copies]`,
            JAVASCRIPT: `const nodes = head.map(([value]) => new _Node(value));
head.forEach(([, random], i) => {
    nodes[i].next = nodes[i + 1] ?? null;
    nodes[i].random = nodes[random] ?? null;
});
const given = new Set(nodes);
const index = new Map();
for (let node = copyRandomList(nodes[0] ?? null); node; node = node.next) {
    if (given.has(node)) throw new Error("A node of the list was not copied");
    if (index.has(node)) throw new Error("The returned list has a cycle");
    index.set(node, index.size);
}
return [...index.keys()].map((node) => {
    if (node.random && !index.has(node.random)) throw new Error("A random pointer leaves the new list");
    return [node.val, node.random ? index.get(node.random) : -1];
});`,
            C: `int n = headSize;
struct Node* nodes = calloc(n + 1, sizeof(*nodes));
for (int i = 0; i < n; i++) {
    nodes[i].val = head[i][0];
    if (i + 1 < n) nodes[i].next = &nodes[i + 1];
    if (head[i][1] >= 0) nodes[i].random = &nodes[head[i][1]];
}
struct Node* copy = copyRandomList(n ? nodes : NULL);
struct Node** copies = malloc((n + 1) * sizeof(*copies));
int count = 0;
for (struct Node* node = copy; node; node = node->next) {
    if (count == n || (node >= nodes && node < nodes + n)) {
        fputs("The returned list is too long, or has nodes of the given one", stderr);
        exit(1);
    }
    copies[count++] = node;
}
int** answer = malloc((count + 1) * sizeof(int*));
*returnSize = count;
*returnColumnSizes = malloc((count + 1) * sizeof(int));
for (int i = 0; i < count; i++) {
    int random = -1;
    for (int j = 0; j < count && copies[i]->random; j++) if (copies[j] == copies[i]->random) random = j;
    if (copies[i]->random && random < 0) {
        fputs("A random pointer leaves the new list", stderr);
        exit(1);
    }
    answer[i] = malloc(2 * sizeof(int));
    answer[i][0] = copies[i]->val;
    answer[i][1] = random;
    (*returnColumnSizes)[i] = 2;
}
return answer;`,
            GO: `nodes := make([]*Node, len(head))
for i := range nodes {
    nodes[i] = &Node{Val: head[i][0]}
}
for i := range nodes {
    if i+1 < len(nodes) {
        nodes[i].Next = nodes[i+1]
    }
    if head[i][1] >= 0 {
        nodes[i].Random = nodes[head[i][1]]
    }
}
var first *Node
if len(nodes) > 0 {
    first = nodes[0]
}
index := map[*Node]int{}
copies := []*Node{}
for node := copyRandomList(first); node != nil; node = node.Next {
    if slices.Contains(nodes, node) {
        panic("A node of the list was not copied")
    }
    if _, ok := index[node]; ok {
        panic("The returned list has a cycle")
    }
    index[node] = len(copies)
    copies = append(copies, node)
}
answer := [][]int{}
for _, node := range copies {
    random := -1
    if node.Random != nil {
        i, ok := index[node.Random]
        if !ok {
            panic("A random pointer leaves the new list")
        }
        random = i
    }
    answer = append(answer, []int{node.Val, random})
}
return answer`
        })
    },

    // In level order, as [isLeaf, val]. The value of a node that is no leaf can be anything, so it is written as 1
    quadTree: {
        plain: '(int[][] grid) string',
        shown: 'construct(int[][] grid) Node',
        doc: true,
        code: withStart(QUAD_NODES, {
            CPP: `vector<Node*> nodes{Solution().construct(grid)};
string answer;
size_t end = 0;
for (size_t i = 0; i < nodes.size(); i++) {
    Node* node = nodes[i];
    if (i) answer += ',';
    if (!node) { answer += "null"; continue; }
    answer += !node->isLeaf ? "[0,1]" : node->val ? "[1,1]" : "[1,0]";
    end = answer.size();
    if (!node->isLeaf) for (Node* child : {node->topLeft, node->topRight, node->bottomLeft, node->bottomRight}) nodes.push_back(child);
    else for (int j = 0; j < 4; j++) nodes.push_back(nullptr);
}
return "[" + answer.substr(0, end) + "]";`,
            JAVA: `List<Node> nodes = new ArrayList<>();
nodes.add(new Solution().construct(grid));
StringBuilder answer = new StringBuilder();
int end = 0;
for (int i = 0; i < nodes.size(); i++) {
    Node node = nodes.get(i);
    if (i > 0) answer.append(',');
    if (node == null) {
        answer.append("null");
        continue;
    }
    answer.append(!node.isLeaf ? "[0,1]" : node.val ? "[1,1]" : "[1,0]");
    end = answer.length();
    if (node.isLeaf) Collections.addAll(nodes, null, null, null, null);
    else Collections.addAll(nodes, node.topLeft, node.topRight, node.bottomLeft, node.bottomRight);
}
return "[" + answer.substring(0, end) + "]";`,
            PYTHON: `nodes = [Solution().construct(grid)]
answer = []
for node in nodes:
    if node is None:
        answer.append("null")
    elif node.isLeaf:
        answer.append("[1,1]" if node.val else "[1,0]")
        nodes += [None] * 4
    else:
        answer.append("[0,1]")
        nodes += [node.topLeft, node.topRight, node.bottomLeft, node.bottomRight]
while answer and answer[-1] == "null":
    answer.pop()
return "[" + ",".join(answer) + "]"`,
            JAVASCRIPT: `const nodes = [construct(grid)];
const answer = [];
for (const node of nodes) {
    answer.push(!node ? "null" : !node.isLeaf ? "[0,1]" : node.val ? "[1,1]" : "[1,0]");
    if (node) nodes.push(...(node.isLeaf ? [null, null, null, null] : [node.topLeft, node.topRight, node.bottomLeft, node.bottomRight]));
}
while (answer.at(-1) === "null") answer.pop();
return "[" + answer.join(",") + "]";`,
            C: `int count = 1, room = 64;
struct Node** nodes = malloc(room * sizeof(*nodes));
nodes[0] = construct(grid, gridSize, gridColSize);
char* answer = NULL;
size_t length = 0;
long end = 1;
FILE* out = open_memstream(&answer, &length);
fputc('[', out);
for (int i = 0; i < count; i++) {
    struct Node* node = nodes[i];
    if (i) fputc(',', out);
    if (!node) {
        fputs("null", out);
        continue;
    }
    fputs(!node->isLeaf ? "[0,1]" : node->val ? "[1,1]" : "[1,0]", out);
    end = ftell(out);
    if (count + 4 > room) nodes = realloc(nodes, (room *= 2) * sizeof(*nodes));
    nodes[count++] = node->isLeaf ? NULL : node->topLeft;
    nodes[count++] = node->isLeaf ? NULL : node->topRight;
    nodes[count++] = node->isLeaf ? NULL : node->bottomLeft;
    nodes[count++] = node->isLeaf ? NULL : node->bottomRight;
}
fputs("  ", out);
fclose(out);
answer[end] = ']';
answer[end + 1] = 0;
return answer;`,
            GO: `nodes := []*Node{construct(grid)}
answer := []string{}
end := 0
for i := 0; i < len(nodes); i++ {
    node := nodes[i]
    if node == nil {
        answer = append(answer, "null")
        continue
    }
    if !node.IsLeaf {
        answer = append(answer, "[0,1]")
        nodes = append(nodes, node.TopLeft, node.TopRight, node.BottomLeft, node.BottomRight)
    } else {
        if node.Val {
            answer = append(answer, "[1,1]")
        } else {
            answer = append(answer, "[1,0]")
        }
        nodes = append(nodes, nil, nil, nil, nil)
    }
    end = len(answer)
}
return "[" + strings.Join(answer[:end], ",") + "]"`
        })
    },

    // Reads the levels by their next pointers alone, with # at the end of each
    nextPointers: {
        plain: '(TreeNode root) string',
        shown: 'connect(Node root) Node',
        doc: true,
        code: withStart(NEXT_NODES, {
            CPP: {
                glue: 'Node* judgeCopy(TreeNode* node) { return node ? new Node(node->val, judgeCopy(node->left), judgeCopy(node->right), nullptr) : nullptr; }',
                body: `string answer = "[";
int left = 100000;
for (Node* level = Solution().connect(judgeCopy(root)); level;) {
    Node* below = nullptr;
    for (Node* node = level; node; node = node->next) {
        if (left-- == 0) throw runtime_error("The next pointers have a cycle");
        answer += (answer.size() > 1 ? "," : "") + to_string(node->val);
        if (!below) below = node->left ? node->left : node->right;
    }
    answer += ",#";
    level = below;
}
return answer + "]";`
            },
            JAVA: {
                glue: `class Judge {
    static Node copy(TreeNode node) { return node == null ? null : new Node(node.val, copy(node.left), copy(node.right), null); }
}`,
                body: `StringJoiner answer = new StringJoiner(",", "[", "]");
int left = 100000;
for (Node level = new Solution().connect(Judge.copy(root)); level != null;) {
    Node below = null;
    for (Node node = level; node != null; node = node.next) {
        if (left-- == 0) throw new IllegalStateException("The next pointers have a cycle");
        answer.add(String.valueOf(node.val));
        if (below == null) below = node.left != null ? node.left : node.right;
    }
    answer.add("#");
    level = below;
}
return answer.toString();`
            },
            PYTHON: {
                glue: 'def _judge_copy(node):\n    return Node(node.val, _judge_copy(node.left), _judge_copy(node.right)) if node else None',
                body: `answer = []
level = Solution().connect(_judge_copy(root))
while level:
    below = None
    while level:
        if len(answer) > 100000:
            raise ValueError("The next pointers have a cycle")
        answer.append(str(level.val))
        below = below or level.left or level.right
        level = level.next
    answer.append("#")
    level = below
return "[" + ",".join(answer) + "]"`
            },
            JAVASCRIPT: {
                glue: 'const judgeCopy = (node) => (node ? new _Node(node.val, judgeCopy(node.left), judgeCopy(node.right)) : null);',
                body: `const answer = [];
for (let level = connect(judgeCopy(root)); level;) {
    let below = null;
    for (let node = level; node; node = node.next) {
        if (answer.push(node.val) > 100000) throw new Error("The next pointers have a cycle");
        below ??= node.left ?? node.right ?? null;
    }
    answer.push("#");
    level = below;
}
return "[" + answer.join(",") + "]";`
            },
            C: {
                glue: `static struct Node* judge_copy(struct TreeNode* node) {
    if (!node) return NULL;
    struct Node* copy = calloc(1, sizeof(*copy));
    copy->val = node->val;
    copy->left = judge_copy(node->left);
    copy->right = judge_copy(node->right);
    return copy;
}`,
                body: `char* answer = NULL;
size_t length = 0;
FILE* out = open_memstream(&answer, &length);
int count = 0;
fputc('[', out);
for (struct Node* level = connect(judge_copy(root)); level;) {
    struct Node* below = NULL;
    for (struct Node* node = level; node; node = node->next) {
        if (count++ > 100000) {
            fputs("The next pointers have a cycle", stderr);
            exit(1);
        }
        fprintf(out, count > 1 ? ",%d" : "%d", node->val);
        if (!below) below = node->left ? node->left : node->right;
    }
    fputs(",#", out);
    level = below;
}
fputc(']', out);
fclose(out);
return answer;`
            },
            GO: {
                glue: `func judgeCopy(node *TreeNode) *Node {
    if node == nil {
        return nil
    }
    return &Node{Val: node.Val, Left: judgeCopy(node.Left), Right: judgeCopy(node.Right)}
}`,
                body: `answer := []string{}
for level := connect(judgeCopy(root)); level != nil; {
    var below *Node
    for node := level; node != nil; node = node.Next {
        if len(answer) > 100000 {
            panic("The next pointers have a cycle")
        }
        answer = append(answer, strconv.Itoa(node.Val))
        if below == nil {
            below = node.Left
        }
        if below == nil {
            below = node.Right
        }
    }
    answer = append(answer, "#")
    level = below
}
return "[" + strings.Join(answer, ",") + "]"`
            }
        })
    },

    guessNumber: {
        plain: '(int n, int pick) int',
        shown: 'guessNumber(int n) int',
        doc: apiDoc({
            CPP: 'int guess(int num);\nIt returns -1 if num is higher than the picked number, 1 if it is lower, and 0 if it is equal.',
            JAVA: 'int guess(int num);\nIt returns -1 if num is higher than the picked number, 1 if it is lower, and 0 if it is equal.',
            PYTHON: 'def guess(num: int) -> int\nIt returns -1 if num is higher than the picked number, 1 if it is lower, and 0 if it is equal.',
            JAVASCRIPT: 'guess(num)\nIt returns -1 if num is higher than the picked number, 1 if it is lower, and 0 if it is equal.',
            C: 'int guess(int num);\nIt returns -1 if num is higher than the picked number, 1 if it is lower, and 0 if it is equal.',
            GO: 'func guess(num int) int\nIt returns -1 if num is higher than the picked number, 1 if it is lower, and 0 if it is equal.'
        }),
        code: {
            CPP: { start: 'int judgePick;\nint guess(int num) { return num > judgePick ? -1 : num < judgePick; }', body: 'judgePick = pick;\nreturn Solution().guessNumber(n);' },
            JAVA: { parent: 'GuessGame', start: 'class GuessGame {\n    static int judgePick;\n    int guess(int num) { return Integer.compare(judgePick, num); }\n}', body: 'GuessGame.judgePick = pick;\nreturn new Solution().guessNumber(n);' },
            PYTHON: { start: '_judge_pick = 0\n\ndef guess(num: int) -> int:\n    return (num < _judge_pick) - (num > _judge_pick)', body: 'global _judge_pick\n_judge_pick = pick\nreturn Solution().guessNumber(n)' },
            JAVASCRIPT: { start: 'let judgePick = 0;\nconst guess = (num) => Math.sign(judgePick - num);', body: 'judgePick = pick;\nreturn guessNumber(n);' },
            C: { start: 'static int judge_pick;\nint guess(int num) { return num > judge_pick ? -1 : num < judge_pick; }', body: 'judge_pick = pick;\nreturn guessNumber(n);' },
            GO: { start: 'var judgePick int\n\nfunc guess(num int) int { return cmp.Compare(judgePick, num) }', body: 'judgePick = pick\nreturn guessNumber(n)' }
        }
    },

    firstBadVersion: {
        plain: '(int n, int bad) int',
        shown: 'firstBadVersion(int n) int',
        doc: apiDoc({
            CPP: 'bool isBadVersion(int version);', JAVA: 'boolean isBadVersion(int version);', PYTHON: 'def isBadVersion(version: int) -> bool',
            JAVASCRIPT: 'isBadVersion(version), which returns whether that version is bad', C: 'bool isBadVersion(int version);', GO: 'func isBadVersion(version int) bool'
        }),
        stubs: {
            JAVASCRIPT: `/**
 * @param {function} isBadVersion
 * @return {function}
 */
var solution = function (isBadVersion) {
    /**
     * @param {number} n
     * @return {number}
     */
    return function (n) {
        // Write your code here
    };
};`,
            TYPESCRIPT: `var solution = function (isBadVersion: (version: number) => boolean) {
    return function (n: number): number {
        // Write your code here
    };
};`
        },
        code: {
            CPP: { start: 'int judgeBad;\nbool isBadVersion(int version) { return version >= judgeBad; }', body: 'judgeBad = bad;\nreturn Solution().firstBadVersion(n);' },
            JAVA: { parent: 'VersionControl', start: 'class VersionControl {\n    static int judgeBad;\n    boolean isBadVersion(int version) { return version >= judgeBad; }\n}', body: 'VersionControl.judgeBad = bad;\nreturn new Solution().firstBadVersion(n);' },
            PYTHON: { start: '_judge_bad = 0\n\ndef isBadVersion(version: int) -> bool:\n    return version >= _judge_bad', body: 'global _judge_bad\n_judge_bad = bad\nreturn Solution().firstBadVersion(n)' },
            JAVASCRIPT: { body: 'return solution((version) => version >= bad)(n);' },
            C: { start: 'static int judge_bad;\nbool isBadVersion(int version) { return version >= judge_bad; }', body: 'judge_bad = bad;\nreturn firstBadVersion(n);' },
            GO: { start: 'var judgeBad int\n\nfunc isBadVersion(version int) bool { return version >= judgeBad }', body: 'judgeBad = bad\nreturn firstBadVersion(n)' }
        }
    },

    celebrity: {
        plain: '(int[][] graph) int',
        shown: 'findCelebrity(int n) int',
        doc: apiDoc({
            CPP: 'bool knows(int a, int b);', JAVA: 'boolean knows(int a, int b);', PYTHON: 'def knows(a: int, b: int) -> bool',
            JAVASCRIPT: 'knows(a, b), which returns whether a knows b', C: 'bool knows(int a, int b);', GO: 'knows(a, b), which returns whether a knows b'
        }),
        stubs: {
            JAVASCRIPT: `/**
 * @param {function} knows
 * @return {function}
 */
var solution = function (knows) {
    /**
     * @param {number} n
     * @return {number}
     */
    return function (n) {
        // Write your code here
    };
};`,
            TYPESCRIPT: `var solution = function (knows: (a: number, b: number) => boolean) {
    return function (n: number): number {
        // Write your code here
    };
};`,
            GO: `func solution(knows func(a int, b int) bool) func(n int) int {
    return func(n int) int {
        // Write your code here
    }
}`
        },
        code: {
            CPP: { start: 'vector<vector<int>> judgeGraph;\nbool knows(int a, int b) { return judgeGraph.at(a).at(b); }', body: 'judgeGraph = graph;\nreturn Solution().findCelebrity(graph.size());' },
            JAVA: { parent: 'Relation', start: 'class Relation {\n    static int[][] judgeGraph;\n    boolean knows(int a, int b) { return judgeGraph[a][b] == 1; }\n}', body: 'Relation.judgeGraph = graph;\nreturn new Solution().findCelebrity(graph.length);' },
            PYTHON: { start: '_judge_graph = []\n\ndef knows(a: int, b: int) -> bool:\n    return _judge_graph[a][b] == 1', body: '_judge_graph.extend(graph)\nreturn Solution().findCelebrity(len(graph))' },
            JAVASCRIPT: { body: 'return solution((a, b) => graph[a][b] === 1)(graph.length);' },
            C: { start: 'static int** judge_graph;\nbool knows(int a, int b) { return judge_graph[a][b]; }', body: 'judge_graph = graph;\nreturn findCelebrity(graphSize);' },
            GO: { body: 'return solution(func(a int, b int) bool { return graph[a][b] == 1 })(len(graph))' }
        }
    },

    // LeetCode allows 100 calls of get
    mountainArray: {
        plain: '(int[] array, int target) int',
        shown: 'findInMountainArray(int target, MountainArray mountainArr) int',
        doc: apiDoc({
            CPP: 'mountainArr.get(index) and mountainArr.length()', JAVA: 'mountainArr.get(index) and mountainArr.length()', PYTHON: 'mountainArr.get(index) and mountainArr.length()',
            JAVASCRIPT: 'mountainArr.get(index) and mountainArr.length()', C: 'int get(MountainArray*, int index); and int length(MountainArray*);', GO: 'mountainArr.get(index) and mountainArr.length()'
        }),
        code: {
            CPP: {
                start: `class MountainArray {
    vector<int> items;
    int calls = 0;
public:
    MountainArray(vector<int> items) : items(items) {}
    int get(int index) {
        if (++calls > 100) throw runtime_error("More than 100 calls to get");
        return items.at(index);
    }
    int length() { return items.size(); }
};`,
                body: 'MountainArray reader(array);\nreturn Solution().findInMountainArray(target, reader);'
            },
            JAVA: {
                start: `interface MountainArray {
    int get(int index);
    int length();
}`,
                glue: `class JudgeMountain implements MountainArray {
    private final int[] items;
    private int calls = 0;
    JudgeMountain(int[] items) { this.items = items; }
    public int get(int index) {
        if (++calls > 100) throw new IllegalStateException("More than 100 calls to get");
        return items[index];
    }
    public int length() { return items.length; }
}`,
                body: 'return new Solution().findInMountainArray(target, new JudgeMountain(array));'
            },
            PYTHON: {
                start: `class MountainArray:
    def __init__(self, items):
        self._items, self._calls = items, 0
    def get(self, index: int) -> int:
        self._calls += 1
        if self._calls > 100:
            raise RuntimeError("More than 100 calls to get")
        if not 0 <= index < len(self._items):
            raise IndexError("There is no such index")
        return self._items[index]
    def length(self) -> int:
        return len(self._items)`,
                body: 'return Solution().findInMountainArray(target, MountainArray(array))'
            },
            JAVASCRIPT: {
                start: `class MountainArray {
    #items;
    #calls = 0;
    constructor(items) { this.#items = items; }
    get(index) {
        if (++this.#calls > 100) throw new Error("More than 100 calls to get");
        if (!(index in this.#items)) throw new Error("There is no such index");
        return this.#items[index];
    }
    length() { return this.#items.length; }
}`,
                body: 'return findInMountainArray(target, new MountainArray(array));'
            },
            C: {
                start: `typedef struct MountainArray {
    int* items;
    int size;
    int calls;
} MountainArray;
int get(MountainArray* array, int index) {
    if (++array->calls > 100 || index < 0 || index >= array->size) {
        fputs("More than 100 calls to get, or no such index", stderr);
        exit(1);
    }
    return array->items[index];
}
int length(MountainArray* array) { return array->size; }`,
                body: 'MountainArray reader = {array, arraySize, 0};\nreturn findInMountainArray(target, &reader);'
            },
            GO: {
                start: `type MountainArray struct {
    items []int
    calls int
}

func (this *MountainArray) get(index int) int {
    this.calls++
    if this.calls > 100 {
        panic("More than 100 calls to get")
    }
    return this.items[index]
}
func (this *MountainArray) length() int { return len(this.items) }`,
                body: 'return findInMountainArray(target, &MountainArray{items: array})'
            }
        }
    },

    unknownSize: {
        plain: '(int[] secret, int target) int',
        shown: 'search(ArrayReader reader, int target) int',
        doc: apiDoc({
            CPP: 'reader.get(i), which is 2147483647 after the end', JAVA: 'reader.get(i), which is 2147483647 after the end', PYTHON: 'reader.get(i), which is 2147483647 after the end',
            JAVASCRIPT: 'reader.get(i), which is 2147483647 after the end', C: 'int arrayReaderGet(struct ArrayReader*, int i);\nIt returns 2147483647 after the end.', GO: 'reader.get(i), which is 2147483647 after the end'
        }),
        code: {
            CPP: {
                start: `class ArrayReader {
    vector<int> items;
public:
    ArrayReader(vector<int> items) : items(items) {}
    int get(int index) const { return index < (int)items.size() ? items.at(index) : INT_MAX; }
};`,
                body: 'ArrayReader reader(secret);\nreturn Solution().search(reader, target);'
            },
            JAVA: {
                start: 'interface ArrayReader {\n    int get(int index);\n}',
                body: 'return new Solution().search(index -> index < secret.length ? secret[index] : Integer.MAX_VALUE, target);'
            },
            PYTHON: {
                start: `class ArrayReader:
    def __init__(self, items):
        self._items = items
    def get(self, index: int) -> int:
        if index < 0:
            raise IndexError("There is no such index")
        return self._items[index] if index < len(self._items) else 2 ** 31 - 1`,
                body: 'return Solution().search(ArrayReader(secret), target)'
            },
            JAVASCRIPT: {
                start: `class ArrayReader {
    #items;
    constructor(items) { this.#items = items; }
    get(index) {
        if (!(index >= 0)) throw new Error("There is no such index");
        return this.#items[index] ?? 2147483647;
    }
}`,
                body: 'return search(new ArrayReader(secret), target);'
            },
            C: {
                start: `struct ArrayReader {
    int* items;
    int size;
};
int arrayReaderGet(struct ArrayReader* reader, int index) { return index < reader->size ? reader->items[index] : INT_MAX; }`,
                body: 'struct ArrayReader reader = {secret, secretSize};\nreturn search(&reader, target);'
            },
            GO: {
                start: `type ArrayReader struct {
    items []int
}

func (this *ArrayReader) get(index int) int {
    if index >= len(this.items) {
        return math.MaxInt32
    }
    return this.items[index]
}`,
                body: 'return search(&ArrayReader{items: secret}, target)'
            }
        }
    },

    // LeetCode allows 20 calls of compareSub
    largeInteger: {
        plain: '(int[] arr) int',
        shown: 'getIndex(ArrayReader reader) int',
        doc: apiDoc({
            CPP: 'reader.length() and reader.compareSub(l, r, x, y)', JAVA: 'reader.length() and reader.compareSub(l, r, x, y)', PYTHON: 'reader.length() and reader.compareSub(l, r, x, y)',
            JAVASCRIPT: 'reader.length() and reader.compareSub(l, r, x, y)', C: 'int arrayReaderLength(struct ArrayReader*);\nint arrayReaderCompareSub(struct ArrayReader*, int l, int r, int x, int y);', GO: 'reader.length() and reader.compareSub(l, r, x, y)'
        }),
        code: {
            CPP: {
                start: `class ArrayReader {
    vector<int> items;
    mutable int calls = 0;
public:
    ArrayReader(vector<int> items) : items(items) {}
    int compareSub(int l, int r, int x, int y) const {
        if (++calls > 20) throw runtime_error("More than 20 calls to compareSub");
        long long a = 0, b = 0;
        for (int i = l; i <= r; i++) a += items.at(i);
        for (int i = x; i <= y; i++) b += items.at(i);
        return (a > b) - (a < b);
    }
    int length() const { return items.size(); }
};`,
                body: 'ArrayReader reader(arr);\nreturn Solution().getIndex(reader);'
            },
            JAVA: {
                start: 'interface ArrayReader {\n    int compareSub(int l, int r, int x, int y);\n    int length();\n}',
                glue: `class JudgeReader implements ArrayReader {
    private final int[] items;
    private int calls = 0;
    JudgeReader(int[] items) { this.items = items; }
    public int compareSub(int l, int r, int x, int y) {
        if (++calls > 20) throw new IllegalStateException("More than 20 calls to compareSub");
        long a = 0, b = 0;
        for (int i = l; i <= r; i++) a += items[i];
        for (int i = x; i <= y; i++) b += items[i];
        return Long.compare(a, b);
    }
    public int length() { return items.length; }
}`,
                body: 'return new Solution().getIndex(new JudgeReader(arr));'
            },
            PYTHON: {
                start: `class ArrayReader:
    def __init__(self, items):
        self._items, self._calls = items, 0
    def compareSub(self, l: int, r: int, x: int, y: int) -> int:
        self._calls += 1
        if self._calls > 20:
            raise RuntimeError("More than 20 calls to compareSub")
        if not (0 <= l <= r < len(self._items) and 0 <= x <= y < len(self._items)):
            raise IndexError("There is no such index")
        a, b = sum(self._items[l:r + 1]), sum(self._items[x:y + 1])
        return (a > b) - (a < b)
    def length(self) -> int:
        return len(self._items)`,
                body: 'return Solution().getIndex(ArrayReader(arr))'
            },
            JAVASCRIPT: {
                start: `class ArrayReader {
    #items;
    #calls = 0;
    constructor(items) { this.#items = items; }
    compareSub(l, r, x, y) {
        if (++this.#calls > 20) throw new Error("More than 20 calls to compareSub");
        const sum = (from, to) => this.#items.slice(from, to + 1).reduce((a, b) => a + b, 0);
        return Math.sign(sum(l, r) - sum(x, y));
    }
    length() { return this.#items.length; }
}`,
                body: 'return getIndex(new ArrayReader(arr));'
            },
            C: {
                start: `struct ArrayReader {
    int* items;
    int size;
    int calls;
};
int arrayReaderLength(struct ArrayReader* reader) { return reader->size; }
int arrayReaderCompareSub(struct ArrayReader* reader, int l, int r, int x, int y) {
    if (++reader->calls > 20 || l < 0 || x < 0 || r >= reader->size || y >= reader->size) {
        fputs("More than 20 calls to compareSub, or no such index", stderr);
        exit(1);
    }
    long long a = 0, b = 0;
    for (int i = l; i <= r; i++) a += reader->items[i];
    for (int i = x; i <= y; i++) b += reader->items[i];
    return (a > b) - (a < b);
}`,
                body: 'struct ArrayReader reader = {arr, arrSize, 0};\nreturn getIndex(&reader);'
            },
            GO: {
                start: `type ArrayReader struct {
    items []int
    calls int
}

func (this *ArrayReader) compareSub(l, r, x, y int) int {
    this.calls++
    if this.calls > 20 {
        panic("More than 20 calls to compareSub")
    }
    a, b := 0, 0
    for _, item := range this.items[l : r+1] {
        a += item
    }
    for _, item := range this.items[x : y+1] {
        b += item
    }
    return cmp.Compare(a, b)
}
func (this *ArrayReader) length() int { return len(this.items) }`,
                body: 'return getIndex(&ArrayReader{items: arr})'
            }
        }
    },

    serializeTree: {
        plain: '(TreeNode root) TreeNode',
        code: {
            CPP: { body: 'Codec one, two;\nreturn two.deserialize(one.serialize(root));' },
            JAVA: { body: 'return new Codec().deserialize(new Codec().serialize(root));' },
            PYTHON: { body: 'return Codec().deserialize(Codec().serialize(root))' },
            JAVASCRIPT: { body: 'return deserialize(serialize(root));' },
            C: { body: 'return deserialize(serialize(root));' },
            GO: { body: 'one, two := Constructor(), Constructor()\nreturn two.deserialize(one.serialize(root))' }
        },
        stubs: {
            CPP: `class Codec {
public:
    // Encodes a tree to a single string.
    string serialize(TreeNode* root) {
        // Write your code here
    }

    // Decodes your encoded data to a tree.
    TreeNode* deserialize(string data) {
        
    }
};`,
            JAVA: `class Codec {
    // Encodes a tree to a single string.
    public String serialize(TreeNode root) {
        // Write your code here
    }

    // Decodes your encoded data to a tree.
    public TreeNode deserialize(String data) {
        
    }
}`,
            PYTHON: `class Codec:
    # Encodes a tree to a single string.
    def serialize(self, root: Optional[TreeNode]) -> str:
        # Write your code here
        pass

    # Decodes your encoded data to a tree.
    def deserialize(self, data: str) -> Optional[TreeNode]:
        pass`,
            JAVASCRIPT: `/**
 * Encodes a tree to a single string.
 * @param {TreeNode | null} root
 * @return {string}
 */
function serialize(root) {
    // Write your code here
}

/**
 * Decodes your encoded data to a tree.
 * @param {string} data
 * @return {TreeNode | null}
 */
function deserialize(data) {
    
}`,
            TYPESCRIPT: `// Encodes a tree to a single string.
function serialize(root: TreeNode | null): string {
    // Write your code here
}

// Decodes your encoded data to a tree.
function deserialize(data: string): TreeNode | null {
    
}`,
            C: `// Encodes a tree to a single string.
char* serialize(struct TreeNode* root) {
    // Write your code here
}

// Decodes your encoded data to a tree.
struct TreeNode* deserialize(char* data) {
    
}`,
            GO: `type Codec struct {
    // Write your code here
}

func Constructor() Codec {
    
}

// Encodes a tree to a single string.
func (this *Codec) serialize(root *TreeNode) string {
    
}

// Decodes your encoded data to a tree.
func (this *Codec) deserialize(data string) *TreeNode {
    
}`
        }
    },

    encodeStrings: {
        plain: '(string[] strs) string[]',
        code: {
            CPP: { body: 'Codec one, two;\nreturn two.decode(one.encode(strs));' },
            JAVA: { body: 'return new Codec().decode(new Codec().encode(new ArrayList<>(Arrays.asList(strs)))).toArray(new String[0]);' },
            PYTHON: { body: 'return Codec().decode(Codec().encode(strs))' },
            JAVASCRIPT: { body: 'return decode(encode(strs));' },
            C: { body: 'return decode(encode(strs, strsSize), returnSize);' },
            GO: { body: 'var one, two Codec\nreturn two.Decode(one.Encode(strs))' }
        },
        stubs: {
            CPP: `class Codec {
public:
    // Encodes a list of strings to a single string.
    string encode(vector<string>& strs) {
        // Write your code here
    }

    // Decodes a single string to a list of strings.
    vector<string> decode(string s) {
        
    }
};`,
            JAVA: `class Codec {
    // Encodes a list of strings to a single string.
    public String encode(List<String> strs) {
        // Write your code here
    }

    // Decodes a single string to a list of strings.
    public List<String> decode(String s) {
        
    }
}`,
            PYTHON: `class Codec:
    # Encodes a list of strings to a single string.
    def encode(self, strs: List[str]) -> str:
        # Write your code here
        pass

    # Decodes a single string to a list of strings.
    def decode(self, s: str) -> List[str]:
        pass`,
            JAVASCRIPT: `/**
 * Encodes a list of strings to a single string.
 * @param {string[]} strs
 * @return {string}
 */
function encode(strs) {
    // Write your code here
}

/**
 * Decodes a single string to a list of strings.
 * @param {string} s
 * @return {string[]}
 */
function decode(s) {
    
}`,
            TYPESCRIPT: `// Encodes a list of strings to a single string.
function encode(strs: string[]): string {
    // Write your code here
}

// Decodes a single string to a list of strings.
function decode(s: string): string[] {
    
}`,
            C: `// Encodes a list of strings to a single string.
char* encode(char** strs, int strsSize) {
    // Write your code here
}

// Decodes a single string to a list of strings, and writes its size to *returnSize.
char** decode(char* s, int* returnSize) {
    
}`,
            GO: `type Codec struct {
    // Write your code here
}

// Encodes a list of strings to a single string.
func (codec *Codec) Encode(strs []string) string {
    
}

// Decodes a single string to a list of strings.
func (codec *Codec) Decode(strs string) []string {
    
}`
        }
    }
};
