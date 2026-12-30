typedef struct {
    int size;
    int items[20000];
} RandomizedSet;

RandomizedSet* randomizedSetCreate(void) { return calloc(1, sizeof(RandomizedSet)); }

static int find(RandomizedSet* obj, int val) {
    for (int i = 0; i < obj->size; i++) if (obj->items[i] == val) return i;
    return -1;
}

bool randomizedSetInsert(RandomizedSet* obj, int val) {
    if (find(obj, val) >= 0) return false;
    obj->items[obj->size++] = val;
    return true;
}

bool randomizedSetRemove(RandomizedSet* obj, int val) {
    int i = find(obj, val);
    if (i < 0) return false;
    obj->items[i] = obj->items[--obj->size];
    return true;
}

int randomizedSetGetRandom(RandomizedSet* obj) { return obj->items[rand() % obj->size]; }
void randomizedSetFree(RandomizedSet* obj) { free(obj); }
