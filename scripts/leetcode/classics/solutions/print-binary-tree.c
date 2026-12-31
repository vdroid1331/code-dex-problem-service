static int heightOf(struct TreeNode* node) {
    if (!node) return 0;
    int left = heightOf(node->left), right = heightOf(node->right);
    return 1 + (left > right ? left : right);
}
static void put(char*** table, struct TreeNode* node, int row, int low, int high) {
    if (!node) return;
    int middle = (low + high) / 2;
    table[row][middle] = malloc(8);
    sprintf(table[row][middle], "%d", node->val);
    put(table, node->left, row + 1, low, middle - 1);
    put(table, node->right, row + 1, middle + 1, high);
}
char*** printTree(struct TreeNode* root, int* returnSize, int** returnColumnSizes) {
    int rows = heightOf(root), columns = (1 << rows) - 1;
    char*** table = malloc(rows * sizeof(char**));
    *returnSize = rows;
    *returnColumnSizes = malloc(rows * sizeof(int));
    for (int i = 0; i < rows; i++) {
        (*returnColumnSizes)[i] = columns;
        table[i] = malloc(columns * sizeof(char*));
        for (int j = 0; j < columns; j++) table[i][j] = "";
    }
    put(table, root, 0, 0, columns - 1);
    return table;
}
