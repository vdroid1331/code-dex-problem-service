typedef struct {
    int capacity, size, time;
    int *keys, *values, *used, *counts;
} LFUCache;

LFUCache* lFUCacheCreate(int capacity) {
    LFUCache* obj = calloc(1, sizeof(*obj));
    obj->capacity = capacity;
    obj->keys = calloc(capacity, sizeof(int));
    obj->values = calloc(capacity, sizeof(int));
    obj->used = calloc(capacity, sizeof(int));
    obj->counts = calloc(capacity, sizeof(int));
    return obj;
}

static int find(LFUCache* obj, int key) {
    for (int i = 0; i < obj->size; i++) {
        if (obj->keys[i] != key) continue;
        obj->used[i] = ++obj->time;
        obj->counts[i]++;
        return i;
    }
    return -1;
}

int lFUCacheGet(LFUCache* obj, int key) {
    int i = find(obj, key);
    return i < 0 ? -1 : obj->values[i];
}

void lFUCachePut(LFUCache* obj, int key, int value) {
    int i = find(obj, key);
    if (i < 0 && obj->size < obj->capacity) i = obj->size++;
    else if (i < 0) {
        i = 0;
        for (int j = 1; j < obj->size; j++) if (obj->counts[j] < obj->counts[i] || (obj->counts[j] == obj->counts[i] && obj->used[j] < obj->used[i])) i = j;
    } else {
        obj->values[i] = value;
        return;
    }
    obj->keys[i] = key;
    obj->values[i] = value;
    obj->used[i] = ++obj->time;
    obj->counts[i] = 1;
}

void lFUCacheFree(LFUCache* obj) {
    free(obj->keys);
    free(obj->values);
    free(obj->used);
    free(obj->counts);
    free(obj);
}
