typedef struct {
    int size;
    int* sums;
} Solution;

Solution* solutionCreate(int* w, int wSize) {
    Solution* obj = calloc(1, sizeof(*obj));
    obj->size = wSize;
    obj->sums = calloc(wSize, sizeof(int));
    for (int i = 0; i < wSize; i++) obj->sums[i] = w[i] + (i ? obj->sums[i - 1] : 0);
    return obj;
}

int solutionPickIndex(Solution* obj) {
    int picked = rand() % obj->sums[obj->size - 1], i = 0;
    while (obj->sums[i] <= picked) i++;
    return i;
}

void solutionFree(Solution* obj) {
    free(obj->sums);
    free(obj);
}
