static bool wins(char** board, char side) {
    for (int i = 0; i < 3; i++) {
        if (board[i][0] == side && board[i][1] == side && board[i][2] == side) return true;
        if (board[0][i] == side && board[1][i] == side && board[2][i] == side) return true;
    }
    return board[1][1] == side && ((board[0][0] == side && board[2][2] == side) || (board[0][2] == side && board[2][0] == side));
}
bool validTicTacToe(char** board, int boardSize) {
    int more = 0;
    for (int i = 0; i < 9; i++) more += (board[i / 3][i % 3] == 'X') - (board[i / 3][i % 3] == 'O');
    return (more == 0 || more == 1) && !(wins(board, 'X') && more == 0) && !(wins(board, 'O') && more == 1);
}
