function countDistinct(s) {
    const root = new Map();
    let count = 0;
    for (let i = 0; i < s.length; i++) {
        let node = root;
        for (let j = i; j < s.length; j++) {
            if (!node.has(s[j])) {
                node.set(s[j], new Map());
                count++;
            }
            node = node.get(s[j]);
        }
    }
    return count;
}
