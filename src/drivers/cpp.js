const { lines, PLACEHOLDER, uses } = require('./common');

function driver(signature, sortOutput) {
    const list = uses(signature, 'ListNode');
    const tree = uses(signature, 'TreeNode');
    const { name, params } = signature;
    return {
        startSnippet: lines(
            '#include <bits/stdc++.h>',
            'using namespace std;',
            list && `
struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};`,
            tree && `
struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};`
        ),
        endSnippet: lines(
            `namespace driver {
string line() {
    string text;
    getline(cin, text);
    if (!text.empty() && text.back() == '\\r') text.pop_back();
    return text;
}

void read(int& x) { x = stoi(line()); }
void read(long long& x) { x = stoll(line()); }
void read(double& x) { x = stod(line()); }
void read(bool& x) { x = line() == "true"; }
void read(char& x) { x = line()[0]; }
void read(string& x) { x = line(); }`,
            list && `void read(ListNode*& head) {
    int n = stoi(line());
    istringstream in(line());
    ListNode start, *last = &start;
    for (int x; n-- > 0 && in >> x; last = last->next) last->next = new ListNode(x);
    head = start.next;
}`,
            tree && `void read(TreeNode*& root) {
    line();
    istringstream in(line());
    string value;
    root = nullptr;
    if (!(in >> value)) return;
    root = new TreeNode(stoi(value));
    queue<TreeNode*> parents;
    parents.push(root);
    while (!parents.empty()) {
        TreeNode* parent = parents.front();
        parents.pop();
        for (TreeNode** child : {&parent->left, &parent->right}) {
            if (!(in >> value)) return;
            if (value == "null") continue;
            *child = new TreeNode(stoi(value));
            parents.push(*child);
        }
    }
}`,
            `template <class T> void read(vector<T>& items) {
    items.resize(stoi(line()));
    if constexpr (is_arithmetic_v<T>) {
        istringstream in(line());
        for (size_t i = 0; i < items.size(); i++) {
            T item{};
            in >> boolalpha >> item;
            items[i] = item;
        }
    } else {
        for (T& item : items) read(item);
    }
}

void write(int x) { cout << x; }
void write(long long x) { cout << x; }
void write(double x) { cout << setprecision(15) << x; }
void write(bool x) { cout << (x ? "true" : "false"); }
void write(const string& x) {
    cout << '"';
    for (char c : x) {
        if (c == '"' || c == '\\\\') cout << '\\\\';
        cout << c;
    }
    cout << '"';
}
void write(char x) { write(string(1, x)); }`,
            list && `void write(ListNode* node) {
    cout << '[';
    for (bool first = true; node; node = node->next, first = false) cout << (first ? "" : ",") << node->val;
    cout << ']';
}`,
            tree && `void write(TreeNode* root) {
    vector<TreeNode*> nodes{root};
    for (size_t i = 0; i < nodes.size(); i++) {
        if (!nodes[i]) continue;
        nodes.push_back(nodes[i]->left);
        nodes.push_back(nodes[i]->right);
    }
    while (!nodes.empty() && !nodes.back()) nodes.pop_back();
    cout << '[';
    for (size_t i = 0; i < nodes.size(); i++) cout << (i ? "," : "") << (nodes[i] ? to_string(nodes[i]->val) : "null");
    cout << ']';
}`,
            `template <class T> void write(const vector<T>& items) {
    cout << '[';
    for (size_t i = 0; i < items.size(); i++) {
        if (i) cout << ',';
        write(static_cast<T>(items[i]));
    }
    cout << ']';
}
}  // namespace driver

int main() {`,
            ...params.map(({ type }, i) => `    ${typeOf(type)} arg${i};\n    driver::read(arg${i});`),
            `    auto answer = Solution().${name}(${params.map((_, i) => `arg${i}`).join(', ')});`,
            sortOutput && '    sort(answer.begin(), answer.end());  // any order is accepted',
            ['string', 'char'].includes(signature.returns) ? '    cout << answer;' : '    driver::write(answer);',
            `    cout << endl;
    return 0;
}`
        )
    };
}

const TYPES = { long: 'long long', ListNode: 'ListNode*', TreeNode: 'TreeNode*' };
const typeOf = type => Array.isArray(type) ? `vector<${typeOf(type[0])}>` : TYPES[type] ?? type;

function stub({ name, params, returns }) {
    const list = params.map(({ name, type }) => `${typeOf(type)}${Array.isArray(type) ? '&' : ''} ${name}`);
    return `class Solution {\npublic:\n    ${typeOf(returns)} ${name}(${list.join(', ')}) {\n        ${PLACEHOLDER}\n    }\n};`;
}

module.exports = { driver, stub, typeOf };
