static struct Node *first, *last;
static void visit(struct Node* node) {
    if (!node) return;
    visit(node->left);
    if (last) last->right = node;
    else first = node;
    node->left = last;
    last = node;
    visit(node->right);
}
struct Node* treeToDoublyList(struct Node* root) {
    if (!root) return NULL;
    visit(root);
    first->left = last;
    last->right = first;
    return first;
}
