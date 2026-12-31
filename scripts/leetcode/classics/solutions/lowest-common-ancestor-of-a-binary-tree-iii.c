struct Node* lowestCommonAncestor(struct Node* p, struct Node* q) {
    // Both walk up from one node and then from the other, so they meet after the same number of steps
    struct Node *a = p, *b = q;
    while (a != b) {
        a = a ? a->parent : q;
        b = b ? b->parent : p;
    }
    return a;
}
