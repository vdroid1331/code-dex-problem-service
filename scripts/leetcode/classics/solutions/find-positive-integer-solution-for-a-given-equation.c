int** findSolution(struct CustomFunction* customfunction, int z, int* returnSize, int** returnColumnSizes) {
    int** answer = malloc(1000 * sizeof(int*));
    *returnColumnSizes = malloc(1000 * sizeof(int));
    *returnSize = 0;
    for (int x = 1, y = 1000; x <= 1000 && y > 0;) {
        int value = customFunctionF(customfunction, x, y);
        if (value == z) {
            int* pair = malloc(2 * sizeof(int));
            pair[0] = x;
            pair[1] = y;
            (*returnColumnSizes)[*returnSize] = 2;
            answer[(*returnSize)++] = pair;
        }
        if (value < z) x++;
        else y--;
    }
    return answer;
}
