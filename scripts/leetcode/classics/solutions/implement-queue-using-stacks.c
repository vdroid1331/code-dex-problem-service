typedef struct {
    int first, last;
    int items[100];
} MyQueue;

MyQueue* myQueueCreate(void) { return calloc(1, sizeof(MyQueue)); }
void myQueuePush(MyQueue* obj, int x) { obj->items[obj->last++] = x; }
int myQueuePop(MyQueue* obj) { return obj->items[obj->first++]; }
int myQueuePeek(MyQueue* obj) { return obj->items[obj->first]; }
bool myQueueEmpty(MyQueue* obj) { return obj->first == obj->last; }
void myQueueFree(MyQueue* obj) { free(obj); }
