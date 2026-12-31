int findPattern(struct InfiniteStream* infiniteStream, int* pattern, int patternSize) {
    int* back = calloc(patternSize, sizeof(int));
    for (int i = 1, same = 0; i < patternSize; i++) {
        while (same > 0 && pattern[i] != pattern[same]) same = back[same - 1];
        if (pattern[i] == pattern[same]) same++;
        back[i] = same;
    }
    for (int i = 0, same = 0;; i++) {
        int bit = infiniteStreamNext(infiniteStream);
        while (same > 0 && bit != pattern[same]) same = back[same - 1];
        if (bit == pattern[same]) same++;
        if (same == patternSize) return i - same + 1;
    }
}
