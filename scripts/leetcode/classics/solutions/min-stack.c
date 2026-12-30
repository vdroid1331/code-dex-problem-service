typedef struct {
    int size;
    int items[30000], least[30000];
} MinStack;

MinStack* minStackCreate(void) { return calloc(1, sizeof(MinStack)); }

void minStackPush(MinStack* obj, int val) {
    int i = obj->size++;
    obj->items[i] = val;
    obj->least[i] = i > 0 && obj->least[i - 1] < val ? obj->least[i - 1] : val;
}

void minStackPop(MinStack* obj) { obj->size--; }
int minStackTop(MinStack* obj) { return obj->items[obj->size - 1]; }
int minStackGetMin(MinStack* obj) { return obj->least[obj->size - 1]; }
void minStackFree(MinStack* obj) { free(obj); }
