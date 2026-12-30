static void write(struct TreeNode* node, char** at) {
    if (!node) {
        *at += sprintf(*at, "# ");
        return;
    }
    *at += sprintf(*at, "%d ", node->val);
    write(node->left, at);
    write(node->right, at);
}

char* serialize(struct TreeNode* root) {
    char *text = malloc(200000), *at = text;
    write(root, &at);
    return text;
}

static struct TreeNode* read_node(char** at) {
    if (**at == '#') {
        *at += 2;
        return NULL;
    }
    struct TreeNode* node = malloc(sizeof(*node));
    node->val = strtol(*at, at, 10);
    ++*at;
    node->left = read_node(at);
    node->right = read_node(at);
    return node;
}

struct TreeNode* deserialize(char* data) { return read_node(&data); }
