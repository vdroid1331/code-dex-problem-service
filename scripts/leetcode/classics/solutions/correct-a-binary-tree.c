static struct TreeNode* seen[10001];
static int count = 0;
// From right to left, so that the wrong node comes after the one that it points to
struct TreeNode* correctBinaryTree(struct TreeNode* root) {
    if (!root) return NULL;
    for (int i = 0; i < count; i++) if (root->right && seen[i] == root->right) return NULL;
    seen[count++] = root;
    root->right = correctBinaryTree(root->right);
    root->left = correctBinaryTree(root->left);
    return root;
}
