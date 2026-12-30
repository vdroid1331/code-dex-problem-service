static int depth(struct Node* node, int* best) {
    int first = 0, second = 0;
    for (int i = 0; i < node->numChildren; i++) {
        int below = depth(node->children[i], best) + 1;
        if (below > first) second = first, first = below;
        else if (below > second) second = below;
    }
    if (first + second > *best) *best = first + second;
    return first;
}

int diameter(struct Node* root) {
    int best = 0;
    if (root) depth(root, &best);
    return best;
}
