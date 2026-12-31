char** removeComments(char** source, int sourceSize, int* returnSize) {
    char** answer = malloc((sourceSize + 1) * sizeof(char*));
    char* now = calloc(sourceSize * 81 + 1, 1);
    int length = 0;
    bool inside = false;
    *returnSize = 0;
    for (int i = 0; i < sourceSize; i++) {
        for (char* c = source[i]; *c; c++) {
            if (inside) {
                if (c[0] == '*' && c[1] == '/') inside = false, c++;
            } else if (c[0] == '/' && c[1] == '*') inside = true, c++;
            else if (c[0] == '/' && c[1] == '/') break;
            else now[length++] = *c;
        }
        if (!inside && length > 0) {
            answer[(*returnSize)++] = strndup(now, length);
            length = 0;
        }
    }
    return answer;
}
