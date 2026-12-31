struct TreeNode* encode(struct Node* root) {
    if (!root) return NULL;
    struct TreeNode* node = calloc(1, sizeof(*node));
    node->val = root->val;
    // The first child is on the left, and its siblings follow on the right
    struct TreeNode** place = &node->left;
    for (int i = 0; i < root->numChildren; i++) {
        *place = encode(root->children[i]);
        place = &(*place)->right;
    }
    return node;
}

struct Node* decode(struct TreeNode* data) {
    if (!data) return NULL;
    struct Node* node = malloc(sizeof(*node));
    node->val = data->val;
    node->numChildren = 0;
    for (struct TreeNode* child = data->left; child; child = child->right) node->numChildren++;
    node->children = malloc((node->numChildren + 1) * sizeof(struct Node*));
    int count = 0;
    for (struct TreeNode* child = data->left; child; child = child->right) node->children[count++] = decode(child);
    return node;
}
