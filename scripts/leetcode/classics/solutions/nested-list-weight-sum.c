static int sum(struct NestedInteger** list, int size, int depth) {
    int total = 0;
    for (int i = 0; i < size; i++) {
        total += NestedIntegerIsInteger(list[i]) ? depth * NestedIntegerGetInteger(list[i])
            : sum(NestedIntegerGetList(list[i]), NestedIntegerGetListSize(list[i]), depth + 1);
    }
    return total;
}

int depthSum(struct NestedInteger** nestedList, int nestedListSize) {
    return sum(nestedList, nestedListSize, 1);
}
