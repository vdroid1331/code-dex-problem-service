func moveSubTree(root *Node, p *Node, q *Node) *Node {
    parents := map[*Node]*Node{}
    var visit func(node *Node)
    visit = func(node *Node) {
        for _, child := range node.Children {
            parents[child] = node
            visit(child)
        }
    }
    visit(root)
    if parents[p] == q {
        return root
    }
    above := q
    for above != nil && above != p {
        above = parents[above]
    }
    replace := func(parent, child *Node, others ...*Node) {
        at := slices.Index(parent.Children, child)
        parent.Children = slices.Replace(parent.Children, at, at+1, others...)
    }
    if above != nil {
        replace(parents[q], q)
    }
    if parents[p] == nil {
        root = q
    } else if above != nil {
        replace(parents[p], p, q)
    } else {
        replace(parents[p], p)
    }
    q.Children = append(q.Children, p)
    return root
}
