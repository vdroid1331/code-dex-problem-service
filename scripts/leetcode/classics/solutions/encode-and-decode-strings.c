char* encode(char** strs, int strsSize) {
    size_t room = 1;
    for (int i = 0; i < strsSize; i++) room += strlen(strs[i]) + 12;
    char *text = calloc(room, 1), *at = text;
    for (int i = 0; i < strsSize; i++) at += sprintf(at, "%zu#%s", strlen(strs[i]), strs[i]);
    return text;
}

char** decode(char* s, int* returnSize) {
    char** strs = malloc(200 * sizeof(char*));
    *returnSize = 0;
    while (*s) {
        int size = strtol(s, &s, 10);
        strs[(*returnSize)++] = strndup(s + 1, size);
        s += size + 1;
    }
    return strs;
}
