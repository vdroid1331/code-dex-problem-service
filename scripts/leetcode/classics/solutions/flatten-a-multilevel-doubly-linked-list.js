function flatten(head) {
    for (let node = head; node; node = node.next) {
        if (!node.child) continue;
        let last = node.child;
        while (last.next) last = last.next;
        last.next = node.next;
        if (node.next) node.next.prev = last;
        node.next = node.child;
        node.child.prev = node;
        node.child = null;
    }
    return head;
}
