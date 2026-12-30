int numberOfCategories(int n, struct CategoryHandler* categoryHandler) {
    int count = 0;
    for (int i = 0; i < n; i++) {
        int j = 0;
        while (!categoryHandlerHaveSameCategory(categoryHandler, i, j)) j++;
        count += i == j;
    }
    return count;
}
