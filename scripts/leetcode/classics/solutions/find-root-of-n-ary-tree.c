struct Node* findRoot(struct Node** tree, int treeSize) {
    int left = 0;
    for (int i = 0; i < treeSize; i++) {
        left ^= tree[i]->val;
        for (int j = 0; j < tree[i]->numChildren; j++) left ^= tree[i]->children[j]->val;
    }
    for (int i = 0; i < treeSize; i++) if (tree[i]->val == left) return tree[i];
    return NULL;
}
