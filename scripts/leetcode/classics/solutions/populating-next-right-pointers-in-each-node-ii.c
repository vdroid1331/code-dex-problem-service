struct Node* connect(struct Node* root) {
    for (struct Node* level = root; level;) {
        struct Node start = {0}, *last = &start;
        for (; level; level = level->next) {
            if (level->left) last = last->next = level->left;
            if (level->right) last = last->next = level->right;
        }
        level = start.next;
    }
    return root;
}
