type PeekingIterator struct {
    iter    *Iterator
    hasMore bool
    value   int
}

func Constructor(iter *Iterator) *PeekingIterator {
    made := &PeekingIterator{iter: iter}
    made.next()
    return made
}

func (this *PeekingIterator) peek() int { return this.value }

// The value of the iterator is always one ahead
func (this *PeekingIterator) next() int {
    value := this.value
    this.hasMore = this.iter.hasNext()
    if this.hasMore {
        this.value = this.iter.next()
    }
    return value
}

func (this *PeekingIterator) hasNext() bool { return this.hasMore }
