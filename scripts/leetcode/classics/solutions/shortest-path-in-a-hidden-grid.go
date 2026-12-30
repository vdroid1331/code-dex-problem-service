func findShortestPath(master GridMaster) int {
    steps := [][2]int{{-1, 0}, {0, 1}, {1, 0}, {0, -1}}
    grid := map[[2]int]int{{0, 0}: 0}
    var goal *[2]int
    var explore func(at [2]int)
    explore = func(at [2]int) {
        if master.IsTarget() {
            goal = &at
        }
        for k, step := range steps {
            next := [2]int{at[0] + step[0], at[1] + step[1]}
            if _, seen := grid[next]; seen || !master.CanMove("URDL"[k]) {
                continue
            }
            master.Move("URDL"[k])
            grid[next] = 1
            explore(next)
            master.Move("URDL"[(k+2)%4])
        }
    }
    explore([2]int{0, 0})
    if goal == nil {
        return -1
    }
    best := map[[2]int]int{{0, 0}: 0}
    waiting := [][2]int{{0, 0}}
    for len(waiting) > 0 {
        at := waiting[0]
        waiting = waiting[1:]
        for _, step := range steps {
            next := [2]int{at[0] + step[0], at[1] + step[1]}
            cost, free := grid[next]
            old, seen := best[next]
            if free && (!seen || best[at]+cost < old) {
                best[next] = best[at] + cost
                waiting = append(waiting, next)
            }
        }
    }
    return best[*goal]
}
