class Solution {
    private Node parentOf(Node root, Node node) {
        for (Node child : root.children) {
            if (child == node) return root;
            Node found = parentOf(child, node);
            if (found != null) return found;
        }
        return null;
    }
    public Node moveSubTree(Node root, Node p, Node q) {
        Node aboveP = parentOf(root, p), aboveQ = parentOf(root, q);
        if (aboveP == q) return root;
        boolean isBelow = parentOf(p, q) != null;
        if (isBelow) aboveQ.children.remove(q);
        if (aboveP != null) {
            int place = aboveP.children.indexOf(p);
            if (isBelow) aboveP.children.set(place, q);
            else aboveP.children.remove(place);
        }
        q.children.add(p);
        return aboveP == null ? q : root;
    }
}
