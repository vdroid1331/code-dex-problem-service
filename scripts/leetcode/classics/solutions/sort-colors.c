void sortColors(int* nums, int numsSize) {
    int counts[3] = {0}, at = 0;
    for (int i = 0; i < numsSize; i++) counts[nums[i]]++;
    for (int color = 0; color < 3; color++) while (counts[color]-- > 0) nums[at++] = color;
}
