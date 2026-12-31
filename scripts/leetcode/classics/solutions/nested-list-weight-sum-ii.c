// Each number counts once more for each further level, so the sum of the levels so far is added again and again
int depthSumInverse(struct NestedInteger** nestedList, int nestedListSize) {
    int total = 0, sum = 0;
    while (nestedListSize > 0) {
        int size = 0, count = 0;
        for (int i = 0; i < nestedListSize; i++) size += NestedIntegerGetListSize(nestedList[i]);
        struct NestedInteger** next = malloc((size + 1) * sizeof(*next));
        for (int i = 0; i < nestedListSize; i++) {
            if (NestedIntegerIsInteger(nestedList[i])) sum += NestedIntegerGetInteger(nestedList[i]);
            for (int j = 0; j < NestedIntegerGetListSize(nestedList[i]); j++) next[count++] = NestedIntegerGetList(nestedList[i])[j];
        }
        total += sum;
        nestedList = next;
        nestedListSize = count;
    }
    return total;
}
