func closestNode(n int, edges [][]int, query [][]int) []int {
    near := make([][]int, n)
    for _, edge := range edges {
        near[edge[0]] = append(near[edge[0]], edge[1])
        near[edge[1]] = append(near[edge[1]], edge[0])
    }
    parent, depth := make([]int, n), make([]int, n)
    parent[0] = -1
    order := []int{0}
    for i := 0; i < len(order); i++ {
        for _, next := range near[order[i]] {
            if next != parent[order[i]] {
                parent[next] = order[i]
                depth[next] = depth[order[i]] + 1
                order = append(order, next)
            }
        }
    }
    meet := func(a, b int) int {
        for a != b {
            if depth[a] >= depth[b] {
                a = parent[a]
            } else {
                b = parent[b]
            }
        }
        return a
    }
    answer := make([]int, len(query))
    for i, item := range query {
        // The deepest place where two of the three ways to the root meet
        best := meet(item[0], item[1])
        for _, other := range []int{meet(item[0], item[2]), meet(item[1], item[2])} {
            if depth[other] > depth[best] {
                best = other
            }
        }
        answer[i] = best
    }
    return answer
}
