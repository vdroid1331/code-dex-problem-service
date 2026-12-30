int maxDepth(struct Node* root) {
    if (!root) return 0;
    int most = 0;
    for (int i = 0; i < root->numChildren; i++) {
        int depth = maxDepth(root->children[i]);
        if (depth > most) most = depth;
    }
    return most + 1;
}
