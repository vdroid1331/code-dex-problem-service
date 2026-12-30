func search(reader *ArrayReader, target int) int {
	at := sort.Search(20000, func(i int) bool { return reader.get(i) >= target })
	if reader.get(at) == target {
		return at
	}
	return -1
}
