struct Node* inorderSuccessor(struct Node* node) {
    if (node->right) {
        node = node->right;
        while (node->left) node = node->left;
        return node;
    }
    while (node->parent && node->parent->right == node) node = node->parent;
    return node->parent;
}
