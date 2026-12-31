func lowestCommonAncestor(root *TreeNode, nodes []*TreeNode) *TreeNode {
    if root == nil || slices.Contains(nodes, root) {
        return root
    }
    left, right := lowestCommonAncestor(root.Left, nodes), lowestCommonAncestor(root.Right, nodes)
    if left != nil && right != nil {
        return root
    }
    if left != nil {
        return left
    }
    return right
}
