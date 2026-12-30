struct Node* intersect(struct Node* a, struct Node* b) {
    if (a->isLeaf) return a->val ? a : b;
    if (b->isLeaf) return b->val ? b : a;
    struct Node* node = calloc(1, sizeof(*node));
    node->topLeft = intersect(a->topLeft, b->topLeft);
    node->topRight = intersect(a->topRight, b->topRight);
    node->bottomLeft = intersect(a->bottomLeft, b->bottomLeft);
    node->bottomRight = intersect(a->bottomRight, b->bottomRight);
    struct Node* parts[] = {node->topLeft, node->topRight, node->bottomLeft, node->bottomRight};
    for (int i = 0; i < 4; i++) if (!parts[i]->isLeaf || parts[i]->val != parts[0]->val) return node;
    return parts[0];
}
