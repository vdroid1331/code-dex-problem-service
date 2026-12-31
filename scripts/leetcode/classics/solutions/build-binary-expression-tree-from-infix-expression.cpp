class Solution {
public:
    Node* expTree(string s) {
        vector<Node*> nodes;
        vector<char> signs;
        auto rank = [](char c) { return c == '(' ? 0 : c == '+' || c == '-' ? 1 : 2; };
        // Joins as long as the last sign binds at least as strongly
        auto join = [&](int low) {
            while (!signs.empty() && rank(signs.back()) >= low) {
                Node* right = nodes.back();
                nodes.pop_back();
                nodes.back() = new Node(signs.back(), nodes.back(), right);
                signs.pop_back();
            }
        };
        for (char c : s) {
            if (isdigit(c)) nodes.push_back(new Node(c));
            else if (c == '(') signs.push_back(c);
            else if (c == ')') join(1), signs.pop_back();
            else join(rank(c)), signs.push_back(c);
        }
        join(1);
        return nodes[0];
    }
};
