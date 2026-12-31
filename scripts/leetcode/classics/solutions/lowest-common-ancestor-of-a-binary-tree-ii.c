static struct TreeNode* find(struct TreeNode* node, struct TreeNode* p, struct TreeNode* q, int* count) {
    if (!node) return NULL;
    struct TreeNode* left = find(node->left, p, q, count);
    struct TreeNode* right = find(node->right, p, q, count);
    if (node == p || node == q) {
        (*count)++;
        return node;
    }
    return left && right ? node : left ? left : right;
}

struct TreeNode* lowestCommonAncestor(struct TreeNode* root, struct TreeNode* p, struct TreeNode* q) {
    int count = 0;
    struct TreeNode* node = find(root, p, q, &count);
    return count == 2 ? node : NULL;
}
