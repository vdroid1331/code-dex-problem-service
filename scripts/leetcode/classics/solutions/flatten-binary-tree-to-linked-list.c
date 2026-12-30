void flatten(struct TreeNode* root) {
    for (; root; root = root->right) {
        if (!root->left) continue;
        struct TreeNode* last = root->left;
        while (last->right) last = last->right;
        last->right = root->right;
        root->right = root->left;
        root->left = NULL;
    }
}
