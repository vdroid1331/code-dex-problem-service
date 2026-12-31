func countBlocks(nums BigArray) (count int) {
    for start := int64(0); start < nums.Size(); count++ {
        value := nums.At(start)
        start += int64(sort.Search(int(nums.Size()-start), func(i int) bool { return nums.At(start+int64(i)) != value }))
    }
    return
}
