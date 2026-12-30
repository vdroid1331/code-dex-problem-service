function wallsAndGates(rooms) {
    const cells = [];
    rooms.forEach((row, i) => row.forEach((room, j) => room === 0 && cells.push([i, j])));
    for (const [i, j] of cells) {
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
            if (rooms[a]?.[b] !== 2147483647) continue;
            rooms[a][b] = rooms[i][j] + 1;
            cells.push([a, b]);
        }
    }
}
