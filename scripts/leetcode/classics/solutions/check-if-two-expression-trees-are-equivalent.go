func checkEquivalence(root1 *Node, root2 *Node) bool {
    counts := [128]int{}
    var count func(node *Node, by int)
    count = func(node *Node, by int) {
        if node == nil {
            return
        }
        if node.Val != '+' {
            counts[node.Val] += by
        }
        count(node.Left, by)
        count(node.Right, by)
    }
    count(root1, 1)
    count(root2, -1)
    return counts == [128]int{}
}
