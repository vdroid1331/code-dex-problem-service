int lengthLongestPath(char* input) {
    int* lengths = calloc(strlen(input) + 2, sizeof(int));
    int best = 0;
    for (char* line = strtok(input, "\n"); line; line = strtok(NULL, "\n")) {
        int depth = strspn(line, "\t"), length = strlen(line + depth);
        lengths[depth + 1] = lengths[depth] + length + 1;
        if (strchr(line, '.') && lengths[depth + 1] - 1 > best) best = lengths[depth + 1] - 1;
    }
    return best;
}
