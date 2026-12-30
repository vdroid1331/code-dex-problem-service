static int same(const char* a, const char* b) {
    int count = 0;
    for (int i = 0; i < 6; i++) count += a[i] == b[i];
    return count;
}

void findSecretWord(char** words, int wordsSize, Master* master) {
    while (wordsSize > 0) {
        // The word whose worst answer leaves the fewest others
        int best = 0, least = wordsSize + 1;
        for (int i = 0; i < wordsSize; i++) {
            int counts[7] = {0}, most = 0;
            for (int j = 0; j < wordsSize; j++) counts[same(words[i], words[j])]++;
            for (int k = 0; k < 6; k++) if (counts[k] > most) most = counts[k];
            if (most < least) best = i, least = most;
        }
        char* word = words[best];
        int answer = guess(master, word), kept = 0;
        if (answer == 6) return;
        for (int i = 0; i < wordsSize; i++) if (same(words[i], word) == answer) words[kept++] = words[i];
        wordsSize = kept;
    }
}
