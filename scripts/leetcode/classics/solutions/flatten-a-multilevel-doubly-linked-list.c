struct Node* flatten(struct Node* head) {
    for (struct Node* node = head; node; node = node->next) {
        if (!node->child) continue;
        struct Node* last = node->child;
        while (last->next) last = last->next;
        last->next = node->next;
        if (node->next) node->next->prev = last;
        node->next = node->child;
        node->child->prev = node;
        node->child = NULL;
    }
    return head;
}
