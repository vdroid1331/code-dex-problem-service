class WordDictionary {
    constructor() { this.root = new Map(); }

    addWord(word) {
        let node = this.root;
        for (const letter of word) {
            if (!node.has(letter)) node.set(letter, new Map());
            node = node.get(letter);
        }
        node.isWord = true;
    }

    search(word) {
        let nodes = [this.root];
        for (const letter of word) nodes = nodes.flatMap((node) => (letter === "." ? [...node.values()] : node.has(letter) ? [node.get(letter)] : []));
        return nodes.some((node) => node.isWord);
    }
}
