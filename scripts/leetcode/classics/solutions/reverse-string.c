void reverseString(char* s, int sSize) {
    for (int a = 0, b = sSize - 1; a < b; a++, b--) {
        char kept = s[a];
        s[a] = s[b];
        s[b] = kept;
    }
}
