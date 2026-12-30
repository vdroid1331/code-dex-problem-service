function findLadders(beginWord, endWord, wordList) {
    const left = new Set(wordList);
    left.delete(beginWord);
    const from = new Map([[beginWord, []]]);
    let level = [beginWord];
    while (level.length > 0 && !from.has(endWord)) {
        const next = new Set();
        for (const word of level) {
            for (const other of left) {
                let different = 0;
                for (let i = 0; i < word.length; i++) different += word[i] !== other[i];
                if (different !== 1) continue;
                if (!from.has(other)) from.set(other, []);
                from.get(other).push(word);
                next.add(other);
            }
        }
        for (const word of next) left.delete(word);
        level = [...next];
    }
    const paths = (word) => (word === beginWord ? [[word]] : (from.get(word) ?? []).flatMap((before) => paths(before).map((path) => [...path, word])));
    return paths(endWord);
}
