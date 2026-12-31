function lengthLongestPath(input) {
    const lengths = [0];
    let best = 0;
    for (const line of input.split("\n")) {
        const name = line.replace(/^\t+/, "");
        const depth = line.length - name.length;
        lengths[depth + 1] = lengths[depth] + name.length + 1;
        if (name.includes(".")) best = Math.max(best, lengths[depth + 1] - 1);
    }
    return best;
}
