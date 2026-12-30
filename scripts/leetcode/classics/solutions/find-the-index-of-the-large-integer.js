function getIndex(reader) {
    let [low, high] = [0, reader.length() - 1];
    while (low < high) {
        const half = Math.floor((high - low + 1) / 2);
        const found = reader.compareSub(low, low + half - 1, high - half + 1, high);
        if (found === 0) return low + half;
        if (found > 0) high = low + half - 1;
        else low = high - half + 1;
    }
    return low;
}
