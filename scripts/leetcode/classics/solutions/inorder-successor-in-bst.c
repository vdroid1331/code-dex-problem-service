struct TreeNode* inorderSuccessor(struct TreeNode* root, struct TreeNode* p) {
    struct TreeNode* found = NULL;
    while (root) {
        if (root->val > p->val) {
            found = root;
            root = root->left;
        } else {
            root = root->right;
        }
    }
    return found;
}
