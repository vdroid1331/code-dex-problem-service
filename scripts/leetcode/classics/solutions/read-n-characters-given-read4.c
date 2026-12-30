int readFile(char* buf, int n) {
    char buf4[4];
    int count = 0;
    for (int size = 4; size == 4 && count < n;) {
        size = read4(buf4);
        for (int i = 0; i < size && count < n; i++) buf[count++] = buf4[i];
    }
    return count;
}
