function expTree(s) {
    let at = 0;
    const atom = () => {
        if (s[at] !== "(") return new _Node(s[at++]);
        at++;
        const node = sum();
        at++;
        return node;
    };
    const level = (signs, below) => () => {
        let node = below();
        while (at < s.length && signs.includes(s[at])) node = new _Node(s[at++], node, below());
        return node;
    };
    const product = level("*/", atom);
    const sum = level("+-", product);
    return sum();
}
