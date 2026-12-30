function largestBSTSubtree(root) {
    let best = 0;
    // Returns the smallest and largest value and the size, or null if it is no search tree
    const measure = (node) => {
        if (!node) return [Infinity, -Infinity, 0];
        const [left, right] = [measure(node.left), measure(node.right)];
        if (!left || !right || left[1] >= node.val || right[0] <= node.val) return null;
        const size = left[2] + right[2] + 1;
        best = Math.max(best, size);
        return [Math.min(left[0], node.val), Math.max(right[1], node.val), size];
    };
    measure(root);
    return best;
}
