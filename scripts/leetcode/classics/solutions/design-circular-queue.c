typedef struct {
    int room, first, size;
    int* items;
} MyCircularQueue;

MyCircularQueue* myCircularQueueCreate(int k) {
    MyCircularQueue* obj = calloc(1, sizeof(*obj));
    obj->room = k;
    obj->items = calloc(k, sizeof(int));
    return obj;
}

bool myCircularQueueIsEmpty(MyCircularQueue* obj) { return obj->size == 0; }
bool myCircularQueueIsFull(MyCircularQueue* obj) { return obj->size == obj->room; }

bool myCircularQueueEnQueue(MyCircularQueue* obj, int value) {
    if (obj->size == obj->room) return false;
    obj->items[(obj->first + obj->size++) % obj->room] = value;
    return true;
}

bool myCircularQueueDeQueue(MyCircularQueue* obj) {
    if (obj->size == 0) return false;
    obj->first = (obj->first + 1) % obj->room;
    obj->size--;
    return true;
}

int myCircularQueueFront(MyCircularQueue* obj) { return obj->size ? obj->items[obj->first] : -1; }
int myCircularQueueRear(MyCircularQueue* obj) { return obj->size ? obj->items[(obj->first + obj->size - 1) % obj->room] : -1; }

void myCircularQueueFree(MyCircularQueue* obj) {
    free(obj->items);
    free(obj);
}
