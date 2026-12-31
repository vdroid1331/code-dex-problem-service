// More of specials.js: trees and classes with a twist, and code that runs in several threads.
const { treeGlue, INT, ITEMS } = require('./nodeKinds').parts;
const nested = require('./nestedLists').parts;
const nary = require('./naryTrees').parts;

const LANGUAGES = ['CPP', 'JAVA', 'PYTHON', 'JAVASCRIPT', 'C', 'GO'];
const all = make => Object.fromEntries(LANGUAGES.map(language => [language, make(language)]));
/** Stubs of a class whose methods are all written out: [line before the body, ...]. */
const classText = (language, open, methods, close = '}') => language === 'PYTHON'
    ? `${open}\n${methods.map((line, i) => `    ${line.replace(/\n/g, '\n    ')}\n        ${i === 0 ? '# Write your code here\n        ' : ''}pass`).join('\n\n')}`
    : `${open}\n${methods.map((line, i) => `    ${line.replace(/\n/g, '\n    ')} {\n        ${i === 0 ? '// Write your code here' : ''}\n    }`).join('\n\n')}\n${close}`;

/** The functions of nodeKinds.js, for a TreeNode. */
const treeNodes = language => treeGlue(language, { name: 'TreeNode', kids: ['left', 'right'], parse: INT.parse[language], show: INT.show[language] });

const FIND = {
    CPP: `TreeNode* judgeFind(TreeNode* node, int value) {
    vector<TreeNode*> open{node};
    while (!open.empty()) {
        node = open.back();
        open.pop_back();
        if (!node) continue;
        if (node->val == value) return node;
        open.push_back(node->left);
        open.push_back(node->right);
    }
    return nullptr;
}`,
    JAVA: `class Judge {
    static TreeNode find(TreeNode root, int value) {
        Deque<TreeNode> open = new ArrayDeque<>();
        if (root != null) open.push(root);
        while (!open.isEmpty()) {
            TreeNode node = open.pop();
            if (node.val == value) return node;
            if (node.left != null) open.push(node.left);
            if (node.right != null) open.push(node.right);
        }
        return null;
    }
    static TreeNode copy(TreeNode node) {
        if (node == null) return null;
        TreeNode copy = new TreeNode(node.val);
        copy.left = copy(node.left);
        copy.right = copy(node.right);
        return copy;
    }
}`,
    PYTHON: `def _judge_find(root, value):
    waiting = [root]
    while waiting:
        node = waiting.pop()
        if node:
            if node.val == value:
                return node
            waiting += [node.left, node.right]
    return None`,
    JAVASCRIPT: `const judgeFind = (root, value) => {
    const open = [root];
    while (open.length > 0) {
        const node = open.pop();
        if (!node) continue;
        if (node.val === value) return node;
        open.push(node.left, node.right);
    }
    return null;
};
const judgeCopy = (node) => (node ? new TreeNode(node.val, judgeCopy(node.left), judgeCopy(node.right)) : null);`,
    C: `static struct TreeNode* judge_find(struct TreeNode* node, int value) {
    if (!node || node->val == value) return node;
    struct TreeNode* found = judge_find(node->left, value);
    return found ? found : judge_find(node->right, value);
}
static struct TreeNode* judge_copy(struct TreeNode* node) {
    if (!node) return NULL;
    struct TreeNode* copy = malloc(sizeof(*copy));
    copy->val = node->val;
    copy->left = judge_copy(node->left);
    copy->right = judge_copy(node->right);
    return copy;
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
func judgeCopy(node *TreeNode) *TreeNode {
    if node == nil {
        return nil
    }
    return &TreeNode{Val: node.Val, Left: judgeCopy(node.Left), Right: judgeCopy(node.Right)}
}`
};
FIND.CPP += '\nTreeNode* judgeCopy(TreeNode* node) {\n    if (!node) return nullptr;\n    TreeNode* copy = new TreeNode(node->val);\n    copy->left = judgeCopy(node->left);\n    copy->right = judgeCopy(node->right);\n    return copy;\n}';
FIND.PYTHON += '\n\ndef _judge_copy(node):\n    return TreeNode(node.val, _judge_copy(node.left), _judge_copy(node.right)) if node else None';

/** The nodes of naryTrees.js, by their value. */
const FIND_NARY = {
    CPP: 'Node* judgeFind(Node* root, int value) {\n    for (Node* node : judgeNodes(root)) if (node->val == value) return node;\n    return nullptr;\n}',
    JAVA: 'class JudgeFind {\n    static Node find(Node root, int value) {\n        for (Node node : Judge.nodes(root)) if (node.val == value) return node;\n        return null;\n    }\n}',
    PYTHON: '\ndef _judge_find(root, value):\n    return next(node for node in _judge_nodes(root) if node.val == value)',
    JAVASCRIPT: 'const judgeFind = (root, value) => judgeNodes(root).find((node) => node.val === value);',
    C: 'static struct Node* judge_find(struct Node* node, int value) {\n    if (node->val == value) return node;\n    for (int i = 0; i < node->numChildren; i++) {\n        struct Node* found = judge_find(node->children[i], value);\n        if (found) return found;\n    }\n    return NULL;\n}',
    GO: 'func judgeFind(root *Node, value int) *Node {\n    for _, node := range judgeNodes(root) {\n        if node.Val == value {\n            return node\n        }\n    }\n    return nil\n}'
};

