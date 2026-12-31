static struct Node* parentOf(struct Node* root, struct Node* node) {
    for (int i = 0; i < root->numChildren; i++) {
        if (root->children[i] == node) return root;
        struct Node* found = parentOf(root->children[i], node);
        if (found) return found;
    }
    return NULL;
}
static void cut(struct Node* parent, struct Node* child, struct Node* other) {
    int count = 0;
    for (int i = 0; i < parent->numChildren; i++) {
        struct Node* node = parent->children[i] == child ? other : parent->children[i];
        if (node) parent->children[count++] = node;
    }
    parent->numChildren = count;
}
struct Node* moveSubTree(struct Node* root, struct Node* p, struct Node* q) {
    struct Node *aboveP = parentOf(root, p), *aboveQ = parentOf(root, q);
    if (aboveP == q) return root;
    bool isBelow = parentOf(p, q);
    if (isBelow) cut(aboveQ, q, NULL);
    if (aboveP) cut(aboveP, p, isBelow ? q : NULL);
    struct Node** children = malloc((q->numChildren + 1) * sizeof(*children));
    for (int i = 0; i < q->numChildren; i++) children[i] = q->children[i];
    children[q->numChildren++] = p;
    q->children = children;
    return aboveP ? root : q;
}
