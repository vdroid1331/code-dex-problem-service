typedef struct {
    int size;
    struct TreeNode* path[100000];
} BSTIterator;

static void push(BSTIterator* obj, struct TreeNode* node) {
    for (; node; node = node->left) obj->path[obj->size++] = node;
}

BSTIterator* bSTIteratorCreate(struct TreeNode* root) {
    BSTIterator* obj = calloc(1, sizeof(*obj));
    push(obj, root);
    return obj;
}

int bSTIteratorNext(BSTIterator* obj) {
    struct TreeNode* node = obj->path[--obj->size];
    push(obj, node->right);
    return node->val;
}

bool bSTIteratorHasNext(BSTIterator* obj) { return obj->size > 0; }
void bSTIteratorFree(BSTIterator* obj) { free(obj); }
