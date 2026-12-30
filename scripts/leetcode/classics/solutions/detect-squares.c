typedef struct {
    int points[1001][1001];
} DetectSquares;

DetectSquares* detectSquaresCreate(void) { return calloc(1, sizeof(DetectSquares)); }
void detectSquaresAdd(DetectSquares* obj, int* point, int pointSize) { obj->points[point[0]][point[1]]++; }

int detectSquaresCount(DetectSquares* obj, int* point, int pointSize) {
    int x = point[0], y = point[1], total = 0;
    for (int a = 0; a <= 1000; a++) {
        if (a == x || !obj->points[a][y]) continue;
        for (int side = -1; side <= 1; side += 2) {
            int b = y + side * abs(a - x);
            if (b >= 0 && b <= 1000) total += obj->points[a][y] * obj->points[a][b] * obj->points[x][b];
        }
    }
    return total;
}

void detectSquaresFree(DetectSquares* obj) { free(obj); }
