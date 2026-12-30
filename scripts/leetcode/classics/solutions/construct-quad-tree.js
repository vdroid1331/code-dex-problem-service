function construct(grid) {
    const build = (top, left, size) => {
        if (size === 1) return new _Node(grid[top][left] === 1, true);
        const half = size / 2;
        const parts = [build(top, left, half), build(top, left + half, half), build(top + half, left, half), build(top + half, left + half, half)];
        if (parts.every((part) => part.isLeaf && part.val === parts[0].val)) return parts[0];
        return new _Node(true, false, ...parts);
    };
    return build(0, 0, grid.length);
}
