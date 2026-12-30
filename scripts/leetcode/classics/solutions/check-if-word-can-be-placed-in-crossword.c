bool placeWordInCrossword(char** board, int boardSize, int* boardColSize, char* word) {
    int rows = boardSize, columns = boardColSize[0], size = strlen(word);
    for (int down = 0; down < 2; down++) {
        int lines = down ? columns : rows, length = down ? rows : columns;
        for (int i = 0; i < lines; i++) for (int j = 0; j < length; j++) {
            #define CELL(k) (down ? board[k][i] : board[i][k])
            if (CELL(j) == '#') continue;
            int end = j;
            bool forward = true, backward = true;
            for (; end < length && CELL(end) != '#'; end++) {
                if (end - j >= size || CELL(end) == ' ') continue;
                forward &= CELL(end) == word[end - j];
                backward &= CELL(end) == word[size - 1 - end + j];
            }
            if (end - j == size && (forward || backward)) return true;
            j = end;
        }
    }
    return false;
}
