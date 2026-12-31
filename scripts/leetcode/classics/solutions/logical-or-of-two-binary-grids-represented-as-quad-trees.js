function intersect(a, b) {
    if (a.isLeaf) return a.val ? a : b;
    if (b.isLeaf) return b.val ? b : a;
    const parts = ["topLeft", "topRight", "bottomLeft", "bottomRight"].map((side) => intersect(a[side], b[side]));
    if (parts.every((part) => part.isLeaf && part.val === parts[0].val)) return new _Node(parts[0].val, true);
    return new _Node(false, false, ...parts);
}
