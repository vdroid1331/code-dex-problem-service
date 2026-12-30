void wallsAndGates(int** rooms, int roomsSize, int* roomsColSize) {
    int m = roomsSize, n = roomsColSize[0], last = 0;
    int* cells = malloc(m * n * sizeof(int));
    for (int i = 0; i < m * n; i++) if (rooms[i / n][i % n] == 0) cells[last++] = i;
    int moves[4][2] = {{0, 1}, {0, -1}, {1, 0}, {-1, 0}};
    for (int first = 0; first < last; first++) {
        int i = cells[first] / n, j = cells[first] % n;
        for (int k = 0; k < 4; k++) {
            int a = i + moves[k][0], b = j + moves[k][1];
            if (a < 0 || b < 0 || a == m || b == n || rooms[a][b] != 2147483647) continue;
            rooms[a][b] = rooms[i][j] + 1;
            cells[last++] = a * n + b;
        }
    }
}
