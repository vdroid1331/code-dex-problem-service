typedef struct {
    int *places, *values;
    int size;
} SparseVector;
SparseVector* sparseVectorCreate(int* nums, int numsSize) {
    SparseVector* obj = malloc(sizeof(SparseVector));
    obj->places = malloc(numsSize * sizeof(int));
    obj->values = malloc(numsSize * sizeof(int));
    obj->size = 0;
    for (int i = 0; i < numsSize; i++) if (nums[i]) {
        obj->places[obj->size] = i;
        obj->values[obj->size++] = nums[i];
    }
    return obj;
}
int sparseVectorDotProduct(SparseVector* obj, SparseVector* vec) {
    int sum = 0;
    for (int i = 0, j = 0; i < obj->size && j < vec->size;) {
        if (obj->places[i] < vec->places[j]) i++;
        else if (obj->places[i] > vec->places[j]) j++;
        else sum += obj->values[i++] * vec->values[j++];
    }
    return sum;
}
