function read(buf, n) {
    const buf4 = Array(4);
    let count = 0;
    for (let size = 4; size === 4 && count < n; ) {
        size = read4(buf4);
        for (let i = 0; i < size && count < n; i++) buf[count++] = buf4[i];
    }
    return count;
}
