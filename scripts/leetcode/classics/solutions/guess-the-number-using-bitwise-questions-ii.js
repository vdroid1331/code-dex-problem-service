function findNumber() {
    let n = 0;
    let before = commonBits(0);
    for (let bit = 0; bit < 30; bit++) {
        commonBits(1 << bit);
        const now = commonBits(0);
        if (now > before) n |= 1 << bit;
        before = now;
    }
    return n;
}
