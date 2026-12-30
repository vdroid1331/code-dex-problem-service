function mergeKLists(lists) {
    const merge = (a, b) => {
        const start = new ListNode();
        let last = start;
        while (a && b) {
            if (a.val <= b.val) [last.next, a] = [a, a.next];
            else [last.next, b] = [b, b.next];
            last = last.next;
        }
        last.next = a ?? b;
        return start.next;
    };
    while (lists.length > 1) {
        const next = [];
        for (let i = 0; i < lists.length; i += 2) next.push(merge(lists[i], lists[i + 1] ?? null));
        lists = next;
    }
    return lists[0] ?? null;
}
