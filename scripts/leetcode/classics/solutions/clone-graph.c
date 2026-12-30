static struct Node* copies[101];

struct Node* cloneGraph(struct Node* node) {
    if (!node || copies[node->val]) return node ? copies[node->val] : NULL;
    struct Node* copy = copies[node->val] = malloc(sizeof(*copy));
    copy->val = node->val;
    copy->numNeighbors = node->numNeighbors;
    copy->neighbors = malloc((node->numNeighbors + 1) * sizeof(struct Node*));
    for (int i = 0; i < node->numNeighbors; i++) copy->neighbors[i] = cloneGraph(node->neighbors[i]);
    return copy;
}
