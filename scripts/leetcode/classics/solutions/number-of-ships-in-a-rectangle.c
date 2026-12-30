static int count(struct Sea* sea, int left, int low, int right, int high) {
    if (left > right || low > high || !seaHasShips(sea, (int[]){right, high}, (int[]){left, low})) return 0;
    if (left == right && low == high) return 1;
    int x = (left + right) / 2, y = (low + high) / 2;
    return count(sea, left, low, x, y) + count(sea, x + 1, low, right, y) + count(sea, left, y + 1, x, high) + count(sea, x + 1, y + 1, right, high);
}
int countShips(struct Sea* sea, int* topRight, int topRightSize, int* bottomLeft, int bottomLeftSize) {
    return count(sea, bottomLeft[0], bottomLeft[1], topRight[0], topRight[1]);
}
