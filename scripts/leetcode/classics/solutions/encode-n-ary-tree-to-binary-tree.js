class Codec {
    encode(root) {
        if (!root) return null;
        const node = new TreeNode(root.val);
        // The first child is on the left, and its siblings follow on the right
        node.left = root.children.reduceRight((next, child) => {
            const first = this.encode(child);
            first.right = next;
            return first;
        }, null);
        return node;
    }

    decode(data) {
        if (!data) return null;
        const children = [];
        for (let child = data.left; child; child = child.right) children.push(this.decode(child));
        return new _Node(data.val, children);
    }
}
