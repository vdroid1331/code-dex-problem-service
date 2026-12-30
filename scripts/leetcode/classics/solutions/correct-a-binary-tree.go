func correctBinaryTree(root *TreeNode) *TreeNode {
    seen := map[*TreeNode]bool{}
    var visit func(node *TreeNode) *TreeNode
    visit = func(node *TreeNode) *TreeNode {
        if node == nil || node.Right != nil && seen[node.Right] {
            return nil
        }
        seen[node] = true
        node.Right = visit(node.Right)
        node.Left = visit(node.Left)
        return node
    }
    return visit(root)
}
