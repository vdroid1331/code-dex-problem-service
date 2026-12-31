func lowestCommonAncestor(root, p, q *TreeNode) *TreeNode {
    count := 0
    var find func(node *TreeNode) *TreeNode
    find = func(node *TreeNode) *TreeNode {
        if node == nil {
            return nil
        }
        left, right := find(node.Left), find(node.Right)
        if node == p || node == q {
            count++
            return node
        }
        if left != nil && right != nil {
            return node
        }
        if left != nil {
            return left
        }
        return right
    }
    if node := find(root); count == 2 {
        return node
    }
    return nil
}
