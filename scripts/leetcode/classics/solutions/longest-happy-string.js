function longestDiverseString(a, b, c) {
    const left = [[a, "a"], [b, "b"], [c, "c"]];
    let text = "";
    for (;;) {
        left.sort((x, y) => y[0] - x[0]);
        const next = left.find(([count, letter]) => count > 0 && !text.endsWith(letter + letter));
        if (!next) return text;
        text += next[1];
        next[0]--;
    }
}
