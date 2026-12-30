int findInMountainArray(int target, struct MountainArray* mountainArr) {
    int size = length(mountainArr), low = 0, high = size - 1;
    while (low < high) {
        int middle = (low + high) / 2;
        if (get(mountainArr, middle) < get(mountainArr, middle + 1)) low = middle + 1;
        else high = middle;
    }
    int top = low;
    for (int side = 1; side >= -1; side -= 2) {
        low = side > 0 ? 0 : top;
        high = side > 0 ? top : size - 1;
        while (low < high) {
            int middle = (low + high) / 2;
            if (side * get(mountainArr, middle) < side * target) low = middle + 1;
            else high = middle;
        }
        if (get(mountainArr, low) == target) return low;
    }
    return -1;
}
