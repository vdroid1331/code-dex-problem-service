static struct Node* olds[1001];
static struct NodeCopy* news[1001];
static int count = 0;
struct NodeCopy* copyRandomBinaryTree(struct Node* root) {
    if (!root) return NULL;
    for (int i = 0; i < count; i++) if (olds[i] == root) return news[i];
    struct NodeCopy* copy = calloc(1, sizeof(*copy));
    copy->val = root->val;
    olds[count] = root;
    news[count++] = copy;
    copy->left = copyRandomBinaryTree(root->left);
    copy->right = copyRandomBinaryTree(root->right);
    copy->random = copyRandomBinaryTree(root->random);
    return copy;
}
