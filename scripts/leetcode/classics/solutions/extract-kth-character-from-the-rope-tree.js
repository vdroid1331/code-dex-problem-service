function getKthCharacter(root, k) {
    const read = (node) => (!node ? "" : node.len === 0 ? node.val : read(node.left) + read(node.right));
    return read(root)[k - 1];
}
