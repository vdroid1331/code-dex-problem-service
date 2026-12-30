typedef struct {
    bool gone[2001];
} SmallestInfiniteSet;

SmallestInfiniteSet* smallestInfiniteSetCreate(void) { return calloc(1, sizeof(SmallestInfiniteSet)); }

int smallestInfiniteSetPopSmallest(SmallestInfiniteSet* obj) {
    int smallest = 1;
    while (obj->gone[smallest]) smallest++;
    obj->gone[smallest] = true;
    return smallest;
}

void smallestInfiniteSetAddBack(SmallestInfiniteSet* obj, int num) { obj->gone[num] = false; }
void smallestInfiniteSetFree(SmallestInfiniteSet* obj) { free(obj); }
