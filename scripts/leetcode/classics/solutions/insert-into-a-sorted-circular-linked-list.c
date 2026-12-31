struct Node* insert(struct Node* head, int insertVal) {
    struct Node* node = malloc(sizeof(*node));
    node->val = insertVal;
    node->next = node;
    if (!head) return node;
    struct Node* before = head;
    while (before->next != head) {
        int a = before->val, b = before->next->val;
        if (a <= b ? a <= insertVal && insertVal <= b : insertVal >= a || insertVal <= b) break;
        before = before->next;
    }
    node->next = before->next;
    before->next = node;
    return head;
}
