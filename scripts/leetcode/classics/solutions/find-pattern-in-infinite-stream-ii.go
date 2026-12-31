func findPattern(infiniteStream InfiniteStream, pattern []int) int {
    back := make([]int, len(pattern))
    advance := func(same, bit int) int {
        for same > 0 && bit != pattern[same] {
            same = back[same-1]
        }
        if bit == pattern[same] {
            same++
        }
        return same
    }
    for i := 1; i < len(pattern); i++ {
        back[i] = advance(back[i-1], pattern[i])
    }
    same := 0
    for i := 0; ; i++ {
        same = advance(same, infiniteStream.Next())
        if same == len(pattern) {
            return i - same + 1
        }
    }
}
