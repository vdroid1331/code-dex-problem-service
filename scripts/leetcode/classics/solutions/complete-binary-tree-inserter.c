typedef struct {
    struct TreeNode* nodes[3000];
    int size;
} CBTInserter;
CBTInserter* cBTInserterCreate(struct TreeNode* root) {
    CBTInserter* obj = calloc(1, sizeof(CBTInserter));
    obj->nodes[obj->size++] = root;
    for (int i = 0; i < obj->size; i++) {
        if (obj->nodes[i]->left) obj->nodes[obj->size++] = obj->nodes[i]->left;
        if (obj->nodes[i]->right) obj->nodes[obj->size++] = obj->nodes[i]->right;
    }
    return obj;
}
int cBTInserterInsert(CBTInserter* obj, int val) {
    struct TreeNode* parent = obj->nodes[(obj->size - 1) / 2];
    struct TreeNode* node = calloc(1, sizeof(*node));
    node->val = val;
    if (parent->left) parent->right = node;
    else parent->left = node;
    obj->nodes[obj->size++] = node;
    return parent->val;
}
struct TreeNode* cBTInserterGet_root(CBTInserter* obj) { return obj->nodes[0]; }
void cBTInserterFree(CBTInserter* obj) { free(obj); }
