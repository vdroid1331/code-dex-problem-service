static void turn(char* s, int from, int to) {
    for (; from < to; from++, to--) {
        char kept = s[from];
        s[from] = s[to];
        s[to] = kept;
    }
}

void reverseWords(char* s, int sSize) {
    turn(s, 0, sSize - 1);
    for (int start = 0, i = 0; i <= sSize; i++) {
        if (i < sSize && s[i] != ' ') continue;
        turn(s, start, i - 1);
        start = i + 1;
    }
}
