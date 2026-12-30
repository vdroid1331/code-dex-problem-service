type SmallestInfiniteSet struct {
	gone map[int]bool
}

func Constructor() SmallestInfiniteSet {
	return SmallestInfiniteSet{map[int]bool{}}
}

func (this *SmallestInfiniteSet) PopSmallest() int {
	smallest := 1
	for this.gone[smallest] {
		smallest++
	}
	this.gone[smallest] = true
	return smallest
}

func (this *SmallestInfiniteSet) AddBack(num int) {
	delete(this.gone, num)
}
