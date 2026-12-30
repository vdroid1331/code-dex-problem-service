struct Node* cloneTree(struct Node* root) {
    if (!root) return NULL;
    struct Node* copy = malloc(sizeof(*copy));
    copy->val = root->val;
    copy->numChildren = root->numChildren;
    copy->children = malloc((root->numChildren + 1) * sizeof(struct Node*));
    for (int i = 0; i < root->numChildren; i++) copy->children[i] = cloneTree(root->children[i]);
    return copy;
}
