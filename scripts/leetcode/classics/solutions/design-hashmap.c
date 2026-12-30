typedef struct {
    int values[1000001]; // one more than the value, or 0 for none
} MyHashMap;

MyHashMap* myHashMapCreate(void) { return calloc(1, sizeof(MyHashMap)); }
void myHashMapPut(MyHashMap* obj, int key, int value) { obj->values[key] = value + 1; }
int myHashMapGet(MyHashMap* obj, int key) { return obj->values[key] - 1; }
void myHashMapRemove(MyHashMap* obj, int key) { obj->values[key] = 0; }
void myHashMapFree(MyHashMap* obj) { free(obj); }
