int compress(char* chars, int charsSize) {
    int size = 0;
    for (int i = 0, end; i < charsSize; i = end) {
        for (end = i; end < charsSize && chars[end] == chars[i];) end++;
        chars[size++] = chars[i];
        char digits[12];
        sprintf(digits, "%d", end - i);
        if (end - i > 1) for (char* digit = digits; *digit; digit++) chars[size++] = *digit;
    }
    return size;
}
