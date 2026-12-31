struct TreeNode* getTargetCopy(struct TreeNode* original, struct TreeNode* cloned, struct TreeNode* target) {
    if (!original || original == target) return original ? cloned : NULL;
    struct TreeNode* found = getTargetCopy(original->left, cloned->left, target);
    return found ? found : getTargetCopy(original->right, cloned->right, target);
}
