static void collect(struct TreeNode* node, int k, int* found, int* size) {
    if (!node || k < 0) return;
    if (k == 0) found[(*size)++] = node->val;
    collect(node->left, k - 1, found, size);
    collect(node->right, k - 1, found, size);
}

// Returns how far the target is below this node, or -1
static int search(struct TreeNode* node, struct TreeNode* target, int k, int* found, int* size) {
    if (!node) return -1;
    if (node == target) {
        collect(node, k, found, size);
        return 0;
    }
    for (int side = 0; side < 2; side++) {
        int depth = search(side ? node->right : node->left, target, k, found, size);
        if (depth < 0) continue;
        if (depth + 1 == k) found[(*size)++] = node->val;
        else collect(side ? node->left : node->right, k - depth - 2, found, size);
        return depth + 1;
    }
    return -1;
}

int* distanceK(struct TreeNode* root, struct TreeNode* target, int k, int* returnSize) {
    int* found = malloc(501 * sizeof(int));
    *returnSize = 0;
    search(root, target, k, found, returnSize);
    return found;
}
