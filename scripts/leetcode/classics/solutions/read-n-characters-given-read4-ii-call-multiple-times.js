const buf4 = Array(4);
let at = 0;
let size = 0;
function read(buf, n) {
    let count = 0;
    while (count < n) {
        if (at === size) {
            size = read4(buf4);
            at = 0;
            if (size === 0) break;
        }
        buf[count++] = buf4[at++];
    }
    return count;
}
