class Codec {
    serialize(root) {
        const toList = (node) => [node.val, ...node.children.map(toList)];
        return root ? JSON.stringify(toList(root)) : "";
    }

    deserialize(data) {
        const toNode = ([val, ...children]) => new _Node(val, children.map(toNode));
        return data ? toNode(JSON.parse(data)) : null;
    }
}
