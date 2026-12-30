typedef struct {
    int size;
    int items[20000], counts[20000]; // counts: how often it was in the stack when it came
} FreqStack;

FreqStack* freqStackCreate(void) { return calloc(1, sizeof(FreqStack)); }

void freqStackPush(FreqStack* obj, int val) {
    int count = 1;
    for (int i = 0; i < obj->size; i++) count += obj->items[i] == val;
    obj->items[obj->size] = val;
    obj->counts[obj->size++] = count;
}

int freqStackPop(FreqStack* obj) {
    int best = 0;
    for (int i = 1; i < obj->size; i++) if (obj->counts[i] >= obj->counts[best]) best = i;
    int val = obj->items[best];
    obj->size--;
    memmove(obj->items + best, obj->items + best + 1, (obj->size - best) * sizeof(int));
    memmove(obj->counts + best, obj->counts + best + 1, (obj->size - best) * sizeof(int));
    return val;
}

void freqStackFree(FreqStack* obj) { free(obj); }
