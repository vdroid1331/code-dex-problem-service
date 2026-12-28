const { lines, uses, braceStub } = require('./common');

const JAVA_PARSE = {
    int: text => `Integer.parseInt(${text}.trim())`,
    long: text => `Long.parseLong(${text}.trim())`,
    double: text => `Double.parseDouble(${text}.trim())`,
    bool: text => `Boolean.parseBoolean(${text}.trim())`,
    char: text => `${text}.charAt(0)`,
    string: text => text
};

/** Returns an expression that reads the type, adding the methods it needs. */
function javaReader(type, source, methods) {
    if(type === 'ListNode' || type === 'TreeNode') return `read${type}()`;
    if(!Array.isArray(type)) return JAVA_PARSE[type]('line()');

    const isArray = source.endsWith('[]');
    const itemSource = isArray ? source.slice(0, -2) : source.slice('List<'.length, -1);
    const oneLine = !Array.isArray(type[0]) && type[0] in JAVA_PARSE && type[0] !== 'string';
    const item = oneLine ? JAVA_PARSE[type[0]]('items.nextToken()') : javaReader(type[0], itemSource, methods);
    const method = `read${source.replace(/\[\]/g, 'Array').replace(/\W/g, '')}`;
    const base = itemSource.replace(/(\[\])*$/, '');
    methods.set(method, lines(
        `    static ${source} ${method}() throws IOException {`,
        '        int n = Integer.parseInt(line().trim());',
        oneLine && '        StringTokenizer items = new StringTokenizer(line());',
        isArray
            ? `        ${source} result = new ${base}[n]${itemSource.slice(base.length)};\n        for (int i = 0; i < n; i++) result[i] = ${item};`
            : `        ${source} result = new ArrayList<>();\n        for (int i = 0; i < n; i++) result.add(${item});`,
        '        return result;\n    }'
    ));
    return `${method}()`;
}

function driver(signature, sortOutput) {
    const list = uses(signature, 'ListNode');
    const tree = uses(signature, 'TreeNode');
    const { name, params, javaParams, returns } = signature;
    const methods = new Map();
    const args = params.map((param, i) => `        ${javaParams[i]} arg${i} = ${javaReader(param.type, javaParams[i], methods)};`);
    return {
        startSnippet: lines(
            'import java.io.*;\nimport java.math.*;\nimport java.util.*;\nimport java.util.function.*;\nimport java.util.stream.*;',
            list && `
class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}`,
            tree && `
class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}`
        ),
        endSnippet: lines(
            `class Main {
    static BufferedReader in;

    static String line() throws IOException {
        String text = in.readLine();
        return text == null ? "" : text;
    }`,
            list && `
    static ListNode readListNode() throws IOException {
        int n = Integer.parseInt(line().trim());
        StringTokenizer items = new StringTokenizer(line());
        ListNode start = new ListNode(), last = start;
        for (int i = 0; i < n; i++) last = last.next = new ListNode(Integer.parseInt(items.nextToken()));
        return start.next;
    }`,
            tree && `
    static TreeNode readTreeNode() throws IOException {
        line();
        StringTokenizer items = new StringTokenizer(line());
        TreeNode root = nextNode(items);
        Deque<TreeNode> parents = new ArrayDeque<>();
        if (root != null) parents.add(root);
        while (!parents.isEmpty()) {
            TreeNode parent = parents.poll();
            if ((parent.left = nextNode(items)) != null) parents.add(parent.left);
            if ((parent.right = nextNode(items)) != null) parents.add(parent.right);
        }
        return root;
    }

    static TreeNode nextNode(StringTokenizer items) {
        String value = items.hasMoreTokens() ? items.nextToken() : "null";
        return value.equals("null") ? null : new TreeNode(Integer.parseInt(value));
    }`,
            ...[...methods.values()].map(method => `\n${method}`),
            `
    static void write(StringBuilder out, Object value) {
        if (value instanceof String || value instanceof Character) {
            out.append('"').append(value.toString().replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"")).append('"');
        } else if (value instanceof List) {
            String separator = "";
            out.append('[');
            for (Object item : (List<?>) value) {
                out.append(separator);
                write(out, item);
                separator = ",";
            }
            out.append(']');
        } else if (value != null && value.getClass().isArray()) {
            out.append('[');
            for (int i = 0; i < java.lang.reflect.Array.getLength(value); i++) {
                if (i > 0) out.append(',');
                write(out, java.lang.reflect.Array.get(value, i));
            }
            out.append(']');`,
            list && `        } else if (value instanceof ListNode) {
            out.append('[');
            for (ListNode node = (ListNode) value; node != null; node = node.next) {
                if (out.length() > 4_000_000) throw new IllegalStateException("The returned list has a cycle");
                out.append(node.val).append(node.next == null ? "" : ",");
            }
            out.append(']');`,
            tree && `        } else if (value instanceof TreeNode) {
            List<TreeNode> nodes = new ArrayList<>();
            nodes.add((TreeNode) value);
            for (int i = 0; i < nodes.size(); i++) {
                if (nodes.get(i) == null) continue;
                nodes.add(nodes.get(i).left);
                nodes.add(nodes.get(i).right);
            }
            while (nodes.get(nodes.size() - 1) == null) nodes.remove(nodes.size() - 1);
            out.append('[');
            for (int i = 0; i < nodes.size(); i++) {
                out.append(i > 0 ? "," : "").append(nodes.get(i) == null ? "null" : nodes.get(i).val);
            }
            out.append(']');`,
            `        } else {
            out.append(value);
        }
    }

    public static void main(String[] args) throws IOException {
        in = new BufferedReader(new InputStreamReader(System.in));`,
            ...args,
            `        var answer = new Solution().${name}(${params.map((_, i) => `arg${i}`).join(', ')});`,
            sortOutput && '        answer = sorted(answer);  // any order is accepted',
            ['string', 'char'].includes(returns) ? '        System.out.println(answer);'
                : ['ListNode', 'TreeNode'].includes(returns) ? `        StringBuilder out = new StringBuilder();
        if (answer == null) out.append("[]");
        else write(out, answer);
        System.out.println(out);`
                    : `        StringBuilder out = new StringBuilder();
        write(out, answer);
        System.out.println(out);`,
            '    }',
            sortOutput && `
    static <T extends Comparable<T>> List<T> sorted(List<T> items) {
        List<T> copy = new ArrayList<>(items);
        Collections.sort(copy);
        return copy;
    }
    static int[] sorted(int[] items) { Arrays.sort(items); return items; }
    static long[] sorted(long[] items) { Arrays.sort(items); return items; }
    static String[] sorted(String[] items) { Arrays.sort(items); return items; }`,
            '}'
        )
    };
}

// LeetCode has this class built in
const PAIR = `class Pair<K, V> {
    private final K key;
    private final V value;
    Pair(K key, V value) { this.key = key; this.value = value; }
    K getKey() { return key; }
    V getValue() { return value; }
    @Override public int hashCode() { return Objects.hash(key, value); }
    @Override public boolean equals(Object other) {
        return other instanceof Pair<?, ?> pair && Objects.equals(key, pair.key) && Objects.equals(value, pair.value);
    }
}`;

module.exports = {
    datasetKey: 'java',
    addPlaceholder: braceStub,
    driver,
    required: true,
    solutionExtension: 'java',
    prepareSolution: code => /\bnew Pair</.test(code) && !/\b(class|record) Pair\b/.test(code) ? `${PAIR}\n${code}` : code,
    image: 'eclipse-temurin:21-jdk',
    runner: ['java', '-Xmx1g', '-XX:+UseSerialGC', '/runners/Runner.java'],
    shards: 2
};
