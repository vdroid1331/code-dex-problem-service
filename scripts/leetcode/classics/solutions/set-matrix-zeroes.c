void setZeroes(int** matrix, int matrixSize, int* matrixColSize) {
    int n = matrixColSize[0];
    bool *rows = calloc(matrixSize, 1), *cols = calloc(n, 1);
    for (int i = 0; i < matrixSize; i++) for (int j = 0; j < n; j++) if (matrix[i][j] == 0) rows[i] = cols[j] = true;
    for (int i = 0; i < matrixSize; i++) for (int j = 0; j < n; j++) if (rows[i] || cols[j]) matrix[i][j] = 0;
}
