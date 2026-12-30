int search(struct ArrayReader* reader, int target) {
    int low = 0, high = 20000;
    while (low < high) {
        int middle = (low + high) / 2;
        if (arrayReaderGet(reader, middle) < target) low = middle + 1;
        else high = middle;
    }
    return arrayReaderGet(reader, low) == target ? low : -1;
}
