func depthSum(nestedList []*NestedInteger) int {
    total := 0
    for depth := 1; len(nestedList) > 0; depth++ {
        next := []*NestedInteger{}
        for _, item := range nestedList {
            if item.IsInteger() {
                total += depth * item.GetInteger()
            } else {
                next = append(next, item.GetList()...)
            }
        }
        nestedList = next
    }
    return total
}
