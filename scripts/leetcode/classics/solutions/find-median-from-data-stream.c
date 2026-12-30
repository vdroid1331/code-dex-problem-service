typedef struct {
    int size;
    int items[50000];
} MedianFinder;

MedianFinder* medianFinderCreate(void) { return calloc(1, sizeof(MedianFinder)); }

void medianFinderAddNum(MedianFinder* obj, int num) {
    int i = obj->size++;
    for (; i > 0 && obj->items[i - 1] > num; i--) obj->items[i] = obj->items[i - 1];
    obj->items[i] = num;
}

double medianFinderFindMedian(MedianFinder* obj) {
    return (obj->items[(obj->size - 1) / 2] + obj->items[obj->size / 2]) / 2.0;
}

void medianFinderFree(MedianFinder* obj) { free(obj); }
