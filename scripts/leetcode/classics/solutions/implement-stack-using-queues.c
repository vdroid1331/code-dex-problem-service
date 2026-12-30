typedef struct {
    int size;
    int items[100];
} MyStack;

MyStack* myStackCreate(void) { return calloc(1, sizeof(MyStack)); }
void myStackPush(MyStack* obj, int x) { obj->items[obj->size++] = x; }
int myStackPop(MyStack* obj) { return obj->items[--obj->size]; }
int myStackTop(MyStack* obj) { return obj->items[obj->size - 1]; }
bool myStackEmpty(MyStack* obj) { return obj->size == 0; }
void myStackFree(MyStack* obj) { free(obj); }
