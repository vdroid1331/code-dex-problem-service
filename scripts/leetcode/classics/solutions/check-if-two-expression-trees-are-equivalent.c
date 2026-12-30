static void count(struct Node* node, int* counts, int by) {
    if (!node) return;
    if (node->val != '+') counts[node->val - 'a'] += by;
    count(node->left, counts, by);
    count(node->right, counts, by);
}
bool checkEquivalence(struct Node* root1, struct Node* root2) {
    int counts[26] = {0};
    count(root1, counts, 1);
    count(root2, counts, -1);
    for (int i = 0; i < 26; i++) if (counts[i]) return false;
    return true;
}
