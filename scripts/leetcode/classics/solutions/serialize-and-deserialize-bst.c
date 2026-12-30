static void put(struct TreeNode* node, char** end) {
    if (!node) return;
    *end += sprintf(*end, "%d ", node->val);
    put(node->left, end);
    put(node->right, end);
}
char* serialize(struct TreeNode* root) {
    char* text = calloc(120001, 1);
    char* end = text;
    put(root, &end);
    return text;
}
static struct TreeNode* build(char** data, int high) {
    char* rest;
    int value = strtol(*data, &rest, 10);
    if (rest == *data || value > high) return NULL;
    *data = rest;
    struct TreeNode* node = malloc(sizeof(*node));
    node->val = value;
    node->left = build(data, value);
    node->right = build(data, high);
    return node;
}
struct TreeNode* deserialize(char* data) { return build(&data, 100000); }