const EMPLOYEE = {
    CPP: 'class Employee {\npublic:\n    int id;\n    int importance;\n    vector<int> subordinates;\n};',
    JAVA: 'class Employee {\n    public int id;\n    public int importance;\n    public List<Integer> subordinates;\n}',
    PYTHON: 'class Employee:\n    def __init__(self, id, importance, subordinates):\n        self.id = id\n        self.importance = importance\n        self.subordinates = subordinates',
    JAVASCRIPT: 'class Employee {\n    constructor(id, importance, subordinates) {\n        this.id = id;\n        this.importance = importance;\n        this.subordinates = subordinates;\n    }\n}',
    C: 'struct Employee {\n    int id;\n    int importance;\n    int* subordinates;\n    int subordinatesSize;\n};',
    GO: 'type Employee struct {\n    Id           int\n    Importance   int\n    Subordinates []int\n}'
};

const objects = {
    printTree: {
        plain: '(TreeNode root) string', shown: 'printTree(TreeNode root) string[][]~',
        code: {
            CPP: { body: 'string out = "[";\nfor (const vector<string>& row : Solution().printTree(root)) {\n    out += out.size() > 1 ? ",[" : "[";\n    for (size_t i = 0; i < row.size(); i++) out += (i ? ",\\"" : "\\"") + row[i] + "\\"";\n    out += "]";\n}\nreturn out + "]";' },
            JAVA: { body: 'StringJoiner out = new StringJoiner(",", "[", "]");\nfor (List<String> row : new Solution().printTree(root)) {\n    StringJoiner line = new StringJoiner(",", "[", "]");\n    for (String cell : row) line.add("\\"" + cell + "\\"");\n    out.add(line.toString());\n}\nreturn out.toString();' },
            PYTHON: { body: 'import json\nreturn json.dumps(Solution().printTree(root), separators=(",", ":"))' },
            JAVASCRIPT: { body: 'return JSON.stringify(printTree(root));' },
            C: { body: 'int rows = 0;\nint* sizes = NULL;\nchar*** table = printTree(root, &rows, &sizes);\nchar* text = NULL;\nsize_t length = 0;\nFILE* out = open_memstream(&text, &length);\nfputc(\'[\', out);\nfor (int i = 0; i < rows; i++) {\n    fputs(i ? ",[" : "[", out);\n    for (int j = 0; j < sizes[i]; j++) fprintf(out, j ? ",\\"%s\\"" : "\\"%s\\"", table[i][j]);\n    fputc(\']\', out);\n}\nfputc(\']\', out);\nfclose(out);\nreturn text;' },
            GO: { body: 'rows := []string{}\nfor _, row := range printTree(root) {\n    rows = append(rows, "[\\""+strings.Join(row, "\\",\\"")+"\\"]")\n}\nreturn "[" + strings.Join(rows, ",") + "]"' }
        }
    },

    employees: {
        plain: '(string employees, int id) int', shown: 'getImportance(Employee[]~ employees, int id) int', doc: true,
        code: {
            CPP: { start: EMPLOYEE.CPP, glue: ITEMS.CPP, body: 'vector<Employee*> list;\nfor (const string& item : judgeItems(employees)) {\n    vector<string> parts = judgeItems(item);\n    Employee* employee = new Employee{stoi(parts[0]), stoi(parts[1]), {}};\n    for (const string& other : judgeItems(parts[2])) employee->subordinates.push_back(stoi(other));\n    list.push_back(employee);\n}\nreturn Solution().getImportance(list, id);' },
            JAVA: { start: EMPLOYEE.JAVA, glue: `class Judge {\n${ITEMS.JAVA}\n}`, body: 'List<Employee> list = new ArrayList<>();\nfor (String item : Judge.items(employees)) {\n    List<String> parts = Judge.items(item);\n    Employee employee = new Employee();\n    employee.id = Integer.parseInt(parts.get(0));\n    employee.importance = Integer.parseInt(parts.get(1));\n    employee.subordinates = Judge.items(parts.get(2)).stream().map(Integer::valueOf).collect(Collectors.toList());\n    list.add(employee);\n}\nreturn new Solution().getImportance(list, id);' },
            PYTHON: { start: EMPLOYEE.PYTHON, body: 'import json\nreturn Solution().getImportance([Employee(*item) for item in json.loads(employees)], id)' },
            JAVASCRIPT: { start: EMPLOYEE.JAVASCRIPT, body: 'return getImportance(JSON.parse(employees).map(([number, importance, subordinates]) => new Employee(number, importance, subordinates)), id);' },
            C: { start: EMPLOYEE.C, glue: ITEMS.C, body: 'int count;\nchar** items = judge_items(employees, &count);\nstruct Employee** list = malloc((count + 1) * sizeof(*list));\nfor (int i = 0; i < count; i++) {\n    int size;\n    char** parts = judge_items(items[i], &size);\n    struct Employee* employee = list[i] = malloc(sizeof(*employee));\n    employee->id = atoi(parts[0]);\n    employee->importance = atoi(parts[1]);\n    char** others = judge_items(parts[2], &employee->subordinatesSize);\n    employee->subordinates = malloc((employee->subordinatesSize + 1) * sizeof(int));\n    for (int j = 0; j < employee->subordinatesSize; j++) employee->subordinates[j] = atoi(others[j]);\n}\nreturn getImportance(list, count, id);' },
            GO: { start: EMPLOYEE.GO, glue: ITEMS.GO, body: 'list := []*Employee{}\nfor _, item := range judgeItems(employees) {\n    parts := judgeItems(item)\n    employee := &Employee{}\n    employee.Id, _ = strconv.Atoi(parts[0])\n    employee.Importance, _ = strconv.Atoi(parts[1])\n    for _, other := range judgeItems(parts[2]) {\n        value, _ := strconv.Atoi(other)\n        employee.Subordinates = append(employee.Subordinates, value)\n    }\n    list = append(list, employee)\n}\nreturn getImportance(list, id)' }
        }
    },

    nodeInCopy: {
        plain: '(TreeNode tree, int target) string', shown: 'getTargetCopy(TreeNode original, TreeNode cloned, TreeNode target) TreeNode',
        code: Object.fromEntries(Object.entries({
            CPP: 'TreeNode* cloned = judgeCopy(tree);\nTreeNode* answer = Solution().getTargetCopy(tree, cloned, judgeFind(tree, target));\nreturn answer && answer == judgeFind(cloned, target) ? to_string(target) : answer ? "a node that is not the copy" : "null";',
            JAVA: 'TreeNode cloned = Judge.copy(tree);\nTreeNode answer = new Solution().getTargetCopy(tree, cloned, Judge.find(tree, target));\nreturn answer == null ? "null" : answer == Judge.find(cloned, target) ? String.valueOf(target) : "a node that is not the copy";',
            PYTHON: 'cloned = _judge_copy(tree)\nanswer = Solution().getTargetCopy(tree, cloned, _judge_find(tree, target))\nreturn "null" if answer is None else str(target) if answer is _judge_find(cloned, target) else "a node that is not the copy"',
            JAVASCRIPT: 'const cloned = judgeCopy(tree);\nconst answer = getTargetCopy(tree, cloned, judgeFind(tree, target));\nreturn !answer ? "null" : answer === judgeFind(cloned, target) ? String(target) : "a node that is not the copy";',
            C: 'struct TreeNode* cloned = judge_copy(tree);\nstruct TreeNode* answer = getTargetCopy(tree, cloned, judge_find(tree, target));\nchar* text = malloc(32);\nif (answer && answer == judge_find(cloned, target)) sprintf(text, "%d", target);\nelse strcpy(text, answer ? "a node that is not the copy" : "null");\nreturn text;',
            GO: 'cloned := judgeCopy(tree)\nanswer := getTargetCopy(tree, cloned, judgeFind(tree, target))\nif answer == nil {\n    return "null"\n}\nif answer != judgeFind(cloned, target) {\n    return "a node that is not the copy"\n}\nreturn strconv.Itoa(target)'
        }).map(([language, body]) => [language, { glue: FIND[language], body }]))
    },

    nearestRight: {
        plain: '(TreeNode root, int u) string', shown: 'findNearestRightNode(TreeNode root, TreeNode u) TreeNode',
        code: Object.fromEntries(Object.entries({
            CPP: 'TreeNode* answer = Solution().findNearestRightNode(root, judgeFind(root, u));\nreturn answer ? to_string(answer->val) : "null";',
            JAVA: 'TreeNode answer = new Solution().findNearestRightNode(root, Judge.find(root, u));\nreturn answer == null ? "null" : String.valueOf(answer.val);',
            PYTHON: 'answer = Solution().findNearestRightNode(root, _judge_find(root, u))\nreturn str(answer.val) if answer else "null"',
            JAVASCRIPT: 'const answer = findNearestRightNode(root, judgeFind(root, u));\nreturn answer ? String(answer.val) : "null";',
            C: 'struct TreeNode* answer = findNearestRightNode(root, judge_find(root, u));\nchar* text = malloc(16);\nif (answer) sprintf(text, "%d", answer->val);\nelse strcpy(text, "null");\nreturn text;',
            GO: 'answer := findNearestRightNode(root, judgeFind(root, u))\nif answer == nil {\n    return "null"\n}\nreturn strconv.Itoa(answer.Val)'
        }).map(([language, body]) => [language, { glue: FIND[language], body }]))
    },

    wrongPointer: {
        plain: '(TreeNode root, int fromNode, int toNode) TreeNode', shown: 'correctBinaryTree(TreeNode root) TreeNode',
        code: Object.fromEntries(Object.entries({
            CPP: 'TreeNode* target = judgeFind(root, toNode);\njudgeFind(root, fromNode)->right = target;\nreturn Solution().correctBinaryTree(root);',
            JAVA: 'TreeNode target = Judge.find(root, toNode);\nJudge.find(root, fromNode).right = target;\nreturn new Solution().correctBinaryTree(root);',
            PYTHON: 'target = _judge_find(root, toNode)\n_judge_find(root, fromNode).right = target\nreturn Solution().correctBinaryTree(root)',
            JAVASCRIPT: 'const target = judgeFind(root, toNode);\njudgeFind(root, fromNode).right = target;\nreturn correctBinaryTree(root);',
            C: 'struct TreeNode* target = judge_find(root, toNode);\njudge_find(root, fromNode)->right = target;\nreturn correctBinaryTree(root);',
            GO: 'target := judgeFind(root, toNode)\njudgeFind(root, fromNode).Right = target\nreturn correctBinaryTree(root)'
        }).map(([language, body]) => [language, { glue: FIND[language], body }]))
    },

    moveSubtree: {
        plain: '(string root, int p, int q) string', shown: 'moveSubTree(Node root, Node p, Node q) Node', doc: true,
        code: all(language => ({
            start: nary.NODES[language], glue: `${nary.GLUE[language]}\n${FIND_NARY[language]}`,
            body: {
                CPP: 'Node* tree = judgeRead(root);\nreturn judgeWrite(Solution().moveSubTree(tree, judgeFind(tree, p), judgeFind(tree, q)));',
                JAVA: 'Node tree = Judge.read(root);\nreturn Judge.write(new Solution().moveSubTree(tree, JudgeFind.find(tree, p), JudgeFind.find(tree, q)));',
                PYTHON: 'tree = _judge_read(root)\nreturn _judge_write(Solution().moveSubTree(tree, _judge_find(tree, p), _judge_find(tree, q)))',
                JAVASCRIPT: 'const tree = judgeRead(root);\nreturn judgeWrite(moveSubTree(tree, judgeFind(tree, p), judgeFind(tree, q)));',
                C: 'struct Node* tree = judge_read(root);\nreturn judge_write(moveSubTree(tree, judge_find(tree, p), judge_find(tree, q)));',
                GO: 'tree := judgeRead(root)\nreturn judgeWrite(moveSubTree(tree, judgeFind(tree, p), judgeFind(tree, q)))'
            }[language]
        }))
    },

    nestedIterator: {
        plain: '(string nestedList) int[]', doc: nested.sumDoc,
        code: all(language => ({
            start: nested.START[language], glue: nested.GLUE[language],
            body: {
                CPP: 'size_t at = 0;\nvector<NestedInteger> items = judgeRead(nestedList, at).getList();\nNestedIterator iterator(items);\nvector<int> values;\nwhile (iterator.hasNext() && values.size() < 100000) values.push_back(iterator.next());\nreturn values;',
                JAVA: 'NestedIterator iterator = new NestedIterator(Judge.read(nestedList).getList());\nList<Integer> values = new ArrayList<>();\nwhile (iterator.hasNext() && values.size() < 100000) values.add(iterator.next());\nreturn values.stream().mapToInt(Integer::intValue).toArray();',
                PYTHON: 'import json\niterator, values = NestedIterator(_judge_read(json.loads(nestedList)).getList()), []\nwhile iterator.hasNext() and len(values) < 100000:\n    values.append(iterator.next())\nreturn values',
                JAVASCRIPT: 'const iterator = new NestedIterator(judgeRead(JSON.parse(nestedList)).getList());\nconst values = [];\nwhile (iterator.hasNext() && values.length < 100000) values.push(iterator.next());\nreturn values;',
                C: 'struct NestedInteger* list = judge_read(&nestedList);\nstruct NestedIterator* iterator = nestedIterCreate(list->items, list->size);\nint* values = malloc(100000 * sizeof(int));\n*returnSize = 0;\nwhile (nestedIterHasNext(iterator) && *returnSize < 100000) values[(*returnSize)++] = nestedIterNext(iterator);\nreturn values;',
                GO: 'at := 0\niterator := Constructor(judgeRead(nestedList, &at).GetList())\nvalues := []int{}\nfor iterator.HasNext() && len(values) < 100000 {\n    values = append(values, iterator.Next())\n}\nreturn values'
            }[language]
        })),
        stubs: {
            CPP: classText('CPP', 'class NestedIterator {\npublic:', ['NestedIterator(vector<NestedInteger>& nestedList)', 'int next()', 'bool hasNext()'], '};'),
            JAVA: classText('JAVA', 'class NestedIterator implements Iterator<Integer> {', ['public NestedIterator(List<NestedInteger> nestedList)', '@Override\npublic Integer next()', '@Override\npublic boolean hasNext()']),
            PYTHON: classText('PYTHON', 'class NestedIterator:', ['def __init__(self, nestedList: List[NestedInteger]):', 'def next(self) -> int:', 'def hasNext(self) -> bool:']),
            JAVASCRIPT: classText('JAVASCRIPT', 'class NestedIterator {', ['constructor(nestedList)', 'next()', 'hasNext()']),
            TYPESCRIPT: classText('TYPESCRIPT', 'class NestedIterator {', ['constructor(nestedList: NestedInteger[])', 'next(): number', 'hasNext(): boolean']),
            C: 'struct NestedIterator {\n    // Write your code here\n};\n\nstruct NestedIterator* nestedIterCreate(struct NestedInteger** nestedList, int nestedListSize) {\n    \n}\n\nint nestedIterNext(struct NestedIterator* iter) {\n    \n}\n\nbool nestedIterHasNext(struct NestedIterator* iter) {\n    \n}',
            GO: 'type NestedIterator struct {\n    // Write your code here\n}\n\nfunc Constructor(nestedList []*NestedInteger) *NestedIterator {\n    \n}\n\nfunc (this *NestedIterator) Next() int {\n    \n}\n\nfunc (this *NestedIterator) HasNext() bool {\n    \n}'
        }
    },

    sparseVectors: {
        plain: '(int[] nums1, int[] nums2) int',
        code: {
            CPP: { body: 'SparseVector first(nums1), second(nums2);\nreturn first.dotProduct(second);' },
            JAVA: { body: 'return new SparseVector(nums1).dotProduct(new SparseVector(nums2));' },
            PYTHON: { body: 'return SparseVector(nums1).dotProduct(SparseVector(nums2))' },
            JAVASCRIPT: { body: 'return new SparseVector(nums1).dotProduct(new SparseVector(nums2));' },
            C: { body: 'return sparseVectorDotProduct(sparseVectorCreate(nums1, nums1Size), sparseVectorCreate(nums2, nums2Size));' },
            GO: { body: 'first, second := Constructor(nums1), Constructor(nums2)\nreturn first.dotProduct(second)' }
        },
        stubs: {
            CPP: classText('CPP', 'class SparseVector {\npublic:', ['SparseVector(vector<int>& nums)', '// Returns the dot product with another vector\nint dotProduct(SparseVector& vec)'], '};'),
            JAVA: classText('JAVA', 'class SparseVector {', ['SparseVector(int[] nums)', '// Returns the dot product with another vector\npublic int dotProduct(SparseVector vec)']),
            PYTHON: classText('PYTHON', 'class SparseVector:', ['def __init__(self, nums: List[int]):', '# Returns the dot product with another vector\ndef dotProduct(self, vec: \'SparseVector\') -> int:']),
            JAVASCRIPT: classText('JAVASCRIPT', 'class SparseVector {', ['constructor(nums)', '// Returns the dot product with another vector\ndotProduct(vec)']),
            TYPESCRIPT: classText('TYPESCRIPT', 'class SparseVector {', ['constructor(nums: number[])', '// Returns the dot product with another vector\ndotProduct(vec: SparseVector): number']),
            C: 'typedef struct {\n    // Write your code here\n} SparseVector;\n\nSparseVector* sparseVectorCreate(int* nums, int numsSize) {\n    \n}\n\n// Returns the dot product with another vector\nint sparseVectorDotProduct(SparseVector* obj, SparseVector* vec) {\n    \n}',
            GO: 'type SparseVector struct {\n    // Write your code here\n}\n\nfunc Constructor(nums []int) SparseVector {\n    \n}\n\n// Returns the dot product with another vector\nfunc (this *SparseVector) dotProduct(vec SparseVector) int {\n    \n}'
        }
    },

    treeBuilder: {
        plain: '(string[] postfix) int',
        code: {
            CPP: { body: 'return TreeBuilder().buildTree(postfix)->evaluate();' }, JAVA: { body: 'return new TreeBuilder().buildTree(postfix).evaluate();' }, PYTHON: { body: 'return TreeBuilder().buildTree(postfix).evaluate()' },
            JAVASCRIPT: { body: 'return new TreeBuilder().buildTree(postfix).evaluate();' }, C: { body: 'return evaluate(buildTree(postfix, postfixSize));' }, GO: { body: 'return buildTree(postfix).evaluate()' }
        },
        stubs: {
            CPP: `class Node {\npublic:\n    virtual ~Node() {}\n    virtual int evaluate() const = 0;\n};\n\n// Write classes for the nodes here\n\n${classText('CPP', 'class TreeBuilder {\npublic:', ['Node* buildTree(vector<string>& postfix)'], '};')}`,
            JAVA: `abstract class Node {\n    public abstract int evaluate();\n}\n\n// Write classes for the nodes here\n\n${classText('JAVA', 'class TreeBuilder {', ['Node buildTree(String[] postfix)'])}`,
            PYTHON: `from abc import ABC, abstractmethod\n\nclass Node(ABC):\n    @abstractmethod\n    def evaluate(self) -> int:\n        pass\n\n# Write classes for the nodes here\n\n${classText('PYTHON', 'class TreeBuilder:', ['def buildTree(self, postfix: List[str]) -> \'Node\':'])}`,
            JAVASCRIPT: `// Write classes for the nodes here. They need a method evaluate()\n\n${classText('JAVASCRIPT', 'class TreeBuilder {', ['buildTree(postfix)'])}`,
            TYPESCRIPT: `abstract class ExpressionNode {\n    abstract evaluate(): number;\n}\n\n// Write classes for the nodes here\n\n${classText('TYPESCRIPT', 'class TreeBuilder {', ['buildTree(postfix: string[]): ExpressionNode'])}`,
            C: 'struct Node {\n    // Write your code here\n};\n\nint evaluate(struct Node* node) {\n    \n}\n\nstruct Node* buildTree(char** postfix, int postfixSize) {\n    \n}',
            GO: 'type Node interface {\n    evaluate() int\n}\n\n// Write types for the nodes here\n\nfunc buildTree(postfix []string) Node {\n    \n}'
        }
    },

    shortUrls: {
        plain: '(string url) string',
        code: {
            CPP: { body: 'Solution codec;\nreturn codec.decode(codec.encode(url));' }, JAVA: { body: 'Codec codec = new Codec();\nreturn codec.decode(codec.encode(url));' }, PYTHON: { body: 'codec = Codec()\nreturn codec.decode(codec.encode(url))' },
            JAVASCRIPT: { body: 'return decode(encode(url));' }, C: { body: 'return decode(encode(url));' }, GO: { body: 'codec := Constructor()\nreturn codec.decode(codec.encode(url))' }
        },
        stubs: {
            CPP: classText('CPP', 'class Solution {\npublic:', ['// Encodes a URL to a shortened URL.\nstring encode(string longUrl)', '// Decodes a shortened URL to its original URL.\nstring decode(string shortUrl)'], '};'),
            JAVA: classText('JAVA', 'class Codec {', ['// Encodes a URL to a shortened URL.\npublic String encode(String longUrl)', '// Decodes a shortened URL to its original URL.\npublic String decode(String shortUrl)']),
            PYTHON: classText('PYTHON', 'class Codec:', ['# Encodes a URL to a shortened URL.\ndef encode(self, longUrl: str) -> str:', '# Decodes a shortened URL to its original URL.\ndef decode(self, shortUrl: str) -> str:']),
            JAVASCRIPT: '/**\n * Encodes a URL to a shortened URL.\n * @param {string} longUrl\n * @return {string}\n */\nfunction encode(longUrl) {\n    // Write your code here\n}\n\n/**\n * Decodes a shortened URL to its original URL.\n * @param {string} shortUrl\n * @return {string}\n */\nfunction decode(shortUrl) {\n    \n}',
            TYPESCRIPT: '// Encodes a URL to a shortened URL.\nfunction encode(longUrl: string): string {\n    // Write your code here\n}\n\n// Decodes a shortened URL to its original URL.\nfunction decode(shortUrl: string): string {\n    \n}',
            C: '// Encodes a URL to a shortened URL.\nchar* encode(char* longUrl) {\n    // Write your code here\n}\n\n// Decodes a shortened URL to its original URL.\nchar* decode(char* shortUrl) {\n    \n}',
            GO: 'type Codec struct {\n    // Write your code here\n}\n\nfunc Constructor() Codec {\n    \n}\n\n// Encodes a URL to a shortened URL.\nfunc (this *Codec) encode(longUrl string) string {\n    \n}\n\n// Decodes a shortened URL to its original URL.\nfunc (this *Codec) decode(shortUrl string) string {\n    \n}'
        }
    }
};

