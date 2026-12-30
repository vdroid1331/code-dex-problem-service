int getIndex(struct ArrayReader* reader) {
    int low = 0, high = arrayReaderLength(reader) - 1;
    while (low < high) {
        int half = (high - low + 1) / 2;
        int found = arrayReaderCompareSub(reader, low, low + half - 1, high - half + 1, high);
        if (found == 0) return low + half;
        if (found > 0) high = low + half - 1;
        else low = high - half + 1;
    }
    return low;
}
