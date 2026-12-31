class AutocompleteSystem {
    constructor(sentences, times) {
        this.counts = new Map(sentences.map((sentence, i) => [sentence, times[i]]));
        this.typed = "";
    }

    input(c) {
        if (c === "#") {
            this.counts.set(this.typed, (this.counts.get(this.typed) ?? 0) + 1);
            this.typed = "";
            return [];
        }
        this.typed += c;
        return [...this.counts].filter(([text]) => text.startsWith(this.typed))
            .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1)).slice(0, 3).map(([text]) => text);
    }
}
