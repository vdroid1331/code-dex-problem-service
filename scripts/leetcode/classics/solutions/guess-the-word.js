function findSecretWord(words, master) {
    const same = (a, b) => [...a].filter((char, i) => char === b[i]).length;
    let left = words;
    while (left.length > 0) {
        // The word whose worst answer leaves the fewest others
        let [best, least] = [left[0], Infinity];
        for (const word of left) {
            const counts = Array(7).fill(0);
            for (const other of left) counts[same(word, other)]++;
            const most = Math.max(...counts.slice(0, 6));
            if (most < least) [best, least] = [word, most];
        }
        const answer = master.guess(best);
        if (answer === 6) return;
        left = left.filter((word) => same(word, best) === answer);
    }
}
