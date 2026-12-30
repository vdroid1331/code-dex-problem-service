static int rows[9], cols[9], boxes[9];

static bool fill(char** board, int cell) {
    while (cell < 81 && board[cell / 9][cell % 9] != '.') cell++;
    if (cell == 81) return true;
    int i = cell / 9, j = cell % 9, box = i / 3 * 3 + j / 3;
    for (int digit = 0; digit < 9; digit++) {
        int bit = 1 << digit;
        if ((rows[i] | cols[j] | boxes[box]) & bit) continue;
        rows[i] ^= bit, cols[j] ^= bit, boxes[box] ^= bit;
        board[i][j] = '1' + digit;
        if (fill(board, cell + 1)) return true;
        rows[i] ^= bit, cols[j] ^= bit, boxes[box] ^= bit;
    }
    board[i][j] = '.';
    return false;
}

void solveSudoku(char** board, int boardSize, int* boardColSize) {
    for (int i = 0; i < 9; i++) {
        for (int j = 0; j < 9; j++) {
            if (board[i][j] == '.') continue;
            int bit = 1 << (board[i][j] - '1');
            rows[i] |= bit, cols[j] |= bit, boxes[i / 3 * 3 + j / 3] |= bit;
        }
    }
    fill(board, 0);
}
