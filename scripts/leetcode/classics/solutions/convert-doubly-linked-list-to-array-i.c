int* toArray(struct Node* head, int* returnSize) {
    int* values = malloc(50 * sizeof(int));
    *returnSize = 0;
    for (; head; head = head->next) values[(*returnSize)++] = head->val;
    return values;
}
