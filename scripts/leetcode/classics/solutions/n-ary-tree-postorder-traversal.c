static void visit(struct Node* node, int* values, int* count) {
    if (!node) return;
    for (int i = 0; i < node->numChildren; i++) visit(node->children[i], values, count);
    values[(*count)++] = node->val;
}

int* postorder(struct Node* root, int* returnSize) {
    int* values = malloc(10001 * sizeof(int));
    *returnSize = 0;
    visit(root, values, returnSize);
    return values;
}
