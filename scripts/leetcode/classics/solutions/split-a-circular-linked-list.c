struct ListNode** splitCircularLinkedList(struct ListNode* list, int* returnSize) {
    struct ListNode *slow = list, *fast = list;
    while (fast->next != list && fast->next->next != list) {
        slow = slow->next;
        fast = fast->next->next;
    }
    if (fast->next != list) fast = fast->next;
    struct ListNode** answer = malloc(2 * sizeof(*answer));
    answer[0] = list;
    answer[1] = slow->next;
    fast->next = slow->next;
    slow->next = list;
    *returnSize = 2;
    return answer;
}
