struct TreeNode* lowestCommonAncestor(struct TreeNode* root, struct TreeNode** nodes, int nodesSize) {
    if (!root) return NULL;
    for (int i = 0; i < nodesSize; i++) if (nodes[i] == root) return root;
    struct TreeNode* left = lowestCommonAncestor(root->left, nodes, nodesSize);
    struct TreeNode* right = lowestCommonAncestor(root->right, nodes, nodesSize);
    return left && right ? root : left ? left : right;
}
