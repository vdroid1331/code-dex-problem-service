// What the functions of the sample problems do in Go. The line with the parameters is generated.
module.exports = {
    'maximum-subarray': `
best, current := nums[0], 0
for _, x := range nums {
    current = max(current+x, x)
    best = max(best, current)
}
return best`,
    'pair-with-target-sum': `
seen := map[int]int{}
for i, x := range nums {
    if other, ok := seen[target-x]; ok {
        return []int{other, i}
    }
    seen[x] = i
}
return nil`,
    'balanced-brackets': `
closing := map[byte]byte{'(': ')', '[': ']', '{': '}'}
open := []byte{}
for i := 0; i < len(s); i++ {
    if c, ok := closing[s[i]]; ok {
        open = append(open, c)
    } else if len(open) == 0 || open[len(open)-1] != s[i] {
        return false
    } else {
        open = open[:len(open)-1]
    }
}
return len(open) == 0`,
    'turn-a-linked-list-around': `
var previous *ListNode
for head != nil {
    head.Next, previous, head = previous, head, head.Next
}
return previous`,
    'ways-up-the-stairs': `
previous, ways := 1, 1
for i := 2; i <= n; i++ {
    previous, ways = ways, previous+ways
}
return ways`,
    'longest-stretch-without-repeats': `
next := [256]int{}
start, best := 0, 0
for i := 0; i < len(s); i++ {
    start = max(start, next[s[i]])
    next[s[i]] = i + 1
    best = max(best, i-start+1)
}
return best`,
    'combine-booked-times': `
slices.SortFunc(bookings, func(a, b []int) int { return a[0] - b[0] })
combined := [][]int{}
for _, booking := range bookings {
    if last := len(combined) - 1; last >= 0 && booking[0] <= combined[last][1] {
        combined[last][1] = max(combined[last][1], booking[1])
    } else {
        combined = append(combined, booking)
    }
}
return combined`,
    'tree-floor-by-floor': `
result := [][]int{}
floor := []*TreeNode{root}
for {
    values := []int{}
    next := []*TreeNode{}
    for _, node := range floor {
        if node != nil {
            values = append(values, node.Val)
            next = append(next, node.Left, node.Right)
        }
    }
    if len(values) == 0 {
        return result
    }
    result = append(result, values)
    floor = next
}`,
    'count-the-islands': `
islands := 0
var sink func(row, column int)
sink = func(row, column int) {
    if row < 0 || row >= len(grid) || column < 0 || column >= len(grid[0]) || grid[row][column] != '1' {
        return
    }
    grid[row][column] = '0'
    sink(row+1, column)
    sink(row-1, column)
    sink(row, column+1)
    sink(row, column-1)
}
for row := range grid {
    for column := range grid[row] {
        if grid[row][column] == '1' {
            islands++
            sink(row, column)
        }
    }
}
return islands`,
    'fewest-edits-between-words': `
row := make([]int, len(wanted)+1)
for j := range row {
    row[j] = j
}
for i := 1; i <= len(source); i++ {
    diagonal := row[0]
    row[0] = i
    for j := 1; j <= len(wanted); j++ {
        above := row[j]
        if source[i-1] == wanted[j-1] {
            row[j] = diagonal
        } else {
            row[j] = 1 + min(diagonal, above, row[j-1])
        }
        diagonal = above
    }
}
return row[len(wanted)]`,
    'average-of-every-window': `
averages := []float64{}
sum := 0
for i, x := range nums {
    sum += x
    if i >= k {
        sum -= nums[i-k]
    }
    if i >= k-1 {
        averages = append(averages, float64(sum)/float64(k))
    }
}
return averages`,
    'numbers-in-both-lists': `
inFirst := map[int]bool{}
for _, x := range first {
    inFirst[x] = true
}
both := []int{}
for _, x := range second {
    if inFirst[x] {
        both = append(both, x)
        delete(inFirst, x) // only once
    }
}
return both`,
    'rearrange-without-twins': `
counts := [256]int{}
most := 0
for i := 0; i < len(s); i++ {
    counts[s[i]]++
}
for c, count := range counts {
    if count > counts[most] {
        most = c
    }
}
if counts[most] > (len(s)+1)/2 {
    return ""
}
// The most common letter takes the even places first, then all others follow
result := make([]byte, len(s))
place := 0
put := func(c int) {
    for ; counts[c] > 0; counts[c]-- {
        result[place] = byte(c)
        place += 2
        if place >= len(s) {
            place = 1
        }
    }
}
put(most)
for c := range counts {
    put(c)
}
return string(result)`
};
