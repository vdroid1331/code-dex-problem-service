int** levelOrder(struct Node* root, int* returnSize, int** returnColumnSizes) {
    int** levels = malloc(10001 * sizeof(int*));
    *returnColumnSizes = malloc(10001 * sizeof(int));
    *returnSize = 0;
    struct Node** nodes = malloc(20001 * sizeof(*nodes));
    int start = 0, end = 0;
    if (root) nodes[end++] = root;
    while (start < end) {
        int size = end - start;
        int* level = malloc(size * sizeof(int));
        for (int i = 0; i < size; i++) {
            struct Node* node = nodes[start++];
            level[i] = node->val;
            for (int j = 0; j < node->numChildren; j++) nodes[end++] = node->children[j];
        }
        (*returnColumnSizes)[*returnSize] = size;
        levels[(*returnSize)++] = level;
    }
    return levels;
}
