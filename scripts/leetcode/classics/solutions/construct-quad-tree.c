static struct Node* build(int** grid, int top, int left, int size) {
    struct Node* node = calloc(1, sizeof(*node));
    node->val = grid[top][left];
    node->isLeaf = true;
    for (int i = top; i < top + size; i++) for (int j = left; j < left + size; j++) if (grid[i][j] != grid[top][left]) node->isLeaf = false;
    if (node->isLeaf) return node;
    int half = size / 2;
    node->topLeft = build(grid, top, left, half);
    node->topRight = build(grid, top, left + half, half);
    node->bottomLeft = build(grid, top + half, left, half);
    node->bottomRight = build(grid, top + half, left + half, half);
    return node;
}

struct Node* construct(int** grid, int gridSize, int* gridColSize) { return build(grid, 0, 0, gridSize); }
