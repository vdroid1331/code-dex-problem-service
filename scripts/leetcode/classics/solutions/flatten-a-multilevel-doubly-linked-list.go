func flatten(head *Node) *Node {
    for node := head; node != nil; node = node.Next {
        if node.Child == nil {
            continue
        }
        last := node.Child
        for last.Next != nil {
            last = last.Next
        }
        last.Next = node.Next
        if node.Next != nil {
            node.Next.Prev = last
        }
        node.Next, node.Child.Prev, node.Child = node.Child, node, nil
    }
    return head
}
