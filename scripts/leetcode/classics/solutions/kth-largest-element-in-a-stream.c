typedef struct {
    int k, size;
    int* largest;
} KthLargest;

int kthLargestAdd(KthLargest* obj, int val) {
    int i = obj->size;
    if (i == obj->k && obj->largest[i - 1] >= val) return obj->largest[i - 1];
    if (i == obj->k) i--;
    else obj->size++;
    for (; i > 0 && obj->largest[i - 1] < val; i--) obj->largest[i] = obj->largest[i - 1];
    obj->largest[i] = val;
    return obj->largest[obj->size - 1];
}

KthLargest* kthLargestCreate(int k, int* nums, int numsSize) {
    KthLargest* obj = calloc(1, sizeof(*obj));
    obj->k = k;
    obj->largest = calloc(k, sizeof(int));
    for (int i = 0; i < numsSize; i++) kthLargestAdd(obj, nums[i]);
    return obj;
}

void kthLargestFree(KthLargest* obj) {
    free(obj->largest);
    free(obj);
}
