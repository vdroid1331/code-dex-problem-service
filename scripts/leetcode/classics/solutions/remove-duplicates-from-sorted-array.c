int removeDuplicates(int* nums, int numsSize) {
    int size = 0;
    for (int i = 0; i < numsSize; i++) if (size < 1 || nums[size - 1] != nums[i]) nums[size++] = nums[i];
    return size;
}
