function matrixMedian(grid) {
    const all = grid.flat().sort((a, b) => a - b);
    return all[(all.length - 1) / 2];
}
