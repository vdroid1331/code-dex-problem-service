function insert(head, insertVal) {
    const node = new _Node(insertVal);
    node.next = node;
    if (!head) return node;
    let before = head;
    while (before.next !== head) {
        const [a, b] = [before.val, before.next.val];
        if (a <= b ? a <= insertVal && insertVal <= b : insertVal >= a || insertVal <= b) break;
        before = before.next;
    }
    node.next = before.next;
    before.next = node;
    return head;
}
