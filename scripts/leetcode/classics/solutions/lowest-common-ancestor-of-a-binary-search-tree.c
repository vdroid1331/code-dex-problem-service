struct TreeNode* lowestCommonAncestor(struct TreeNode* root, struct TreeNode* p, struct TreeNode* q) {
    while ((root->val < p->val && root->val < q->val) || (root->val > p->val && root->val > q->val)) {
        root = root->val < p->val ? root->right : root->left;
    }
    return root;
}
