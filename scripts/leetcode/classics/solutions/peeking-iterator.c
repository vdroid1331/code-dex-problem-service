typedef struct {
    struct Iterator iter;
    bool waits;
    int value;
} PeekingIterator;

PeekingIterator* peekingIteratorCreate(struct Iterator* iter) {
    PeekingIterator* obj = calloc(1, sizeof(PeekingIterator));
    obj->iter = *iter;
    return obj;
}

int peekingIteratorPeek(PeekingIterator* obj) {
    if (!obj->waits) obj->value = iteratorNext(&obj->iter);
    obj->waits = true;
    return obj->value;
}

int peekingIteratorNext(PeekingIterator* obj) {
    int value = peekingIteratorPeek(obj);
    obj->waits = false;
    return value;
}

bool peekingIteratorHasNext(PeekingIterator* obj) { return obj->waits || iteratorHasNext(&obj->iter); }

void peekingIteratorFree(PeekingIterator* obj) { free(obj); }
