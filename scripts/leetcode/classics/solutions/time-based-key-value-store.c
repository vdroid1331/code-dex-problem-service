typedef struct {
    int size;
    char *keys[20000], *values[20000];
    int times[20000];
} TimeMap;

TimeMap* timeMapCreate(void) { return calloc(1, sizeof(TimeMap)); }

void timeMapSet(TimeMap* obj, char* key, char* value, int timestamp) {
    obj->keys[obj->size] = strdup(key);
    obj->values[obj->size] = strdup(value);
    obj->times[obj->size++] = timestamp;
}

char* timeMapGet(TimeMap* obj, char* key, int timestamp) {
    for (int i = obj->size - 1; i >= 0; i--) if (obj->times[i] <= timestamp && strcmp(obj->keys[i], key) == 0) return obj->values[i];
    return "";
}

void timeMapFree(TimeMap* obj) {
    for (int i = 0; i < obj->size; i++) {
        free(obj->keys[i]);
        free(obj->values[i]);
    }
    free(obj);
}
