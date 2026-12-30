struct TreeNode* findNearestRightNode(struct TreeNode* root, struct TreeNode* u) {
    struct TreeNode** nodes = malloc(100001 * sizeof(*nodes));
    int end = 1;
    nodes[0] = root;
    for (int start = 0; start < end;) {
        int last = end;
        for (; start < last; start++) {
            if (nodes[start] == u) return start + 1 < last ? nodes[start + 1] : NULL;
            if (nodes[start]->left) nodes[end++] = nodes[start]->left;
            if (nodes[start]->right) nodes[end++] = nodes[start]->right;
        }
    }
    return NULL;
}
