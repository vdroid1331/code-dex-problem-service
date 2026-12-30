func flipBinaryTree(root *Node, leaf *Node) *Node {
    var before *Node
    for node := leaf; ; {
        if before != nil {
            if node.Left == before {
                node.Left = nil
            } else {
                node.Right = nil
            }
        }
        parent := node.Parent
        node.Parent = before
        if node == root {
            return leaf
        }
        if node.Left != nil {
            node.Right = node.Left
        }
        node.Left = parent
        before, node = node, parent
    }
}
