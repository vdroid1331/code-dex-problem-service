int findNumber() {
    int n = 0, before = commonBits(0);
    for (int bit = 0; bit < 30; bit++) {
        commonBits(1 << bit);
        // It had this bit if there is one more zero now
        int now = commonBits(0);
        if (now > before) n |= 1 << bit;
        before = now;
    }
    return n;
}
