int countBlocks(struct BigArray* nums) {
    int count = 0;
    long long size = bigArraySize(nums);
    for (long long start = 0; start < size; count++) {
        int value = bigArrayAt(nums, start);
        long long low = start, high = size;
        while (high - low > 1) {
            long long middle = (low + high) / 2;
            if (bigArrayAt(nums, middle) == value) low = middle;
            else high = middle;
        }
        start = high;
    }
    return count;
}
