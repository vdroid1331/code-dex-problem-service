struct Node {
    char* token;
    struct Node *left, *right;
};
int evaluate(struct Node* node) {
    if (!node->left) return atoi(node->token);
    int a = evaluate(node->left), b = evaluate(node->right);
    switch (node->token[0]) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        default: return a / b;
    }
}
struct Node* buildTree(char** postfix, int postfixSize) {
    struct Node* nodes[100];
    int size = 0;
    for (int i = 0; i < postfixSize; i++) {
        struct Node* node = calloc(1, sizeof(*node));
        node->token = postfix[i];
        if (!isdigit(postfix[i][0])) {
            node->right = nodes[--size];
            node->left = nodes[--size];
        }
        nodes[size++] = node;
    }
    return nodes[0];
}
