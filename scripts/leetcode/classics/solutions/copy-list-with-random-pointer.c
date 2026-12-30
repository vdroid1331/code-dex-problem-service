struct Node* copyRandomList(struct Node* head) {
    // Puts each copy behind its node, and takes them out again at the end
    for (struct Node* node = head; node; node = node->next->next) {
        struct Node* copy = malloc(sizeof(*copy));
        *copy = *node;
        node->next = copy;
    }
    for (struct Node* node = head; node; node = node->next->next) if (node->random) node->next->random = node->random->next;
    struct Node* start = head ? head->next : NULL;
    for (struct Node* node = head; node; node = node->next) {
        struct Node* copy = node->next;
        node->next = copy->next;
        copy->next = node->next ? node->next->next : NULL;
    }
    return start;
}
