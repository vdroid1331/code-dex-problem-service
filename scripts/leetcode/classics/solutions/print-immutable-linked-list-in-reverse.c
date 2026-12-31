void printLinkedListInReverse(struct ImmutableListNode* head) {
    if (!head) return;
    printLinkedListInReverse(getNext(head));
    printValue(head);
}