/**
 * Strings with spaces around them, which a line of the input can't have. They come as ["a ", " b"] on one line.
 * None has a quotation mark in it, so every second part between two of them is a string.
 */
const QUOTED = {
    CPP: 'vector<string> judgeQuoted(const string& text) {\n    vector<string> items;\n    for (size_t start = text.find(\'"\'); start != string::npos;) {\n        size_t end = text.find(\'"\', start + 1);\n        items.push_back(text.substr(start + 1, end - start - 1));\n        start = text.find(\'"\', end + 1);\n    }\n    return items;\n}',
    JAVA: 'class Judge {\n    static String[] quoted(String text) {\n        String[] parts = text.split("\\"", -1);\n        return IntStream.range(0, parts.length / 2).mapToObj(i -> parts[2 * i + 1]).toArray(String[]::new);\n    }\n}',
    PYTHON: 'def _judge_quoted(text):\n    return text.split(\'"\')[1::2]',
    JAVASCRIPT: 'const judgeQuoted = (text) => text.split(\'"\').filter((_, i) => i % 2 === 1);',
    C: 'static char** judge_quoted(char* text, int* count) {\n    char** items = malloc((strlen(text) / 2 + 1) * sizeof(char*));\n    *count = 0;\n    for (char* start = strchr(text, \'"\'); start;) {\n        char* end = strchr(start + 1, \'"\');\n        *end = 0;\n        items[(*count)++] = start + 1;\n        start = strchr(end + 1, \'"\');\n    }\n    return items;\n}',
    GO: 'func judgeQuoted(text string) []string {\n    items := []string{}\n    for i, part := range strings.Split(text, "\\"") {\n        if i%2 == 1 {\n            items = append(items, part)\n        }\n    }\n    return items\n}'
};
const quoted = (plain, shown, bodies) => ({ plain, shown, code: Object.fromEntries(Object.entries(bodies).map(([language, body]) => [language, { glue: QUOTED[language], body }])) });

