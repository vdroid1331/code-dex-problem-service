func expTree(s string) *Node {
    at := 0
    var level func(rank int) *Node
    level = func(rank int) *Node {
        if rank == 2 {
            at++
            if s[at-1] != '(' {
                return &Node{Val: s[at-1]}
            }
            node := level(0)
            at++
            return node
        }
        node := level(rank + 1)
        for at < len(s) && strings.IndexByte([]string{"+-", "*/"}[rank], s[at]) >= 0 {
            sign := s[at]
            at++
            node = &Node{sign, node, level(rank + 1)}
        }
        return node
    }
    return level(0)
}
