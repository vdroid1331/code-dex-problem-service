func getTargetCopy(original, cloned, target *TreeNode) *TreeNode {
    if original == nil {
        return nil
    }
    if original == target {
        return cloned
    }
    if found := getTargetCopy(original.Left, cloned.Left, target); found != nil {
        return found
    }
    return getTargetCopy(original.Right, cloned.Right, target)
}
