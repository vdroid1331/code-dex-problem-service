function printLinkedListInReverse(head) {
    const nodes = [];
    for (let node = head; node; node = node.getNext()) nodes.push(node);
    while (nodes.length > 0) nodes.pop().printValue();
}
