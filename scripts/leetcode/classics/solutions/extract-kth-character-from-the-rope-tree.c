static int lengthOf(struct RopeTreeNode* node) { return !node ? 0 : node->len ? node->len : (int)strlen(node->val); }
char getKthCharacter(struct RopeTreeNode* root, int k) {
    while (root->len) {
        int left = lengthOf(root->left);
        if (k > left) {
            k -= left;
            root = root->right;
        } else root = root->left;
    }
    return root->val[k - 1];
}
