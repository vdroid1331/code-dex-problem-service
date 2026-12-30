void nextPermutation(int* nums, int numsSize) {
    int i = numsSize - 2;
    while (i >= 0 && nums[i] >= nums[i + 1]) i--;
    for (int a = i + 1, b = numsSize - 1; a < b; a++, b--) {
        int kept = nums[a];
        nums[a] = nums[b];
        nums[b] = kept;
    }
    if (i < 0) return;
    int j = i + 1;
    while (nums[j] <= nums[i]) j++;
    int kept = nums[i];
    nums[i] = nums[j];
    nums[j] = kept;
}
