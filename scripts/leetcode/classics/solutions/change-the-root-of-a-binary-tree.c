struct Node* flipBinaryTree(struct Node* root, struct Node* leaf) {
    struct Node *node = leaf, *parent = leaf->parent, *before = NULL;
    while (true) {
        // What the node came from is no child of it anymore
        if (before) {
            if (node->left == before) node->left = NULL;
            else node->right = NULL;
        }
        node->parent = before;
        if (node == root) return leaf;
        if (node->left) node->right = node->left;
        node->left = parent;
        before = node;
        node = parent;
        parent = node->parent;
    }
}
