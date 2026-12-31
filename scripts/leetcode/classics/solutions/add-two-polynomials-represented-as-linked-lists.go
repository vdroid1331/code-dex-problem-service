func addPoly(poly1 *PolyNode, poly2 *PolyNode) *PolyNode {
    if poly1 == nil {
        return poly2
    }
    if poly2 == nil {
        return poly1
    }
    start := &PolyNode{}
    last := start
    for poly1 != nil && poly2 != nil {
        switch {
        case poly1.Power > poly2.Power:
            last.Next, poly1 = poly1, poly1.Next
            last = last.Next
        case poly1.Power < poly2.Power:
            last.Next, poly2 = poly2, poly2.Next
            last = last.Next
        default:
            if sum := poly1.Coefficient + poly2.Coefficient; sum != 0 {
                last.Next = &PolyNode{sum, poly1.Power, nil}
                last = last.Next
            }
            poly1, poly2 = poly1.Next, poly2.Next
        }
    }
    last.Next = poly1
    if poly1 == nil {
        last.Next = poly2
    }
    return start.Next
}
