function serialize(root) {
    const values = [];
    const visit = (node) => {
        if (!node) return;
        values.push(node.val);
        visit(node.left);
        visit(node.right);
    };
    visit(root);
    return values.join(" ");
}
function deserialize(data) {
    const values = data ? data.split(" ").map(Number) : [];
    let at = 0;
    const build = (high) => {
        if (at === values.length || values[at] > high) return null;
        const node = new TreeNode(values[at++]);
        node.left = build(node.val);
        node.right = build(high);
        return node;
    };
    return build(Infinity);
}
