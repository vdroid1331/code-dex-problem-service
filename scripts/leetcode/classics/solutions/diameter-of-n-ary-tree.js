function diameter(root) {
    let best = 0;
    const depth = (node) => {
        let [first, second] = [0, 0];
        for (const child of node.children) {
            const below = depth(child) + 1;
            if (below > first) [first, second] = [below, first];
            else if (below > second) second = below;
        }
        best = Math.max(best, first + second);
        return first;
    };
    if (root) depth(root);
    return best;
}
