static void visit(struct TreeNode* node, struct TreeNode** before, struct TreeNode** found) {
    if (!node) return;
    visit(node->left, before, found);
    if (*before && (*before)->val > node->val) {
        if (!found[0]) found[0] = *before;
        found[1] = node;
    }
    *before = node;
    visit(node->right, before, found);
}

void recoverTree(struct TreeNode* root) {
    struct TreeNode *before = NULL, *found[2] = {NULL, NULL};
    visit(root, &before, found);
    int kept = found[0]->val;
    found[0]->val = found[1]->val;
    found[1]->val = kept;
}
