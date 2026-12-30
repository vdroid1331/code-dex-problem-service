class Trie {
    constructor() {
        this.words = new Map();
        this.prefixes = new Map();
    }

    change(word, by) {
        const add = (counts, key) => counts.set(key, (counts.get(key) ?? 0) + by);
        add(this.words, word);
        for (let i = 1; i <= word.length; i++) add(this.prefixes, word.slice(0, i));
    }

    insert(word) { this.change(word, 1); }
    erase(word) { this.change(word, -1); }
    countWordsEqualTo(word) { return this.words.get(word) ?? 0; }
    countWordsStartingWith(prefix) { return this.prefixes.get(prefix) ?? 0; }
}
