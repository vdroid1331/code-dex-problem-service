class NumberNode {
    constructor(value) {
        this.value = value;
    }
    evaluate() {
        return this.value;
    }
}
class SignNode {
    constructor(sign, left, right) {
        Object.assign(this, { sign, left, right });
    }
    evaluate() {
        const [a, b] = [this.left.evaluate(), this.right.evaluate()];
        return { "+": a + b, "-": a - b, "*": a * b, "/": Math.trunc(a / b) }[this.sign];
    }
}
class TreeBuilder {
    buildTree(postfix) {
        const nodes = [];
        for (const token of postfix) {
            if (/\d/.test(token)) nodes.push(new NumberNode(Number(token)));
            else nodes.push(new SignNode(token, ...nodes.splice(-2)));
        }
        return nodes[0];
    }
}
