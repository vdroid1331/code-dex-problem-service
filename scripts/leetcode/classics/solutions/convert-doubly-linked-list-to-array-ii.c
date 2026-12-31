int* toArray(struct Node* node, int* returnSize) {
    int* values = malloc(500 * sizeof(int));
    while (node->prev) node = node->prev;
    *returnSize = 0;
    for (; node; node = node->next) values[(*returnSize)++] = node->val;
    return values;
}
