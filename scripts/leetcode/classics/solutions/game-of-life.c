void gameOfLife(int** board, int boardSize, int* boardColSize) {
    int m = boardSize, n = boardColSize[0];
    // The second bit is the next state
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            int around = -(board[i][j] & 1);
            for (int a = i - 1; a <= i + 1; a++) for (int b = j - 1; b <= j + 1; b++) if (a >= 0 && b >= 0 && a < m && b < n) around += board[a][b] & 1;
            if (around == 3 || (around == 2 && board[i][j] & 1)) board[i][j] |= 2;
        }
    }
    for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) board[i][j] >>= 1;
}
