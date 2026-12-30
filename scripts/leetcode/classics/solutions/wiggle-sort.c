void wiggleSort(int* nums, int numsSize) {
    for (int i = 1; i < numsSize; i++) {
        if (i % 2 ? nums[i] < nums[i - 1] : nums[i] > nums[i - 1]) {
            int other = nums[i];
            nums[i] = nums[i - 1];
            nums[i - 1] = other;
        }
    }
}
