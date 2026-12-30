class Solution {
    // The node above another one, and whether it is in the tree of `root`
    Node* parentOf(Node* root, Node* node) {
        for (Node* child : root->children) {
            if (child == node) return root;
            if (Node* found = parentOf(child, node)) return found;
        }
        return nullptr;
    }
public:
    Node* moveSubTree(Node* root, Node* p, Node* q) {
        Node *aboveP = parentOf(root, p), *aboveQ = parentOf(root, q);
        if (aboveP == q) return root;
        bool isBelow = parentOf(p, q);
        if (isBelow) aboveQ->children.erase(find(aboveQ->children.begin(), aboveQ->children.end(), q));
        if (aboveP) {
            auto place = find(aboveP->children.begin(), aboveP->children.end(), p);
            if (isBelow) *place = q;
            else aboveP->children.erase(place);
        }
        q->children.push_back(p);
        return aboveP ? root : q;
    }
};
