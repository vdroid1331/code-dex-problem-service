void reorderList(struct ListNode* head) {
    struct ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    struct ListNode *back = NULL, *node = slow->next;
    slow->next = NULL;
    while (node) {
        struct ListNode* next = node->next;
        node->next = back;
        back = node;
        node = next;
    }
    while (back) {
        struct ListNode *next = head->next, *after = back->next;
        head->next = back;
        back->next = next;
        head = next;
        back = after;
    }
}
