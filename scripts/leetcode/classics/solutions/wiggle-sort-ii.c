static int compare(const void* a, const void* b) {
    return *(const int*)a - *(const int*)b;
}

void wiggleSort(int* nums, int numsSize) {
    int* sorted = malloc(numsSize * sizeof(int));
    memcpy(sorted, nums, numsSize * sizeof(int));
    qsort(sorted, numsSize, sizeof(int), compare);
    // The larger half goes to the odd places, both from the largest on
    int next = numsSize - 1;
    for (int i = 1; i < numsSize; i += 2) nums[i] = sorted[next--];
    for (int i = 0; i < numsSize; i += 2) nums[i] = sorted[next--];
    free(sorted);
}
