class PeekingIterator {
    constructor(iterator) {
        this.iterator = iterator;
        this.waiting = [];
    }
    peek() {
        if (this.waiting.length === 0) this.waiting.push(this.iterator.next());
        return this.waiting[0];
    }
    next() {
        return this.waiting.length > 0 ? this.waiting.pop() : this.iterator.next();
    }
    hasNext() {
        return this.waiting.length > 0 || this.iterator.hasNext();
    }
}
