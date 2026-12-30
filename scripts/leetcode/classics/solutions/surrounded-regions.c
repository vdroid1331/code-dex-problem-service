static void keep(char** board, int m, int n, int i, int j) {
    if (i < 0 || j < 0 || i == m || j == n || board[i][j] != 'O') return;
    board[i][j] = '#';
    keep(board, m, n, i + 1, j);
    keep(board, m, n, i - 1, j);
    keep(board, m, n, i, j + 1);
    keep(board, m, n, i, j - 1);
}

void solve(char** board, int boardSize, int* boardColSize) {
    int m = boardSize, n = boardColSize[0];
    for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) if (i == 0 || j == 0 || i == m - 1 || j == n - 1) keep(board, m, n, i, j);
    for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) board[i][j] = board[i][j] == '#' ? 'O' : 'X';
}
