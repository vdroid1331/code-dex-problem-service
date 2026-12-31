int guessMajority(struct ArrayReader* reader) {
    int n = arrayReaderLength(reader);
    // Changing one index changes the answer only if the values there differ
    int first = arrayReaderQuery(reader, 0, 1, 2, 3), second = arrayReaderQuery(reader, 0, 1, 2, 4);
    int same = 1, others = 0, other = -1;
    bool isSame[4] = {
        arrayReaderQuery(reader, 1, 2, 3, 4) == second,
        arrayReaderQuery(reader, 0, 2, 3, 4) == second,
        arrayReaderQuery(reader, 0, 1, 3, 4) == second,
        true
    };
    for (int i = 0; i < n; i++) {
        if (i == 3) continue;
        if (i < 3 ? isSame[i] : arrayReaderQuery(reader, 0, 1, 2, i) == first) same++;
        else others++, other = i;
    }
    return same == others ? -1 : same > others ? 3 : other;
}
