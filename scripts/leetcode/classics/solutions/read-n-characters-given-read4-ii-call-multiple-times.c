static char buf4[4];
static int at = 0, size = 0;
int readFile(char* buf, int n) {
    int count = 0;
    while (count < n) {
        if (at == size) {
            size = read4(buf4);
            at = 0;
            if (size == 0) break;
        }
        buf[count++] = buf4[at++];
    }
    return count;
}
