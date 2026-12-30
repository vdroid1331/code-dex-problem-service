function cloneTree(root) {
    return root ? new _Node(root.val, root.children.map(cloneTree)) : null;
}
