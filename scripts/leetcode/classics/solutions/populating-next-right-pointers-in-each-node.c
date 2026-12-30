struct Node* connect(struct Node* root) {
    for (struct Node* level = root; level && level->left; level = level->left) {
        for (struct Node* node = level; node; node = node->next) {
            node->left->next = node->right;
            node->right->next = node->next ? node->next->left : NULL;
        }
    }
    return root;
}
