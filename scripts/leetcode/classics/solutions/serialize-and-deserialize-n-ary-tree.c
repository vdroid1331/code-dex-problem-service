static void add(FILE* out, struct Node* node) {
    fprintf(out, "%d %d ", node->val, node->numChildren);
    for (int i = 0; i < node->numChildren; i++) add(out, node->children[i]);
}

char* serialize(struct Node* root) {
    char* text = NULL;
    size_t length = 0;
    FILE* out = open_memstream(&text, &length);
    if (root) add(out, root);
    fclose(out);
    return text;
}

static struct Node* take(char** rest) {
    struct Node* node = malloc(sizeof(*node));
    node->val = strtol(*rest, rest, 10);
    node->numChildren = strtol(*rest, rest, 10);
    node->children = malloc((node->numChildren + 1) * sizeof(struct Node*));
    for (int i = 0; i < node->numChildren; i++) node->children[i] = take(rest);
    return node;
}

struct Node* deserialize(char* data) {
    return *data ? take(&data) : NULL;
}