Object.assign(objects, {
    sourceLines: quoted('(string source) string', 'removeComments(string[] source) string[]~', {
        CPP: 'vector<string> lines = judgeQuoted(source);\nstring out;\nfor (const string& line : Solution().removeComments(lines)) out += (out.empty() ? "\\"" : ",\\"") + line + "\\"";\nreturn "[" + out + "]";',
        JAVA: 'StringJoiner out = new StringJoiner(",", "[", "]");\nfor (String line : new Solution().removeComments(Judge.quoted(source))) out.add("\\"" + line + "\\"");\nreturn out.toString();',
        PYTHON: 'return "[" + ",".join(f\'"{line}"\' for line in Solution().removeComments(_judge_quoted(source))) + "]"',
        JAVASCRIPT: 'return "[" + removeComments(judgeQuoted(source)).map((line) => `"${line}"`).join(",") + "]";',
        C: 'int count, size = 0;\nchar* text = NULL;\nsize_t length = 0;\nchar** lines = judge_quoted(source, &count);\nchar** answer = removeComments(lines, count, &size);\nFILE* out = open_memstream(&text, &length);\nfputc(\'[\', out);\nfor (int i = 0; i < size; i++) fprintf(out, i ? ",\\"%s\\"" : "\\"%s\\"", answer[i]);\nfputc(\']\', out);\nfclose(out);\nreturn text;',
        GO: 'lines := []string{}\nfor _, line := range removeComments(judgeQuoted(source)) {\n    lines = append(lines, "\\""+line+"\\"")\n}\nreturn "[" + strings.Join(lines, ",") + "]"'
    }),
    boardWithSpaces: quoted('(string board) bool', 'validTicTacToe(string[] board) bool', {
        CPP: 'vector<string> rows = judgeQuoted(board);\nreturn Solution().validTicTacToe(rows);', JAVA: 'return new Solution().validTicTacToe(Judge.quoted(board));', PYTHON: 'return Solution().validTicTacToe(_judge_quoted(board))',
        JAVASCRIPT: 'return validTicTacToe(judgeQuoted(board));', C: 'int count;\nchar** rows = judge_quoted(board, &count);\nreturn validTicTacToe(rows, count);', GO: 'return validTicTacToe(judgeQuoted(board))'
    }),
    crossword: quoted('(string board, string word) bool', 'placeWordInCrossword(char[][] board, string word) bool', {
        CPP: 'vector<vector<char>> cells;\nfor (const string& row : judgeQuoted(board)) cells.emplace_back(row.begin(), row.end());\nreturn Solution().placeWordInCrossword(cells, word);',
        JAVA: 'return new Solution().placeWordInCrossword(Arrays.stream(Judge.quoted(board)).map(String::toCharArray).toArray(char[][]::new), word);',
        PYTHON: 'return Solution().placeWordInCrossword([list(row) for row in _judge_quoted(board)], word)', JAVASCRIPT: 'return placeWordInCrossword(judgeQuoted(board).map((row) => [...row]), word);',
        C: 'int count;\nchar** rows = judge_quoted(board, &count);\nint* sizes = malloc((count + 1) * sizeof(int));\nfor (int i = 0; i < count; i++) sizes[i] = strlen(rows[i]);\nreturn placeWordInCrossword(rows, count, sizes, word);',
        GO: 'cells := [][]byte{}\nfor _, row := range judgeQuoted(board) {\n    cells = append(cells, []byte(row))\n}\nreturn placeWordInCrossword(cells, word)'
    }),
    wordChunks: quoted('(string chunks, string[] queries) int[]', 'countWordOccurrences(string[] chunks, string[] queries) int[]', {
        CPP: 'vector<string> parts = judgeQuoted(chunks);\nreturn Solution().countWordOccurrences(parts, queries);', JAVA: 'return new Solution().countWordOccurrences(Judge.quoted(chunks), queries);', PYTHON: 'return Solution().countWordOccurrences(_judge_quoted(chunks), queries)',
        JAVASCRIPT: 'return countWordOccurrences(judgeQuoted(chunks), queries);', C: 'int count;\nchar** parts = judge_quoted(chunks, &count);\nreturn countWordOccurrences(parts, count, queries, queriesSize, returnSize);', GO: 'return countWordOccurrences(judgeQuoted(chunks), queries)'
    }),
    // A new line and a tab are written as \\n and \\t in the input
    pathTree: {
        plain: '(string input) int', shown: 'lengthLongestPath(string input) int',
        code: {
            CPP: { body: 'string text;\nfor (size_t i = 0; i < input.size(); i++) text += input[i] != \'\\\\\' ? input[i] : input[++i] == \'n\' ? \'\\n\' : \'\\t\';\nreturn Solution().lengthLongestPath(text);' },
            JAVA: { body: 'return new Solution().lengthLongestPath(input.replace("\\\\n", "\\n").replace("\\\\t", "\\t"));' }, PYTHON: { body: 'return Solution().lengthLongestPath(input.replace("\\\\n", "\\n").replace("\\\\t", "\\t"))' },
            JAVASCRIPT: { body: 'return lengthLongestPath(input.replaceAll("\\\\n", "\\n").replaceAll("\\\\t", "\\t"));' },
            C: { body: 'char* end = input;\nfor (char* c = input; *c; c++) *end++ = *c != \'\\\\\' ? *c : *++c == \'n\' ? \'\\n\' : \'\\t\';\n*end = 0;\nreturn lengthLongestPath(input);' },
            GO: { body: 'return lengthLongestPath(strings.NewReplacer("\\\\n", "\\n", "\\\\t", "\\t").Replace(input))' }
        }
    }
});

