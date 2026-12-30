int leftMostColumnWithOne(struct BinaryMatrix* binaryMatrix) {
    int* size = binaryMatrixDimensions(binaryMatrix);
    int row = 0, col = size[1] - 1;
    while (row < size[0] && col >= 0) {
        if (binaryMatrixGet(binaryMatrix, row, col)) col--;
        else row++;
    }
    return col == size[1] - 1 ? -1 : col + 1;
}
