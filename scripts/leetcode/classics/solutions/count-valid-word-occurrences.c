static int compare(const void* a, const void* b) { return strcmp(*(char**)a, *(char**)b); }
int* countWordOccurrences(char** chunks, int chunksSize, char** queries, int queriesSize, int* returnSize) {
    size_t total = 0;
    for (int i = 0; i < chunksSize; i++) total += strlen(chunks[i]);
    char* s = malloc(total + 1);
    char* end = s;
    *end = 0;
    for (int i = 0; i < chunksSize; i++) end = stpcpy(end, chunks[i]);
    for (size_t i = 0; i < total; i++) if (s[i] == '-' && !(i > 0 && islower(s[i - 1]) && islower(s[i + 1]))) s[i] = ' ';
    char** words = malloc((total + 1) * sizeof(char*));
    int count = 0;
    for (char* word = strtok(s, " "); word; word = strtok(NULL, " ")) words[count++] = word;
    qsort(words, count, sizeof(char*), compare);
    int* answer = malloc(queriesSize * sizeof(int));
    *returnSize = queriesSize;
    for (int i = 0; i < queriesSize; i++) {
        int bounds[2];
        // The first word that isn't smaller, and the first that is larger
        for (int side = 0; side < 2; side++) {
            int low = 0, high = count;
            while (low < high) {
                int middle = (low + high) / 2;
                if (strcmp(words[middle], queries[i]) < side) low = middle + 1;
                else high = middle;
            }
            bounds[side] = low;
        }
        answer[i] = bounds[1] - bounds[0];
    }
    return answer;
}