/** Classes whose objects are made in another way than from the input as it is. adapters.js applies these to their code. */
const ITERATOR = {
    CPP: 'class Iterator {\n    vector<int> data;\n    size_t at = 0;\npublic:\n    Iterator(const vector<int>& nums) : data(nums) {}\n    int next() { return data.at(at++); }\n    bool hasNext() const { return at < data.size(); }\n};',
    PYTHON: 'class Iterator:\n    def __init__(self, nums):\n        self._nums = nums\n        self._at = 0\n\n    def hasNext(self):\n        return self._at < len(self._nums)\n\n    def next(self):\n        self._at += 1\n        return self._nums[self._at - 1]',
    JAVASCRIPT: 'class ListIterator {\n    constructor(nums) {\n        this._nums = nums;\n        this._at = 0;\n    }\n    hasNext() {\n        return this._at < this._nums.length;\n    }\n    next() {\n        return this._nums[this._at++];\n    }\n}',
    C: 'struct Iterator {\n    int* data;\n    int size, at;\n};\nbool iteratorHasNext(struct Iterator* iter) { return iter->at < iter->size; }\nint iteratorNext(struct Iterator* iter) { return iter->data[iter->at++]; }',
    GO: 'type Iterator struct {\n    data []int\n    at   int\n}\n\nfunc (this *Iterator) hasNext() bool { return this.at < len(this.data) }\nfunc (this *Iterator) next() int {\n    if !this.hasNext() {\n        return 0\n    }\n    this.at++\n    return this.data[this.at-1]\n}'
};
const about = (mark, lines) => lines.map(line => `${mark} ${line}`).join('\n');
const changes = {
    iterator: {
        CPP: { start: ITERATOR.CPP, stub: text => `${about('//', ['class Iterator {', 'public:', '    int next();', '    bool hasNext() const;', '};'])}\n${text.replace('class PeekingIterator {', 'class PeekingIterator : public Iterator {').replace('PeekingIterator(vector<int>& nums) {', 'PeekingIterator(const vector<int>& nums) : Iterator(nums) {')}` },
        JAVA: { body: text => text.replace('new PeekingIterator(nums)', 'new PeekingIterator(Arrays.stream(nums).iterator())'), stub: text => text.replace('class PeekingIterator {', 'class PeekingIterator implements Iterator<Integer> {').replace('(int[] nums)', '(Iterator<Integer> iterator)').replace('int peek', 'Integer peek').replace('public int next', '@Override\n    public Integer next').replace('public boolean', '@Override\n    public boolean') },
        PYTHON: { start: ITERATOR.PYTHON, body: text => text.replace('PeekingIterator(nums)', 'PeekingIterator(Iterator(nums))'), stub: text => `# An Iterator has next() and hasNext()\n${text.replace('nums: List[int]', 'iterator: \'Iterator\'')}` },
        JAVASCRIPT: { start: ITERATOR.JAVASCRIPT, body: text => text.replace('PeekingIterator(nums)', 'PeekingIterator(new ListIterator(nums))'), stub: text => `// A ListIterator has next() and hasNext()\n${text.replace('{number[]} nums', '{ListIterator} iterator').replace('constructor(nums)', 'constructor(iterator)').replace('nums: number[]', 'iterator: ListIterator')}` },
        C: { start: ITERATOR.C, body: text => text.replace('peekingIteratorCreate(nums, numsSize)', 'peekingIteratorCreate(&(struct Iterator){nums, numsSize, 0})'), stub: text => `${about('//', ['int iteratorNext(struct Iterator* iter);', 'bool iteratorHasNext(struct Iterator* iter);'])}\n${text.replace('int* nums, int numsSize', 'struct Iterator* iter')}` },
        GO: { start: ITERATOR.GO, body: text => text.replace('Constructor(nums)', 'Constructor(&Iterator{data: nums})').replace(/object\.(\w)/g, (_, letter) => `object.${letter.toLowerCase()}`), stub: text => `// An Iterator has next() and hasNext()\n${text.replace('nums []int', 'iter *Iterator').replace(/\) ([A-Z])(\w+)\(\)/g, (_, letter, rest) => `) ${letter.toLowerCase()}${rest}()`)}` }
    },
    treeResult: {
        CPP: { glue: treeNodes('CPP'), body: text => text.replace('judge::show(object->get_root())', 'judgeWrite(object->get_root())') },
        JAVA: { glue: treeNodes('JAVA').replace('class Judge {', 'class JudgeTree {'), body: text => text.replace('Judge.show(object.get_root())', 'JudgeTree.write(object.get_root())') },
        PYTHON: { glue: treeNodes('PYTHON'), body: text => text.replace('None if name in silent', '"" if name == "get_root" else None if name in silent').replace('results.append(_judge_show(', 'results.append(_judge_write(result) if name == "get_root" else _judge_show(') },
        JAVASCRIPT: { glue: treeNodes('JAVASCRIPT'), body: text => text.replace('return judgeShow(', 'if (name === "get_root") return judgeWrite(result);\n    return judgeShow(') },
        C: { glue: treeNodes('C') },
        GO: { glue: treeNodes('GO'), body: text => text.replace('judgeShow(object.Get_root())', 'judgeWrite(object.Get_root())') }
    }
};

module.exports = { objects, changes };
