struct NestedIterator {
    int values[100000];
    int size, at;
};
static void collect(struct NestedIterator* iter, struct NestedInteger** list, int size) {
    for (int i = 0; i < size; i++) {
        if (NestedIntegerIsInteger(list[i])) iter->values[iter->size++] = NestedIntegerGetInteger(list[i]);
        else collect(iter, NestedIntegerGetList(list[i]), NestedIntegerGetListSize(list[i]));
    }
}
struct NestedIterator* nestedIterCreate(struct NestedInteger** nestedList, int nestedListSize) {
    struct NestedIterator* iter = calloc(1, sizeof(*iter));
    collect(iter, nestedList, nestedListSize);
    return iter;
}
int nestedIterNext(struct NestedIterator* iter) { return iter->values[iter->at++]; }
bool nestedIterHasNext(struct NestedIterator* iter) { return iter->at < iter->size; }
