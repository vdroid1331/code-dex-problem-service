int removeDuplicates(int* nums, int numsSize) {
    int size = 0;
    for (int i = 0; i < numsSize; i++) if (size < 2 || nums[size - 2] != nums[i]) nums[size++] = nums[i];
    return size;
}
