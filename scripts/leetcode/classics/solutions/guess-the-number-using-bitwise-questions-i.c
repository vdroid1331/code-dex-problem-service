int findNumber() {
    int n = 0;
    for (int bit = 0; bit < 30; bit++) n |= commonSetBits(1 << bit) << bit;
    return n;
}
